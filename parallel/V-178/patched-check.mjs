import assert from 'node:assert/strict';
import {requestBranchPagesBuild as run} from './patched.mjs';
const sha='a'.repeat(40),old='b'.repeat(40),site={build_type:'legacy',source:{branch:'gh-pages',path:'/'}};
async function simulate(next,opts={}) {
 let time=0,polls=0;
 const task=run({repository:'mpaykin1/skills',expectedSha:sha,token:'mock',sleep:async ms=>{time+=ms},now:()=>time,...opts,fetchImpl:async(url,opt)=>{
 const json=opt.method==='POST'?{status:'queued'}:url.endsWith('/latest')?next(time,++polls):site;
 return {status:opt.method==='POST'?201:200,json:async()=>json};
 }});return {task,time:()=>time,polls:()=>polls};
}
let x=await simulate(t=>({status:t>=125000?'built':'building',commit:sha}));assert.equal((await x.task).commit,sha);assert.equal(x.time(),130000);console.log('PASS valid slow build',x.time(),x.polls());
x=await simulate(()=>({status:'errored',commit:sha,error:{message:'Jekyll invalid front matter'}}));await assert.rejects(x.task,/Jekyll invalid front matter/);assert.equal(x.polls(),1);console.log('PASS expected SHA failure cause retained');
x=await simulate((t,i)=>({status:i===1?'errored':'built',commit:i===1?old:sha,error:{message:'old failure'}}));assert.equal((await x.task).commit,sha);console.log('PASS unrelated old failure ignored');
x=await simulate(()=>({status:'building',commit:sha}),{timeoutMs:25000});await assert.rejects(x.task,/last status=building/);assert.equal(x.time(),25000);assert.equal(x.polls(),3);console.log('PASS absolute deadline',x.time(),x.polls());
x=await simulate(()=>({status:'built',commit:sha}),{intervalMs:0});await assert.rejects(x.task,/Invalid poll timing/);assert.equal(x.polls(),0);console.log('PASS invalid interval rejected');
