import {requestBranchPagesBuild as run} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/diagnostics/request-branch-pages-build.mjs';
import assert from 'node:assert/strict';
const sha='a'.repeat(40),old='b'.repeat(40),repo='mpaykin1/skills';
const site={build_type:'legacy',source:{branch:'gh-pages',path:'/'}};
let passed=0;
async function test(name,responses,error){let calls=[];const fn=()=>run({repository:repo,expectedSha:sha,token:'mock-not-a-secret',sleep:async()=>{},attempts:2,fetchImpl:async (url,opt)=>{calls.push([url,opt.method]);assert.equal(opt.redirect,'error');assert.equal(opt.headers.Authorization,'Bearer mock-not-a-secret');const x=responses.shift();if(!x)throw Error('Unexpected API call');return {status:x[0],json:async()=>x[1]}}});if(error)await assert.rejects(fn,error);else assert.deepEqual(await fn(),{status:'built',commit:sha});assert.equal(responses.length,0);passed++;console.log(name,JSON.stringify(calls.map(([u,m])=>m+' '+u.split('/pages')[1])));}
await test('exact commit after stale build',[[200,site],[201,{status:'queued'}],[200,{status:'built',commit:old}],[200,{status:'built',commit:sha}]]);
await test('wrong source rejected before POST',[[200,{build_type:'workflow',source:site.source}]],/Unexpected Pages source/);
await test('API 403 fails closed',[[200,site],[403,{}]],/HTTP 403/);
await test('HTTP 200 POST is not accepted',[[200,site],[200,{}]],/HTTP 200; expected 201/);
await test('stale build never success',[[200,site],[201,{status:'queued'}],[200,{status:'built',commit:old}],[200,{status:'built',commit:old}]],/No built Pages revision/);
await test('errored build never success',[[200,site],[201,{status:'queued'}],[200,{status:'errored',commit:sha}],[200,{status:'errored',commit:sha}]],/No built Pages revision/);
console.log(`${passed}/6 mock cases passed; real API not called`);
