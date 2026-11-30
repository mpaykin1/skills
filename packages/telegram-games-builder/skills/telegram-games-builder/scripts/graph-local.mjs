import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import fc from 'fast-check';
import graphlib from '@dagrejs/graphlib';
import {Octokit} from '@octokit/rest';
import {buildGraphs,choose} from './graph-plan.mjs';
const [root,expected]=process.argv.slice(2);
assert.match(expected||'',/^[a-f0-9]{40}$/);assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),expected);
assert.equal(execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim(),'');
const plan=JSON.parse(readFileSync(join(root,'TELEGRAM_META_GAMES_PLAN.json'),'utf8'));
const {engineering:g,acceptance}=buildGraphs(plan);assert.equal(g.nodeCount(),34);assert.equal(acceptance.edgeCount(),6);
const order=graphlib.alg.topsort(g);for(const e of g.edges())assert.ok(order.indexOf(e.v)<order.indexOf(e.w));
const blocked=choose(plan,{serverReleaseBlocked:true});assert.ok(blocked.ready.some(t=>t.id==='TG05'));assert.ok(blocked.ready.some(t=>t.id==='TG11'));assert.ok(!blocked.ready.some(t=>t.lane==='release'));assert.equal(blocked.releaseAccepted,false);
assert.ok(choose(plan,{verifiedLocal:['TG05']}).ready.some(t=>t.id==='TG06'));
assert.ok(!choose(plan,{}).ready.some(t=>t.id==='TG06'));
assert.throws(()=>buildGraphs({...plan,groups:plan.groups.slice(1)}));
const all=g.nodes();assert.equal(choose(plan,{verifiedLocal:all}).state,'local_complete');assert.equal(choose(plan,{verifiedLocal:all}).releaseAccepted,false);
fc.assert(fc.property(fc.subarray(all),fc.boolean(),(verifiedLocal,serverReleaseBlocked)=>{const r=choose(plan,{verifiedLocal,serverReleaseBlocked});for(const t of r.ready){assert.ok(!verifiedLocal.includes(t.id));assert.ok((g.predecessors(t.id)||[]).every(x=>verifiedLocal.includes(x)));if(serverReleaseBlocked)assert.notEqual(t.lane,'release');}assert.equal(r.releaseAccepted,false);}),{numRuns:64,seed:150});
// Verify current plan candidate independently via read-only Octokit. No inferred accepted tasks.
const api=new Octokit({auth:process.env.GITHUB_TOKEN,request:{timeout:15000}});
const {data:p}=await api.rest.pulls.get({owner:'mpaykin1',repo:'World_server',pull_number:649});assert.equal(p.head.repo.full_name,'mpaykin1/World_server');assert.equal(p.head.sha,expected);assert.equal(p.state,'open');
const {data:front}=await api.rest.pulls.get({owner:'mpaykin1',repo:'meta6-lab',pull_number:454});assert.match(front.head.sha,/^[a-f0-9]{40}$/);
const {data:server}=await api.rest.pulls.get({owner:'mpaykin1',repo:'World_server',pull_number:648});assert.match(server.head.sha,/^[a-f0-9]{40}$/);
// Keep the release gate unknown here; the blocked scenario above is a synthetic check, not live evidence.
const actual=choose(plan,{unavailableLanes:['release','device']});
console.log(JSON.stringify({status:'local_pass',engine:'graphlib+xstate+octokit+zod+fast-check',planSha:expected,frontendSha:front.head.sha,economySha:server.head.sha,taskCount:actual.taskCount,dependencyCount:actual.dependencyCount,canonicalGroupEdges:acceptance.edgeCount(),next:actual.next,checks:['canonical 34 tasks','acyclic execution and acceptance graphs','local prerequisite gating','independent frontend/backend lanes','64 generated states','exact live PR heads','no release acceptance'],releaseAccepted:false,production:false}));
