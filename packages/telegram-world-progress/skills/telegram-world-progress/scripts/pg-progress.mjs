import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {z} from 'zod';
import {client,collect} from './github-facts.mjs';
import {route} from './progress.mjs';
const [planFile,d1File,pgFile]=process.argv.slice(2);
if(!planFile||!d1File||!pgFile)throw Error('Usage: pg-progress.mjs PLAN.json local-d1.json local-pg.json');
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const common=z.object({repo:z.literal('mpaykin1/World_server'),sha:z.string().regex(/^[a-f0-9]{40}$/),status:z.literal('local_pass'),checks:z.array(z.string()),accepted:z.literal(false),cloudVerified:z.literal(false)});
const pg=common.extend({engine:z.literal('pglite'),pr:z.literal(648),multiConnectionVerified:z.literal(false)}).parse(read(pgFile));
const d1=common.extend({engine:z.literal('miniflare'),telegramDeliveryVerified:z.literal(false)}).parse(read(d1File));
for(const check of ['canonical migration','role isolation','purchase replay and payload binding','daily once','authorized atomic trade and replay','failed trade rollback and cancellation','revision conflict and owner isolation','revocable island link','24 generated purchase sequences'])assert.ok(pg.checks.includes(check));
for(const check of ['migration','session isolation','subscription replay','concurrent delivery','quiet message','unchanged world','429 backoff','unsubscribe'])assert.ok(d1.checks.includes(check));
const api=await client();assert.equal(api.engine,'octokit');const inventory=await collect(api);assert.equal(inventory.complete,true);
for(const [p,n] of [[pg,648],[d1,649]])assert.ok(inventory.pulls.some(x=>x.repo===p.repo&&x.n===n&&x.sha===p.sha&&x.state==='open'),'Stale candidate '+n);
const tasks=[{id:'TG31',pr:649,...d1},{id:'TG19',...pg},{id:'TG20',...pg},{id:'TG29',...pg}].map(({id,repo,sha,pr})=>({id,repo,sha,pr,scope:'candidate',status:'candidate',criteriaVerified:false,requiredChecks:[],independentReview:false,verificationRefs:[]}));
const snapshot={heads:inventory.heads,inventory,tasks,runs:[],localD1:d1,localPG:pg};
const plan=read(planFile);
// Only an exact server-preview failure with current local passes may free the
// independent frontend lane; the server release never becomes accepted.
const previewInventory={...inventory,pulls:inventory.pulls.map(p=>({...p,workflows:p.repo==='mpaykin1/World_server'&&[648,649].includes(p.n)?[{name:'Cloudflare Exact-Head Preview',conclusion:'failure'}]:[]}))};
const preview=await route(plan,{...snapshot,inventory:previewInventory});
assert.equal(preview.next,'TG05');assert.equal(preview.serverReleaseBlocked,true);assert.equal(preview.accepted,0);
const realFailure={...previewInventory,pulls:previewInventory.pulls.map(p=>p.n===648?{...p,workflows:[{name:'CI',conclusion:'failure'}]}:p)};
assert.equal((await route(plan,{...snapshot,inventory:realFailure})).state,'repair');
assert.equal((await route(plan,{...snapshot,inventory:previewInventory,localPG:{...pg,sha:'0'.repeat(40)}})).state,'repair');
const result=await route(plan,snapshot);assert.equal(result.engine,'xstate');assert.equal(result.accepted,0);assert.equal(result.localPG?.sha,pg.sha);
console.log(JSON.stringify({engine:'octokit+xstate+fast-check+pglite+miniflare+zod',result,localChecks:{d1:d1.checks.length,pg:pg.checks.length},releaseAccepted:false}));
