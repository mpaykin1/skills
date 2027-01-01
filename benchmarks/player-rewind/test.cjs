const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
let src=fs.readFileSync(__dirname+'/player-rewind.js','utf8');let checks=0;
function fixture(){let C=vm.createContext({});vm.runInContext(`
let n={x:0,y:2,z:0},je=true,fe=true,Te="unchanged",r43Held=false,r44Rate=0,p=false,Z=false,blocked=false,partial=false,missing=false,gate=false,world=7;
const r45Btn={hidden:true,textContent:"",style:{},setAttribute(){}};function a(x,z){return gate&&x>.01}function me(x,z){return missing?null:{y:2,contact:"original-source"}}function v(){return blocked&&!partial}
function Sr(dx,dz){n.x+=partial?dx/2:dx;n.z+=dz;n.y=2;je=false;fe=false;Te="changed";return partial?0:1}
`+src+`
globalThis.api={record(dx,dz=0){const b={...n};n.x+=dx;n.z+=dz;r45Record(b)},step:r45Step,toggle:r45Toggle,info:r45State,position:()=>({...n}),state:()=>({je,fe,Te,world}),obstruction(v){blocked=v==="blocked";partial=v==="partial";missing=v==="missing";gate=v==="gate"},hold(v){r43Held=v}}`,C);return C.api;}
for(let run=0;run<40;run++){
 const x=fixture(),count=4+run*3;let poses=[];
 for(let i=0;i<count;i++){poses.push(x.position());x.record((i%2?1:-1)*.025,.004);checks++}
 assert.equal(x.info().remaining,Math.min(count,90));assert.equal(x.info().bytes,2160);x.toggle();
 for(let i=0;i<Math.min(count,90);i++){assert.ok(x.step());assert.deepEqual(x.position(),poses[count-i-1]);assert.equal(x.state().je,true);assert.equal(x.state().fe,true);assert.equal(x.state().Te,"unchanged");checks+=5}
 assert.equal(x.info().remaining,0);assert.equal(x.info().active,false);assert.equal(x.state().world,7);
}
for(const fail of ['blocked','partial','missing','gate']){
 const x=fixture();x.record(.025);x.toggle();let b=x.position();x.obstruction(fail);assert.ok(x.step());assert.deepEqual(x.position(),b);assert.equal(x.info().active,false);assert.equal(x.info().remaining,0);assert.equal(x.state().je,true);assert.equal(x.state().fe,true);checks+=6;
}
const x=fixture();x.record(.03);x.toggle();x.hold(true);assert.ok(x.step());assert.equal(x.info().active,false);assert.equal(x.info().remaining,0);checks+=3;
const y=fixture();y.record(.1);assert.equal(y.info().remaining,0);checks++;
console.log(JSON.stringify({checks,blockedPartialMissingGatePreservePose:true,retainedGoalAndWorld:true,capacity:90,bytes:2160,oversizedRejected:true}));
