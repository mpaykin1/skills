import assert from 'node:assert/strict';
import {makeJumpPolicy} from './jump-policy.mjs';
let samples=0,transitions=0,rejects=0;
for(const d of [.03,.08,.11])for(const g of [1.8,3.4,9.8])for(const h of [.09,.17]){
 let load=Math.sqrt(6*d/g)*1.3,recover=load*1.1;const j=makeJumpPolicy({depth:d,gravity:g,height:h,load,recover,bend:.015,ankle:6}),p=j.sample,T=j.duration,{A,P,F}=p(0);
 let max=0,min=0;for(let i=0;i<=1000;i++){let q=p(T*i/1000);assert(q.normalForcePerMass>=-1e-9&&q.depth>=0&&q.depth<=d+1e-9&&q.air>=0);max=Math.max(max,q.y);min=Math.min(min,q.y);samples++}
 assert(Math.abs(max-h)<1e-5&&Math.abs(min+d)<1e-5);
 for(let t of [A,A+P,A+P+F,A+2*P+F]){let x=p(t-1e-9),y=p(t+1e-9);assert(Math.abs(x.y-y.y)<1e-7&&Math.abs(x.v-y.v)<1e-6);transitions++}
 for(let t of [-1,T+1,Infinity,NaN]){assert.throws(()=>p(t));rejects++}
}
for(const q of [{depth:-1},{gravity:0},{load:.01},{recover:.01},{bend:NaN},{ankle:-1}]){assert.throws(()=>makeJumpPolicy({depth:.05,gravity:2,height:.2,load:.5,recover:.6,bend:.01,ankle:2,...q}));rejects++}
console.log(JSON.stringify({samples,transitions,rejects,scope:'generic ballistic and contact policy only'}))
