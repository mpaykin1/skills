import assert from'node:assert/strict';import{groundedExtraCards}from'./grounded-cards.mjs';
function rnd(s){return {range(a,b){s=(Math.imul(s,1664525)+1013904223)>>>0;return a+(b-a)*s/4294967296}}}
const src={root:[0,2,0],width:.65,height:.48,angle:.8,phase:.4,color:1},terrain=([x,y,z])=>2+.02*x-.04*z;
let roots=0,cards=0;
for(let i=1;i<=100;i++){
 const q=groundedExtraCards(src,{random:rnd(i),height:terrain,trace:()=>null});assert.equal(q.cards.length,2);assert.deepEqual(q,groundedExtraCards(src,{random:rnd(i),height:terrain,trace:()=>null}));cards+=2;
 for(const c of q.cards){assert(Math.hypot(c.upper[0],c.upper[2])>.07);assert(Math.abs(c.offset)>.05);for(const p of c.ends){assert(Math.abs(p[1]-terrain(p)-.006)<1e-10);roots++}}
}
let negatives=0;for(const f of [()=>groundedExtraCards(src,{random:rnd(1),height:()=>null,trace:()=>null}),()=>groundedExtraCards(src,{random:rnd(1),height:terrain,trace:()=>({distance:.1})}),()=>groundedExtraCards(src,{random:rnd(1),height:terrain,trace:()=>({distance:NaN})})]){assert.equal(f().cards.length,0);negatives++}
assert.throws(()=>groundedExtraCards({...src,width:-1},{random:rnd(1),height:terrain,trace:()=>null}));negatives++;
console.log(JSON.stringify({cards,roots,negatives,deterministic:true,tiltedOffset:true}));
