// Independent CPU replay against actual authorized mesh and MIT upstream runtime.
// Requires the existing bridge test environment, pinned upstream, and exact owner source.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
const bridgeURL=['../source/owner-bridge.mjs','../public/owner-bridge.mjs','../ninth-vigil-meta-bridge-r1/owner-bridge.mjs'].map(p=>new URL(p,import.meta.url)).find(p=>fs.existsSync(p));
if(!bridgeURL)throw Error('Previous verified bridge source missing');
const {inspectLocalGLB,authoredDungeonSurface}=await import(bridgeURL);
import {PhysWorld,makeContact} from '../upstream/src/combat/physics/World.js';
import {NavGrid} from '../upstream/src/game/ai/NavGrid.js';
const sha=v=>createHash('sha256').update(v).digest('hex');
const raw=fs.readFileSync(process.argv[2]);
const sourceSHA256=sha(raw);
assert.equal(sourceSHA256,'57b08c996f95185c805442abb8c5efab408db61f54d2043edbbfd343611f9ee3');
const {json,bin}=inspectLocalGLB(raw);
const p=json.meshes[0].primitives[0];
assert.equal(p.attributes.POSITION,0);assert.equal(p.indices,3);
const tr=json.nodes[0].translation;
function readAccessor(n,Type,components,ctype){
 const a=json.accessors[n],v=json.bufferViews[a.bufferView];
 assert.equal(a.componentType,ctype);assert(!a.sparse&&(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*components)&&!v.extensions);
 return new Type(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*components);
}
const pos=readAccessor(0,Float32Array,3,5126),idx=readAccessor(3,Uint16Array,1,5123);
assert.equal(pos.length/3,14508);assert.equal(idx.length/3,25358);
const W=30,H=140,cell=.21,originX=-3.15,originZ=-14.7,S=4,R=.4788605;
const vertex=i=>[0,1,2].map(k=>(pos[3*i+k]+tr[k]+[.46,-.27,0][k])*70);
const tri=[],bins=Array.from({length:W*H},()=>[]);
for(let k=0;k<idx.length;k+=3){
 const a=vertex(idx[k]),b=vertex(idx[k+1]),c=vertex(idx[k+2]);
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
 const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 if(Math.abs(cross[1])<1e-14)continue;
 const ny=cross[1]/Math.hypot(...cross),t={a,u,v,ny,den:u[0]*v[2]-u[2]*v[0]};
 const tx=tri.push(t)-1;
 const i0=Math.max(0,Math.floor((Math.min(a[0],b[0],c[0])-originX)/cell)),i1=Math.min(W-1,Math.floor((Math.max(a[0],b[0],c[0])-originX)/cell));
 const j0=Math.max(0,Math.floor((Math.min(a[2],b[2],c[2])-originZ)/cell)),j1=Math.min(H-1,Math.floor((Math.max(a[2],b[2],c[2])-originZ)/cell));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)bins[j*W+i].push(tx);
}
function ray(x,z){
 const i=Math.floor((x-originX)/cell),j=Math.floor((z-originZ)/cell);
 let y=-Infinity,n=0;
 if(i<0||i>=W||j<0||j>=H)return {y,n};
 for(const id of bins[j*W+i]){
  const {a,u,v,ny,den}=tri[id],dx=x-a[0],dz=z-a[2],b=(dx*v[2]-dz*v[0])/den,c=(u[0]*dz-u[2]*dx)/den;
  if(b < -1e-8 || c < -1e-8 || b+c>1+1e-8)continue;
  const yy=a[1]+b*u[1]+c*v[1];if(yy>y){y=yy;n=ny}
 }
 return {y,n};
}
const walk=new Uint8Array(W*H),heights=new Float32Array(W*H),clearance=new Float32Array(W*H);
const open=[],closed=[];let hits=0,rejectMissing=0,rejectNormal=0,rejectRange=0,maxRange=0;
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const q=j*W+i,s=[];
 for(let dy=0;dy<S;dy++)for(let dx=0;dx<S;dx++)s.push(ray(originX+(i+(dx+.5)/S)*cell,originZ+(j+(dy+.5)/S)*cell));
 hits+=s.filter(v=>Number.isFinite(v.y)).length;
 if(s.some(v=>!Number.isFinite(v.y)||v.y<=-1.26))rejectMissing++;
 else if(s.some(v=>v.n<.75))rejectNormal++;
 else {const a=Math.min(...s.map(v=>v.y)),b=Math.max(...s.map(v=>v.y));if(b-a>.175)rejectRange++;
 else{walk[q]=1;heights[q]=s.reduce((n,v)=>n+v.y,0)/16;maxRange=Math.max(maxRange,b-a);}}
 (walk[q]?open:closed).push(q);
}
function center(q){return [originX+(q%W+.5)*cell,originZ+(Math.floor(q/W)+.5)*cell]}
for(const q of closed){const [x,z]=center(q);let nearest=-1,d=Infinity;for(const u of open){const [a,b]=center(u),dd=(x-a)**2+(z-b)**2;if(dd<d){d=dd;nearest=u}}heights[q]=heights[nearest]}
for(const q of open){const [x,z]=center(q);let d=Math.min(x-originX,originX+W*cell-x,z-originZ,originZ+H*cell-z);for(const u of closed){const[a,b]=center(u);d=Math.min(d,Math.hypot(Math.max(0,Math.abs(x-a)-cell/2),Math.max(0,Math.abs(z-b)-cell/2)))}clearance[q]=d}
const start={x:-1.785,z:1.785},goal={x:-1.785,z:7.455};for(const o of [start,goal]){let q=Math.floor((o.z-originZ)/cell)*W+Math.floor((o.x-originX)/cell);assert.equal(walk[q],1);assert(clearance[q]>R+.1);o.y=heights[q]}
const manifest={W,H,cell,originX,originZ,walk,heights,clearance,spawns:{player:[start],enemy:[goal]},sourceSHA256};
const dungeon=authoredDungeonSurface(manifest),mods=new Map([['dungeon',dungeon],['terrain',dungeon]]),engine={get:k=>mods.get(k),clock:{frame:0,elapsed:0},scene:new THREE.Scene()};
const pw=new PhysWorld(engine);pw.rebuild();assert.equal(pw.stats.source,'navMask');mods.set('physics',{world:pw});
const nav=new NavGrid(engine,{cell,span:29.4});nav.rebuild(0,0);nav.nodeBudget=1e4;
const path=[],status=nav.findPath(start.x,start.z,goal.x,goal.z,R,path);assert.equal(status,'direct');assert.equal(path.length,4);
let capsuleHits=0,probeHits=0,steps=0,centerError=0,prev=null,stepMax=0;
const dist=Math.hypot(goal.x-start.x,goal.z-start.z),N=Math.ceil(dist/.03);
for(let n=0;n<=N;n++){const t=n/N,x=start.x+(goal.x-start.x)*t,z=start.z+(goal.z-start.z)*t,y=dungeon.floorHeightAt(x,z),c=ray(x,z);
 if(pw.solveCapsule(x,y+R,z,x,y+1.05,z,R,makeContact()))capsuleHits++;
 centerError=Math.max(centerError,Math.abs(c.y-y));
 if(prev!==null)stepMax=Math.max(stepMax,Math.abs(prev-y));prev=y;
 for(let i=0;i<16;i++){const a=i/16*2*Math.PI,h=ray(x+R*Math.cos(a),z+R*Math.sin(a));if(h.n>=.60&&Math.abs(h.y-y)<=.26)probeHits++;}
 steps++;
}
assert.equal(capsuleHits,0);assert.equal(probeHits,steps*16);
let blockedContacts=0,blockedSamples=0;
for(const q of closed){const[x,z]=center(q),y=heights[q];if(q%W===0||q%W===W-1||Math.floor(q/W)===0||Math.floor(q/W)===H-1)continue;blockedSamples++;if(pw.solveSphere(x,y+.8,z,.08,makeContact()))blockedContacts++;}
assert.equal(blockedSamples,blockedContacts);
assert.equal(sha(fs.readFileSync(process.argv[2])),sourceSHA256);
const hashArray=a=>sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const result={scope:'Independent CPU source-derived single-level side-deck route; not full bridge or render/combat',sourceSHA256,triangles:idx.length/3,vertices:pos.length/3,transform:{scale:70,offset:[.46,-.27,0],nodeTranslation:tr},grid:{W,H,cell,S,rayCount:W*H*S*S,hits,supported:open.length,rejectMissing,rejectNormal,rejectRange,maxRange,maskSHA:hashArray(walk),heightSHA:hashArray(heights)},nav:{actualWalk:nav.walk.filter(x=>x===1).length,boxes:pw.stats.boxes,start,goal,status,path,dist,steps,capsuleHits,probeHits,centerError,stepMax,blockedSamples,blockedContacts},artUnchanged:true};
console.log(JSON.stringify(result,null,2));
