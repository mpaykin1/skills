import assert from 'node:assert/strict';
import {bakeExactNormalOnly} from './normal-only-bake.mjs';
// Independent synthetic physical fields, periodic sampled finite-difference reference.
for(const size of [8,9,31,65,127]){
 const L=1.42,seed=79,role='fixture';
 const wrapped=(role,x,y,s,e)=>({h:.003*Math.sin(x*2*Math.PI/e)+.005*Math.cos(y*4*Math.PI/e)+.001*Math.sin((x+y)*6*Math.PI/e)});
 let h=new Float32Array(size*size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++)h[j*size+i]=wrapped(role,(i/(size-1)-.5)*L,(j/(size-1)-.5)*L,seed,L).h;
 const result=bakeExactNormalOnly(wrapped,role,seed,size,L),period=size-1,step=L/period;
 const s=(i,j)=>{i=(i+period)%period;j=(j+period)%period;return h[j*size+i]};
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(s(i+1,j)-s(i-1,j))/(2*step),y=(s(i,j+1)-s(i,j-1))/(2*step),z=1/Math.hypot(x,y,1),k=(j*size+i)*4;
  assert.deepEqual([...result.normal.slice(k,k+4)],[Math.round((-.5*x*z+.5)*255),Math.round((-.5*y*z+.5)*255),Math.round((.5*z+.5)*255),255]);
 }
 assert.equal(result.normalBytes,size*size*4);assert.equal(result.heightBytes,size*size*4);
}
assert.throws(()=>bakeExactNormalOnly(null,'x',0,768,1));assert.throws(()=>bakeExactNormalOnly(()=>({h:0}),'x',0,2,1));assert.throws(()=>bakeExactNormalOnly(()=>({h:0}),'x',0,768,0));console.log('five exact generic field fixtures / three malformed cases');
