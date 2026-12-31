import assert from 'node:assert/strict';import {createInspectUniform} from './inspect-uniform.mjs';
const a={userData:{}},b={userData:{}},A=createInspectUniform(a),B=createInspectUniform(b);let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++}
assert.notEqual(A.uniform,B.uniform);checks++;
const sh=()=>({uniforms:{unrelated:{value:15}}});
let prior=null;
for(const phase of [0,1,0,1,1,0]){A.set(phase);const x=A.bind(sh()),y=A.bind(sh());eq(x.uniforms.uInspect.value,phase);eq(y.uniforms.uInspect.value,phase);eq(x.uniforms.unrelated.value,15);assert(x.uniforms.uInspect===y.uniforms.uInspect&&x.uniforms.uInspect===a.userData.inspectUniform);checks++;eq(B.uniform.value,0);if(prior)eq(prior.uniforms.uInspect.value,phase);prior=x;}
assert.throws(()=>createInspectUniform(a));assert.throws(()=>A.bind({}));checks+=2;
console.log(JSON.stringify({status:'PASS_GENERIC_CPU',checks,scope:'synthetic material and shader binding lifecycle, native owner evidence separate'}));
