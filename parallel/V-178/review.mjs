import assert from 'node:assert/strict';
import { requestBranchPagesBuild as run } from './request-branch-pages-build.mjs';
const expectedSha='a'.repeat(40), old='b'.repeat(40), site={build_type:'legacy',source:{branch:'gh-pages',path:'/'}};
const base={repository:'mpaykin1/skills',expectedSha,token:'mock-only',sleep:async()=>{},attempts:3};
let passed=0;
async function test(name,responses,expect,options={}) {
 const calls=[];
 const fn=()=>run({...base,...options,fetchImpl:async(url,opt)=>{
   calls.push([new URL(url).pathname,opt.method]);
   assert.equal(opt.redirect,'error'); assert.equal(opt.headers.Authorization,'Bearer mock-only');
   assert.ok(opt.signal instanceof AbortSignal);
   const next=responses.shift(); if(!next)throw Error('unexpected request');
   return {status:next[0],json:async()=>next[1]};
 }});
 if(expect instanceof RegExp)await assert.rejects(fn,expect);else assert.deepEqual(await fn(),{status:'built',commit:expectedSha});
 assert.equal(responses.length,0);console.log('PASS',name,JSON.stringify(calls));passed++;
}
await test('queued -> old -> new',[[200,site],[201,{status:'queued'}],[200,{status:'built',commit:old}],[200,{status:'building',commit:expectedSha}],[200,{status:'built',commit:expectedSha}]],true);
await test('workflow source rejected',[[200,{...site,build_type:'workflow'}]],/Unexpected Pages source/);
await test('wrong branch rejected',[[200,{...site,source:{branch:'main',path:'/'}}]],/Unexpected Pages source/);
await test('wrong path rejected',[[200,{...site,source:{branch:'gh-pages',path:'/docs'}}]],/Unexpected Pages source/);
await test('read permission refused',[[403,{}]],/GET  returned HTTP 403/);
await test('write permission refused',[[200,site],[403,{}]],/POST \/builds returned HTTP 403/);
await test('unexpected HTTP success code',[[200,site],[200,{}]],/HTTP 200; expected 201/);
await test('unexpected enqueue status',[[200,site],[201,{status:'errored'}]],/Unexpected build request status/);
await test('stale commit rejected',[[200,site],[201,{status:'queued'}],...Array.from({length:3},()=>[200,{status:'built',commit:old}])],/No built Pages revision/);
await test('no token rejected before network',[],/GITHUB_TOKEN required/,{token:''});
await test('invalid sha rejected before network',[],/Invalid repository or expected gh-pages SHA/,{expectedSha:'not-sha'});
await test('bad attempts rejected before network',[],/Invalid poll attempts/,{attempts:0});
console.log('PASS contract cases',passed);
let time=0,polls=0;
const late=()=>run({repository:base.repository,expectedSha,token:'mock-only',sleep:async ms=>{time+=ms},fetchImpl:async(url,opt)=>{
 if(!url.endsWith('/builds')&&!url.endsWith('/latest'))return {status:200,json:async()=>site};
 if(opt.method==='POST')return {status:201,json:async()=>({status:'queued'})};
 polls++;return {status:200,json:async()=>({status:time>=125000?'built':'building',commit:expectedSha})};
}});
await assert.rejects(late,/No built Pages revision/);assert.equal(time,115000);assert.equal(polls,24);console.log('REPRO timeout: valid simulated build completes at 125000ms, default exits after',time,'ms /',polls,'polls');
let error;
try {await run({...base,attempts:2,fetchImpl:async(url,opt)=>({status:opt.method==='POST'?201:200,json:async()=>url.endsWith('/latest')?{status:'errored',commit:expectedSha,error:{message:'Jekyll invalid front matter'}}:opt.method==='POST'?{status:'queued'}:site})})}catch(e){error=e.message}
assert.match(error,/No built Pages revision/);assert.ok(!error.includes('Jekyll invalid front matter'));console.log('REPRO lost build cause:',error);
