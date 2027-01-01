import assert from 'node:assert/strict';import {createEchoGateLease} from './echo-gate-lease.mjs'
let checks=0;for(let n=0;n<300;n++){
 let rate=1,inside=false,clear=true,eligible=true,frozen=false,writes=0;
 const h=createEchoGateLease({occupies:p=>Math.abs(p[0])<.3&&Math.abs(p[1])<.1,eligible:()=>eligible,clear:()=>clear,inside:()=>inside,frozen:()=>frozen,getRate:()=>rate,setRate:v=>{rate=v;writes++}});
 const put=(x=0,y=0,id=1)=>h.sample({eye:[x,y,0]},id);
 put();assert.equal(rate,1);assert.equal(writes,0);h.toggle();put(2);put(0,1);assert.equal(rate,1);clear=false;put();assert.equal(rate,1);clear=true;frozen=true;put();assert.equal(rate,1);frozen=false;put();assert(h.state().held&&!h.canSwap());assert.equal(rate,0);assert.equal(writes,1);
 inside=true;h.sample(null,1);assert(h.state().pending);h.tick();assert.equal(rate,0);inside=false;h.tick();assert.equal(rate,1);assert(h.canSwap());
 put(0,0,2);assert.equal(rate,0);h.manualAccepted();rate=1;put(0,0,2);assert.equal(rate,1);put(0,0,3);assert.equal(rate,0);h.toggle();assert.equal(rate,1);assert(!h.state().held);assert.equal(h.state().activations,3);checks+=18
}
console.log(JSON.stringify({checks,scope:'independent generic synthetic guard test; not source geometry or native game'}));
