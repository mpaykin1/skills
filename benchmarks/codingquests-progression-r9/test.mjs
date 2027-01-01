import {createProgression} from './progression.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';
const cost=Array.from({length:11},(_,i)=>Math.trunc(100*1.5**i)),prices=[1,2,3],caps=[12,10,8],points=3;
let checks=0;const ok=(x)=>{assert(x);checks++};const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const rows=[];
let r=111;
function next(){r=(r*48271)%2147483647;return r}
for(let round=0;round<8;round++){
 const p=createProgression(cost,points,prices,caps);
 for(let j=0;j<500;j++){
  const b=p.snapshot(),q=next(),kind=q%7<4?0:1,amount=next()%120+1,stat=next()%5-1;
  const args=[q%9===0?b[1]+1:b[1],kind,q%11===0?-amount:amount,stat];
  const accepted=p.apply(...args),s=p.snapshot();if(!accepted)eq(s,b);else{eq(s[1],b[1]+1);ok(s[2]>=b[2]);ok(s[4]+s[5].reduce((v,a,i)=>v+a*prices[i],0)===(s[2]-1)*points);ok(s[2]===12?s[3]===0:s[3]<cost[s[2]-1]);ok(s[5].every((v,i)=>v>=0&&v<=caps[i]));}
  rows.push([round,j,accepted,s]);
  const m=p.snapshot();m[5][0]=999;eq(s,p.snapshot());
 }
}
const p=createProgression(cost,points,prices,caps);ok(p.apply(0,0,250));eq(p.snapshot(),[1,1,3,0,6,[0,0,0]]);ok(p.apply(1,1,2,0));eq(p.snapshot(),[1,2,3,0,4,[2,0,0]]);
for(const a of [[1,1,2,0],[2,1,-2,0],[2,1,5,0],[2,0,-1,-1],[2,0,NaN,-1],[2,1,1,4]]){const b=p.snapshot();ok(!p.apply(...a));eq(b,p.snapshot());}
const snapshot=p.snapshot(),rest=createProgression(cost,points,prices,caps);ok(rest.restoreInitial(snapshot));eq(rest.snapshot(),snapshot);ok(!rest.restoreInitial(snapshot));ok(!p.restoreInitial(snapshot));ok(p.apply(2,0,2147483647));eq(p.snapshot(),[1,3,12,0,31,[2,0,0]]);ok(!p.apply(3,0,1));
for(const bad of [[2,1,3,0,4,[2,0,0]],[1,1,999,0,0,[0,0,0]],[1,1,3,-7,4,[2,0,0]],[1,1,3,0,5,[2,0,0]],[1,1,3,225,4,[2,0,0]],[1,1,3,0,4,[2,0,999]],null,['x']]){const t=createProgression(cost,points,prices,caps);ok(!t.restoreInitial(bad));eq(t.snapshot(),[1,0,1,0,0,[0,0,0]]);}
fs.writeFileSync('js-decisions.json',JSON.stringify(rows));console.log(JSON.stringify({checks,cost,rows:rows.length,accepted:rows.filter(x=>x[2]).length}));
