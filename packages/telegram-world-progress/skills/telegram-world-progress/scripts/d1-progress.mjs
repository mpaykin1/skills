import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {client,collect} from './github-facts.mjs';
import {decide,route} from './progress.mjs';
import fc from 'fast-check';
const [planFile,localFile]=process.argv.slice(2);
if(!planFile||!localFile)throw Error('Usage: node d1-progress.mjs PLAN.json local-d1.json');
const plan=JSON.parse(readFileSync(planFile,'utf8')), local=JSON.parse(readFileSync(localFile,'utf8'));
const api=await client();assert.equal(api.engine,'octokit','Install real Octokit');
const inventory=await collect(api);assert.equal(inventory.complete,true,'GitHub inventory incomplete');
const p=inventory.pulls.find(p=>p.repo==='mpaykin1/World_server'&&p.n===649);
assert.ok(p?.state==='open'&&local.sha===p.sha&&local.repo===p.repo,'Local result is not on current PR 649');
assert.equal(local.engine,'miniflare');assert.equal(local.status,'local_pass');assert.equal(local.accepted,false);assert.equal(local.cloudVerified,false);assert.equal(local.telegramDeliveryVerified,false);
for(const check of ['migration','session isolation','subscription replay','concurrent delivery','quiet message','unchanged world','429 backoff','unsubscribe'])assert.ok(local.checks.includes(check),'Missing local check: '+check);
const row={id:'TG31',repo:p.repo,sha:p.sha,pr:p.n,scope:'candidate',status:'candidate',criteriaVerified:false,requiredChecks:[],independentReview:false,verificationRefs:[]};
const snapshot={heads:inventory.heads,inventory,tasks:[row],runs:[],localD1:local};
// Regardless of any candidate flags, a PR head must never grant release acceptance.
fc.assert(fc.property(fc.boolean(),fc.boolean(),fc.constantFrom('success','failure','neutral'),(criteriaVerified,independentReview,conclusion)=>{
 const trial={...snapshot,tasks:[{...row,status:'accepted',criteriaVerified,independentReview,verificationRefs:['local-only'],requiredChecks:[{name:'fixture',sha:p.sha,conclusion}]}]};
 assert.equal(decide(plan,trial).accepted,0);assert.equal(decide(plan,trial).percent,0);
}),{numRuns:32,seed:649});
const result=await route(plan,snapshot);assert.equal(result.engine,'xstate');assert.equal(result.accepted,0);assert.equal(result.localD1?.sha,p.sha);
console.log(JSON.stringify({engine:'octokit+xstate+fast-check+miniflare',result,localCheckCount:local.checks.length,releaseAccepted:false}));
