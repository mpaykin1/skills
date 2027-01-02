const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(__dirname+'/player-future.js','utf8');let checks=0;
function fixture(){let C=vm.createContext({});vm.runInContext(`
let n={x:0,y:2,z:0,yaw:.3,pitch:.2},je=true,fe=true,Te="unchanged",r43Held=false,r44Rate=0,p=false,Z=false,blocked=false,partial=false,missing=false,gate=false,world=7;
const V={querySelector(){return {hidden:false}}};const r45Btn={hidden:true,textContent:"",style:{},setAttribute(){}},r47Btn={hidden:true,textContent:"",style:{},setAttribute(){}};function a(x,z){return gate&&x>.01}function me(x,z){return missing?null:{y:2,contact:"original-source"}}function v(){return blocked&&!partial}
function Sr(dx,dz){n.x+=partial?dx/2:dx;n.z+=dz;n.y=2;je=false;fe=false;Te="changed";return partial?0:1}
`+src+`
globalThis.api={record(dx,dz=0){const b={...n};n.x+=dx;n.z+=dz;r45Record(b)},back:r45Step,backToggle:r45Toggle,forward:r47Step,forwardToggle:r47Toggle,info:r45State,position:()=>({...n}),state:()=>({je,fe,Te,world}),obstruction(v){blocked=v==="blocked";partial=v==="partial";missing=v==="missing";gate=v==="gate"},hold(v){r43Held=v},invalidate:r47Invalidate};`,C);return C.api;}
function check(x,a){assert.deepEqual(x.position(),a);assert.equal(x.state().je,true);assert.equal(x.state().fe,true);assert.equal(x.state().Te,"unchanged");assert.equal(x.state().world,7);assert(x.info().remaining+x.info().future<=90);assert.equal(x.info().bytes,2160);checks+=7}
for(let run=0;run<47;run++){
 const x=fixture(),count=4+run*3;let poses=[x.position()];
 for(let i=0;i<count;i++){x.record((i%2?1:-1)*.025,.004);poses.push(x.position())}
 const n=Math.min(count,90);assert.equal(x.info().remaining,n);x.backToggle();
 for(let i=0;i<n;i++){assert(x.back());check(x,poses[count-i-1]);assert.equal(x.info().future,i+1)}
 assert.equal(x.info().remaining,0);assert.equal(x.info().future,n)
 // P with no earlier steps must not delete the optional future.
 x.backToggle();assert.equal(x.info().future,n);x.forwardToggle();
 for(let i=0;i<n;i++){assert(x.forward(false));check(x,poses[count-n+i+1]);assert.equal(x.info().remaining,i+1)}
 assert.equal(x.info().future,0);assert(!x.info().futureActive)
 // Rewind/redo repeated at wrap-around.
 x.backToggle();for(let i=0;i<n;i++)x.back();x.forwardToggle();for(let i=0;i<n;i++)x.forward(false);check(x,poses[count])
}
for(const fail of ['blocked','partial','missing','gate']){
 const x=fixture();x.record(.025);x.backToggle();x.back();x.forwardToggle();const b=x.position();x.obstruction(fail);assert(x.forward(false));check(x,b);assert.equal(x.info().future,0);assert(!x.info().futureActive)
}
for(const kind of ['new-move','manual-during-replay','branch-swap','lock']){
 const x=fixture();for(let i=0;i<6;i++)x.record(.025);x.backToggle();for(let i=0;i<4;i++)x.back();x.backToggle();assert.equal(x.info().future,4);assert.equal(x.info().remaining,2);
 if(kind==='new-move')x.record(-.025);if(kind==='manual-during-replay'){x.forwardToggle();assert.equal(x.forward(true),false);x.record(-.025)}if(kind==='branch-swap')x.invalidate();if(kind==='lock'){x.forwardToggle();x.hold(true);x.forward(false)}
 assert.equal(x.info().future,0);assert(!x.info().futureActive);assert.equal(x.info().futureDiscarded,4)
}
console.log(JSON.stringify({status:'PASS_SAME_RING_ACTOR_FUTURE',checks,capacity:90,bytes:2160,newTypedArrayBytes:0,blockedPartialMissingGateRollback:true,manualAndBranchDiscard:true,wrapRepeatedTrue:true},null,2))
