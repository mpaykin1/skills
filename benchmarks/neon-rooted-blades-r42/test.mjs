import assert from 'node:assert/strict';import {planBlade,indices} from './rooted-blade-ribbon.mjs';
let n=0,minArea=Infinity;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
for(let k=0;k<256;k++)for(let j=0;j<4;j++){
 const a=k*.123,c={ends:[[Math.cos(a),.006,Math.sin(a)], [Math.cos(a)+.3*Math.cos(a+.7),.006,Math.sin(a)+.3*Math.sin(a+.7)]],height:.22+.45*(.5+.5*Math.sin(k)),upper:[.08*Math.sin(a),0,-.08*Math.cos(a)],phase:a,angle:a*1.3,color:.88};
 let ground=0,rays=0;const q=planBlade(c,j,()=>{ground++;return 0},()=>{rays++;return false});assert(q&&ground===2&&rays===9);assert.equal(q.pos.length,21);assert.equal(q.uv.length,14);assert.equal(q.wind.length,7);assert.deepEqual(q.wind.slice(0,2),[0,0]);assert(q.rootSpan[0]>=0&&q.rootSpan[1]<=1);assert.equal(q.pos[1],.006);assert.equal(q.pos[4],.006);let base=null;
 for(let x=0;x<indices.length;x+=3){const p=indices.slice(x,x+3).map(i=>q.pos.slice(i*3,i*3+3)),v=p[1].map((x,i)=>x-p[0][i]),w=p[2].map((x,i)=>x-p[0][i]),z=cross(v,w);minArea=Math.min(minArea,Math.hypot(...z));assert(Math.hypot(...z)>1e-7);if(base)assert(z.reduce((s,x,i)=>s+x*base[i],0)>0);else base=z;n++}
 assert.deepEqual(q,planBlade(c,j,()=>0,()=>false));assert.equal(planBlade(c,j,()=>null,()=>false),null);assert.equal(planBlade(c,j,()=>0,()=>true),null);
}
let rejects=0;for(const args of [[null,0,()=>0,()=>false],[{ends:[[0,0,0],[0,0,0]],upper:[0,0,0],height:1,phase:0,angle:0,color:1},0,()=>0,()=>false]]){assert.throws(()=>planBlade(...args));rejects++}
console.log(JSON.stringify({plans:1024,triangles:n,minArea,deterministic:1024,missingGroundReject:1024,blockedReject:1024,invalidRejects:rejects}));
