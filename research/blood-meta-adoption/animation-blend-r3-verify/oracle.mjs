// Independent JS parser/validator for actual observed fixed-point R3 timeline.
// No mixer implementation, no source poses reconstructed.
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
const W=1e9,DURATION=616666675,STRIDE=1044,MAGIC=861030722;const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
export function header(b){if(b.length<16||b.readUInt32LE(0)!==MAGIC||b.readUInt32LE(8)!==STRIDE||b.readUInt32LE(12)!==0)return 0;const n=b.readUInt32LE(4);return n>0&&n<=10000&&b.length===16+n*STRIDE?n:0}
export function parse(b){
 const n=header(b);if(!n)throw Error('malformed trace header/length');const out=[];
 for(let row=0;row<n;row++){let o=16+row*STRIDE;const take=()=>{let x=b.readUInt32LE(o);o+=4;return x};const seq=take(),op=take(),request=take(),direction=take(),verdict=take(),dt=take();
  const snap=()=>{let head=Array.from({length:5},take),pose=Array.from({length:8},take),slots=Array.from({length:8},()=>Array.from({length:9},take));return {head,pose,slots}};
  out.push({seq,op,request,direction,verdict,dt,before:snap(),after:snap(),advance:snap()});
 }return out
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),live=s=>s.slots.slice(0,s.head[4]),target=s=>live(s).find(q=>q[0]===s.head[1]),running=q=>!!(q[7]&2),paused=q=>!!(q[7]&1);
const validID=x=>x===1||x===2;
export function frame(s){
 const [id,serial,elapsed,fade,n]=s.head;if(!validID(id)||!serial||n<1||n>8||fade>2e9||elapsed>fade||(!fade&&elapsed!==0))return 1;
 const rows=live(s);for(const x of rows)if(!x[0]||!validID(x[1])||!validID(x[2])||x[3]>W||x[4]>W||x[5]>x[6]||x[6]!==DURATION||x[7]>7||!(x[7]&4)||paused(x)&&running(x)||x[8]!==78)return 1;
 if(s.slots.slice(n).some(q=>q.some(x=>x!==0)))return 1;
 if(new Set(rows.map(x=>x[0])).size!==n||!rows.some(x=>x[0]===serial&&x[1]===id))return 2;
 if(rows.some(x=>x[3]!==x[4])||Math.abs(rows.reduce((a,x)=>a+x[3],0)-W)>4)return 3;
 if(!fade&&(n!==1||rows[0][3]!==W))return 3;return 0
}
function needsBirth(e){
 const b=e.before,t=target(b);if(e.op===2)return true;if(e.op===3)return false;
 if(b.head[0]===e.request)return !(t[2]!==e.direction||running(t));
 return !live(b).some(x=>x[1]===e.request&&x[3]>0&&(running(x)||x[2]!==e.direction))
}
export function event(e){
 const b=e.before,a=e.after,c=e.advance;
 if(![1,2,3].includes(e.op)||!validID(e.request)||!validID(e.direction)||e.verdict>2||e.dt<1||e.dt>1e9)return 1;
 for(const s of [b,a,c]){const v=frame(s);if(v)return v}
 if(!same(b.pose,a.pose))return 4;
 const bt=target(b),at=target(a);
 if(e.verdict!==1){
  if(!same(b,a))return 5;
  if(e.verdict===2){if(e.op===3||b.head[4]!==8||!needsBirth(e))return 13}
  else if(e.op!==1||b.head[0]!==e.request||bt[2]!==e.direction||!running(bt))return 6
 }else{
  if(a.head[0]!==e.request||at[2]!==e.direction)return 6;
  const newSlots=live(a).filter(x=>!live(b).some(y=>y[0]===x[0]));
  const birth=needsBirth(e);
  if(newSlots.length!==Number(birth))return 8;
  if(birth){const x=newSlots[0];if(x[0]!==a.head[1]||x[0]<=Math.max(...live(b).map(y=>y[0]))||x[3]!==0||x[4]!==0||x[5]!== (x[2]===1?0:x[6])||!running(x)||paused(x))return 8}
  if((e.op===3||b.head[0]===e.request&&bt[2]!==e.direction&&e.op===1)&&!birth){
   if(a.head[1]!==b.head[1]||a.head[2]!==b.head[2]||a.head[3]!==b.head[3])return 6;
  }else if(a.head[2]!==0||a.head[3]!==150000000)return 6;
  for(const x of live(b)){
   const y=live(a).find(z=>z[0]===x[0]);if(!y){if(x[3]!==0)return 7;continue}
   for(const k of [1,3,4,5,6,8])if(x[k]!==y[k])return 7;
   if(x[0]!==a.head[1]&&(x[2]!==y[2]||x[7]!==y[7]))return 7;
   if(x[0]===a.head[1]&&x[2]===y[2]&&x[7]!==y[7])return 7;
  }
 }
 if(c.head[0]!==a.head[0]||c.head[1]!==a.head[1])return 10;
 for(const x of live(c)){const y=live(a).find(z=>z[0]===x[0]);if(!y||[1,2,6,8].some(k=>x[k]!==y[k]))return 10}
 const remain=a.head[3]-a.head[2],complete=!!a.head[3]&&e.dt>=remain-2;
 if(!a.head[3]||complete){
  if(c.head[3]!==0||c.head[4]!==1)return 11
 }else{
  if(c.head[3]!==a.head[3]||Math.abs(c.head[2]-(a.head[2]+e.dt))>2||c.head[4]!==a.head[4])return 11;
  let left=remain-e.dt,tol=4+Math.ceil(2*W/remain);
  for(const x of live(a).filter(x=>x[0]!==a.head[1])){const y=live(c).find(z=>z[0]===x[0]);if(!y)return 10;const want=Number(BigInt(x[3])*BigInt(left)/BigInt(remain));if(Math.abs(y[3]-want)>tol)return 11}
 }
 for(const x of live(c)){
  const y=live(a).find(z=>z[0]===x[0]);let exp=y[5];
  if(!paused(y)&&running(y)){exp+=y[2]===1?e.dt:-e.dt;if(y[1]===2)exp=Math.min(y[6],Math.max(0,exp));else {exp=((exp%y[6])+y[6])%y[6]}}
  let err=Math.abs(x[5]-exp);if(y[1]===1)err=Math.min(err,Math.abs(err-y[6]));if(err>3)return 12;
 }
 return 0
}
export function transition(a,b){return a.seq+1===b.seq&&same(a.advance,b.before)?0:9}
export function actual(rows){let high=Math.max(...live(rows[0].before).map(x=>x[0]));for(let i=0;i<rows.length;i++){const e=rows[i],v=event(e);if(v)return {code:v,index:i};if(e.seq!==i||i&&transition(rows[i-1],e))return {code:9,index:i};for(const x of live(e.after)){if(!live(e.before).some(y=>y[0]===x[0])){if(x[0]!==high+1)return {code:8,index:i};high=x[0]}}}return {code:0,index:rows.length,highestSerial:high}}
export function mutant(e,k){let m=structuredClone(e);switch(k){case 0:m.after.pose[0]^=1;break;case 1:{let q=m.after.slots.find(q=>q[0]===m.after.head[1]);if(q[3]===W){q[3]-=100;q[4]-=100}else{q[3]+=100;q[4]+=100}break;}case 2:m.after.slots[0][7]&=3;break;case 3:m.after.head[1]=0x7fffffff;break;}return m}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
 const b=fs.readFileSync('actual-private.bir'),rows=parse(b),v=actual(rows);if(v.code){console.log(v,JSON.stringify(rows[v.index],null,1).slice(0,6000));process.exit(1)}
 let mutations=0;for(const e of rows)for(let k=0;k<4;k++){assert.equal(event(mutant(e,k)),[4,3,1,2][k]);mutations++}
 const m=JSON.parse(fs.readFileSync('actual-private-meta.json')),snap=structuredClone(rows[0]);snap.after.pose=m.witnesses.oldR2AfterPoseHashWords;assert.equal(event(snap),4);
 let re=structuredClone(rows[m.witnesses.retrigger]);const prev=target(re.before);re.after=structuredClone(re.before);re.after.pose=re.before.pose;assert(event(re)!==0);
 let rej=structuredClone(rows[m.witnesses.rejection]);rej.after.slots[0][5]=(rej.after.slots[0][5]+1)%DURATION;assert.equal(event(rej),5);
 let time=structuredClone(rows[0]);time.after.slots.find(x=>x[0]===time.after.head[1])[5]=0;assert.equal(event(time),7);
 const sameID=structuredClone(rows.find(r=>r.op===2&&r.verdict===1&&r.request===r.before.head[0]&&r.direction===target(r.before)[2]));sameID.after=sameID.before;assert.equal(event(sameID),8);
 const ramp=structuredClone(rows[0]),j=ramp.advance.slots.findIndex(x=>x[0]===ramp.advance.head[1]),k=j===0?1:0;ramp.advance.slots[k][3]+=100;ramp.advance.slots[k][4]+=100;ramp.advance.slots[j][3]-=100;ramp.advance.slots[j][4]-=100;assert.equal(event(ramp),11);
 const dup=structuredClone(rows[0]);dup.after.slots[1][0]=dup.after.slots[0][0];assert.equal(event(dup),2);
 const ghost=structuredClone(rows[0]);ghost.advance.slots[k][0]+=100000;assert.equal(event(ghost),10);
 assert.equal(transition(rows[1],rows[0]),9);assert.equal(header(b.subarray(0,b.length-1)),0);const wrong=Buffer.from(b);wrong[0]=0;assert.equal(header(wrong),0);
 const times=[];for(let i=0;i<5;i++){const t=performance.now();let sum=0;for(let j=0;j<3;j++)sum+=actual(rows).code;assert(!sum);times.push(performance.now()-t)}
 console.log(JSON.stringify({traceSHA:sha(b),events:rows.length,actual:v,allGenericMutants:mutations,actualOldR2PoseNegative:4,retriggerReuseWrongTarget:event(re),sameIdRetriggerNoBirth:8,rampDriftSameWeightSum:11,duplicateOwnership:2,advanceGhostSlot:10,capacityMutation:5,localTimeReset:7,reorder:9,malformedLength:0,JSThreeValidationRoundsMs:times,scope:'JS oracle parsed actual private scalar observations; no mixer rendering or throughput winner claim'},null,2))
}
