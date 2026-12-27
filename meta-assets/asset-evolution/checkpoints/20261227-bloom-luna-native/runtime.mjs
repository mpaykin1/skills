import * as T from 'three';
import {MeshoptDecoder} from 'meshoptimizer';
import {decompress} from 'fzstd';
import {MODELS,hoverAngles,neutralFlightFrames,sourceHoverEuler} from './motion.mjs';
const data=window.LUNA_DATA;
const b64=s=>{const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b};
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x17242b);
scene.add(new T.HemisphereLight(0xd7f4ff,0x473128,2.45));
let a=new T.DirectionalLight(0xffe2b5,3);a.position.set(4,7,3);scene.add(a);let b=new T.DirectionalLight(0x9edcfa,2.2);b.position.set(-4,3,-4);scene.add(b);
const root=new T.Group();scene.add(root);const groups=new Map();
const camera=new T.PerspectiveCamera(40,1,.01,100);
let theta=0.5,phi=.7,zoom=4.4,center=new T.Vector3(0,-.1,0);const points=new Map();let pinch=0;
const state=window.testState={ready:false,frames:0,errors:[],vertices:0,triangles:0,parts:0,sourceMode:data.mode};
let paused=location.hash==='#qa',mode='hover',t=0;
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()}
addEventListener('resize',()=>{resize();if(state.ready)draw()});resize();
function draw(){camera.position.copy(center).add(new T.Vector3(Math.cos(theta)*Math.cos(phi),Math.sin(phi),Math.sin(theta)*Math.cos(phi)).multiplyScalar(zoom*Math.max(1,.8/camera.aspect)));camera.lookAt(center);renderer.render(scene,camera);state.frames++}
function pose(which,time,bodyHover=false){mode=which;t=time;let angles;if(which==='hover'){angles=hoverAngles(time)}else{const i=Math.max(0,Math.min(flight.length-1,Math.floor(time*120)));angles=flight[i].angles;}
 // Original authored local wings. Isolated world translation and bearing are not transported.
 root.rotation.set(0,0,0);
 if(bodyHover&&which==='hover'){const p=sourceHoverEuler(time),r=Math.PI/180;root.rotation.set(p[0]*r,p[1]*r,p[2]*r,'YXZ')}
 for(let i=0;i<MODELS.length;i++)groups.get(MODELS[i]).rotation.z=angles[i];return angles;
}
const flight=neutralFlightFrames();
const pointer=renderer.domElement;
pointer.addEventListener('pointerdown',e=>{pointer.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size>1){const[a,b]=points.values();pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
pointer.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;const old=points.get(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2){const[a,b]=points.values();const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoom=Math.max(.6,Math.min(9,zoom*pinch/d));pinch=d;}else{theta+=(e.clientX-old[0])*.009;phi=Math.max(-1.4,Math.min(1.4,phi+(e.clientY-old[1])*.006));}if(paused&&state.ready)draw()});
const end=e=>{points.delete(e.pointerId);pinch=0};pointer.addEventListener('pointerup',end);pointer.addEventListener('pointercancel',end);
pointer.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(9,zoom*Math.exp(e.deltaY*.001)));if(paused&&state.ready)draw()},{passive:false});
async function sha384(a){const h=await crypto.subtle.digest('SHA-256',a);return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')}
function dequant(v){const a=new Float32Array(v.length/10*9);for(let i=0;i<v.length/10;i++){for(let j=0;j<9;j++)a[i*9+j]=v[i*10+j]/(j<6?16384:4096)}return a}
function ribbon(raw,p){
 let sections=[],o=0;for(let n of p.ribbonSections){sections.push(new Int16Array(raw.slice(o,o+n).buffer));o+=n}
 let offsets=[0,0,0,0],verts=new Int16Array(p.vertices*10),ix=new Uint32Array(p.triangles*3),k=0,ii=0;
 for(let [steps,count] of p.groups){
  const n=[count,count,count*steps,count*(steps+1)],w=[3,6,3,3];
  const get=(s,i,j)=>sections[s][offsets[s]+j*n[s]+i];
  for(let f=0;f<count;f++){
   let pos=[0,1,2].map(j=>get(0,f,j));const attr=Array.from({length:6},(_,j)=>get(1,f,j));
   for(let row=0;row<=steps;row++){
    if(row)for(let j=0;j<3;j++)pos[j]+=get(2,f*steps+row-1,j);
    let v0=k;
    for(let side=0;side<2;side++){for(let j=0;j<3;j++)verts[k*10+j]=pos[j]+(side?get(3,f*(steps+1)+row,j):0);for(let j=0;j<6;j++)verts[k*10+3+j]=attr[j];k++}
    if(row<steps){for(let x of [v0,v0+1,v0+2,v0+1,v0+3,v0+2])ix[ii++]=x}
   }
  }
  for(let s=0;s<4;s++)offsets[s]+=n[s]*w[s];
 }
 if(k!==p.vertices||ii!==ix.length||offsets.some((x,i)=>x!==sections[i].length))throw Error('ribbon source count mismatch');
 return [verts,ix];
}
function ribbonExact(raw,p){
 let sections=[],o=0;for(let n of p.ribbonSections){sections.push(raw.subarray(o,o+n));o+=n}
 let offsets=[0,0,0,0],verts=new Uint32Array(p.vertices*9),ix=new Uint32Array(p.triangles*3),k=0,ii=0;
 for(let [steps,count] of p.groups){
  const n=[count,count,count*steps,count*(steps+1)],w=[3,6,3,3];
  const get=(s,i,j)=>{const a=sections[s],base=offsets[s]+j*n[s]+i,block=n[s]*w[s];return (a[base]|a[base+block]<<8|a[base+block*2]<<16|a[base+block*3]<<24)>>>0};
  for(let f=0;f<count;f++){
   let pos=[0,1,2].map(j=>get(0,f,j));const attr=Array.from({length:6},(_,j)=>get(1,f,j));
   for(let row=0;row<=steps;row++){
    if(row)for(let j=0;j<3;j++)pos[j]=(pos[j]^get(2,f*steps+row-1,j))>>>0;
    let v0=k;
    for(let side=0;side<2;side++){for(let j=0;j<3;j++)verts[k*9+j]=(pos[j]^(side?get(3,f*(steps+1)+row,j):0))>>>0;for(let j=0;j<6;j++)verts[k*9+3+j]=attr[j];k++}
    if(row<steps)for(let x of [v0,v0+1,v0+2,v0+1,v0+3,v0+2])ix[ii++]=x;
   }
  }
  for(let s=0;s<4;s++)offsets[s]+=n[s]*w[s]*4;
 }
 if(k!==p.vertices||ii!==ix.length||offsets.some((x,i)=>x!==sections[i].length))throw Error('exact ribbon source count mismatch');
 return [new Float32Array(verts.buffer),ix];
}
window.testPose=(m,time,angle=.5,pitch=.7,distance=4.4,c=[0,-.1,0])=>{paused=true;theta=angle;phi=pitch;zoom=distance;center.fromArray(c);const a=pose(m,time);draw();return a};
window.testInspect=()=>({theta,phi,zoom,frames:state.frames,aspect:camera.aspect});
window.testDraw=()=>{draw();return state.frames};
window.testPoseHashes=()=>state.hashes;
const step=async()=>{
 await MeshoptDecoder.ready;
 const raw=decompress(b64(data.stream)),parts=data.parts;let off=0;state.hashes=[];
 const mats=[new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,side:T.DoubleSide}),new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide})];
 for(const p of parts){
  let v,idx;const exact=data.mode==='exact'||data.mode==='hair-exact';
  if(p.type==='ribbon'||p.type==='ribbon-exact'){
   const n=p.ribbonSections.reduce((a,b)=>a+b,0);[v,idx]=(p.type==='ribbon-exact'?ribbonExact:ribbon)(raw.subarray(off,off+n),p);off+=n;
  }else{
   const stride=exact?36:20,vb=new Uint8Array(p.vertices*stride),ib=new Uint8Array(p.triangles*12);
   MeshoptDecoder.decodeVertexBuffer(vb,p.vertices,stride,raw.subarray(off,off+p.vertexPacked));off+=p.vertexPacked;
   MeshoptDecoder.decodeIndexSequence(ib,p.triangles*3,4,raw.subarray(off,off+p.indexPacked));off+=p.indexPacked;
   v=exact?new Float32Array(vb.buffer):new Int16Array(vb.buffer);idx=new Uint32Array(ib.buffer);
  }
  const vh=await sha384(v),ih=await sha384(idx);
  if(vh!==(exact?p.vertexSha256:p.packedVertexSha256)||ih!==p.indexSha256)throw Error('native byte integrity '+p.name+'/'+p.layer);
  state.hashes.push([p.name,p.layer,vh,ih]);
  const a=exact?v:dequant(v);const geom=new T.BufferGeometry();
  const ib=new T.InterleavedBuffer(a,9);
  geom.setAttribute('position',new T.InterleavedBufferAttribute(ib,3,0));
  geom.setAttribute('normal',new T.InterleavedBufferAttribute(ib,3,3));
  geom.setAttribute('color',new T.InterleavedBufferAttribute(ib,3,6));
  geom.setIndex(new T.BufferAttribute(idx,1));geom.computeBoundingSphere();
  let group=groups.get(p.name);if(!group){group=new T.Group();group.name=p.name;group.position.fromArray(p.pivot);groups.set(p.name,group);root.add(group)}
  group.add(new T.Mesh(geom,mats[p.layer]));state.vertices+=p.vertices;state.triangles+=p.triangles;state.parts++;
 }
 if(off!==raw.length)throw Error('remaining bytes');
 pose('hover',0);draw();state.ready=true;
 let start=performance.now();function tick(){requestAnimationFrame(tick);if(paused)return;const seconds=(performance.now()-start)/1000;
 // no menu. Original hover followed by original neutral-driven 34.56 s wing curve.
 const cycle=seconds%38.56;
 pose(cycle<4?'hover':'flight',cycle<4?cycle:cycle-4,false);
 if(!points.size)theta+=.002;draw();
 }requestAnimationFrame(tick)
};
step().catch(e=>{console.error(e);state.errors.push(e.message);document.body.dataset.error=e.message});
