// Процедурные коридоры и проезды Afterlight (tunnel, greenhouse, reservoir, extractor), старение поверхностей и протечки.
(()=>{
const module_1=(()=>{
/* META Living Architecture 0.1.0 — original, dependency-free construction timeline. */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function createTimeline(stages,{buildId="local-build"}={}){
 if(typeof buildId!=="string"||!buildId)throw Error("buildId required");
 if(!Array.isArray(stages)||!stages.length)throw Error('stages required');
 const seen=new Set();let total=0;
 const entries=stages.map(s=>{if(typeof s.id!=='string'||!s.id||seen.has(s.id)||!Number.isFinite(s.seconds)||s.seconds<=0||!Number.isSafeInteger(s.parts)||s.parts<1)throw Error('invalid stage');seen.add(s.id);const e={...s,start:total,end:total+s.seconds};total=e.end;return Object.freeze(e)});
 function sample(seconds){if(!Number.isFinite(seconds))throw Error('invalid time');return entries.map(s=>{const progress=seconds>=s.end?1:seconds<=s.start?0:clamp((seconds-s.start)/s.seconds);return {id:s.id,progress,visibleParts:Math.floor(progress*s.parts+1e-8),complete:progress===1}})}
 function advance(prev,next,emit){if(!Number.isFinite(prev)||!Number.isFinite(next)||next<prev)throw Error('monotonic time required');for(const s of entries){if(prev<s.end&&next>=s.end)emit({type:'architecture.stage.complete',eventId:buildId+':'+s.id,buildId,stage:s.id,time:s.end})}return sample(next)}
 return Object.freeze({buildId,duration:total,stages:Object.freeze(entries),sample,advance});
}
function bindParts(timeline,parts){const groups=new Map();for(const p of parts){if(!p||typeof p.setVisible!=='function'||!timeline.stages.some(s=>s.id===p.stage))throw Error('invalid part adapter');if(!groups.has(p.stage))groups.set(p.stage,[]);groups.get(p.stage).push(p)}for(const s of timeline.stages)if((groups.get(s.id)||[]).length!==s.parts)throw Error('stage count mismatch');return time=>{for(const s of timeline.sample(time))groups.get(s.id).forEach((p,i)=>p.setVisible(i<s.visibleParts))}}
/* Renderer and physics belong to host. Reservations and collider activation are host-owned transactions. */
function bindThree(timeline,meshes){return bindParts(timeline,meshes.map(({stage,object})=>({stage,setVisible:v=>{object.visible=v}})))}
root.MetaArchitecture=Object.freeze({createTimeline,bindParts,bindThree});
})(typeof globalThis!=='undefined'?globalThis:this);

return {};
})();

const module_2=(()=>{
/* META Living Architecture 0.2.0 — independent placement and authoritative host bridge. */
(function(root){'use strict';
const finite=Number.isFinite;const vec=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
function transform(local,origin,yaw){if(!vec(local)||!vec(origin)||!finite(yaw))throw Error('invalid frame');const [x,y,z]=local,c=Math.cos(yaw),s=Math.sin(yaw);return [origin[0]+x*c+z*s,origin[1]+y,origin[2]-x*s+z*c]}
function survey({footprint,origin,yaw=0,heightAt,maxDrop=2}){if(!Array.isArray(footprint)||footprint.length<3||!vec(origin)||typeof heightAt!=='function'||!finite(maxDrop)||maxDrop<0)throw Error('invalid survey');const samples=footprint.map(p=>{const w=transform(p,origin,yaw);const y=heightAt(w[0],w[2]);if(!finite(y))throw Error('unsupported ground');return {x:w[0],z:w[2],y}});const floor=Math.max(...samples.map(s=>s.y));const supports=samples.map(s=>({...s,drop:floor-s.y}));return {floor,supports,valid:supports.every(s=>s.drop<=maxDrop),origin:[origin[0],floor,origin[2]],yaw}}
/* Host owns an atomic synchronous transaction. Its commit must apply or roll back ALL
   requested changes (collision/nav/reservation + event outbox). No secondary world. */
function createAuthority(timeline,host,{elapsed=0}={}){if(!timeline||typeof host?.commit!=='function'||!finite(elapsed)||elapsed<0||elapsed>timeline.duration)throw Error('invalid authority');let t=elapsed;let state=elapsed===timeline.duration?'complete':'building';return Object.freeze({get state(){return state},get elapsed(){return t},snapshot(){return {schema:'meta-architecture-state/1',buildId:timeline.buildId,elapsed:t,state}},advance(next){if(state!=='building')return timeline.sample(t);if(!finite(next)||next<t)throw Error('nonmonotonic clock');next=Math.min(next,timeline.duration);const events=[];const parts=timeline.advance(t,next,e=>events.push(e));const done=next===timeline.duration;const transaction={buildId:timeline.buildId,previous:t,next,parts,events,operation:done?'complete':'advance',releaseReservation:done};if(host.commit(transaction)!==true)throw Error('host transaction rejected');t=next;if(done)state='complete';return parts},cancel(){if(state!=='building')return false;if(host.commit({buildId:timeline.buildId,previous:t,next:t,operation:'cancel',parts:[],events:[{type:'architecture.build.cancel',eventId:timeline.buildId+':cancel',buildId:timeline.buildId}],releaseReservation:true})!==true)throw Error('host cancel rejected');state='canceled';return true}})}
/* Collision actions are explicitly supplied by the one host physics implementation. */
function stageChanges(events,bindings){const out=[];for(const e of events){const b=bindings[e.stage];if(!b)continue;for(const h of b.addColliders||[])out.push({op:'addCollider',handle:h});for(const h of b.removeColliders||[])out.push({op:'removeCollider',handle:h});for(const h of b.enableLinks||[])out.push({op:'enableLink',handle:h});for(const h of b.disableLinks||[])out.push({op:'disableLink',handle:h})}return out}
root.MetaArchitectureSite=Object.freeze({transform,survey,createAuthority,stageChanges});})(globalThis);

return {};
})();

const module_4=(()=>{
// JSDF src/mesh/surface-net.ts, upstream blob 7043e8bfe1ec1466f2c5bbae82b5fe0140cf05f6.
// Type annotations removed; algorithm preserved. Copyright (C) 2021 Michael Fogleman.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
function surfaceNetVolume(volume) {
 const cornerOffsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const cubeEdges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
 const {values,dims,bounds,step}=volume;const [nx,ny,nz]=dims;const cx=nx-1,cy=ny-1,cz=nz-1;
 const vertices=new Array(cx*cy*cz).fill(null),cubeValues=new Array(8);
 const sampleIndex=(x,y,z)=>x+y*nx+z*nx*ny,cellIndex=(x,y,z)=>x+y*cx+z*cx*cy;
 for(let z=0;z<cz;z++)for(let y=0;y<cy;y++)for(let x=0;x<cx;x++){
  let lo=Infinity,hi=-Infinity;for(let i=0;i<8;i++){const o=cornerOffsets[i],value=values[sampleIndex(x+o[0],y+o[1],z+o[2])];cubeValues[i]=value;lo=Math.min(lo,value);hi=Math.max(hi,value);}
  if(lo>=0||hi<0)continue;const point=[0,0,0];let crossings=0;
  for(const [a,b] of cubeEdges){const va=cubeValues[a],vb=cubeValues[b];if((va<0)===(vb<0))continue;const oa=cornerOffsets[a],ob=cornerOffsets[b],t=Math.abs(va-vb)<1e-12?.5:va/(va-vb);point[0]+=bounds[0][0]+(x+oa[0]+(ob[0]-oa[0])*t)*step[0];point[1]+=bounds[0][1]+(y+oa[1]+(ob[1]-oa[1])*t)*step[1];point[2]+=bounds[0][2]+(z+oa[2]+(ob[2]-oa[2])*t)*step[2];crossings++;}
  if(crossings>0)vertices[cellIndex(x,y,z)]=point.map(value=>value/crossings);
 }
 const triangles=[],vertex=(x,y,z)=>vertices[cellIndex(x,y,z)];
 const sameSign=(a,b)=>(a<0)===(b<0);
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function orientTriangle(triangle,gradient){const normal=cross(sub(triangle[1],triangle[0]),sub(triangle[2],triangle[0]));return dot(normal,gradient)<0?[triangle[0],triangle[2],triangle[1]]:triangle;}
 function addQuad(a,b,c,d,gradient,triangles){if(!a||!b||!c||!d)return;triangles.push(orientTriangle([a,b,c],gradient),orientTriangle([a,c,d],gradient));}
 function edgeGradient(volume,x,y,z){const {values,dims,step}=volume,[nx,ny,nz]=dims;const clampIndex=(v,s)=>Math.min(Math.max(v,0),s-1);const sample=(ix,iy,iz)=>values[clampIndex(ix,nx)+clampIndex(iy,ny)*nx+clampIndex(iz,nz)*nx*ny];return [(sample(x+1,y,z)-sample(x-1,y,z))/(2*step[0]),(sample(x,y+1,z)-sample(x,y-1,z))/(2*step[1]),(sample(x,y,z+1)-sample(x,y,z-1))/(2*step[2])];}
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=0;x<nx-1;x++){if(sameSign(values[sampleIndex(x,y,z)],values[sampleIndex(x+1,y,z)]))continue;addQuad(vertex(x,y-1,z-1),vertex(x,y,z-1),vertex(x,y,z),vertex(x,y-1,z),edgeGradient(volume,x,y,z),triangles);}
 for(let z=1;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=1;x<nx-1;x++){if(sameSign(values[sampleIndex(x,y,z)],values[sampleIndex(x,y+1,z)]))continue;addQuad(vertex(x-1,y,z-1),vertex(x,y,z-1),vertex(x,y,z),vertex(x-1,y,z),edgeGradient(volume,x,y,z),triangles);}
 for(let z=0;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){if(sameSign(values[sampleIndex(x,y,z)],values[sampleIndex(x,y,z+1)]))continue;addQuad(vertex(x-1,y-1,z),vertex(x,y-1,z),vertex(x,y,z),vertex(x-1,y,z),edgeGradient(volume,x,y,z),triangles);}
 return triangles;
}
// JSDF src/mesh/polygonize.ts blob 46bf8538ffe116c88b27d88b0468493d92a5b647; adapted JS, same tetrahedra and triangulation.
function polygonizeVolume(volume){const {values,dims,bounds,step}=volume,[nx,ny,nz]=dims,triangles=[];const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];const idx=(x,y,z)=>x+y*nx+z*nx*ny;const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const vals=corners.map(o=>values[idx(x+o[0],y+o[1],z+o[2])]);if(vals.every(v=>v>=0)||vals.every(v=>v<0))continue;const pts=corners.map(o=>[bounds[0][0]+(x+o[0])*step[0],bounds[0][1]+(y+o[1])*step[1],bounds[0][2]+(z+o[2])*step[2]]);for(const tet of tets){const inside=tet.filter(i=>vals[i]<0),outside=tet.filter(i=>vals[i]>=0);if(!inside.length||!outside.length)continue;const g=sub(pts[outside[0]],pts[inside[0]]); // same orientation as tetra gradient along the inside-outside edge
const ip=(a,b)=>{if(a>b)[a,b]=[b,a];let va=vals[a],vb=vals[b],t=Math.abs(va-vb)<1e-12?.5:va/(va-vb);return pts[a].map((v,i)=>v+(pts[b][i]-v)*t)};const emit=(a,b,c)=>triangles.push(dot(cross(sub(b,a),sub(c,a)),g)<0?[a,c,b]:[a,b,c]);if(inside.length===1){let i=inside[0];emit(ip(i,outside[0]),ip(i,outside[1]),ip(i,outside[2]))}else if(inside.length===3){let o=outside[0];emit(ip(o,inside[0]),ip(o,inside[2]),ip(o,inside[1]))}else{let [i,j]=inside,[k,l]=outside,a=ip(i,k),b=ip(i,l),c=ip(j,k),d=ip(j,l);emit(a,c,d);emit(a,d,b)}}}return triangles;}
// META adapter: exact CPU transcription of demo sculpture GLSL, for offline mesh baking.
function field(mode,time,cut){
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,k)=>{let h=clamp(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h)},rot=(a,x,y)=>[Math.cos(a)*x+Math.sin(a)*y,-Math.sin(a)*x+Math.cos(a)*y],ball=(x,y,z,r)=>Math.hypot(x,y,z)-r,tor=(x,y,z,a,b)=>Math.hypot(Math.hypot(x,z)-a,y)-b;
 const cap=(x,y,z,ax,ay,az,bx,by,bz,r)=>{let vx=bx-ax,vy=by-ay,vz=bz-az,px=x-ax,py=y-ay,pz=z-az,h=clamp((px*vx+py*vy+pz*vz)/(vx*vx+vy*vy+vz*vz),0,1);return Math.hypot(px-vx*h,py-vy*h,pz-vz*h)-r};
 const branches=Array.from({length:7},(_,i)=>{let a=i*6.283185/7,vx=Math.cos(a),vz=Math.sin(a),r=1.35+.22*Math.sin(time*.9+i),s=.65+.15*Math.sin(time*.8+i);return [vx,vz,vx*r,.75+.35*Math.cos(a*2),vz*r,vx*s,1.92,vz*s]});
 return (x,y,z)=>{y-=2.15;if(mode===1){let h=clamp((y+2)/3.8,0,1);[x,z]=rot(.12*y+.15*Math.sin(time*.7)*h*h*(3-2*h),x,z)}let d=1000;
 if(mode===0){let ay=y+.25,outer=Math.max(Math.hypot(x,Math.max(ay,0))-1.66,Math.abs(z)-.63,-ay-1.68),inner=Math.max(Math.hypot(x,Math.max(ay,0))-1.13,Math.abs(z)-1.3,-ay-2);d=Math.max(-inner,outer);for(let i=0;i<5;i++){let bz=z-(i*.29-.58),rib=Math.max(Math.abs(Math.hypot(x,Math.max(y+.25,0))-1.69)-.075,Math.abs(bz)-.052,-y-1.93);d=Math.min(d,rib)}for(let s of [-1,1]){d=sm(d,cap(x,y,z,s*1.35,-1.8,0,s*2.05,-1.8,.82,.24),.18);d=Math.min(d,cap(x,y,z,s*2.05,-1.8,.82,s*1.42,.75,.43,.15))}d=Math.min(d,tor(x,y-1.82,z,.35,.10));}
 else if(mode===1){d=cap(x,y,z,0,-2,0,0,1.1,0,.39);for(let [vx,vz,bx,by,bz,ex,ey,ez] of branches){d=sm(d,cap(x,y,z,0,-.9,0,bx,by,bz,.22),.25);d=sm(d,cap(x,y,z,bx,by,bz,ex,ey,ez,.19),.22);d=sm(d,ball(x-ex,y-ey,z-ez,.27),.18);d=sm(d,cap(x,y,z,0,-1.35,0,vx*1.7,-2,vz*1.7,.18),.24)}d=Math.max(-ball(x,y-1.3,z,.47),d)}
 else {let [ax,ay]=rot(.28*time,x,y),[by,bz]=rot(-.23*time,y,z),[zx,zz]=rot(.35*time,x,z),[tx,ty]=rot(.6,zx,y);d=Math.min(tor(ax,ay,z,1.36,.13),tor(x,by,bz,1.59,.105),tor(tx,ty,zz,1.11,.09));let core=Math.max(ball(x-.25,y,z,.78),ball(x+.25,y,z,.78));core=Math.max(-Math.abs(y)+.11,core);d=Math.min(d,core,cap(x,y,z,0,-2.1,0,0,-1.5,0,.21));for(let i=0;i<8;i++){let a=i*.785398;d=Math.min(d,ball(x-1.59*Math.cos(a),by,bz-1.59*Math.sin(a),.17))}}
 return Math.max(-ball(x-.82,y-.15,z-.46,mix(-.15,1.02,cut)),d);
 };
}
const meshBounds=[[-2.65,-.4,-2.65],[2.65,4.65,2.65]];
function sampleVolume(mode,time,cut,n=72){let dims=[n,n,n],bounds=meshBounds,step=bounds[0].map((v,i)=>(bounds[1][i]-v)/(n-1)),values=new Float32Array(n*n*n),f=field(mode,time,cut);let i=0;for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=f(bounds[0][0]+x*step[0],bounds[0][1]+y*step[1],bounds[0][2]+z*step[2]);if((x===0||y===0||z===0||x===n-1||y===n-1||z===n-1)&&v<0)throw Error('SDF touches sample bounds');values[i++]=v}return {values,dims,bounds,step};}
function indexMesh(tris){const verts=[],indices=[],map=new Map;for(const tri of tris){let face=[];for(const p of tri){let key=p.map(v=>Math.round(v*1e8)).join(',');let id=map.get(key);if(id===undefined){id=verts.length/3;map.set(key,id);verts.push(...p)}face.push(id)}if(new Set(face).size===3)indices.push(...face)}return {positions:new Float32Array(verts),indices:new Uint32Array(indices)};}
function makeGLB(mesh,mode){let {positions,indices}=mesh,normals=new Float32Array(positions.length);for(let i=0;i<indices.length;i+=3){let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(let j of [a,b,c]){normals[j]+=nx;normals[j+1]+=ny;normals[j+2]+=nz}}for(let i=0;i<normals.length;i+=3){let l=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l}let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++){let j=i%3;min[j]=Math.min(min[j],positions[i]);max[j]=Math.max(max[j],positions[i])}let a=positions.byteLength,b=normals.byteLength,d=indices.byteLength;let json={asset:{version:'2.0',generator:'META SDF Foundry / JSDF Surface Nets'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{name:['Sanctuary','Root organism','Astrolabe'][mode],primitives:[{attributes:{POSITION:0,NORMAL:1},indices:2,material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[[.51,.46,.32,1],[.21,.45,.34,1],[.42,.53,.56,1]][mode],metallicFactor:mode===2?.65:0,roughnessFactor:.65}}],buffers:[{byteLength:a+b+d}],bufferViews:[{buffer:0,byteOffset:0,byteLength:a,target:34962},{buffer:0,byteOffset:a,byteLength:b,target:34962},{buffer:0,byteOffset:a+b,byteLength:d,target:34963}],accessors:[{bufferView:0,componentType:5126,count:positions.length/3,type:'VEC3',min,max},{bufferView:1,componentType:5126,count:normals.length/3,type:'VEC3'},{bufferView:2,componentType:5125,count:indices.length,type:'SCALAR'}]};let j=new TextEncoder().encode(JSON.stringify(json)),jl=(j.length+3)&~3,total=12+8+jl+8+a+b+d,out=new ArrayBuffer(total),dv=new DataView(out),u=new Uint8Array(out);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);u.fill(32,20,20+jl);u.set(j,20);let o=20+jl;dv.setUint32(o,a+b+d,true);dv.setUint32(o+4,0x004e4942,true);u.set(new Uint8Array(positions.buffer),o+8);u.set(new Uint8Array(normals.buffer),o+8+a);u.set(new Uint8Array(indices.buffer),o+8+a+b);return out;}
function edgeIssues(mesh){let edges=new Map;for(let i=0;i<mesh.indices.length;i+=3){for(let k=0;k<3;k++){let a=mesh.indices[i+k],b=mesh.indices[i+(k+1)%3],key=a<b?a+','+b:b+','+a;edges.set(key,(edges.get(key)||0)+1)}}let bad=0;for(let v of edges.values())if(v!==2)bad++;return bad;}
function bake(mode,time,cut,n=72){let vol=sampleVolume(mode,time,cut,n),m=indexMesh(surfaceNetVolume(vol));m.algorithm='surface-net';if(edgeIssues(m)){m=indexMesh(polygonizeVolume(vol));m.algorithm='tetra';}if(!m.indices.length)throw Error('Empty mesh');m.edgeIssues=edgeIssues(m);return m;}




return {field,sampleVolume,indexMesh,edgeIssues,bake,makeGLB,surfaceNetVolume,polygonizeVolume};
})();

const module_3=(()=>{
const {surfaceNetVolume,polygonizeVolume,indexMesh,edgeIssues}=module_4;
const families=['carved-sanctuary','viaduct','sun-temple','terraced-palace','cliff-city','guardian-statue'];
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const B=(x,y,z,a,b,c,r=0)=>{let u=Math.abs(x)-a,v=Math.abs(y)-b,w=Math.abs(z)-c;return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r};
const E=(x,y,z,a,b,c)=>(Math.hypot(x/a,y/b,z/c)-1)*Math.min(a,b,c);
const C=(x,y,z,r,h)=>Math.max(Math.hypot(x,z)-r,Math.abs(y)-h);
const A=(x,y,z,r,h,d,style)=>Math.max(style===0?Math.hypot(x,Math.max(y-h,0))-r:style===1?Math.max(Math.hypot(x-r*.55,Math.max(y-h,0))-r*1.55,Math.hypot(x+r*.55,Math.max(y-h,0))-r*1.55):Math.max(Math.abs(x)-r,Math.max(y-h,0)*.82+Math.abs(x)*.35-r),Math.abs(z)-d,-y-.35);
function capsule(x,y,z,a,b,r){let u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w)));return Math.hypot(x-a[0]-u*t,y-a[1]-v*t,z-a[2]-w*t)-r}
const S=(a,b,k)=>Math.min(a,b)-Math.max(k-Math.abs(a-b),0)**2/(4*k);
// A connected graph of modules, not a uniform scale of the reference mesh.
function architecturePlan(family,seed){if(!families.includes(family))throw Error('family');let R=rng(seed),int=(a,b)=>a+Math.floor(R()*(b-a+1)),f=(a,b)=>a+(b-a)*R(),style=int(0,2),n=int(2,4),tiers=int(2,4),layout=int(0,2),towers=int(0,2),roof=int(0,2),nodes=[],links=[];let add=(role,x,y,z,w,h,d)=>{nodes.push({role,x,y,z,w,h,d});return nodes.length-1},link=(a,b)=>links.push([a,b]);let w=f(.65,.95),h=f(1.12,1.6),depth=f(.42,.72);let root=add('foundation',0,.13,0,3.35,.13,1.48);if(family==='carved-sanctuary'){n=int(1,3);tiers=int(1,2);let spacing=2.1;for(let i=0;i<n;i++){let x=(i-(n-1)/2)*spacing;link(root,add('arch',x,.3,0,w,h,depth));if(tiers===2)link(nodes.length-1,add('upper-arch',x,2.3,0,w*.67,.55,depth*.8))}}else if(family==='viaduct'){n=int(2,4);for(let i=0;i<n;i++)link(root,add('span',(i-(n-1)/2)*6.2/n,.25,0,2.5/n,h,depth));link(root,add('deck',0,2.25,0,3.3,.23,.83));if(towers)for(let s of [-1,1])link(root,add('tower',s*2.95,1.75,0,.33,1.5,.37))}else if(family==='sun-temple'||family==='terraced-palace'){let palace=family==='terraced-palace';n=int(3,6);tiers=palace?int(2,4):int(1,3);for(let j=0;j<tiers;j++)link(root,add('hall',layout===1?.16*j:0,(.36+(j+.5)*(2.65/tiers)),0,2.5-j*.42,1.40/tiers,1.25-j*.16));for(let i=0;i<n;i++)for(let s of [-1,1])link(root,add('column',(i-(n-1)/2)*4.6/(n-1),1.60,s*1.18,.15+f(0,.07),1.32,.18));if(towers)for(let s of [-1,1])link(root,add('tower',s*2.62,1.8,layout===2?s*.55:0,.35+f(0,.13),1.48,.42));link(root,add('roof',0,3.68,0,1.55,.38,1.02))}else if(family==='cliff-city'){n=int(2,4);tiers=int(2,4);for(let j=0;j<tiers;j++){let y=.45+j*3.05/tiers,span=2.7-j*.27;link(root,add('terrace',j%2&&layout===1?.26:0,y,.65,span,.1,.75));for(let i=0;i<n;i++)link(nodes.length-1,add('cave',(i-(n-1)/2)*span*1.55/n,y+.1,.58,.25+f(0,.11),.34+f(0,.22),1.1))}}else{n=int(1,3);tiers=int(1,3);link(root,add('body',0,1.55,0,.63+f(0,.18),1.24,.43));link(1,add('head',0,3.26,0,.33+f(0,.09),.48,.35));for(let s of [-1,1])link(1,add('arm',s*.72,layout===0?2.15:layout===1?2.7:1.68,.18,.17,.55,.17));if(towers)link(1,add('staff',layout===1?-.98:.98,1.86,.35,.085,1.5,.085))}return {family,seed:seed>>>0,style,n,tiers,layout,towers,roof,nodes,links,phase:f(0,6.28),rough:f(.014,.039)}}
function signature(p){return [p.family,p.style,p.n,p.tiers,p.layout,p.towers,p.roof,p.nodes.map(n=>n.role).join(',')].join('|')}
function graphDistance(a,b){if(a.family!==b.family)return 1;let keys=['style','n','tiers','layout','towers','roof'];return keys.reduce((s,k)=>s+(a[k]!==b[k]),0)/keys.length}
function nextPlan(family,seed,history=[]){for(let i=0;i<96;i++){let p=architecturePlan(family,(seed+Math.imul(i,0x9e3779b9))>>>0);if(history.every(q=>graphDistance(p,q)>=.5))return p}throw Error('diversity budget exhausted')}
function infiniteField(p){let {family,style,n,tiers,layout,towers,roof,nodes,rough,phase}=p;return (x,y,z)=>{let d=1e3;if(family==='carved-sanctuary'){for(let o of nodes){if(o.role==='foundation')continue;let X=x-o.x,Y=y-o.y,r=o.w;let shell=Math.max(A(X,Y,z,r+.29,o.h,o.d,style),-A(X,Y,z,r,o.h,o.d+.25,style));shell=Math.max(shell,-Y-.1);d=Math.min(d,shell);if(o.role==='arch')d=Math.min(d,B(X,y-.16,z,r+.31,.16,o.d+.1,.035))}if(n>1)d=Math.min(d,B(x,y-.08,z,n*1.06,.09,.6,.03));}else if(family==='viaduct'){d=B(x,y-1.24,z,3.25,1.22,.60,.065);for(let o of nodes)if(o.role==='span')d=Math.max(d,-A(x-o.x,y-.10,z,o.w,o.h,.95,style));d=Math.min(d,B(x,y-2.43,z,3.45,.18,.91,.065));for(let s of [-1,1]){for(let j=0;j<=n*2;j++)d=Math.min(d,B(x-(-3.22+j*6.44/(n*2)),y-2.79,z-s*.82,.09,.24,.12,.035));d=Math.min(d,B(x,y-3.02,z-s*.82,3.35,.07,.12,.025))}for(let o of nodes)if(o.role==='tower')d=Math.min(d,C(x-o.x,y-1.8,z,o.w,1.56),E(x-o.x,y-3.44,z,.44,.47,.43));}else if(family==='sun-temple'||family==='terraced-palace'){d=B(x,y-.15,z,3.14,.15,1.6,.055);for(let o of nodes){let X=x-o.x,Y=y-o.y,Z=z-o.z;if(o.role==='hall'){let b=B(X,Y,Z,o.w,o.h,o.d,.07);for(let j=0;j<Math.min(n,4);j++)b=Math.max(b,-A(X-(j-(Math.min(n,4)-1)/2)*o.w*.43,Y+o.h,Z,.19,o.h*.55,o.d+.15,style));d=Math.min(d,b,B(X,Y+o.h,Z,o.w+.12,.095,o.d+.09,.04))}if(o.role==='column')d=Math.min(d,C(X,Y,Z,o.w,o.h),B(X,Y+o.h,Z,o.w+.08,.13,o.w+.08,.035),B(X,Y-o.h,Z,o.w+.09,.13,o.w+.09,.035));if(o.role==='tower')d=Math.min(d,C(X,Y,Z,o.w,o.h),E(X,Y-o.h,Z,o.w*1.25,.45,o.w*1.25));}let height=family==='sun-temple'?2.95:3.37;d=Math.min(d,B(x,y-height,z,2.58,.18,1.42,.055));if(roof===0)for(let j=0;j<3;j++)d=Math.min(d,B(x,y-height-.24-j*.22,z,2.35-j*.58,.16,1.3-j*.32,.055));else if(roof===1)d=Math.min(d,E(x,y-height-.08,z,1.67,.85,1.13));else for(let s of [-1,1])d=Math.min(d,E(x-s*.95,y-height-.12,z,.76,.78,.77));}else if(family==='cliff-city'){let rock=S(E(x+.82,y-1.70,z+.1,2.23,1.92,1.35),E(x-1.03,y-1.85,z+.13,1.8,2.15,1.45),.25);d=Math.max(rock,-y);for(let o of nodes){if(o.role==='terrace')d=Math.min(d,B(x-o.x,y-o.y,z-o.z,o.w,o.h,o.d,.055));if(o.role==='cave')d=Math.max(d,-A(x-o.x,y-o.y,z-o.z,o.w,o.h,o.d,style))}}else{d=B(x,y-.15,z,1.35,.15,.83,.06);d=Math.min(d,B(x,y-.39,z,1.16,.16,.70,.04));let body=nodes[1],head=nodes[2],f=E(x,y-1.52,z,body.w*(layout===2?1.35:.92),1.18,roof===2?.65:.46);f=S(f,E(x,y-2.32,z,.64,.64,.40),.16);f=S(f,E(x,y-2.90,z,.25,.4,.26),.12);f=S(f,E(x,y-head.y,z,head.w,.49,.35),.07);if(roof===2)f=Math.min(f,E(x,y-3.85,z,.43,.29,.41));if(roof!==0)f=Math.min(f,Math.max(E(x,y-head.y,z,.49,.61,.45),-E(x,y-head.y,z-.30,.33,.41,.24)));for(let o of nodes)if(o.role==='arm'){let s=Math.sign(o.x);f=S(f,capsule(x,y,z,[s*.48,2.63,0],[o.x*(layout===1?1.8:1),o.y,.11],.2),.11);f=S(f,capsule(x,y,z,[o.x*(layout===1?1.8:1),o.y,.11],[s*(layout===1?1.78:.61),o.y+(layout===1?.65:-.35),.41],.16),.07)}for(let j=-n;j<=n;j++)f=Math.max(f,-capsule(x,y,z,[j*.14,.68,.38],[j*.10,2.02,.41],.032));if(style===1)f=Math.min(f,E(x+.78,y-1.90,z-.46,.49,.68,.14));if(style===2)f=Math.min(f,E(x,y-2.12,z+.38,.94,.78,.16));d=Math.min(d,f);for(let o of nodes)if(o.role==='staff')d=Math.min(d,C(x-o.x,y-1.85,z-o.z,.085,1.50),E(x-o.x,y-3.47,z-o.z,.15,.22,.15));}let perturb=rough*(Math.sin(x*12+phase)*Math.sin(y*13-z*7)+.35*Math.sin(z*24+y*17));return Math.max(d+perturb,-y-.08)}}
function normals(p,i){let n=new Float32Array(p.length);for(let j=0;j<i.length;j+=3){let a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3,u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2],x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];for(let k of [a,b,c]){n[k]+=v*z-w*y;n[k+1]+=w*x-u*z;n[k+2]+=u*y-v*x}}for(let j=0;j<n.length;j+=3){let l=Math.hypot(n[j],n[j+1],n[j+2])||1;n[j]/=l;n[j+1]/=l;n[j+2]/=l}return n}
function generateArchitecture(plan,res=76){let f=infiniteField(plan),bounds=[[-4.0,-.38,-2.3],[4.0,4.8,2.3]],dims=[res,Math.ceil(res*5.18/8),Math.ceil(res*4.6/8)],step=bounds[0].map((v,i)=>(bounds[1][i]-v)/(dims[i]-1)),values=new Float32Array(dims[0]*dims[1]*dims[2]);let j=0;for(let z=0;z<dims[2];z++)for(let y=0;y<dims[1];y++)for(let x=0;x<dims[0];x++){let d=f(bounds[0][0]+x*step[0],bounds[0][1]+y*step[1],bounds[0][2]+z*step[2]);if(!Number.isFinite(d)||((!x||!y||!z||x===dims[0]-1||y===dims[1]-1||z===dims[2]-1)&&d<=0))throw Error('clipped field');values[j++]=d}let vol={values,dims,bounds,step},m=indexMesh(surfaceNetVolume(vol));if(edgeIssues(m))m=indexMesh(polygonizeVolume(vol));if(!m.indices.length||edgeIssues(m))throw Error('invalid edge incidence');let n=normals(m.positions,m.indices),qp=Int16Array.from(m.positions,x=>Math.round(x*4096)),qn=Int8Array.from(n,x=>Math.round(Math.max(-1,Math.min(1,x))*127));let lo=Infinity,hi=-Infinity,r=0;for(let j=1;j<qp.length;j+=3){lo=Math.min(lo,qp[j]);hi=Math.max(hi,qp[j])}for(let j=0;j<qp.length;j+=3)r=Math.max(r,Math.hypot(qp[j],qp[j+1]-(lo+hi)/2,qp[j+2])/4096);return {recipe:plan.family,qp,qn,i:m.indices,r,plan,signature:signature(plan)}}

function shapeFingerprint(p){let f=infiniteField(p),a=new Uint8Array(24*18*14),k=0;for(let z=0;z<14;z++)for(let y=0;y<18;y++)for(let x=0;x<24;x++)a[k++]=f(-3.8+x*7.6/23,y*4.5/17,-2.1+z*4.2/13)<0?1:0;return a;}
function shapeDistance(a,b){let d=0,u=0;for(let i=0;i<a.length;i++){d+=a[i]!==b[i];u+=a[i]||b[i]}return u?d/u:0;}
function createVariant(family,seed,history=[],res=72){for(let i=0;i<48;i++){let plan=architecturePlan(family,(seed+Math.imul(i,0x9e3779b9))>>>0);let fingerprint=shapeFingerprint(plan);if(history.some(h=>graphDistance(plan,h.plan)<.34||shapeDistance(fingerprint,h.fingerprint)<.13))continue;try{let m=generateArchitecture(plan,res);return {...m,fingerprint}}catch(e){if(i===47)throw e}}throw Error('No sufficiently distinct valid variant within budget')}

return {families,architecturePlan,signature,graphDistance,nextPlan,infiniteField,generateArchitecture,shapeFingerprint,shapeDistance,createVariant};
})();

const module_5=(()=>{
const {field,bake,indexMesh,edgeIssues,makeGLB,surfaceNetVolume,polygonizeVolume}=module_4;
// Approved Carved Sanctuary geometry recipe; optional dependencies supplied by host.
function routeArchitecture(o={}) {if(o.protected||o.existingApproved||o.character||o.physicsDriven)return 'preserve';return ['arch','gate','portal','bridge','vault','cave','rock-carved','temple','monument','aqueduct','ruin'].includes(o.role)||o.tags?.includes('carved-architecture')?'sdf-csg':'existing';}
function makeArchField({width=1,height=1,depth=1,cut=0}={}) {if([width,height,depth].some(v=>!Number.isFinite(v)||v<.25||v>8)||!Number.isFinite(cut)||cut<0||cut>1)throw Error('invalid dimensions');let f=field(0,1.5,cut),k=Math.min(width,height,depth);return (x,y,z)=>f(x/width,y/height,z/depth)*k;}
function bakeArchitecture({width=1,height=1,depth=1,resolution=56,cut=0}={}){if(!Number.isInteger(resolution)||resolution<24||resolution>112)throw Error('resolution');const f=makeArchField({width,height,depth,cut});if(width===1&&height===1&&depth===1)return bake(0,1.5,cut,resolution);let bounds=[[-2.65*width,-.4*height,-2.65*depth],[2.65*width,4.65*height,2.65*depth]],step=bounds[0].map((v,i)=>(bounds[1][i]-v)/(resolution-1)),dims=Array(3).fill(resolution),values=new Float32Array(resolution**3);let i=0;for(let z=0;z<resolution;z++)for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++)values[i++]=f(bounds[0][0]+x*step[0],bounds[0][1]+y*step[1],bounds[0][2]+z*step[2]);const vol={values,dims,bounds,step};let m=indexMesh(surfaceNetVolume(vol));m.algorithm='surface-net';if(edgeIssues(m)){m=indexMesh(polygonizeVolume(vol));m.algorithm='tetra'}m.edgeIssues=edgeIssues(m);if(!m.indices.length)throw Error('empty mesh');return m;}
function exportArchitecture(mesh){return makeGLB(mesh,0)}
function meshNormals(positions,indices){let n=new Float32Array(positions.length);for(let i=0;i<indices.length;i+=3){let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];for(let j of [a,b,c]){n[j]+=uy*vz-uz*vy;n[j+1]+=uz*vx-ux*vz;n[j+2]+=ux*vy-uy*vx;}}for(let i=0;i<n.length;i+=3){let l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l;}return n;}
async function carveMesh(mesh,{radius=1.02,center=[.82,2.30,.46],operation='subtract'}={}){const T=await import('three'),C=await import('three-bvh-csg');const ops={subtract:C.SUBTRACTION,union:C.ADDITION,intersection:C.INTERSECTION};if(!(operation in ops)||!(radius>0)||!center.every(Number.isFinite))throw Error('bad cutter');let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(mesh.positions,3));g.setIndex(new T.BufferAttribute(mesh.indices,1));g.computeVertexNormals();let cutter=new T.SphereGeometry(radius,36,24);cutter.translate(...center);let mat=new T.MeshBasicMaterial(),a=new C.Brush(g,mat),b=new C.Brush(cutter,mat),out;try{a.updateMatrixWorld(true);b.updateMatrixWorld(true);const ev=new C.Evaluator();ev.attributes=['position','normal'];ev.useGroups=false;ev.useCDTClipping=true;out=ev.evaluate(a,b,ops[operation]);let geo=out.geometry,p=geo.getAttribute('position'),ix=geo.index,start=geo.drawRange.start||0,end=Math.min(ix?ix.count:p.count,start+geo.drawRange.count),tri=[];for(let i=start;i+2<end;i+=3){let f=[0,1,2].map(k=>{let j=ix?ix.getX(i+k):i+k;return [p.getX(j),p.getY(j),p.getZ(j)]});if(!f.flat().every(Number.isFinite))throw Error('invalid vertex');tri.push(f)}let m=indexMesh(tri);if(!m.indices.length)throw Error('empty CSG');m.edgeIssues=edgeIssues(m);return m;}finally{a.disposeCacheData();b.disposeCacheData();g.dispose();cutter.dispose();out?.geometry.dispose();mat.dispose();}}
async function optimizeArchitecture(mesh,{ratio=.38,error=.003}={}){const {MeshoptSimplifier:S}=await import('meshoptimizer');await S.ready;let [ix,e]=S.simplify(mesh.indices,mesh.positions,3,Math.floor(mesh.indices.length*ratio/3)*3,error);let map=new Map(),p=[],n=[],i=[],srcN=meshNormals(mesh.positions,mesh.indices);for(let k of ix){let j=map.get(k);if(j===undefined){j=map.size;map.set(k,j);p.push(...mesh.positions.subarray(k*3,k*3+3));n.push(...srcN.subarray(k*3,k*3+3));}i.push(j)}return {positions:Float32Array.from(p),normals:Float32Array.from(n),indices:Uint32Array.from(i),error:e,sourceTriangles:mesh.indices.length/3};}
async function buildCarvedSanctuary(){let raw=bakeArchitecture();let carved=await carveMesh(raw);if(carved.edgeIssues)throw Error('CSG edge incidence failure');let mesh=await optimizeArchitecture(carved);return {mesh,collider:{positions:mesh.positions,indices:mesh.indices},materialRole:'stone',tags:['carved-architecture','solid'],source:carved};}

return {routeArchitecture,makeArchField,bakeArchitecture,exportArchitecture,meshNormals,carveMesh,optimizeArchitecture,buildCarvedSanctuary};
})();

const module_7=(()=>{
// Deterministic, dependency-free primitives. Shared edges use canonical endpoints.
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0)/4294967296}
function sharedEdge(a,b,seed=0,segments=12,amplitude=.06){const rev=a[0]>b[0]||(a[0]===b[0]&&a[1]>b[1]);const [p,q]=rev?[b,a]:[a,b];const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);if(!l)return [a,b];const key=[seed,...p,...q].join(':');const out=Array.from({length:segments+1},(_,i)=>{const t=i/segments;const n=(hash(key+':'+i)*2-1)*Math.sin(Math.PI*t)*Math.min(amplitude,l*.12);return [p[0]+dx*t-dy/l*n,p[1]+dy*t+dx/l*n]});out[0]=p.slice();out[segments]=q.slice();return rev?out.reverse():out}
function materialVariation(id){return {roughness:.55+.4*hash(id+':r'),wear:.08+.55*hash(id+':w'),tint:.85+.15*hash(id+':c'),tilt:(hash(id+':t')-.5)*.04}}

return {hash,sharedEdge,materialVariation};
})();

const module_6=(()=>{
const {hash}=module_7;
// Convex chipped slab, closed indexed mesh, Y-up. Same mesh can feed a static triangle collider.
function chippedSlab({width=2,depth=2,height=.22,seed=1,damage=.5}={}) {
 if(![width,depth,height].every(v=>Number.isFinite(v)&&v>0)) throw Error('Positive finite dimensions required');
 damage=Math.max(.05,Math.min(1,damage));
 const r=k=>hash(`${seed}:${k}`), w=width/2,d=depth/2;
 const corners=[[-w,-d],[-w,d],[w,d],[w,-d]];
 const ring=[];
 for(let i=0;i<4;i++) {const p=corners[i],a=corners[(i+3)%4],b=corners[(i+1)%4];for(const [j,q] of [a,b].entries()){const t=.025+damage*(.035+.13*r(`chip${i}:${j}`));ring.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}
 const positions=[],indices=[],n=ring.length;
 const tiltX=(r('tx')-.5)*height*.3,tiltZ=(r('tz')-.5)*height*.3;
 for(let layer=0;layer<2;layer++)for(let i=0;i<n;i++){const [x,z]=ring[i],y=layer?height+tiltX*x/w+tiltZ*z/d+(r(`y${i}`)-.5)*height*.12:0;positions.push(x,y,z);}
 for(let i=1;i<n-1;i++){indices.push(0,i+1,i,n,n+i,n+i+1);}
 for(let i=0;i<n;i++){const j=(i+1)%n;indices.push(i,n+j,j,i,n+i,n+j);}
 return {positions:new Float32Array(positions),indices:new Uint16Array(indices)};
}
function slabGeometry(THREE,options){const m=chippedSlab(options),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));g.setIndex(new THREE.BufferAttribute(m.indices,1));g.computeVertexNormals();g.computeBoundingSphere();return g;}

return {chippedSlab,slabGeometry};
})();

const module_8=(()=>{
// Reusable, deterministic contours in world coordinates. No Three.js dependency.
function fieldHash(seed, a, b, c = 0) {
  let v = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^
    Math.imul(c | 0, 83492791) ^ seed) | 0;
  v = Math.imul(v ^ (v >>> 16), 2246822507);
  return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
}

function sharedSeamPoint(seed, edgeX, edgeZ, t, axis, length, strength = .055) {
  // Adjacent slabs call this with the SAME absolute edge cell, axis and t.
  const q = Math.round(t * 16), a = Math.round(edgeX * 13), b = Math.round(edgeZ * 13);
  const f = (fieldHash(seed, a + q, b, axis === 'x' ? 1 : 2) - .5) * 2 * strength;
  return axis === 'x' ? [edgeX + f, edgeZ + length * t] :
    [edgeX + length * t, edgeZ + f];
}

function brokenPatch({ x = 0, z = 0, rx = 1, rz = 1, seed = 1, count = 19,
  wear = .27, angle = 0 } = {}) {
  const points = [], co = Math.cos(angle), si = Math.sin(angle);
  for (let i = 0; i < count; i++) {
    const a = (i + (fieldHash(seed, i, 19) - .5) * .28) * Math.PI * 2 / count;
    const r = 1 - wear * (.2 + .8 * fieldHash(seed, i, 31));
    const u = Math.cos(a) * rx * r, v = Math.sin(a) * rz * r;
    points.push([x + u * co - v * si, z + u * si + v * co]);
  }
  return points;
}

function potholeLayers({ x = 0, z = 0, rx = 1, rz = .72, seed = 1 } = {}) {
  const outer = brokenPatch({ x, z, rx: rx * 1.28, rz: rz * 1.23, seed, count: 23, wear: .23 });
  const lip = brokenPatch({ x, z, rx, rz, seed: seed ^ 0x5839, count: 23, wear: .29 });
  const bed = lip.map(([a, b]) => [x + (a - x) * .57, z + (b - z) * .57]);
  const cracks = [];
  for (let n = 0; n < 6; n++) {
    const i = (n * 4 + (fieldHash(seed, n, 8) * 2 | 0)) % lip.length;
    const [a, b] = lip[i], vx = a - x, vz = b - z;
    cracks.push([[a, b], [a + vx * .31 - vz * .09, b + vz * .31 + vx * .09],
      [a + vx * (.56 + fieldHash(seed, n, 9) * .3), b + vz * .67]]);
  }
  return { outer, lip, bed, cracks, bottomDepth: .08 + fieldHash(seed, 13, 29) * .08 };
}

function swampLayers({ x = 0, z = 0, rx = 4.2, rz = 3.5, seed = 1 } = {}) {
  const shore = brokenPatch({ x, z, rx, rz, seed, count: 36, wear: .22 });
  const mud = shore.map(([a, b], i) => [x + (a - x) * (.78 + fieldHash(seed, i, 4) * .07),
    z + (b - z) * (.78 + fieldHash(seed, i, 5) * .07)]);
  const water = shore.map(([a, b], i) => [x + (a - x) * (.56 + fieldHash(seed, i, 6) * .11),
    z + (b - z) * (.56 + fieldHash(seed, i, 7) * .11)]);
  return { shore, mud, water };
}

function roadShoulderOffset(station, lateral, seed = 1) {
  const near = Math.max(0, Math.min(1, (Math.abs(lateral) - 2.05) / 1.95));
  return Math.sign(lateral) * near * near *
    (.10 * Math.sin(station * .47 + seed * .013) +
      .055 * Math.sin(station * 1.73 + seed * .031));
}

return {fieldHash,sharedSeamPoint,brokenPatch,potholeLayers,swampLayers,roadShoulderOffset};
})();

const module_9=(()=>{
const {fieldHash, brokenPatch}=module_8;
const mix=(a,b,t)=>a+(b-a)*t;
function surfaceHistory({seed=1,x=0,z=0,material='concrete',age=.5,wet=.3,heat=0,traffic=.2}={}){
 const h=(n)=>fieldHash(seed,Math.floor(x*4),Math.floor(z*4),n),a=Math.max(0,Math.min(1,age));
 const exposure=.45+.55*h(1),drain=Math.max(0,wet*(.45+.55*h(2)));
 const chip=a*exposure*(material==='concrete'||material==='stone'?.65:.24);
 const rust=(material==='metal'?1:.08)*a*drain*(.4+.6*h(3));
 const rot=(material==='wood'?1:.03)*a*drain*(.45+.55*h(4));
 return {chip,rust,rot,soot:heat*a*(.35+.65*h(5)),moss:drain*a*(1-traffic)*(.3+.7*h(6)),dust:a*(1-wet)*(.3+.7*h(7)),fade:a*exposure*(.2+.5*h(8)),roughness:Math.min(1,.44+a*.28+wet*.11+h(9)*.13)};
}
function jointGrowth({seed=1,x=0,z=0,length=1,wet=.5,traffic=.2,age=.5}={}){
 const strength=wet*age*(1-traffic),out=[];
 for(let i=0;i<Math.ceil(length*3);i++){
  const t=(i+.25+fieldHash(seed,i,3)*.5)/Math.ceil(length*3);
  if(fieldHash(seed,i,4)>strength)continue;
  const side=fieldHash(seed,i,5)<.5?-1:1,height=mix(.02,.22,fieldHash(seed,i,6))*strength;
  out.push({x:x+length*t,z,side,height,root:[x+length*t,z,x+length*t+side*height*.8,z+height*.3]});
 }return out;
}
function dentedPanel({width=2,height=1,depth=.1,seed=1,damage=.3,segments=8}={}){
 const vertices=[],indices=[];
 for(let row=0;row<=2;row++)for(let col=0;col<=segments;col++){
  const u=col/segments,v=row/2,h=fieldHash(seed,col,row);
  const x=(u-.5)*width,z=(v-.5)*height;
  const edge=(v===0||v===1||col===0||col===segments)?1:.3;
  vertices.push(x+(h-.5)*damage*.08*edge,(fieldHash(seed,col,row,7)-.5)*damage*.09,z);
  if(row<2&&col<segments){const a=row*(segments+1)+col;indices.push(a,a+segments+1,a+1,a+1,a+segments+1,a+segments+2);}
 }return {vertices,indices};
}
function debrisAtBreak({seed=1,x=0,z=0,radius=.5,count=9}={}){
 const chips=[];for(let i=0;i<count;i++){
  const a=fieldHash(seed,i,1)*Math.PI*2,r=radius*Math.sqrt(fieldHash(seed,i,2));
  chips.push({x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,size:.015+.065*fieldHash(seed,i,3),rotation:a});
 }return chips;
}
function roofWear({x=0,z=0,width=2,depth=2,seed=1,age=.5,wet=.5}={}){
 const patches=[];for(let i=0;i<Math.ceil(width*depth*.22);i++){
  const px=x+(fieldHash(seed,i,1)-.5)*width,pz=z+(fieldHash(seed,i,2)-.5)*depth;
  if(fieldHash(seed,i,3)>age)continue;
  patches.push({outline:brokenPatch({x:px,z:pz,rx:.08+.24*fieldHash(seed,i,4),rz:.05+.16*fieldHash(seed,i,5),seed:seed+i,count:9}),kind:wet>.4&&fieldHash(seed,i,6)<wet?'moss':'delamination'});
 }return patches;
}

return {surfaceHistory,jointGrowth,dentedPanel,debrisAtBreak,roofWear};
})();

const module_10=(()=>{
const {fieldHash}=module_8;
const clamp=x=>Math.max(0,Math.min(1,x));
function correlatedMotion({seed=1,x=0,z=0,type='foliage',wind=1,wet=0}={}){
 const p=fieldHash(seed,Math.floor(x*3),Math.floor(z*3))*6.28318;
 const f=type==='wire'?.77:type==='cloth'?.42:type==='drip'?1.8:1.13;
 return time=>{const gust=.64+.36*Math.sin(time*.19+p*.7)+.14*Math.sin(time*.53-p);const v=Math.sin(time*f+p)*.66+Math.sin(time*f*1.91-p*.4)*.23+Math.sin(time*f*.41+p*2)*.11;
  return {angle:v*wind*gust*(type==='wire'?.09:type==='cloth'?.18:.13),offset:wet*gust*.015,visible:type==='drip'?Math.sin(time*f+p)>.88:true};};
}
function weatherResponse(history,{rain=0,wind=0,temperature=.5,dt=1}={}){
 const next={...history};next.wet=clamp((history.wet||0)+rain*dt*.32-(1-rain)*dt*(.035+.08*temperature));
 next.dirt=clamp((history.dirt||0)+next.wet*dt*.003-wind*dt*.0005);
 next.fatigue=clamp((history.fatigue||0)+Math.abs(wind)*dt*.0003+Math.max(0,1-temperature)*next.wet*dt*.0004);
 return next;
}
function irregularStain({seed=1,x=0,z=0,kind='rust',length=1,gravity=[0,1],steps=9}={}){
 const path=[];let px=x,pz=z;for(let i=0;i<steps;i++){
  const h=fieldHash(seed,i,Math.floor(x*19+z*13));
  px+=gravity[0]*length/steps+(h-.5)*length*.08;pz+=gravity[1]*length/steps+(fieldHash(seed,i,9)-.5)*length*.07;
  path.push([px,pz]);}return {kind,path,width:.01+.04*fieldHash(seed,steps,2)};
}

return {correlatedMotion,weatherResponse,irregularStain};
})();

const module_11=(()=>{
/* Afterlight Lite • original procedural bath-house fabric. No source-game assets, images or runtime deps.
   Export: makeMaterials(THREE) → twelve MeshStandardMaterial instances, sharing two 512² GPU atlases.
   Nominal UV: 1 repeat per 1.6–1.8 m (6 x 6 ceramic tiles); glass: 0..1 per window. */
const matCache=new WeakMap(), keys=['stone','tile','rim','plaster','brick','steel','rust','lead','glass','wood','gravel','wire'];
const SLOT=128, N=120, PAD=4,W=SLOT*4,TWO=Math.PI*2,fract=x=>x-Math.floor(x),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
function h2(x,y,s){let a=Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^Math.imul(s+1,0x6c8e9cf5);a=Math.imul(a^(a>>>16),0x45d9f3b);a=Math.imul(a^(a>>>16),0x45d9f3b);return ((a^(a>>>16))>>>0)/4294967296;}
const wrap=(x,n)=>(x%n+n)%n;
function inoise(u,v,n,s){const px=u*n,py=v*n,ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,xx=fx*fx*(3-2*fx),yy=fy*fy*(3-2*fy);const l=wrap(ix,n),r=wrap(ix+1,n),b=wrap(iy,n),t=wrap(iy+1,n);return mix(mix(h2(l,b,s),h2(r,b,s),xx),mix(h2(l,t,s),h2(r,t,s),xx),yy);}
const q=[0,0,0,0,0];
function set(r,g,b,delta,height,rough){q[0]=r+delta;q[1]=g+delta;q[2]=b+delta;q[3]=height;q[4]=cl(rough,.10,1);}
const line=(d,w,f)=>1-smooth(w,w+f,Math.abs(d));
// Spatially directed marks, not uniform procedural speckle: source UV Y rises from floor to crown.
function paint(id,u,v,x,y){
 const s=83+id*17,n=inoise(u,v,3,s),m=inoise(u,v,10,s+1),p=inoise(u,v,28,s+3),gr=h2(x,y,s+5),grain=(gr-.5)*6;
 if(id===0){ // Honed limestone: sedimentary clouding, embedded shell traces, shallow pores and damp bedding.
  const band=Math.sin(TWO*(3*v+.34*Math.sin(TWO*u)+.13*Math.sin(TWO*(u+v))+.20*n));
  const vein=line(band+.16, .018,.115)*smooth(.38,.69,m),pore=smooth(.81,.92,gr)*smooth(.48,.74,p);
  const shell=line(Math.abs(Math.sin(TWO*(u*2+v*3+.30*m)))-.94,.015,.055)*smooth(.64,.75,p);
  const wet=smooth(.56,.78,n+.16*(m-.5)),delta=(n-.5)*32+(m-.5)*15+(p-.5)*7+grain-vein*24-pore*24+shell*12-wet*12;
  set(149,150,133,delta,.45+.10*n-.09*vein-.12*pore,.76+.16*m-.2*wet);return;
 }
 if(id===1){ // Glazed faience. Each fired tile has its own tint, diagonal crazing and occasional chipped edge.
  const tx=u*6,ty=v*6,ix=Math.floor(tx),iy=Math.floor(ty),a=fract(tx),b=fract(ty),edge=Math.min(a,1-a,b,1-b),k=h2(ix,iy,11),k2=h2(ix,iy,877);
  const chip=(1-smooth(.035,.15,edge))*smooth(.66,.84,p+.18*(gr-.5))*smooth(.32,.72,k2);
  const face=smooth(.017+chip*.050,.066+chip*.085,edge),bevel=smooth(.03,.13,edge);
  const thin=line(a-.16-.57*b-.047*Math.sin(b*15+k*TWO)-.24*(k-.5),0,.032)*smooth(.43,.73,k2)*smooth(.14,.34,b)*(1-smooth(.63,.95,b));
  const crack=.72*thin,glaze=(p-.5)*5+grain+(m-.5)*8,scum=smooth(.60,.80,n+.09*(p-.5)),firing=(k-.5)*29;
  const tr=84+firing+18*scum+8*(k2-.5),tg=136+firing+8*scum,tb=127+firing-2*scum;
  set(mix(98,tr,face),mix(104,tg,face),mix(91,tb,face),glaze-13*(1-bevel)*face-25*crack-18*chip,.42+.26*bevel-.12*chip-.065*crack+.013*(p-.5),mix(.90,.33+.17*scum+.08*k2+.16*chip,face));return;
 }
 if(id===2){ // Enamel coping: dark twin waterline, small repeating lozenges and warm glazed bullnose.
  const a=fract(u*6),e=Math.min(a,1-a),j=smooth(.016,.055,e),frieze=1-smooth(.087,.102,Math.abs(v-.5));
  const line2=Math.max(line(Math.abs(v-.5)-.130,.008,.008),line(Math.abs(v-.5)-.161,.002,.008));
  const diamond=1-smooth(.38,.48,Math.abs((a-.5)/.48)+Math.abs((v-.5)/.085));const ink=Math.max(line2,frieze*(.80-.80*diamond));
  const chipped=smooth(.69,.86,p)*smooth(.58,.76,n)*.55, pigment=ink*(1-chipped),d=(n-.5)*13+(m-.5)*8+grain+(j-1)*28;
  set(mix(180,65,pigment),mix(174,117,pigment),mix(137,108,pigment),d,.50+.18*j-.04*chipped,.39+.16*n+.19*(1-j));return;
 }
 if(id===3){ // Limewashed walls: buff lime, repaired patches, rising damp, salts, hairline vertical fissures.
  const tide=.17+.10*(inoise(u,.32,5,71)-.5)+.035*(m-.5),water=1-smooth(tide-.06,tide+.025,v);
  const salt=line(v-tide-.018,.003,.020)*smooth(.38,.69,m),peel=smooth(.54,.79,n+.22*(p-.5)),edge=line(n+.22*(p-.5)-.63,.004,.035);
  const streak=smooth(.57,.82,inoise(u,.07,23,51))*(1-smooth(.14,.73,v))*.58;
  const cx=.55+.025*Math.sin(TWO*v*1.4)+.013*Math.sin(TWO*v*4.2),cr=line(u-cx,0,.006)*smooth(.29,.46,v)*(1-smooth(.79,.98,v))*.75;
  const d=(m-.5)*12+(p-.5)*(9+peel*18)+grain+10*salt-12*edge-19*cr;
  set(189-26*water-20*peel-8*streak,183-21*water-17*peel-7*streak,158-8*water-12*peel-6*streak,d,.55-.16*peel+.05*m+.035*p-.065*cr,.86+.10*p);return;
 }
 if(id===4){ // Fine buff clinker brick. Staggered courses, irregular pointing, hairline spalls and salts.
  const cy=v*9,row=Math.floor(cy),t=u*4+(row%2)*.5,b=fract(cy),a=fract(t),col=Math.floor(t)%4,k=h2(col,row,34);
  const e=Math.min(a*1.95,(1-a)*1.95,b,1-b),chip=smooth(.58,.83,p)*.075,face=smooth(.034+chip,.088+chip,e);
  const smoke=smooth(.45,.85,n+.22*(m-.5)),salt=smooth(.62,.83,m+.11*(p-.5))*smooth(.46,.72,n);
  const rr=147+(k-.5)*41-18*smoke,gg=120+(k-.5)*35-10*smoke,bb=94+(k-.5)*23-5*smoke;
  set(mix(153,rr,face)+14*salt,mix(145,gg,face)+17*salt,mix(122,bb,face)+15*salt,(m-.5)*15+(p-.5)*10+grain,.36+.27*face+.04*p,.83+.10*m);return;
 }
 if(id===5||id===6||id===7||id===11){ // Sill, rails, corroded fittings, hammered lead.
  const rust=smooth(id===6?.29:.52,id===6?.64:.77,n+.27*(m-.5)),pits=smooth(.76,.93,gr)*smooth(.43,.77,p);
  const sc=line(Math.sin(TWO*(u*2-v*3+.07*Math.sin(TWO*v))),0,.08)*smooth(.54,.78,m);
  const brush=Math.sin(TWO*(v*46+.17*Math.sin(TWO*u)))*1.8,polish=smooth(.6,.84,m);
  if(id===7){const patina=smooth(.52,.79,n+.18*(m-.5)),rub=smooth(.60,.79,p)*.6;set(74+17*patina+3*rub,79+19*patina,77+13*patina,(n-.5)*20+(m-.5)*15+brush+grain*.8+7*sc+7*rub-9*pits,.50+.06*m-.075*pits,.6+.18*patina+.10*m-.09*rub);return}
  if(id===11){set(78+rust*9,83+rust,76-rust*6,(n-.5)*22+(p-.5)*7+brush+grain*.5,.5+.06*rust-.035*pits,.50+.30*rust);return}
  if(id===6){set(mix(73,130,rust),mix(80,87,rust),mix(69,59,rust),(p-.5)*20+(m-.5)*17+grain*1.4-19*pits+6*sc,.46+.18*rust-.12*pits,.55+.38*rust);return}
  set(mix(72,95,rust),mix(91,90,rust),mix(89,69,rust),(n-.5)*18+(p-.5)*8+grain*.7+brush+8*polish+7*sc-11*pits,.48+.05*rust-.057*pits,.39+.35*rust+.07*m);return;
 }
 if(id===8){ // Original Art Deco sunburst in rippled old crown glass, complete with lead cames and amber medallion.
  const xx=(u-.5)/.45,yy=(v-.21)/.67,r=Math.hypot(xx,yy),theta=Math.atan2(yy,xx);
  const border=Math.min(u,1-u,v,1-v),outside=border<.083||r>.995,segment=wrap(Math.floor(theta/(Math.PI/8)),16);
  const ring=Math.min(Math.abs(r-.33),Math.abs(r-.62),Math.abs(r-.95))*.43,spoke=yy>0&&r>.31?Math.abs(Math.sin(theta*8))*r*.052:1;
  const frame=Math.min(border*.57,Math.abs(border-.073),Math.abs(border-.108),ring,spoke);
  const lead=1-smooth(.005,.014,frame),sun=r<.32&&yy>-.03,ivory=outside||((segment%4===1||segment%4===2)&&r>.61),amber=sun||(r>=.33&&r<.62&&segment%3===1);
  const pat=h2(segment,Math.floor(r*3),21),base=amber?[184,151,81]:ivory?[161,181,150]:pat>.46?[77,144,141]:[94,155,143];
  const ripple=Math.sin(TWO*(v*8+u*2+.25*Math.sin(TWO*u)+.20*m)),d=13*(n-.5)+8*(m-.5)+8*(pat-.5)+7*ripple+grain*.45, l=cl(lead);
  set(mix(base[0]+d,52,l),mix(base[1]+d,64,l),mix(base[2]+d,61,l),0,.47+.045*ripple+.17*l,.23+.42*l+.09*n);return;
 }
 if(id===9){ // Smoked oak slats, washed edges and elliptical knot on one plank.
  const a=u*5,ix=Math.floor(a),b=fract(a),edge=Math.min(b,1-b),face=smooth(.012,.05,edge),kx=b-.44,ky=(v-.63)*2.5;
  const knot=Math.exp(-20*(kx*kx+ky*ky))*(ix===2?1:0),grainLine=Math.sin(TWO*(u*39+.39*Math.sin(TWO*v)+3.2*knot+.15*n));
  const g=grainLine*(3+3*m)+(n-.5)*16+(p-.5)*8+grain*.65,h=(h2(ix,1,40)-.5)*19;
  set(130+h,113+h,87+h,g-25*(1-face)-22*knot,.49+.13*face+.035*grainLine-.05*knot,.62+.18*n);return;
 }
 // Small gravel and exposed aggregate: distance to two nearest irregular pebble centers, not a static noise fill.
 let near=4,second=4,kid=0;const scale=15,px=u*scale,py=v*scale,ix=Math.floor(px),iy=Math.floor(py);
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const dx=ix+i,dy=iy+j,cx=wrap(dx,scale),cy=wrap(dy,scale),ox=.18+.64*h2(cx,cy,93),oy=.18+.64*h2(cx,cy,103),d=(dx+ox-px)**2+(dy+oy-py)**2;if(d<near){second=near;near=d;kid=h2(cx,cy,17)}else if(d<second)second=d;}
 const crown=smooth(.012,.19,Math.sqrt(second)-Math.sqrt(near)),shade=-(Math.sqrt(near)-.25)*10+(m-.5)*15+grain;
 set(94+30*kid,97+20*kid,82+19*kid,shade-14*(1-crown),.35+.27*crown+.03*p,.83+.10*m);
}
function build(THREE){
 const color=new Uint8Array(W*W*4),packed=new Uint8Array(W*W*4),height=new Float32Array(N*N),rough=new Uint8Array(N*N),rgb=new Uint8Array(N*N*3);
 for(let id=0;id<keys.length;id++){
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const j=y*N+x;paint(id,(x+.5)/N,(y+.5)/N,x,y);rgb[j*3]=cl(Math.round(q[0]),0,255);rgb[j*3+1]=cl(Math.round(q[1]),0,255);rgb[j*3+2]=cl(Math.round(q[2]),0,255);height[j]=q[3];rough[j]=Math.round(255*q[4]);}
  const ox=(id%4)*SLOT,oy=Math.floor(id/4)*SLOT,k=2.7;
  for(let yy=0;yy<SLOT;yy++)for(let xx=0;xx<SLOT;xx++){const x=wrap(xx-PAD,N),y=wrap(yy-PAD,N),j=y*N+x,d=(ox+xx+(oy+yy)*W)*4,le=y*N+wrap(x-1,N),ri=y*N+wrap(x+1,N),dn=wrap(y-1,N)*N+x,up=wrap(y+1,N)*N+x,nx=(height[le]-height[ri])*k,ny=(height[dn]-height[up])*k,i=1/Math.hypot(nx,ny,1);
   color[d]=rgb[j*3];color[d+1]=rgb[j*3+1];color[d+2]=rgb[j*3+2];color[d+3]=255;packed[d]=(nx*i*.5+.5)*255+.5;packed[d+1]=(ny*i*.5+.5)*255+.5;packed[d+2]=(i*.5+.5)*255+.5;packed[d+3]=rough[j];}
 }
 function data(bytes,kind,srgb){const t=new THREE.DataTexture(bytes,W,W,THREE.RGBAFormat,THREE.UnsignedByteType);t.name='Bath house / '+kind;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.flipY=false;t.needsUpdate=true;return t}
 return [data(color,'original albedo',true),data(packed,'normal + perceptual roughness',false)];
}
const chunk=`
uniform vec2 alFabCell;
float alFabHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float alFabField(vec2 uv){vec2 p=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);return mix(mix(alFabHash(p),alFabHash(p+vec2(1.,0.)),f.x),mix(alFabHash(p+vec2(0.,1.)),alFabHash(p+1.),f.x),f.y);}
vec4 alFabric(sampler2D tex,vec2 u){
 #if __VERSION__ >= 300
  // Compute derivatives BEFORE fract; limit coarse mips/spatial support to this cell to avoid atlas leaks.
  float rho=120.*max(length(dFdx(u)),length(dFdy(u)));
  float lod=clamp(log2(max(1.,rho)),0.,5.);
  float lo=max(4./128.,.51*exp2(ceil(lod))/128.);
  vec2 a=clamp((4.+120.*fract(u))/128.,vec2(lo),vec2(1.-lo));
  return textureLod(tex,(alFabCell+a)*.25,lod);
 #else
  return texture2D(tex,(alFabCell+(4.+120.*fract(u))/128.)*.25);
 #endif
}
`;
function makeMaterials(THREE){
 if(matCache.has(THREE))return matCache.get(THREE);
 const [albedo,nrm]=build(THREE),out={},wetMode={value:0},wetSource={value:new THREE.Vector3(-7,4.3,1)},met=[.03,.07,.075,0,0,.70,.53,.68,.05,.03,0,.79],ns=[.75,.80,.66,.57,.78,.55,.85,.40,.42,.53,.76,.30];
 function hook(mat,id){mat.userData.afterlightKey=keys[id];mat.userData.atlasCell=id;
  mat.onBeforeCompile=shader=>{shader.uniforms.alFabCell={value:new THREE.Vector2(id%4,Math.floor(id/4))};
   shader.uniforms.alWetMode=wetMode;shader.uniforms.alWetSource=wetSource;
   shader.uniforms.alWetAllowed={value:[0,1,2,4].includes(id)?1:0};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAlWetWorld;')
    .replace('#include <project_vertex>',`vec4 alQ=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        alQ=instanceMatrix*alQ;
      #endif
      vAlWetWorld=(modelMatrix*alQ).xyz;
      #include <project_vertex>`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+chunk+'\nvarying vec3 vAlWetWorld;uniform float alWetMode,alWetAllowed;uniform vec3 alWetSource;')
    .replace('#include <map_fragment>',`vec4 alPaint=alFabric(map,vMapUv);diffuseColor.rgb*=alPaint.rgb;
    float alAge=alFabField(vMapUv*.43+alFabCell*7.3);diffuseColor.rgb*=mix(vec3(.92,.94,.91),vec3(1.065,1.04,1.035),alAge);
    float alWet=0.;vec3 alFloor=vec3(0.,1.,0.);
    if(alWetMode>.01&&alWetAllowed>.5 && vAlWetWorld.y>-.20 && vAlWetWorld.y<.25){
       vec3 alN=normalize(cross(dFdx(vAlWetWorld),dFdy(vAlWetWorld))+vec3(0.,.0000001,0.));alFloor=alN*sign(alN.y+.00001);
       vec2 alXZ=vAlWetWorld.xz;float alPool=alFabField(alXZ*.60)*.64+alFabField(alXZ*1.47+vec2(4.2,8.3))*.36;
       alWet=smoothstep(.42,.74,alPool)*smoothstep(.69,.94,alFloor.y)*(1.-smoothstep(.025,.25,vAlWetWorld.y))*alWetMode;
       diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.75,.77),alWet);
    }`)
    .replace('#include <roughnessmap_fragment>',`vec4 alPacked=alFabric(normalMap,vNormalMapUv);float roughnessFactor=mix(clamp(roughness*alPacked.a,.09,1.),.15,alWet*.85);`)
    .replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\s*\(\s*normalMap\s*,\s*vNormalMapUv\s*\)/g,'alPacked'))
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=alPaint.rgb;\nif(alWet>.01){vec3 alV=normalize(cameraPosition-vAlWetWorld),alL=normalize(alWetSource-vAlWetWorld);float alG=pow(max(max(0.,dot(reflect(-alV,alFloor),alL)),0.),32.);totalEmissiveRadiance+=vec3(.12,.31,.30)*alG*alWet*.57;}');
  };mat.customProgramCacheKey=()=> 'afterlight-fabric-wet-2';
  mat.clone=function(){return hook(new this.constructor().copy(this),id)};return mat;
 }
 keys.forEach((key,id)=>{const glass=key==='glass',mat=new THREE.MeshStandardMaterial({name:'Afterlight Lite • '+key,color:0xffffff,roughness:1,metalness:met[id],map:albedo,normalMap:nrm,normalScale:new THREE.Vector2(ns[id],ns[id]),emissive:glass?0xffffff:0x000000,emissiveIntensity:glass?.55:0,side:glass?THREE.DoubleSide:THREE.FrontSide,transparent:glass,opacity:glass?.92:1,depthWrite:!glass});mat.forceSinglePass=true;out[key]=hook(mat,id);});
 const info={version:1,atlasWidth:W,atlasHeight:W,contentWidth:N,padding:PAD,mapCount:2,baseBytes:W*W*4*2,gpuBytesWithFullMipChains:((4*W*W-1)/3)*4*2,sizeScope:'RGBA8 texture allocations only; not total GPU/process memory',nominalUvMeters:1.65};
 Object.defineProperties(out,{atlasInfo:{value:Object.freeze(info)},setWet:{value:(on,source)=>{wetMode.value=on?1:0;if(source?.length>=3)wetSource.value.set(source[0],source[1],source[2]);}},dispose:{value:()=>{if(matCache.get(THREE)!==out)return;Object.values(out).forEach(m=>m.dispose());albedo.dispose();nrm.dispose();matCache.delete(THREE);}}});matCache.set(THREE,out);return out;
}

return {makeMaterials};
})();

const module_12=(()=>{
// Cast-iron exhaust assemblies: authored geometry and analytic light paths. No maps or RTTs.
// The pupil of both the floor and the fog is the very same swept-blade profile and rotor phase.
// Aperture projection is analytical: it is not a shadow pass or a reflection of the entire room.
function makeHorrorFans(T,scene,mat,room,layout){
 const meta={fans:0,style:'day',visible:false,draws:0,drawsWhenVisible:0,dedicatedTextures:0,renderTargets:0,bladeCount:5,placements:[],triangles:0,angle:0};
 let dead=false,enabled=false;
 const root=new T.Group();root.name='Industrial exhaust · horror only';root.visible=false;
 const mounts=[],id=typeof room==='string'?room:room?.id;
 if(id==='pump'&&layout?.bounds){
  const nodes=layout.nodes||[],g=nodes.find(n=>n.id==='G'),h=nodes.find(n=>n.id==='H'),b=layout.bounds,sp=layout.spawn;
  if(g&&h){
   const x=b.minX-.18+.228;let z=g.z-.48;
   if(sp&&Math.abs(g.x-sp.x)>.8)z=g.z+Math.min(.85,Math.max(-.87,(g.z-sp.z)*(x-g.x)/(g.x-sp.x)));
   mounts.push({name:'Вытяжка западного обхода',x,y:1.92,z,yaw:Math.PI*.5,r:1.27,reach:Math.min(6.18,Math.max(3.7,(g.x-x)*1.70)),skew:.066,speed:.39,phase:.31});
   if(layout.stats?.mode===2){
    const e=nodes.find(n=>n.id==='E'),portal=layout.stats?.portals?.find(p=>p.edge==='EH');
    if(e&&portal)mounts.push({name:'Верхняя вытяжка над проходом',x:portal.x,y:3.64,z:portal.z+.231,yaw:0,r:.91,reach:Math.max(3.45,Math.min(5.2,h.z-portal.z+1.1)),skew:-.080,speed:-.49,phase:1.18});
   }
  }
 }else if(id==='pool'){
  // The approved far portal ends at y=4.48; its blank upper spandrel ends at 7.53.
  // This high exhaust fits between them. Its wet floor patch ends at z=-11.68 on the deck, not over the water.
  mounts.push({name:'Верхняя вытяжка купального зала',x:0,y:6.00,z:-16.66,yaw:0,r:1.12,reach:4.98,skew:.10,speed:.215,phase:1.27});
 }else if(id==='laundry'&&layout?.bounds){
  // Drying air exhaust, east of the far wood doorway; neither it nor its light blocks the aisle.
  mounts.push({name:'Вытяжка сушильной галереи',x:2.96,y:2.63,z:layout.bounds.minZ-.16+.225,yaw:0,r:1.32,reach:7.00,skew:-.15,speed:-.31,phase:.62});
 }
 const tickers=[],geos=new Set(),mats=new Set();let last=0;
 const out={setStyle(style){if(dead)return;enabled=style===true||style===1||style==='horror'||style==='night'||style==='dark';root.visible=enabled;meta.visible=enabled&&mounts.length>0;meta.style=enabled?'horror':'day';meta.draws=enabled?meta.drawsWhenVisible:0;},update(t){if(dead||!Number.isFinite(t))return;last=t;if(!enabled)return;for(let i=0;i<tickers.length;i++){const o=tickers[i],a=(o.p+o.s*t)%(2*Math.PI);o.rot.rotation.z=a;o.angle.value=a;if(i===0)meta.angle=a;}},dispose(){if(dead)return;dead=true;if(mounts.length)scene.remove(root);for(const g of geos)g.dispose();for(const m of mats)m.dispose();meta.visible=false;meta.draws=0;},stats:meta};
 if(!mounts.length)return out;scene.add(root);
 const P=Math.PI,V=2*P,N=5,vec=(x,y,z)=>[x,y,z];const dark=[.029,.050,.055],iron=[.067,.103,.105],machined=[.20,.285,.268],edge=[.25,.38,.35],oxide=[.14,.081,.052],bolt=[.25,.172,.088],bladeBase=[.088,.147,.146];
 const tint=(c,k)=>c.map(a=>a*k),lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);};
 function bucket(){return {p:[],n:[],c:[]};}
 function tri(B,a,b,c,co){const n=unit(cross(sub(b,a),sub(c,a)));for(const pt of [a,b,c]){B.p.push(...pt);B.n.push(...n);B.c.push(...co);}}
 function quad(B,a,b,c,d,co){tri(B,a,b,c,co);tri(B,a,c,d,co);}
 function geo(B){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(B.n,3));g.setAttribute('color',new T.Float32BufferAttribute(B.c,3));g.computeBoundingSphere();geos.add(g);return g;}
 function at(r,a,z,x=0,y=0){return[x+r*Math.cos(a),y+r*Math.sin(a),z];}
 function spin(B,profile,cols,ns=64,cx=0,cy=0){for(let i=0;i<ns;i++){const a=V*i/ns,b=V*(i+1)/ns,wear=.93+.07*Math.sin(i*2.32);
  for(let j=0;j<profile.length-1;j++){const [r0,z0]=profile[j],[r1,z1]=profile[j+1];quad(B,at(r0,a,z0,cx,cy),at(r1,a,z1,cx,cy),at(r1,b,z1,cx,cy),at(r0,b,z0,cx,cy),tint(cols[j]||cols[0],wear));}}}
 function loop(B,r,wire,z,col,ns=64){const prof=[];for(let i=0;i<=6;i++){const a=V*i/6;prof.push([r+wire*Math.cos(a),z+wire*Math.sin(a)]);}spin(B,prof,[col],ns);}
 function rod(B,a,b,r,col,ns=6){const v=unit(sub(b,a)),rx=unit(cross(v,Math.abs(v[2])>.86?[0,1,0]:[0,0,1])),ry=cross(v,rx),pt=(v,t)=>v.map((x,i)=>x+r*(rx[i]*Math.cos(t)+ry[i]*Math.sin(t)));for(let j=0;j<ns;j++){const q=V*j/ns,t=V*(j+1)/ns;quad(B,pt(a,q),pt(b,q),pt(b,t),pt(a,t),col);}}
 const shell=bucket(),blade=bucket();
 // Deep throat, bevel, shoulder and rolled lip; a ragged ring of restrained brass fixing nuts.
 spin(shell,[[.975,.032],[.975,.215],[1.015,.270],[1.072,.281],[1.095,.252],[1.16,.246],[1.194,.205],[1.197,.056],[1.14,.015]],[dark,iron,machined,edge,iron,oxide,iron,dark]);
 loop(shell,1.097,.012,.264,edge);loop(shell,1.168,.009,.221,machined);loop(shell,.982,.013,.235,iron);
 for(let j=0;j<14;j++){const a=(j+.5)*V/14,p=at(1.136,a,0);spin(shell,[[.033,.235],[.033,.269],[.027,.277],[.001,.277]],[oxide,bolt,machined],6,p[0],p[1]);}
 // Stepped hub of the nonrotating guard and shallow domed ribs; the grille is real, not pixels.
 for(const r of [.56,.82])loop(shell,r,.010,.306+(1-r)*.070,iron,56);
 for(let i=0;i<9;i++){const a=V*i/9+.17,p=at(.195,a,.368),q=at(.55,a+.040,.346),z=at(.987,a+.058,.274);rod(shell,p,q,.011,iron);rod(shell,q,z,.011,machined);}
 spin(shell,[[.202,.332],[.202,.373],[.174,.391],[.085,.408],[.001,.405]],[dark,iron,machined,iron],36);
 for(let i=0;i<3;i++){const a=(i+.3)*V/3,z=at(.126,a,.410);spin(shell,[[.012,.407],[.012,.418],[.001,.420]],[bolt,iron],6,z[0],z[1]);}
 const center=s=>.035+.66*s-.19*s*s,half=s=>.110+.205*Math.sin(P*s)+.109*s;
 // Five individually curved sheet-metal paddles. The analytical profiles below match these boundaries.
 for(let k=0;k<N;k++){const theta=V*k/N;function bp(s,q,back){
   const rr=.168+.788*s,ang=theta+center(s)+q*half(s),z=.155+.044*Math.sin(P*s)+q*(.046-.019*s)+.018*Math.cos(q*P*.48);
   return at(rr,ang,z-(back?.021:0));}
  for(let i=0;i<14;i++){const sa=i/14,sb=(i+1)/14;for(let j=0;j<5;j++){const q=-1+.4*j,u=q+.4,s=(sa+sb)*.5;
   const col=j===0?lerp(iron,machined,.46+.14*Math.sin(s*P)):j===4?lerp(bladeBase,iron,.45):tint(bladeBase,.78+.27*s+.13*Math.sin(2.34*k+s*4.));
   quad(blade,bp(sa,q,false),bp(sb,q,false),bp(sb,u,false),bp(sa,u,false),col);
   quad(blade,bp(sa,u,true),bp(sb,u,true),bp(sb,q,true),bp(sa,q,true),dark);}
   quad(blade,bp(sa,-1,true),bp(sb,-1,true),bp(sb,-1,false),bp(sa,-1,false),oxide);
   quad(blade,bp(sa,1,false),bp(sb,1,false),bp(sb,1,true),bp(sa,1,true),iron);}
  for(let j=0;j<5;j++){const q=-1+.4*j,u=q+.4;quad(blade,bp(1,q,true),bp(1,u,true),bp(1,u,false),bp(1,q,false),machined);}
  for(const rad of [.255,.300]){const xy=at(rad,theta+center((rad-.168)/.788)-.075,.234);spin(blade,[[.013,.226],[.013,.24],[.001,.242]],[bolt,iron],6,xy[0],xy[1]);}
 }
 spin(blade,[[.01,.104],[.269,.116],[.254,.22],[.174,.265],[.005,.278]],[dark,oxide,iron,machined],32);
 const gs=geo(shell),gr=geo(blade),disc=new T.CircleGeometry(.978,80);geos.add(disc);
 const common={fog:true,depthTest:true};
 const fog=()=>({...T.UniformsUtils.clone(T.UniformsLib.fog||{})});
 const metal=new T.ShaderMaterial({...common,name:'Exhaust / cast iron and swept sheet',vertexColors:true,side:T.DoubleSide,uniforms:fog(),
 vertexShader:`#include <fog_pars_vertex>
 varying vec3 C,N,V,K;void main(){C=color;N=normalMatrix*normal;vec4 mvPosition=modelViewMatrix*vec4(position,1.);V=-mvPosition.xyz;K=mat3(viewMatrix)*normalize(vec3(-.46,.72,.46));gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,fragmentShader:`#include <fog_pars_fragment>
 varying vec3 C,N,V,K;void main(){vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(V);float f=1.-abs(dot(n,v)),key=max(0.,dot(n,normalize(K))),spec=pow(max(max(0.,dot(n,normalize(normalize(K)+v))),0.),18.);
 gl_FragColor=vec4(C*(.34+.86*key+.21*f)+vec3(.11,.20,.18)*spec,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`});mats.add(metal);
 const back=new T.ShaderMaterial({...common,name:'Exhaust / recessed louvred backlight',side:T.FrontSide,uniforms:fog(),vertexShader:`#include <fog_pars_vertex>
 varying vec2 p;void main(){p=position.xy;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,fragmentShader:`#include <fog_pars_fragment>
 varying vec2 p;void main(){float rr=length(p),rim=1.-smoothstep(.59,1.02,rr),stack=abs(fract((p.y+.13*p.x)*4.55)-.5),louver=mix(.62,1.,smoothstep(.035,.095,stack));float pat=.87+.095*sin(3.6*p.x+2.5*p.y)+.047*cos(5.4*p.y-.7)+.028*sin(12.*p.x-p.y);vec3 c=mix(vec3(.084,.174,.169),vec3(.44,.72,.61),(.25+.71*rim)*(.85+.15*p.y));gl_FragColor=vec4(c*louver*pat,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`});mats.add(back);
 // Normalize all optical coordinates by the fan radius. z points into the room, y is up.
 // Ring, blade mesh and shader share their radial extent, angular sweep, five-fold pitch and angle.
 const pupil=`
 uniform float phase;uniform vec4 optic;
 float iris(vec2 q,float soft){
  float r=length(q),s=clamp((r-.168)/.788,0.,1.),sweep=.035+.66*s-.19*s*s,halfBlade=.110+.205*sin(3.14159265*s)+.109*s;
  float delta=abs(mod(atan(q.y,q.x)-phase-sweep+.62831853,1.25663706)-.62831853);
  float solid=(1.-smoothstep(halfBlade-soft,halfBlade+soft,delta))*(1.-smoothstep(.956-soft*.50,.956+soft*.50,r));
  solid=max(solid,1.-smoothstep(.248-soft*.4,.267+soft*.3,r));
  return (1.-solid)*(1.-smoothstep(.965-soft*.55,.975+soft*.55,r));
 }
 vec2 backproject(vec3 p){return (p.xy-vec2(optic.y,-optic.z)*p.z)/max(.01,1.+optic.w*p.z);}
 `;
 const vshared=`
 uniform vec3 source,side,normalFan;uniform float radius;
 varying vec3 localP,eye;
 void positions(){vec3 d=cameraPosition-source;eye=vec3(dot(d,side),d.y,dot(d,normalFan))/radius;localP=position;}`;
 const volVertex=`#include <fog_pars_vertex>
 attribute vec2 limits;varying vec2 seg;`+vshared+`
 void main(){positions();seg=limits;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`;
 const volFrag=`#include <fog_pars_fragment>
 varying vec3 localP,eye;varying vec2 seg;`+pupil+`
 void gate(inout float start,float a,float b){if(b>.00001)start=max(start,-a/b);}
 float density(vec3 p){float u=clamp(p.z/optic.x,0.,1.);float penumbra=.026+.125*u;float shaft=iris(backproject(p),penumbra)*(.91-.28*u);return shaft*smoothstep(.015,.12,p.z)*(1.-smoothstep(.49,1.,u));}
 void main(){vec3 vv=localP-eye;float exitT=length(vv);if(exitT<.001)discard;vec3 d=vv/exitT;
  float w=1.025+optic.w*eye.z,dx=eye.x-optic.y*eye.z,dy=eye.y+optic.z*eye.z,start=0.;
  gate(start,eye.z-seg.x,d.z);gate(start,seg.y-eye.z,-d.z);gate(start,w+dx,optic.w*d.z+d.x-optic.y*d.z);gate(start,w-dx,optic.w*d.z-d.x+optic.y*d.z);gate(start,w+dy,optic.w*d.z+d.y+optic.z*d.z);gate(start,w-dy,optic.w*d.z-d.y-optic.z*d.z);
  float span=exitT-start;if(span<.002)discard;vec3 from=eye+d*start,ray=d*span;float v=span*(.2777778*density(from+.11270*ray)+.4444444*density(from+.5*ray)+.2777778*density(from+.88730*ray));
  float a=1.-exp(-.31*v*(.84+.38*max(0.,-d.z)));if(a<.001)discard;
  #if defined(USE_FOG) && defined(FOG_EXP2)
   a*=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
  #endif
  gl_FragColor=vec4(.38,.74,.66,min(.36,a));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
 const floorVertex=`#include <fog_pars_vertex>
 `+vshared+`void main(){positions();vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`;
 const floorFrag=`#include <fog_pars_fragment>
 varying vec3 localP,eye;`+pupil+`
 void main(){vec3 p=localP;float u=clamp(p.z/optic.x,0.,1.);vec2 spot=backproject(p);
  float transmitted=iris(spot,.07+.10*u)*(1.-smoothstep(.75,1.,u))*.52;
  // Separate view-dependent mirror image on an irregular wet area. Only this fan is reflected.
  vec3 ray=normalize(p-eye);ray.y=-ray.y;float mirror=0.;
  if(ray.z<-.03){float t=-p.z/ray.z;vec2 hit=p.xy+ray.xy*t;
   hit+=vec2(.019*sin(p.z*15.+p.x*.8)+.008*cos(p.z*31.),.015*sin(p.x*7.-p.z*1.5));
   float edgeR=1.-smoothstep(.025,.085,abs(length(hit)-1.04));mirror=(.78*iris(hit,.108)+.20*edgeR)*(.18+.54*pow(abs(1.-min(1.,abs(ray.y))),2.));}
  float ripple=.91+.06*cos(p.z*23.5+p.x*1.5)+.027*cos(p.z*41.-p.x*.3);
  float width=1.62+.30*sin(p.z*1.36)+.17*cos(p.z*3.65);float wet=(1.-smoothstep(width-.29,width+.16,abs(p.x-optic.y*p.z+.22*sin(p.z*.75))))*smoothstep(.05,.42,p.z)*(1.-smoothstep(.82,1.,u));
  float value=(transmitted*.71+mirror*ripple)*wet;if(value<.001)discard;gl_FragColor=vec4(.38,.66,.56,min(.70,value));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
 const faces=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
 function cells(len,skew,down,exp){const p=[],seg=[],ind=[];for(let i=0;i<4;i++){const s=i*len/4,t=(i+1)*len/4,k=p.length/3;for(const z of [s,t]){const w=1.025+exp*z;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(skew*z+a*w,-down*z+b*w,z);seg.push(s,t);}}for(const a of faces)ind.push(k+a);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('limits',new T.Float32BufferAttribute(seg,2));g.setIndex(ind);g.computeBoundingSphere();geos.add(g);return g;}
 for(const o of mounts){
  const frame=new T.Group();frame.name=o.name;frame.position.set(o.x,o.y,o.z);frame.rotation.y=o.yaw;frame.scale.setScalar(o.r);root.add(frame);
  const mech=new T.Group();mech.scale.z=.44/o.r;frame.add(mech);
  const casing=new T.Mesh(gs,metal),rot=new T.Mesh(gr,metal),lamp=new T.Mesh(disc,back);casing.name='Bolted casing · wire guard';rot.name='Five cambered blades and spindle';lamp.name='Recessed light behind the rotor';lamp.position.z=.029;mech.add(lamp,casing,rot);
  const angle={value:o.phase},L=o.reach/o.r,down=o.y/(.71*o.reach),exp=.22/L;
  const u={...fog(),phase:angle,optic:{value:new T.Vector4(L,o.skew,down,exp)},source:{value:new T.Vector3(o.x,o.y,o.z)},side:{value:new T.Vector3(Math.cos(o.yaw),0,-Math.sin(o.yaw))},normalFan:{value:new T.Vector3(Math.sin(o.yaw),0,Math.cos(o.yaw))},radius:{value:o.r}};
  const vm=new T.ShaderMaterial({...common,name:'Exhaust · blade-cut haze',uniforms:u,vertexShader:volVertex,fragmentShader:volFrag,blending:T.AdditiveBlending,side:T.BackSide,transparent:true,depthWrite:false});
  const fm=new T.ShaderMaterial({...common,name:'Wet floor · rotating gobo and reflection',uniforms:u,vertexShader:floorVertex,fragmentShader:floorFrag,blending:T.AdditiveBlending,side:T.FrontSide,transparent:true,depthWrite:false});
  mats.add(vm);mats.add(fm);const vg=cells(L,o.skew,down,exp),beam=new T.Mesh(vg,vm);beam.name='Volumetric shell · rotating pupil';beam.renderOrder=10;frame.add(beam);
  const yf=(.024-o.y)/o.r,farX=o.skew*L,w=2.48;const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([-w,yf,.045,-w+farX,yf,L,w+farX,yf,L,w,yf,.045],3));fg.setIndex([0,1,2,0,2,3]);fg.computeBoundingSphere();geos.add(fg);
  const floor=new T.Mesh(fg,fm);floor.name='Wet projected light below fan';floor.renderOrder=4;frame.add(floor);rot.rotation.z=o.phase;
  tickers.push({rot,angle,p:o.phase,s:o.speed});meta.placements.push({name:o.name,at:[o.x,o.y,o.z],normal:[Math.sin(o.yaw),0,Math.cos(o.yaw)],diameter:2*o.r*1.19,bladeSpeed:o.speed,reach:o.reach});
  meta.triangles+=gs.attributes.position.count/3+gr.attributes.position.count/3+disc.index.count/3+vg.index.count/3+2;
 }
 meta.fans=mounts.length;meta.drawsWhenVisible=mounts.length*5;meta.angle=tickers[0].p;
 return out;
}

return {makeHorrorFans};
})();

const module_13=(()=>{
// Original world-space window haze. One draw for all fixed openings, no texture and no capture.
// Opaque geometry depth-tests each cell's exit surface. This approximates obstruction in the cell;
// it is not a shadow map, a full participating-media solver, or a screen-space overlay.
function makeWindowHaze(T,scene,anchors=[],profile='default'){
 const SPANS=4,position=[],origin=[],axis=[],side=[],shape=[],slot=[],index=[];
 const v3=(v)=>v&&[Number(v[0]??v.x),Number(v[1]??v.y),Number(v[2]??v.z)];
 const count={anchors:0,skipped:0,segments:0,draws:0,triangles:0,geometryBytes:0,renderTargets:0,textureCount:0,style:'daylight',styleChanges:0};
 const faces=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
 if(!Array.isArray(anchors))anchors=[];
 for(let ai=0;ai<anchors.length;ai++){
  const anchor=anchors[ai],a=v3(anchor?.at),b=v3(anchor?.to),raw=Number(anchor?.width);
  if(!a||!b||!a.every(Number.isFinite)||!b.every(Number.isFinite)||!Number.isFinite(raw)||raw<=0){count.skipped++;continue;}
  const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(len<.30){count.skipped++;continue;}
  const w=Math.max(.12,Math.min(12,raw)),dz=[(b[0]-a[0])/len,(b[1]-a[1])/len,(b[2]-a[2])/len];
  const horizontal=Math.hypot(dz[0],dz[2]),dx=horizontal>.0001?[dz[2]/horizontal,0,-dz[0]/horizontal]:[1,0,0];
  const dy=[dz[1]*dx[2]-dz[2]*dx[1],dz[2]*dx[0]-dz[0]*dx[2],dz[0]*dx[1]-dz[1]*dx[0]];
  const salt=((a[0]*.731+a[2]*.429+ai*.637)%6.283185+6.283185)%6.283185;
  // Each sub-frustum is independently depth-tested. All are one opaque-depth-aware additive draw.
  for(let j=0;j<SPANS;j++){
   const base=position.length/3,z0=j*len/SPANS,z1=(j+1)*len/SPANS;
   for(const z of [z0,z1]){
    const u=z/len,rx=w*(.50+.29*u),ry=w*(.32+.235*u);
    for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const x=sx*rx,y=sy*ry;position.push(a[0]+dx[0]*x+dy[0]*y+dz[0]*z,a[1]+dx[1]*x+dy[1]*y+dz[1]*z,a[2]+dx[2]*x+dy[2]*y+dz[2]*z);
     origin.push(...a);axis.push(...dz);side.push(...dx);shape.push(z0,z1,len,w);slot.push(salt);
    }
   }
   for(const k of faces)index.push(base+k);
  }
  count.anchors++;
 }
 let object=null,geometry=null,material=null,dead=false;
 const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog||{}),uNight:{value:0},uTime:{value:0},uWinter:{value:profile==='winter'?1:0}};
 if(index.length){
  geometry=new T.BufferGeometry();for(const [key,data,n] of [['position',position,3],['aSource',origin,3],['aAxis',axis,3],['aSide',side,3],['aCell',shape,4],['aSalt',slot,1]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geometry.setIndex(index);geometry.computeBoundingSphere();
  material=new T.ShaderMaterial({name:'Angled window light · finite haze',transparent:true,depthTest:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,fog:true,uniforms,
   vertexShader:`
   #include <common>
   #include <fog_pars_vertex>
   attribute vec3 aSource,aAxis,aSide;
   attribute vec4 aCell;
   attribute float aSalt;
   varying vec3 vPoint,vEye;
   varying vec4 vCell;
   varying float vSalt;
   void main(){
    vec3 z=aAxis,x=aSide,y=cross(z,x);
    vec3 dp=position-aSource,eye=cameraPosition-aSource;
    vPoint=vec3(dot(dp,x),dot(dp,y),dot(dp,z));vEye=vec3(dot(eye,x),dot(eye,y),dot(eye,z));
    vCell=aCell;vSalt=aSalt;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
   fragmentShader:`
   #include <common>
   #include <fog_pars_fragment>
   uniform float uNight,uTime,uWinter;
   varying vec3 vPoint,vEye;
   varying vec4 vCell;
   varying float vSalt;
   // Intersect (a+b*t >= 0) for a ray which ends at the known exit surface of a convex cell.
   void enterPlane(inout float lo,float a,float b){if(b>.00001)lo=max(lo,-a/b);}
   float medium(vec3 p){
    float u=clamp(p.z/vCell.z,0.,1.);
    vec2 r=vec2(.50+.29*u,.32+.235*u)*vCell.w;
    vec2 q=p.xy/r;
    // A broad light with feathered borders, not a solid cone or a camera-facing sprite.
    vec2 edge=1.-smoothstep(vec2(.31,.32),vec2(1.,1.),abs(q));
    float dist=(1.-smoothstep(.43,1.,u))*(.99-.20*u)*smoothstep(-.015,.052,u);
    // Penumbrae from two mullions and a transom broaden then dissolve away from the window.
    float shadowWidth=.050+.14*u;
    vec2 m=abs(vec2(abs(q.x)-.39,q.y-.14));
    vec2 bars=1.-smoothstep(vec2(.020),vec2(shadowWidth),m);
    float panes=1.-(.66-.50*u)*max(bars.x,bars.y*.81);
    float variation=.92+.055*sin(q.y*4.+u*8.+vSalt+uTime*.095)+.025*cos(q.x*5.1-u*11.+uTime*.07);
    return edge.x*edge.y*dist*panes*variation;
   }
   void main(){
    vec3 path=vPoint-vEye;
    float distanceToExit=length(path);if(distanceToExit<.001)discard;
    vec3 d=path/distanceToExit;
    float sx=.29*vCell.w/vCell.z,sy=.235*vCell.w/vCell.z;
    float wx=.50*vCell.w+sx*vEye.z,wy=.32*vCell.w+sy*vEye.z;
    float t=0.;
    enterPlane(t,vEye.z-vCell.x,d.z);
    enterPlane(t,vCell.y-vEye.z,-d.z);
    enterPlane(t,wx-vEye.x,sx*d.z-d.x);enterPlane(t,wx+vEye.x,sx*d.z+d.x);
    enterPlane(t,wy-vEye.y,sy*d.z-d.y);enterPlane(t,wy+vEye.y,sy*d.z+d.y);
    float span=distanceToExit-t;if(span<.002)discard;
    // Three fixed Gaussian-quadrature samples replace a ray-march. No history or auxiliary textures.
    vec3 start=vEye+t*d,stepV=d*span;
    float integral=span*((5./18.)*medium(start+.1127017*stepV)+(8./18.)*medium(start+.5000000*stepV)+(5./18.)*medium(start+.8872983*stepV));
    float forward=.81+.50*pow(max(max(0.,-d.z),0.),2.7);
    float opacity=1.-exp(-integral*forward*mix(.093,mix(.259,.375,uWinter),uNight));
    #ifdef USE_FOG
     #ifdef FOG_EXP2
      opacity*=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
     #else
      opacity*=1.-smoothstep(fogNear,fogFar,vFogDepth);
     #endif
    #endif
    if(opacity<.0008)discard;
    vec3 day=vec3(.96,.82,.58),night=mix(vec3(.37,.89,.84),vec3(.59,.92,.86),uWinter);
    vec3 beam=mix(day,night,uNight)*(.94+.055*cos(vSalt));
    gl_FragColor=vec4(beam,min(opacity,.40));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  object=new T.Mesh(geometry,material);object.name='Window shafts · finite world volumes';object.renderOrder=9;object.castShadow=false;object.receiveShadow=false;object.matrixAutoUpdate=false;scene.add(object);
  count.segments=count.anchors*SPANS;count.triangles=index.length/3;count.draws=1;count.geometryBytes=geometry.index.array.byteLength+Object.values(geometry.attributes).reduce((s,a)=>s+a.array.byteLength,0);
 }
 function setStyle(style){
  if(dead)return;
  const key=style===false||style==='off'||style==='none'?'off':style===true||style===1||style==='horror'||style==='night'||style==='dark'||style==='хоррор'?'horror':'daylight';
  if(key!==count.style){count.styleChanges++;count.style=key;}
  uniforms.uNight.value=key==='horror'?1:0;if(object)object.visible=key!=='off';count.draws=object&&key!=='off'?1:0;
 }
 function update(t){if(!dead&&Number.isFinite(t))uniforms.uTime.value=t%32000;}
 function dispose(){if(dead)return;dead=true;if(object){scene.remove(object);geometry.dispose();material.dispose();}count.draws=0;}
 return {setStyle,update,dispose,stats:count};
}

return {makeWindowHaze};
})();

const module_14=(()=>{
// Authored for Afterlight Lite. No source-game bitmaps, code or remote assets.
// update() receives seconds; pass "low" or {mobile:true} for analytic reflections only.
function makeWater(THREE,scene,{reflectionSize=256}={}){
 const T=THREE, H=-.52, sig=Math.min(512,Math.max(64,Math.floor(+reflectionSize||0))), hiAllowed=Number(reflectionSize)>0;
 const matProj=new T.Matrix4(), fog=T.UniformsUtils.clone(T.UniformsLib.fog||{});
 const uniforms={...fog,time:{value:0},waterMirror:{value:null},mirrorMatrix:{value:matProj},hasMirror:{value:0},mirrorSize:{value:sig}};
 const shade=new T.ShaderMaterial({name:'Quiet water / hall',uniforms,fog:true,depthTest:true,depthWrite:false,transparent:true,side:T.FrontSide,extensions:{derivatives:true},
 vertexShader:`
 #include <common>
 #include <fog_pars_vertex>
 varying vec3 waterWorld;
 void main(){vec4 world=modelMatrix*vec4(position,1.);waterWorld=world.xyz;vec4 mvPosition=viewMatrix*world;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,
 fragmentShader:`
 #include <common>
 #include <fog_pars_fragment>
 uniform float time,hasMirror,mirrorSize;uniform sampler2D waterMirror;uniform mat4 mirrorMatrix;
 varying vec3 waterWorld;
 float fleck(vec2 p){return fract(sin(dot(p,vec2(73.156,19.791)))*15873.511);}
 // A damp wall leaks in only two places. Each wave dies out before the next pulse.
 vec2 dropwave(vec2 c,float t,float bias){
  vec2 rel=c;float r=length(rel),a=fract(t*.238+bias)*4.2;
  float d=r-a*.37,band=exp(-34.*d*d)*exp(-1.00*a)*smoothstep(.04,.23,a)*(1.-smoothstep(1.65,2.6,r));
  return rel/max(.045,r)*cos(d*33.)*band*.046;
 }
 float bar(float x,float w){return 1.-smoothstep(w,w+max(.012,fwidth(x)),abs(x));}
 vec3 oldGlass(vec3 P,vec3 ray){
  vec3 bg=mix(vec3(.040,.059,.058),vec3(.104,.149,.146),clamp(ray.y*.77+.14,0.,1.));
  // A cheap, view-dependent projection of the west-wall window arcade (low preset).
  if(ray.x<-.014){
   float t=(-8.86-P.x)/ray.x;
   vec3 hit=P+max(0.,t)*ray;
   float loc=mod(hit.z,5.50)-2.75,h=hit.y-1.18;
   float arch=3.72+sqrt(max(0.,1.-loc*loc/(1.95*1.95)))*2.05;
   float ww=max(.024,fwidth(hit.y)*1.5+fwidth(loc));
   float glass=(1.-smoothstep(1.95-ww,1.95+ww,abs(loc)))*smoothstep(-ww,ww,h)*(1.-smoothstep(arch-ww,arch+ww,h))*(1.-smoothstep(15.74,16.04,abs(hit.z)));
   float lead=max(bar(loc,.036),max(bar(abs(loc)-.98,.023),max(bar(h-1.32,.025),bar(h-3.70,.033))));
   float lit=.83+.14*sin(floor(hit.z/5.50)*2.15);
   bg+=glass*(1.-.87*lead)*lit*mix(vec3(.37,.50,.52),vec3(.78,.77,.61),smoothstep(.0,3.7,h)*.66);
  }
  return bg;
 }
 void main(){
  vec3 P=waterWorld,V=normalize(cameraPosition-P);vec2 p=P.xz;float t=time;
  float f1=dot(p,vec2(2.04,.77))+t*.79,f2=dot(p,vec2(-1.03,2.55))-t*.59,f3=dot(p,vec2(4.13,-1.31))+t*1.04;
  vec2 g=vec2(.032,.012)*cos(f1)+vec2(-.011,.027)*cos(f2)+vec2(.012,-.004)*cos(f3);
  g+=dropwave(p-vec2(-3.77,3.25),t,.13)+dropwave(p-vec2(3.,-7.74),t,.69);
  vec3 N=normalize(vec3(-g.x,1.,-g.y)),ray=reflect(-V,N);
  float ndv=clamp(dot(N,V),0.,1.),fres=.070+.81*pow(max(1.-ndv,0.),3.45);
  float shore=max(0.,min(5.70-abs(p.x),11.0-abs(p.y))),depth=.57+.86*smoothstep(0.,2.1,shore)+.16*sin(p.y*.16);
  vec3 refr=refract(-V,N,.750);
  vec2 bed=p+refr.xz*depth/max(.24,-refr.y),uv=bed*2.85;
  vec2 gc=abs(fract(uv+.5)-.5);float aa=max(.008,max(fwidth(uv.x),fwidth(uv.y))*.55);
  float joint=1.-smoothstep(.017-aa,.019+aa,min(gc.x,gc.y));joint*=1.-smoothstep(.30,.85,aa);
  float age=fleck(floor(uv+.5));float laneW=abs(mod(bed.x+1.83,3.66)-1.83);
  float lane=(1.-smoothstep(.040,.065+fwidth(laneW),laneW))*(1.-smoothstep(9.23,9.48,abs(bed.y)));
  float caustic=sin(bed.x*3.3+sin(bed.y*2.1+t*.32))*.48+sin(bed.y*3.8+bed.x*.5-t*.21)*.52;
  float ribbon=smoothstep(.78,1.,caustic)*(1.-smoothstep(1.5,5.,shore));
  vec3 ceramic=mix(vec3(.115,.204,.172),vec3(.153,.247,.194),age);
  ceramic=mix(ceramic,vec3(.038,.080,.074),joint*.62+lane*.40);
  ceramic+=ribbon*vec3(.030,.038,.019);
  float transmission=exp(-depth*.53/max(.56,ndv));
  vec3 substrate=mix(vec3(.019,.057,.058),ceramic,transmission);
  vec3 mirrored;
  if(hasMirror>.5){
   vec4 h=mirrorMatrix*vec4(P,1.);
   vec2 uvR=h.xy/max(.0001,h.w);
   float a=clamp(.39+.72*(1.-ndv),.4,1.);
   uvR+=vec2(g.x+.30*g.y,g.y-.2*g.x)*(.012+.014*a);
   vec2 edge=min(uvR,1.-uvR);float valid=step(.001,h.w)*smoothstep(.001,.027,min(edge.x,edge.y));
   // Clamp filtering to the rendered rectangle; never sample the target while rendering it.
   vec2 clampUV=clamp(uvR,vec2(.6/mirrorSize),vec2(1.-.6/mirrorSize));
   vec3 actual=texture2D(waterMirror,clampUV).rgb;
   if(valid>.999)mirrored=actual;else mirrored=mix(oldGlass(P,ray),actual,valid);
  }else mirrored=oldGlass(P,ray);
  vec3 halfv=normalize(normalize(vec3(-.69,.58,-.25))+V);
  float glint=pow(max(max(0.,dot(N,halfv)),0.),150.)*(.20+.14*sin(f2)*sin(f2));
  vec3 color=mix(substrate,mirrored,fres)+glint*vec3(.90,.82,.64);
  color+=vec3(.008,.013,.012)*exp(-shore*9.)*(.7+.3*sin(p.y*3.7+f1));
  // Leave a real sightline to the hall mesh: the submerged markers, sides and real tiles are not hidden by this shader.
  float realBed=(.43+.28*ndv)*transmission*(1.-fres);
  gl_FragColor=vec4(max(color,vec3(0.)),clamp(1.-realBed,.46,.996));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`});
 const geom=new T.PlaneGeometry(11.40,22,1,1);geom.rotateX(-Math.PI/2);
 const mesh=new T.Mesh(geom,shade);mesh.name='Still water • basin';mesh.position.y=H;mesh.receiveShadow=false;mesh.castShadow=false;mesh.renderOrder=2;scene.add(mesh);
 const dropGeom=new T.BufferGeometry();dropGeom.setAttribute('position',new T.Float32BufferAttribute([-3.77,.13,3.25,3.,.69,-7.74],3));
 const dropMat=new T.ShaderMaterial({name:'Two ceiling leaks',uniforms:{time:uniforms.time},transparent:true,depthTest:true,depthWrite:false,
  vertexShader:`uniform float time;varying float opacity;void main(){float age=fract(time*.238+position.y)*4.2,fall=clamp((age-3.48)/.72,0.,1.);opacity=smoothstep(3.48,3.62,age)*.52;
   vec4 mv=modelViewMatrix*vec4(position.x,2.25*(1.-fall*fall),position.z,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(26./max(1.,-mv.z),1.,2.9);if(opacity<.001)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying float opacity;void main(){vec2 d=(gl_PointCoord-.5)*vec2(2.8,1.9);float a=max(0.,1.-dot(d,d));gl_FragColor=vec4(.56,.65,.60,a*opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const droplets=new T.Points(dropGeom,dropMat);droplets.name='A pair of leaking joints';droplets.frustumCulled=false;droplets.renderOrder=3;mesh.add(droplets);
 const rc=new T.PerspectiveCamera(),eye=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(),at=new T.Vector3(),qcam=new T.Quaternion(),lastEye=new T.Vector3(),lastQ=new T.Quaternion();
 const projected=new T.Matrix4(),lastProj=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
 const plane=new T.Plane(),normal=new T.Vector3(0,1,0),clip=new T.Vector4(),q=new T.Vector4(),vp=new T.Vector4(),sc=new T.Vector4();
 let target=null,pending=true,last=-1e10,disposed=false,broken=false,busy=false,lastRenderer=null;
 const stats={captures:0,skipped:0,targetAllocations:0,errors:0,mode:'analytic'};
 const sign=x=>x<0?-1:1;
 const analytic=(quality)=>quality===false||quality===0||quality==='low'||quality==='mobile'||quality==='fallback'||quality==='off'||(quality&&typeof quality==='object'&&(quality.mobile===true||quality.reflections===false||quality.quality==='low'||quality.tier==='low'||quality.planar===false));
 function update(time,renderer,camera,quality){
  if(disposed||busy)return;uniforms.time.value=Number.isFinite(time)?time:0;
  if(!hiAllowed||broken||!renderer||!camera?.isPerspectiveCamera||analytic(quality)||renderer.xr?.isPresenting){uniforms.hasMirror.value=0;stats.mode='analytic';pending=true;return;}
  camera.updateWorldMatrix(true,false);eye.setFromMatrixPosition(camera.matrixWorld);
  if(eye.y<=H+.035){uniforms.hasMirror.value=0;pending=true;stats.mode='analytic';return;}
  const now=globalThis.performance?.now?.()??Date.now();camera.getWorldQuaternion(qcam);
  const changed=pending||eye.distanceToSquared(lastEye)>.0036||Math.abs(qcam.dot(lastQ))<.999989||!lastProj.equals(camera.projectionMatrix);
  if(!changed||now-last<1000/15){stats.skipped++;return;}
  if(lastRenderer&&renderer!==lastRenderer){uniforms.hasMirror.value=0;stats.mode='analytic';return;}
  if(renderer.getRenderTarget()){stats.skipped++;return;} // Do not nest in a caller-owned mirror, shadow or post-process pass.
  lastRenderer=renderer;last=now;
  // Plane reflection of the eye, forward and up. Copy all projection parameters, including asymmetric frusta.
  camera.getWorldDirection(dir);dir.y=-dir.y;up.setFromMatrixColumn(camera.matrixWorld,1).normalize();up.y=-up.y;
  rc.position.set(eye.x,2*H-eye.y,eye.z);rc.up.copy(up);rc.lookAt(at.copy(rc.position).add(dir));rc.layers.mask=camera.layers.mask;
  rc.near=camera.near;rc.far=camera.far;rc.updateMatrixWorld(true);rc.projectionMatrix.copy(camera.projectionMatrix);
  projected.copy(bias).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  plane.set(normal,-H).applyMatrix4(rc.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const a=rc.projectionMatrix.elements;
  q.set((sign(clip.x)+a[8])/a[0],(sign(clip.y)+a[9])/a[5],-1,(1+a[10])/a[14]);
  const dot=clip.dot(q);if(!Number.isFinite(dot)||Math.abs(dot)<1e-5){uniforms.hasMirror.value=0;pending=true;return;}
  clip.multiplyScalar(2/dot);a[2]=clip.x;a[6]=clip.y;a[10]=clip.z+1-.002;a[14]=clip.w;rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
  const prev=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()??0,mip=renderer.getActiveMipmapLevel?.()??0;
  const wasVisible=mesh.visible,wasXR=renderer.xr?.enabled,wasShadow=renderer.shadowMap?.autoUpdate,clear=renderer.autoClear,scissorOn=renderer.getScissorTest();
  renderer.getViewport(vp);renderer.getScissor(sc);const gl=renderer.getContext(),wasDepth=gl.getParameter(gl.DEPTH_WRITEMASK);busy=true;
  try{
   if(!target){target=new T.WebGLRenderTarget(sig,sig,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:true,stencilBuffer:false});target.texture.name='Hall · pool reflection';target.texture.generateMipmaps=false;stats.targetAllocations++;}
   mesh.visible=false;if(renderer.xr)renderer.xr.enabled=false;if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(target);renderer.setScissorTest(false);renderer.autoClear=false;
   // Three may have disabled depth writes for a transparent final draw. A target binding doesn't reset that mask.
   renderer.state?.buffers?.depth?.setMask(true);renderer.clear(true,true,false);renderer.render(scene,rc);
   uniforms.waterMirror.value=target.texture;uniforms.hasMirror.value=1;matProj.copy(projected);
   lastEye.copy(eye);lastQ.copy(qcam);lastProj.copy(camera.projectionMatrix);pending=false;stats.captures++;stats.mode='planar';
  }catch(_){broken=true;uniforms.hasMirror.value=0;stats.errors++;stats.mode='analytic';}
  finally{
   mesh.visible=wasVisible;if(renderer.xr)renderer.xr.enabled=wasXR;if(renderer.shadowMap)renderer.shadowMap.autoUpdate=wasShadow;renderer.autoClear=clear;
   renderer.setRenderTarget(prev,face,mip);renderer.state?.buffers?.depth?.setMask(wasDepth);
   // Binding an existing target restores its own viewport, including atlas/cubemap subrects.
   // For the canvas, preserve the caller's logical viewport/scissor across the extra pass.
   if(!prev){renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(scissorOn);}
   busy=false;
  }
 }
 function dispose(){if(disposed)return;disposed=true;scene.remove(mesh);target?.dispose();target=null;uniforms.waterMirror.value=null;geom.dispose();shade.dispose();dropGeom.dispose();dropMat.dispose();}
 return {mesh,update,dispose,stats,invalidate(){pending=true;}};
}

return {makeWater};
})();

const module_15=(()=>{
/* Afterlight Lite – original procedural bath-house architecture. Coordinates in metres.
 * Dependency injected by caller. No models, artwork, data, or code copied from the reference. */
function makeHall(THREE, scene, supplied = {}, opts={}) {
 // Forge adapters register semantic source equipment in authored coordinates, not renderer batch names.
 // x,z = footprint centre; y = bottom; w/h/d are local metres before the Y yaw (+Z face). Day retains its own meshes.
 const forge=opts?.forge===true,equipment=[];
 const registerForge=(id,family,x,y,z,yaw,w,h,d,role)=>equipment.push({id,family,x,y,z,yaw,scale:[w/1.5,h/2.25,d/1.1],role});

  const materials = {...supplied}, fallback = {stone:0xb6af9b,tile:0x92a69b,rim:0xbfc2af,plaster:0xb8aa8b,brick:0x835e45,steel:0x364344,rust:0x775644,lead:0x273d3c,glass:0xaac9bc,wood:0x66523b,gravel:0x645f52,wire:0x343634};
  for (const [k,v] of Object.entries(fallback)) if (!materials[k]) materials[k]=new THREE.MeshStandardMaterial({color:v,roughness:k==='glass'?.27:.77,metalness:['steel','rust','wire','lead'].includes(k)?.31:0,...(k==='glass'?{transparent:true,opacity:.27,depthWrite:false}: {})});
  const hall=new THREE.Group(); hall.name='The bath hall · built in metres';scene.add(hall);
  const colliders=[], groups=new Map(), solids=new Map(), V=THREE.Vector3, OBJ=new THREE.Object3D(), up=new V(0,1,0), dir=new V(), normal=new V(), face=new V();
  const unitBox=new THREE.BoxGeometry(1,1,1), unitRound=new THREE.CylinderGeometry(1,1,1,8,1,false), bead=new THREE.TorusGeometry(1,.105,5,12), bezels=new THREE.SphereGeometry(1,7,4);
  const primitive={B:unitBox,R:unitRound,O:bead,S:bezels}; const PI=Math.PI,UV=1.60;
  function inst(kind,mat,x,y,z,sx,sy,sz,quat) {
    if(sx<=0||sy<=0||sz<=0)return;
    const key=kind+':'+mat;if(!groups.has(key))groups.set(key,{kind,mat,transforms:[]});
    OBJ.position.set(x,y,z); OBJ.scale.set(sx,sy,sz); OBJ.quaternion.set(0,0,0,1);if(quat)OBJ.quaternion.copy(quat);
    OBJ.updateMatrix();groups.get(key).transforms.push(OBJ.matrix.clone());
  }
  function cell(m){if(!solids.has(m))solids.set(m,{pos:[],uv:[],norm:[]});return solids.get(m);}
  // Flat normals with metre-scale world UVs; no stretched tiles on a 34 m wall, no per-tile geometry.
  function tri(m,a,b,c,reference,customUV){
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    normal.set(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);
    if(normal.lengthSq()<1e-15)return;
    let idx=[0,1,2];if(reference&&normal.x*reference[0]+normal.y*reference[1]+normal.z*reference[2]<0){normal.negate();idx=[0,2,1]}
    normal.normalize();const g=cell(m), pts=[a,b,c], nx=Math.abs(normal.x),ny=Math.abs(normal.y),nz=Math.abs(normal.z);
    for(const j of idx){const p=pts[j];g.pos.push(...p);g.norm.push(normal.x,normal.y,normal.z);if(customUV)g.uv.push(...customUV[j]);else if(ny>=nx&&ny>=nz)g.uv.push(p[0]/UV,-p[2]/UV);else if(nx>nz)g.uv.push((normal.x>0?-1:1)*p[2]/UV,p[1]/UV);else g.uv.push((normal.z>0?1:-1)*p[0]/UV,p[1]/UV);}
  }
  function quad(m,a,b,c,d,out) { tri(m,a,b,c,out);tri(m,a,c,d,out) }
  // A convex polygon in (horizontal,height), extruded along X or Z.
  function prism(m,axis,depth0,depth1,poly) {
    const at=(p,w)=>axis==='x'?[w,p[1],p[0]]:[p[0],p[1],w],A=poly.map(p=>at(p,depth0)),B=poly.map(p=>at(p,depth1)),n=poly.length;
    const center=[0,0,0];for(const p of [...A,...B])for(let j=0;j<3;j++)center[j]+=p[j]/(2*n);
    const extent=(p,q,r)=>[0,1,2].map(i=>(p[i]+q[i]+r[i])/3-center[i]);
    for(let i=1;i<n-1;i++){tri(m,A[0],A[i],A[i+1],extent(A[0],A[i],A[i+1]));tri(m,B[0],B[i],B[i+1],extent(B[0],B[i],B[i+1]))}
    for(let i=0;i<n;i++){let j=(i+1)%n;quad(m,A[i],A[j],B[j],B[i],extent(A[i],A[j],B[j]))}
  }
  function boxM(m,x,y,z,w,h,d){if(Math.min(w,h,d)<=0)return;prism(m,'z',z-d/2,z+d/2,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]])}
  function box(m,x,y,z,w,h,d){if(Math.min(w,h,d)<=0)return;if(Math.max(w,h,d)>1.45&&['tile','plaster','stone','brick','wood','rim','gravel'].includes(m))boxM(m,x,y,z,w,h,d);else inst('B',m,x,y,z,w,h,d)}
  function rod(m,a,b,r,flat=0){dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=dir.length();if(len<1e-6)return;const q=new THREE.Quaternion().setFromUnitVectors(up,dir.multiplyScalar(1/len));inst(flat?'B':'R',m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,flat?r*2:r,len,flat||r,q)}
  const rotY=new THREE.Quaternion().setFromAxisAngle(up,PI*.5);
  function ring(m,normalX,x,y,z,r){inst('O',m,x,y,z,r,r,r,normalX?rotY:null)}
  function rivet(m,x,y,z,r){inst('S',m,x,y,z,r,r,r)}
  function obstacle(x,z,w,d){colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2})}
  function arcBand(m,axis,a,b,mid,sy,ri,ry,ro,rh,n=15,stoneJoints=false){
    let stoneCount=0;
    for(let i=0;i<n;i++){
      const cut=stoneJoints?.0075:0,t0=PI*i/n+cut,t1=PI*(i+1)/n-cut,km=stoneJoints&&i===(n>>1)?1.055:1;
      const pp=[[mid+ri*Math.cos(t0),sy+ry*Math.sin(t0)],[mid+ri*Math.cos(t1),sy+ry*Math.sin(t1)],[mid+ro*Math.cos(t1),sy+rh*km*Math.sin(t1)],[mid+ro*Math.cos(t0),sy+rh*km*Math.sin(t0)]];
      prism(m,axis,a,b+(km>1?(b>a?.055:-.055):0),pp);stoneCount++;
    }
    return stoneCount;
  }
  function spandrel(m,axis,a,b,mid,sy,extent,rise,top){
    const n=15;for(let i=0;i<n;i++){const u=PI*i/n,v=PI*(i+1)/n,x1=mid+extent*Math.cos(u),x2=mid+extent*Math.cos(v);prism(m,axis,a,b,[[x1,sy+rise*Math.sin(u)],[x2,sy+rise*Math.sin(v)],[x2,top],[x1,top]])}
  }
  function beamLoop(m,pts,r){for(let i=0;i<pts.length-1;i++)rod(m,pts[i],pts[i+1],r)}
  function chap(m,axis,w,c,y,cr,yr,n,r){const P=[];for(let j=0;j<=n;j++){const t=PI*j/n;P.push(axis==='x'?[w,y+yr*Math.sin(t),c+cr*Math.cos(t)]:[c+cr*Math.cos(t),y+yr*Math.sin(t),w])};beamLoop(m,P,r)}
  // Single-face, world-facing glazing pane, authored with 0–1 UVs (no opaque blocking shadow).
  function pane(x,c,y0,y1,half,m='glass'){
    const pts=[[x,y0,c-half],[x,y1,c-half],[x,y1,c+half],[x,y0,c+half]],uvw=[[0,0],[0,1],[1,1],[1,0]];
    tri(m,pts[0],pts[1],pts[2],[1,0,0],uvw.slice(0,3));tri(m,pts[0],pts[2],pts[3],[1,0,0],[uvw[0],uvw[2],uvw[3]]);
  }
  const zi=[-16.5,-11,-5.5,0,5.5,11,16.5], centers=[-13.75,-8.25,-2.75,2.75,8.25,13.75];

  // Wet ceramic deck, fully modelled basin below water: four walls, cove, submerged lane motifs.
  for(const x of [-7.35,7.35])boxM('tile',x,-.16,0,3.30,.32,34);
  for(const z of [-14,14])boxM('tile',0,-.16,z,11.4,.32,6);
  boxM('tile',0,-1.89,0,11.40,.18,22.00);
  for(const x of [-5.76,5.76]){boxM('tile',x,-.91,0,.12,1.82,22.18);boxM('lead',x<0?-5.686:5.686,-.50,0,.014,.088,21.98);boxM('rim',x<0?-5.90:5.90,.018,0,.40,.036,22.5)}
  for(const z of [-11.06,11.06]){boxM('tile',0,-.91,z,11.4,1.82,.12);boxM('lead',0,-.50,z<0?-10.991:10.991,11.36,.088,.014);boxM('rim',0,.018,z<0?-11.2:11.2,11.42,.036,.4)}
  for(const x of [-3.66,0,3.66]){
    boxM('lead',x,-1.792,0,.14,.012,18.70);
    for(const z of [-9.34,9.34])boxM('lead',x,-1.789,z,1.07,.014,.16);
    for(const z of [-10.995,10.995]){boxM('lead',x,-1.18,z,.11,.7,.010);boxM('lead',x,-1.19,z,.58,.1,.010)}
  }
  for(const s of [-1,1]){ // long deck drainage channels, separate cast-metal slats catch side light
    boxM('lead',s*6.19,-.002,0,.15,.015,23.1);
    for(let i=0;i<102;i++)box('steel',s*6.19,.011,-11.42+i*.226,.137,.014,.018);
  }

  // West elevation: a REAL opening behind each window; fanlights and masonry surround leave rays free.
  boxM('stone',-8.90,.48,0,.42,.96,34);boxM('brick',-8.90,1.04,0,.39,.16,34);
  boxM('stone',-8.73,1.12,0,.59,.11,34);boxM('rim',-8.67,1.192,0,.55,.07,34);
  for(let idx=0;idx<centers.length;idx++){
    const z=centers[idx],left=-8.95,sg=4.90,r=1.95,ey=2.05;
    for(const sign of [-1,1]){boxM('plaster',left,3.045,z+sign*2.38,.46,3.69,.74);boxM('brick',-8.64,3.04,z+sign*2.032,.18,3.77,.19);boxM('stone',-8.53,4.90,z+sign*2.052,.37,.16,.39)}
    spandrel('plaster','x',-9.16,-8.77,z,sg,2.20,2.31,7.64);
    for(const sz of [-1,1])boxM('plaster',left,6.265,z+sz*2.47,.46,2.75,.58);
    arcBand('brick','x',-9.13,-8.56,z,sg,1.94,2.03,2.19,2.29,15,true);
    arcBand('stone','x',-8.59,-8.50,z,sg,2.16,2.25,2.25,2.34,17);
    chap('lead','x',-8.91,z,sg,1.926,2.025,16,.044);
    for(const sign of [-1,1])box('lead',-8.94,3.05,z+sign*1.94,.072,3.73,.065);
    for (const off of [-.974,0,.974])box('lead',-8.93,3.045,z+off,.074,3.73,.047);
    for(const y of [2.40,3.61,4.90])box('lead',-8.935,y,z,.075,.05,3.88);
    for(const t of [PI/6,PI/3,PI/2,PI*2/3,PI*5/6])rod('lead',[-8.93,sg,z],[-8.93,sg+2.01*Math.sin(t),z+1.92*Math.cos(t)],.025);
    chap('lead','x',-8.94,z,sg,.94,.98,10,.020);
    // Some glazing survives; no pane covers more than one segment and none casts a shadow.
    for(let j=0;j<4;j++)for(let row=0;row<3;row++){
      const bit=(idx*29+j*7+row*11)%13;if(bit>5||((idx===1||idx===4)&&row===1))continue;
      pane(-8.985,z-1.458+j*.974,1.23+row*1.222,2.378+row*1.222,.467);
    }
    // Genuine reveals and chipped corners below the opening: ragged embedded masonry, not generic noise.
    if(idx===1||idx===3||idx===4){const cy=.63,cz=z+(idx%2?-1.3:.68),pts=[[.0,.21],[.26,.29],[.47,.18],[.65,.21],[.79,.04],[.46,-.02],[.32,-.17],[.04,-.12],[-.09,.00]];for(let j=1;j<pts.length-1;j++)tri('brick',[-8.679,cy+pts[0][1],cz+pts[0][0]],[-8.679,cy+pts[j][1],cz+pts[j][0]],[-8.679,cy+pts[j+1][1],cz+pts[j+1][0]],[1,0,0])}
  }
  for(const z of zi){
    boxM('stone',-8.62,.40,z,.62,.80,.81);boxM('plaster',-8.71,3.91,z,.50,6.00,.49);
    for(const [y,w,h,d] of [[.89,.71,.16,.72],[1.02,.62,.10,.63],[6.82,.63,.14,.66],[7.01,.76,.17,.78],[7.23,.82,.22,.89]])box('stone',-8.63,y,z,w,h,d);
    box('lead',-8.49,5.55,z,.035,2.35,.085);
  }
  for(const x of [-8.80,8.82]){
    boxM('brick',x,7.68,0,.43,.28,34);
    for(const [y,w,h] of [[7.42,.63,.10],[7.55,.68,.095],[7.85,.71,.13]])boxM('stone',x,y,0,w,h,34);
  }

  // Right-hand veranda, recessed rooms, working stair flight, repeated and independently modelled ironwork.
  boxM('plaster',8.97,3.83,0,.31,7.66,34);boxM('tile',8.78,.76,0,.12,1.52,34);
  boxM('stone',8.71,1.55,0,.19,.12,34);boxM('brick',8.78,3.62,0,.17,.22,34);
  const yB=3.84, xEdge=6.86, S0=-8.2, S1=-15.0, xSt=7.63, xRight=8.76;
  boxM('stone',7.245,3.72,0,.77,.24,33.50);
  boxM('stone',8.245,3.72,(16.75+S0)/2,1.23,.24,16.75-S0);
  boxM('stone',8.245,3.72,(-16.75+S1)/2,1.23,.24,S1+16.75);
  for(const [x,y,w,h,m] of [[6.84,3.62,.13,.28,'brick'],[6.79,3.79,.22,.10,'stone'],[6.79,3.87,.245,.07,'rim']])boxM(m,x,y,0,w,h,33.6);
  for(const z of zi){const x=7.045;
    box('stone',x,.16,z,.54,.32,.55);box('stone',x,.345,z,.46,.075,.46);
    inst('R','steel',x,1.73,z,.145,2.71,.145);inst('R','rust',x,.52,z,.196,.20,.196);
    for(const yp of [.695,.75,2.83,2.91,3.13])inst('R','rust',x,yp,z,.179,.055,.179);
    box('stone',x,3.14,z,.42,.125,.43);box('stone',x,3.30,z,.58,.15,.63);obstacle(x,z,.46,.46);
    for(const side of [-1,1]){rod('steel',[x,2.82,z+side*.12],[x,3.56,z+side*.86],.052,.054);ring('rust',true,x,3.32,z+side*.43,.131)}
    box('plaster',8.65,5.67,z,.35,3.42,.42);box('stone',8.62,4.12,z,.46,.33,.52);
  }
  for(let i=0;i<centers.length;i++){
    const z=centers[i];
    if(i!==0){
      for(const off of [-1.24,1.16]){
        boxM('lead',8.677,1.25,z+off,.055,2.36,1.07);boxM('wood',8.635,1.18,z+off,.04,2.16,.88);
        for(const offset of [-.22,.22]){box('wood',8.602,.71,z+off+offset,.04,.77,.275);box('wood',8.602,1.59,z+off+offset,.04,.69,.275)}
        box('stone',8.60,2.465,z+off,.15,.12,1.20);rivet('rust',8.57,1.10,z+off+.29,.040);
      }
    }
    // Shallow scalloped cast-metal braces under the balcony, not opaque wall panels across the walk.
    arcBand('steel','x',6.952,7.034,z,2.55,2.52,.94,2.55,1.005,13);
    for(const s of [-1,1])box('steel',7.022,2.54,z+s*2.54,.095,.36,.08);
    // High blind lunette in the rear east facade; deep vertical shadow in the recess is geometry.
    boxM('lead',8.765,5.24,z,.025,2.05,3.03);
    for(const sign of [-1,1])box('stone',8.667,5.21,z+sign*1.58,.18,1.97,.16);
    arcBand('stone','x',8.595,8.72,z,6.185,1.50,.74,1.69,.89,11,true);
    for(const off of [-.95,0,.95])box('wood',8.698,5.25,z+off,.10,1.99,.057);
    box('wood',8.69,5.55,z,.10,.073,2.99);
    // Six rail panels per bay, genuine repeatable wrought-iron pattern: uprights, diagonals, diamond eyelets.
    for(let j=0;j<7;j++){const zz=z-2.46+j*.82;rod('steel',[6.87,3.91,zz],[6.87,4.79,zz],j===0?.033:.020);
      if(j<6){const mid=zz+.41;ring('rust',true,6.87,4.29,mid,.104);rod('steel',[6.87,4.11,zz+.05],[6.87,4.42,mid],.014);rod('steel',[6.87,4.42,mid],[6.87,4.11,zz+.77],.014);}
    }
  }
  for(const yi of [4.02,4.51,4.78])rod(yi===4.78?'wood':'steel',[6.87,yi,-16.63],[6.87,yi,16.64],yi===4.78?.059:.024);
  for(const z of [-16.62,16.62]){rod('wood',[6.87,4.78,z],[8.76,4.78,z],.056);for(let i=0;i<=5;i++)rod('steel',[6.89+i*.346,3.91,z],[6.89+i*.346,4.76,z],.022)}
  for(let j=0;j<20;j++){const step=(S0-S1)/20,z=S0-(j+.5)*step,h=yB*(j+1)/20;boxM('stone',(xSt+xRight)/2,h-.095,z,xRight-xSt,.19,step+.006);box('rim',(xSt+xRight)/2,h-.016,z+step*.44,xRight-xSt,.032,.074)}
  for(const x of [xSt+.025,xRight-.04]){rod('steel',[x,.91,S0],[x,yB+.91,S1],.036);rod('rust',[x,-.08,S0],[x,yB-.08,S1],.074,.078);
    for(let step=0;step<=20;step+=4){const zz=S0+(S1-S0)*step/20,hy=yB*step/20;rod('steel',[x,hy,zz],[x,hy+.9,zz],.024)}
  }

  // Spanning roof with parallel chord trusses, gusset plates, purlins, slightly open ridge lantern.
  const roofY=x=>7.70+2.96*(1-(Math.abs(x)/8.93)**1.7);
  for(const z of zi){
    const pts=[];for(let j=0;j<=16;j++){const x=-8.83+j*(17.66/16),y=roofY(x);pts.push([x,y,z])}
    for(let j=0;j<16;j++){const a=pts[j],b=pts[j+1],la=[a[0],a[1]-.48,z],lb=[b[0],b[1]-.48,z];
      rod('steel',a,b,.084,.116);rod('steel',la,lb,.062,.088);rod(j%4===0?'rust':'steel',j%2?la:a,j%2?b:lb,.030,.048);
      if(j%2===0){rod('steel',a,la,.030,.044);rivet('rust',a[0],a[1]-.16,z+.074,.061)}
    }
    for(const sign of [-1,1]){const x=sign*8.40,y=roofY(x);box('rust',x,7.68,z,.46,.23,.33);rod('steel',[sign*8.43,7.25,z],[sign*7.00,roofY(7)-.47,z],.072,.098)}
    rod('wire',[-7.98,7.95,z],[7.98,7.95,z],.024);rod('wire',[0,7.95,z],[0,10.05,z],.020);
  }
  for(const x of [-8.08,-6.03,-3.85,-1.36,0,1.36,3.85,6.03,8.08])rod('wood',[x,roofY(x)+.075,-16.95],[x,roofY(x)+.075,16.95],.064,.085);
  for(let j=0;j<16;j++){const x1=-8.88+j*1.11,x2=x1+1.112,midx=(x1+x2)/2;if(Math.abs(midx)<2.1)continue;
    for(let k=0;k<6;k++){const z0=-16.86+k*5.62,z1=z0+5.615,y1=roofY(x1)+.22,y2=roofY(x2)+.22;
      // Structural roof bays, open central clerestory, narrow daylight seam on two weathered boards.
      if((j===3&&k===1)||(j===13&&k===5))continue;
      quad((j+k)%6===0?'plaster':'wood',[x1,y1,z0],[x2,y2,z0],[x2,y2,z1],[x1,y1,z1],[0,-1,0]);
    }
  }
  for(let i=1;i<6;i+=2){const z0=zi[i],z1=zi[i+1];rod('wire',[-6.04,roofY(6)-.12,z0],[-1.37,roofY(1.37)-.12,z1],.018);rod('wire',[6.04,roofY(6)-.12,z1],[1.37,roofY(1.37)-.12,z0],.018)}

  // End elevations: large double-leaf arch with crafted fan, outlying ceramic dado and an old clock (no textures needed).
  for(const z of [-16.90,16.90]){const front=z<0?1:-1,inner=z+front*.14;
    boxM('plaster',0,3.78,z,18.1,7.56,.28);boxM('tile',0,.65,inner+front*.035,17.55,1.3,.075);boxM('rim',0,1.36,inner+front*.085,17.78,.10,.16);
    for(const x of [-6.0,-3.55,3.55,6.0]){box('stone',x,3.77,inner+front*.08,.36,7.21,.27);box('stone',x,6.99,inner+front*.11,.58,.21,.35)}
    const yz=inner+front*.122;
    boxM('lead',0,1.63,yz,3.52,3.09,.08);
    for(const x of [-.84,.84]){boxM('wood',x,1.58,yz+front*.065,1.54,2.97,.092);for(const j of [.80,2.03])boxM('wood',x,j,yz+front*.13,1.10,.82,.065);rod('rust',[x*.29,1.05,yz+front*.20],[x*.29,1.35,yz+front*.20],.037)}
    for(const sign of [-1,1]){boxM('stone',sign*1.91,1.47,yz,.37,2.93,.38);box('stone',sign*1.91,2.98,yz,.51,.18,.50)}
    arcBand('stone','z',yz-front*.06,yz+front*.26,0,3.03,1.72,1.16,2.04,1.45,15,true);
    chap('lead','z',yz+front*.1,0,3.03,1.68,1.14,14,.046);
    for(let j=1;j<6;j++){const a=PI*j/6;rod('steel',[0,3.03,yz+front*.13],[1.66*Math.cos(a),3.03+1.10*Math.sin(a),yz+front*.13],.027)}
    for(let j=0;j<16;j++){const x1=-8.9+j*1.1125,x2=x1+1.1125;quad('plaster',[x1,7.52,inner],[x2,7.52,inner],[x2,roofY(x2)+.18,inner],[x1,roofY(x1)+.18,inner],[0,0,front])}
    boxM('stone',0,7.53,inner,17.63,.19,.31);
  }
  // The bath clock keeps its two original hands, twelve numerals/ticks and enamel dial. In the
  // forge version the two old stamped *outer* hoops become its moving winding train, not another pressure gauge.
  {const z=-16.69+(forge?.115:0),clockY=5.76,q=new THREE.Quaternion().setFromAxisAngle(new V(1,0,0),PI/2);
   inst('R','rim',0,clockY,z,.63,.09,.63,q);
   if(forge){registerForge('pool-clock','flywheel',0,clockY-.84,-16.69+.026,0,1.68,1.68,.16,'historic-clock-winding-train');}
   else{ring('steel',false,0,clockY,z+.068,.744);ring('rust',false,0,clockY,z+.079,.618);}
   for(let i=0;i<12;i++){const a=2*PI*i/12;rod('lead',[.47*Math.cos(a),clockY+.47*Math.sin(a),z+.085],[.548*Math.cos(a),clockY+.548*Math.sin(a),z+.085],i%3?.015:.026)}
   rod('lead',[0,clockY,z+.10],[-.365,clockY+.24,z+.101],.025);rod('lead',[0,clockY,z+.108],[.26,clockY+.08,z+.108],.036);rivet('rust',0,clockY,z+.12,.057);}

  // Two bent ladders with deck flanges, correct rungs and mounting anchors.
  for(const [side,mid] of [[1,5.8],[-1,-7.2]]){const s=side;
    for(const zz of [mid-.29,mid+.29]){inst('R','steel',s*6.05,.047,zz,.104,.063,.104);
      const p=[[s*6.05,.06,zz],[s*6.05,.61,zz],[s*6.00,.78,zz],[s*5.87,.88,zz],[s*5.68,.88,zz],[s*5.53,.79,zz],[s*5.47,.60,zz],[s*5.47,-1.45,zz]];beamLoop('steel',p,.039);
      rod('steel',[s*5.47,-1.31,zz],[s*5.70,-1.31,zz],.031);
    }
    for(let j=0;j<6;j++)rod('steel',[s*5.47,.22-j*.30,mid-.29],[s*5.47,.22-j*.30,mid+.29],.029);
    obstacle(s*6.05,mid,.15,.72);
  }
  // Small irregular roof-fall on the far return and the end of a service bench; no collision trap.
  let state=0x4f3b2637;const rnd=()=>((state=Math.imul(state^state>>>15,1|state)+0x6d2b79f5|0)>>>0)/4294967296;
  for(let i=0;i<54;i++){const x=(i%3===0?-1:1)*(6.5+rnd()*1.55),z=i%2?-14.7+rnd()*2.40:11.7+rnd()*1.65,s=.035+rnd()*.092;const o=new THREE.Quaternion().setFromAxisAngle(up,rnd()*PI);inst('B',i%4===0?'brick':'gravel',x,s*.18,z,s*2.55,s*.36,s*1.43,o)}
  for(const z of [-13.2,9.55]){boxM('wood',-7.83,.57,z,.56,.10,1.93);
    for(const zz of [z-.69,z+.69]){box('steel',-7.83,.30,zz,.080,.50,.37);box('rust',-7.83,.073,zz,.39,.065,.37)}obstacle(-7.83,z,.58,1.94);
  }

  let batches=0,instances=0,triangles=0; 
  for(const [key,rec] of groups){if(!rec.transforms.length)continue;const g=primitive[rec.kind], mesh=new THREE.InstancedMesh(g,materials[rec.mat],rec.transforms.length);
    rec.transforms.forEach((t,i)=>mesh.setMatrixAt(i,t));mesh.instanceMatrix.needsUpdate=true;mesh.name='Hall · '+key;
    mesh.castShadow=!['glass','gravel'].includes(rec.mat);mesh.receiveShadow=true;mesh.computeBoundingSphere?.();hall.add(mesh);batches++;instances+=rec.transforms.length;triangles+=(g.index?g.index.count:g.attributes.position.count)/3*rec.transforms.length;}
  for(const [key,s] of solids){if(!s.pos.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(s.pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(s.norm,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(s.uv,2));geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,materials[key]);mesh.name='World-UV masonry · '+key;mesh.castShadow=!['glass','gravel'].includes(key);mesh.receiveShadow=key!=='glass';hall.add(mesh);batches++;triangles+=s.pos.length/9;}
  hall.updateMatrixWorld(true);
  return {...(forge?{equipment}:{}),colliders, stats:{model:'Original procedural bath hall',bays:6,westWindowCenters:centers,westWindowX:-8.86,westWindowSill:1.18,westWindowSpring:4.90,westWindowCrown:6.95,pool:{x:[-5.7,5.7],z:[-11,11],bottom:-1.80},stair:{minX:xSt,maxX:xRight,zBase:S0,zTop:S1,rise:yB,steps:20,deck:{minX:6.87,maxX:8.88,minZ:-16.75,maxZ:16.75}},ladders:2,roofTrusses:7,batches,instances,triangles,group:hall.name}};
}


return {makeHall};
})();

const module_16=(()=>{
/* Independently authored: promenade, crossing and cloister from the same walk/roof/wall graph.
   All coordinates in metres; bounds/obstacles describe the actual walking surface. */
function makeGarden(T,scene,materials,seed=0,opts={}){
 // Forge adapters register semantic source equipment in authored coordinates, not renderer batch names.
 // x,z = footprint centre; y = bottom; w/h/d are local metres before the Y yaw (+Z face). Day retains its own meshes.
 const forge=opts?.forge===true,equipment=[];
 const registerForge=(id,family,x,y,z,yaw,w,h,d,role)=>equipment.push({id,family,x,y,z,yaw,scale:[w/1.5,h/2.25,d/1.1],role});

 const ss=Number.isFinite(+seed)?(Math.trunc(+seed)>>>0):Array.from(String(seed)).reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261),kind=ss%3;
 let rnd=(ss^0x39b97a3b)>>>0;const random=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296},next=n=>Math.floor(random()*n);
 const P=3.25,H=3.05,PI=Math.PI,dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,z)=>x+','+z, grid=new Map(),rot=(ss>>>2)%4,mirror=(ss>>>1)&1;
 const transform=(x,z)=>{if(mirror)x=-x;for(let n=0;n<rot;n++)[x,z]=[-z,x];return [x,z]},push=(x,z)=>{const [a,b]=transform(x,z);grid.set(key(a,b),[a,b]);}, world=(v)=>{const p=transform(v[0],v[1]);return [p[0]*P,p[1]*P]};
 let entry,step,focus,goals=[];
 const names=['Диагональная анфилада','Крест четырёх оранжерей','Клуатр снежной чаши'];
 if(kind===0){const run=4+next(3),mid=Math.floor(run/2);let x=-mid,z=mid+1;entry=[x,z];step=[x,z-1];push(x,z);
  const path=[[x,z]];for(let i=0;i<run;i++){push(x,--z);path.push([x,z]);push(++x,z);path.push([x,z]);}push(x,--z);path.push([x,z]);focus=path[Math.floor(path.length*.55)];
  goals=[[path[Math.floor(path.length*.30)],'Следы садовника'],[focus,'Бронзовый барометр'],[path.at(-1),'Лимонная беседка']];
 }else if(kind===1){const n=3+next(2),s=2+next(2),w=2+next(2),e=2+next(3);for(let z=-n;z<=s;z++)push(0,z);for(let x=-w;x<=e;x++)push(x,0);entry=[0,s];step=[0,s-1];focus=[0,0];
  goals=[[[-w,0],'Травник западного крыла'],[[e,0],'Стекло ботаника'],[[0,-n],'Северное солнце']];
 }else{const hx=2+next(2),hz=2+next(2);for(let x=-hx;x<=hx;x++){push(x,-hz);push(x,hz)}for(let z=-hz;z<=hz;z++){push(-hx,z);push(hx,z)}push(0,hz+1);entry=[0,hz+1];step=[0,hz];focus=[0,0];goals=[[[hx,0],'Фонарь восточной галереи'],[[0,-hz],'Северная чаша'],[[-hx,0],'Зимний гербарий']];}
 const origin=world(entry),nextPos=world(step),fixed=world(focus),nodes=goals.map(([p,name])=>{const [x,z]=world(p);return {x,z,name}}),spawn={x:origin[0],z:origin[1],y:0,yaw:Math.atan2(origin[0]-nextPos[0],origin[1]-nextPos[1]),pitch:.035};
 const X=[...grid.values()].map(p=>p[0]),Z=[...grid.values()].map(p=>p[1]),minX=Math.min(...X),maxX=Math.max(...X),minZ=Math.min(...Z),maxZ=Math.max(...Z);
 const bounds={minX:(minX-.5)*P,maxX:(maxX+.5)*P,minZ:(minZ-.5)*P,maxZ:(maxZ+.5)*P},colliders=[];
 const group=new T.Group();group.name='Застеклённый зимний двор / '+names[kind];scene.add(group);
 const mat={...materials},newMat=[];
 mat.leaf=new T.MeshStandardMaterial({name:'Жилки и воск зимних листьев',vertexColors:true,color:0xffffff,roughness:.61,metalness:.045,side:T.DoubleSide});newMat.push(mat.leaf);
 mat.clear=new T.MeshBasicMaterial({name:'Стылое тепличное стекло и свет',vertexColors:true,color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false,fog:true});mat.clear.forceSinglePass=true;newMat.push(mat.clear);
 const boxG=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,7,1,false),potG=new T.CylinderGeometry(1,.64,1,9,1,false),bowlG=new T.CylinderGeometry(1,.36,1,16,1,false);
 const prim={b:boxG,r:cylG,p:potG,q:bowlG},meshSlots=new Map(),surfaces=new Map(),dummy=new T.Object3D(),vec=new T.Vector3(),up=new T.Vector3(0,1,0),qq=new T.Quaternion();
 function inst(k,m,x,y,z,w,h,d,quat){const id=k+':'+m;let list=meshSlots.get(id);if(!list){list={k,m,data:[]};meshSlots.set(id,list)}dummy.position.set(x,y,z);dummy.scale.set(w,h,d);if(quat)dummy.quaternion.copy(quat);else dummy.quaternion.identity();dummy.updateMatrix();list.data.push(dummy.matrix.clone())}
 function box(m,x,y,z,w,h,d){inst('b',m,x,y,z,w,h,d)}
 function rod(m,A,B,r){vec.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);const l=vec.length();if(l<.002)return;qq.setFromUnitVectors(up,vec.multiplyScalar(1/l));inst('r',m,(A[0]+B[0])*.5,(A[1]+B[1])*.5,(A[2]+B[2])*.5,r,l,r,qq)}
 function obstacle(x,z,w,d){colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2})}
 function tri(m,A,B,C,colors,UV){let s=surfaces.get(m);if(!s){s={v:[],uv:[],color:[],cs:m==='clear'?4:3};surfaces.set(m,s)}s.v.push(...A,...B,...C);s.uv.push(...(UV||[A[0]/1.65,-A[2]/1.65,B[0]/1.65,-B[2]/1.65,C[0]/1.65,-C[2]/1.65]));if(colors)for(const c of colors)s.color.push(...c)}
 function quad(m,a,b,c,d,color,local){const t=color?[color,color,color]:null;tri(m,a,b,c,t,local?[0,0,1,0,1,1]:null);tri(m,a,c,d,t,local?[0,0,1,1,0,1]:null)}
 const fg=Math.sqrt, fcolor=(R,G,B,v=1)=>[R*v,G*v,B*v];let numLeaves=0,plants=0,windows=0,lightPieces=0;
 // A bent, folded leaf; the raised central edge and gradated face colours remain real mesh features when close.
 function blade(start,angle,len,width,rise,droop,variant){
  const dx=Math.cos(angle),dz=Math.sin(angle),sx=-dz,sz=dx,skew=(random()-.5)*.22;
  const pale=variant===2?.23:.03,bas=[.048+pale,.14+pale*.82,.081+pale*.74],val=.70+random()*.40;
  const L=[],M=[],R=[];for(let i=0;i<=5;i++){const t=i/5,w=width*Math.pow(Math.sin(PI*t),.78),curve=rise*Math.sin(t*PI*.72)-droop*t*t,bend=skew*Math.sin(PI*t);
   const x=start[0]+dx*len*t+sx*bend,y=start[1]+curve,z=start[2]+dz*len*t+sz*bend;
   L.push([x-sx*w,y-w*.18,z-sz*w]);M.push([x,y+w*.45,z]);R.push([x+sx*w,y-w*.13,z+sz*w]);
  }
  for(let i=0;i<5;i++){const t=i/5,clr=k=>fcolor(...bas,k*val*(.82+.29*t)),a=clr(.82),b=clr(1.43),c=clr(1.03);if(i>0)tri('leaf',L[i],M[i+1],M[i],[a,b,b]);if(i<4)tri('leaf',L[i],L[i+1],M[i+1],[a,a,b]);if(i>0)tri('leaf',M[i],M[i+1],R[i],[b,b,c]);if(i<4)tri('leaf',R[i],M[i+1],R[i+1],[c,b,c]);}
  numLeaves++;
 }
 function plant(x,z,size,variant,planter=true){
  plants++;const y=planter?.48:0;if(planter){inst('p','brick',x,.235,z,.37*size,.47,.37*size);inst('r','rim',x,.45,z,.38*size,.09,.38*size);inst('r','gravel',x,.499,z,.337*size,.025,.337*size);}
  if(variant===1){for(let i=0;i<5;i++){const a=(i+.2*random())*2*PI/5,dx=Math.cos(a),dz=Math.sin(a),stem=[x,y,z],Hh=(.92+.33*random())*size;
   const p=(t)=>[x+dx*.65*size*t,y+Math.sin(t*1.9)*Hh,z+dz*.65*size*t];rod('wood',stem,p(.54),.017*size);rod('wood',p(.54),p(1),.012*size);
   for(let j=1;j<5;j++){const t=.12+j*.16;for(const sg of [-1,1])blade(p(t),a+sg*(.94-.25*t),(.25+.16*Math.sin(t*PI))*size,.063*size,.18*size,.12*size,0);}
  }}else if(variant===2){ // Frost-burnished crown of an olive behind the glass.
   const Hh=1.7*size;rod('wood',[x,y,z],[x+.08*size,y+Hh,z],.068*size);for(let j=0;j<6;j++){const a=j*2.4+random()*.45,k=[x+.43*size*Math.cos(a),y+Hh*(.85+.45*random()),z+.43*size*Math.sin(a)];rod('wood',[x+.035,y+Hh*.61,z],k,.030*size);for(let n=0;n<6;n++)blade(k,a+n*1.05,.38*size,.061*size,.17*size,.20*size,2);}
  }else{for(let j=0;j<12;j++){const a=j*2.40+random()*.17;blade([x,y+.04,z],a,(.50+.30*random())*size,(.10+.065*random())*size,(.72+.45*random())*size,(.40+.30*random())*size,0);}}
 }
 function lantern(x,z,y,large=false){const r=large?.36:.20;rod('lead',[x,y+.42,z],[x,y+1.07,z],r*.12);inst('p','rust',x,y+.37,z,r,.18,r);inst('r','lead',x,y-.24,z,r*.77,.075,r*.77);
  const count=6;for(let i=0;i<count;i++){const a=PI*2*i/count,b=PI*2*(i+1)/count,A=[x+r*.80*Math.cos(a),y-.22,z+r*.80*Math.sin(a)],B=[x+r*.80*Math.cos(b),y-.22,z+r*.80*Math.sin(b)],C=[x+r*Math.cos(b),y+.28,z+r*Math.sin(b)],D=[x+r*Math.cos(a),y+.28,z+r*Math.sin(a)];quad('clear',A,B,C,D,[1.0,.61,.205,.88]);rod('rust',A,D,.019);}}
 function bench(x,z,normalX,sign){const ax=normalX?0:1,az=normalX?1:0,dx=normalX?sign:0,dz=normalX?0:sign;
  for(let j=-1;j<=1;j++)box('wood',x+dx*j*.105,.52,z+dz*j*.105,ax?1.2:.089,.072,az?1.2:.089);
  for(const i of [-1,1]){const X=x+ax*i*.45,Z=z+az*i*.45;box('rust',X,.26,Z,.12,.52,.14);rod('steel',[X+dx*.13,.49,Z+dz*.13],[X+dx*.22,.99,Z+dz*.22],.026);}
  for(let j=0;j<2;j++)box('wood',x+dx*.20,.79+j*.13,z+dz*.20,ax?1.2:.08,.10,az?1.2:.08);
  obstacle(x+dx*.035,z+dz*.035,ax?1.24:.51,az?1.24:.51);
 }
 function rose(x,y,z,R,normalX){const points=[];for(let i=0;i<=16;i++){const a=i*PI/8;points.push(normalX?[x,y+Math.sin(a)*R,z+Math.cos(a)*R]:[x+Math.cos(a)*R,y+Math.sin(a)*R,z]);}for(let i=0;i<16;i++){rod('rust',points[i],points[i+1],.031);if(i%2===0)rod('lead',[x,y,z],points[i],.021);}}
 const lightApertures=[];const posts=new Set();const connect=(x,z)=>dirs.filter(([dx,dz])=>grid.has(key(x+dx,z+dz)));
 const surfaceColor=(idx,opaque)=>{const choices=[[.32,.59,.49],[.30,.63,.70],[.63,.67,.47],[.53,.73,.63]];return [...choices[idx%4],opaque]};
 function wall(cx,cz,dx,dz,serial){
  windows++;const p=P/2,X=cx+dx*p,Z=cz+dz*p,ax=dz?1:0,az=dx?1:0,to=(t,y,off=0)=>[X+ax*t+dx*off,y,Z+az*t+dz*off];
  // Optical anchors, above the 1.32 m sill and below the 2.44 m crossbar, between ±.67 m mullions.
  // Start just inside the actual glass and aim into this same connected walkway cell.
  if(dx<0||dz<0)lightApertures.push({at:to(-.12,2.14,-.035),to:to(.48,.12,-2.55),width:.62,cell:[cx,cz]});
  box('brick',X,.23,Z,ax?P:.17,.46,az?P:.17);box('stone',X,.515,Z,ax?P:.24,.11,az?P:.24);
  const A=to(-p+.065,.59),B=to(p-.065,.59),C=to(p-.065,H-.05),D=to(-p+.065,H-.05);quad('clear',A,B,C,D,surfaceColor(serial,.33),true);
  for(const t of [-p,p]){const E=to(t,0),k=E[0].toFixed(2)+':'+E[2].toFixed(2);if(!posts.has(k)){posts.add(k);box('steel',E[0],1.55,E[2],.084,3.10,.084);inst('p','stone',E[0],.21,E[2],.14,.42,.14);}}
  for(const t of [-.67,.67])rod('steel',to(t,.57),to(t,H-.04),.030);
  for(const h of [1.32,2.44,H])rod('steel',to(-p,h),to(p,h),h===H?.058:.035);
  if(serial%3===1){const Ye=2.63;quad('glass',to(-.55,1.40,-.014),to(.55,1.40,-.014),to(.55,Ye,-.014),to(-.55,Ye,-.014),null,true);rose(X-dx*.025,2.55,Z-dz*.025,.33,!!dx);}
  else{rod('lead',to(-p,2.44),to(-.67,H),.018);rod('lead',to(p,2.44),to(.67,H),.018);}
  // Real lead-paned shadows plus a CPU-authored green projection on the adjoining floor.
  if((dx<0||dz<0)&&serial%3!==0){for(let j=0;j<4;j++){const y=.009+j*.0002,t=-1.23+j*.60,pp=(a,b)=>to(a,y,-b);quad('clear',pp(t,.18),pp(t+.43,.18),pp(t+.90,1.95),pp(t+.47,1.95),surfaceColor(j+serial,.17));lightPieces++;}}
  const which=serial%9;
  if(which===1||which===6){const a=to(-.31,.0,-.40);plant(a[0],a[2],.68+.10*random(),which===1?0:1);obstacle(a[0],a[2],.52,.52);}
  else if(which===4){const a=to(0,0,-.33);bench(a[0],a[2],!!dx,dx||dz);}
  // Visible winter planting outside the sealed wall, distinct from blockers; keep the glass genuinely transparent.
  if(serial%3===0){const a=to(.32,0,1.16+random()*.45),gg=[Math.round(a[0]/P),Math.round(a[2]/P)];if(!grid.has(key(...gg)))plant(a[0],a[2],.85+random()*.35,serial%2?1:2,false);}
 }
 function lanternRoof(x,z,scale){const NS=8,r=1.20*scale,base=H+.87,ceil=base+1.18*scale,corn=[];for(let i=0;i<NS;i++){const a=2*PI*i/NS;corn.push([x+r*Math.cos(a),base,z+r*Math.sin(a)]);}
  for(let i=0;i<NS;i++){const a=corn[i],b=corn[(i+1)%NS],c=[b[0],ceil,b[2]],d=[a[0],ceil,a[2]],tip=[x,ceil+.70*scale,z];quad('clear',a,b,c,d,surfaceColor(i,.37));tri('clear',c,tip,d,Array(3).fill(surfaceColor(i+1,.41)));rod('rust',a,b,.041);rod('steel',a,d,.045);rod('rust',c,d,.044);rod('steel',d,tip,.038);}
  lantern(x,z,base-.77,true);
 }
 let junctions=0,links=0;const floorCol=new Set();let serial=0;
 for(const [gx,gz] of grid.values()){
  const cx=gx*P,cz=gz*P,p=P/2,adj=connect(gx,gz),deg=adj.length;links+=deg;if(deg>2)junctions++;
  quad('stone',[cx-p,0,cz+p],[cx+p,0,cz+p],[cx+p,0,cz-p],[cx-p,0,cz-p]);
  // Paired glazed inlay follows the real walkway and turns with it, never a painted false doorway.
  for(const [dx,dz] of adj){for(const sgn of [-1,1])box('rim',cx+dx*p*.5+dz*sgn*.72,.001,cz+dz*p*.5+dx*sgn*.72,dx?p:.102,.009,dz?p:.102);}
  for(const [dx,dz] of dirs)if(!grid.has(key(gx+dx,gz+dz)))wall(cx,cz,dx,dz,serial++);
  const turn=deg>2||(deg===2&&adj[0][0]!==-adj[1][0]);
  if(turn){
   const corners=[[cx-p,H,cz-p],[cx+p,H,cz-p],[cx+p,H,cz+p],[cx-p,H,cz+p]],apex=[cx,H+1.54,cz];
   for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];tri('clear',a,b,apex,Array(3).fill(surfaceColor(i,.29)));rod('steel',a,apex,.046);rod('lead',a,b,.040);}
   if(deg===4||(kind===2&&gx===0&&gz===0))lanternRoof(cx,cz,1.08);
  }else{
   const xAxis=!!adj[0][0],pt=(a,y,b)=>xAxis?[cx+b,y,cz+a]:[cx+a,y,cz+b];const crown=H+(kind===1?.99:1.19);
   for(const sign of [-1,1]){const A=pt(sign*p,H,-p),B=pt(sign*p,H,p),C=pt(0,crown,p),D=pt(0,crown,-p);quad('clear',A,B,C,D,surfaceColor(serial+sign+3,.31));rod('steel',A,D,.050);rod('steel',B,C,.050);rod('lead',A,B,.035);rod('lead',pt(sign*p*.5,(H+crown)*.5,-p),pt(sign*p*.5,(H+crown)*.5,p),.026);}
   rod('rust',pt(0,crown,-p),pt(0,crown,p),.052);if((Math.abs(gx)+Math.abs(gz))%4===0)lantern(cx,cz,H+.04);
  }
 }
 for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++)if(!grid.has(key(x,z)))obstacle(x*P,z*P,P,P);
 // Sparse silver-green winter skyline and pale gravel below the beds; no infinitely walking outside blank gardens.
 const spanX=bounds.maxX-bounds.minX,spanZ=bounds.maxZ-bounds.minZ,mx=(bounds.maxX+bounds.minX)/2,mz=(bounds.maxZ+bounds.minZ)/2;
 quad('gravel',[mx-spanX*.7-4,-.10,mz+spanZ*.7+4],[mx+spanX*.7+4,-.10,mz+spanZ*.7+4],[mx+spanX*.7+4,-.10,mz-spanZ*.7-4],[mx-spanX*.7-4,-.10,mz-spanZ*.7-4]);
 if(kind===2){inst('q','stone',fixed[0],.34,fixed[1],2.30,.70,2.30);inst('r','rim',fixed[0],.72,fixed[1],2.36,.18,2.36);inst('r','plaster',fixed[0],.80,fixed[1],2.14,.10,2.14);plant(fixed[0],fixed[1],1.75,2,false);for(let i=0;i<7;i++){const a=i*PI*2/7;plant(fixed[0]+1.53*Math.cos(a),fixed[1]+1.53*Math.sin(a),.89,0,false);}}
 const landmarks=nodes.map((a,i)=>{const gx=Math.round(a.x/P),gz=Math.round(a.z/P),outer=dirs.find(([dx,dz])=>!grid.has(key(gx+dx,gz+dz)))||[1,0],ox=a.x+outer[0]*1.20,oz=a.z+outer[1]*1.20;
  if(i===0){inst('p','stone',ox,.40,oz,.29,.80,.29);inst('q','rust',ox,.85,oz,.41,.17,.41);for(let j=0;j<5;j++){const z=j/5*PI*2;blade([ox,.95,oz],z,.36,.09,.42,.19,2);}}
  else if(i===1){const E=[ox,1.61,oz];rod('rust',[ox,.15,oz],E,.057);if(forge&&kind===0)registerForge('garden-barometer','gauge',ox,1.46,oz,Math.atan2(-outer[0],-outer[1]),.66,.66,.14,'conservatory-bronze-barometer');else rose(ox,1.79,oz,.33,!!outer[0]);}
  else{inst('r','stone',ox,.23,oz,.40,.46,.40);lantern(ox,oz,1.52,true);rod('steel',[ox,.25,oz],[ox,1.29,oz],.055);}
  obstacle(ox,oz,.62,.62);return [ox,oz];});
 let calls=0,triangles=0;for(const [m,d] of surfaces){const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(d.v,3));G.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));if(d.color.length)G.setAttribute('color',new T.Float32BufferAttribute(d.color,d.cs));G.computeVertexNormals();G.computeBoundingSphere();const obj=new T.Mesh(G,mat[m]);obj.name='Winter garden / '+m;obj.castShadow=m==='leaf';obj.receiveShadow=m!=='clear'&&m!=='glass';if(m==='clear')obj.renderOrder=2;group.add(obj);calls++;triangles+=d.v.length/9;}
 for(const {k,m,data} of meshSlots.values()){const G=prim[k],obj=new T.InstancedMesh(G,mat[m],data.length);data.forEach((M,i)=>obj.setMatrixAt(i,M));obj.computeBoundingSphere();obj.name='Winter garden / '+m+' '+k;obj.castShadow=true;obj.receiveShadow=true;group.add(obj);calls++;triangles+=(G.index?.count||G.attributes.position.count)*data.length/3;}
 scene.background=new T.Color(0x88aaa9);scene.fog=new T.FogExp2(0x879fa9,.021);
 const hemi=new T.HemisphereLight(0xd5eeed,0x809681,1.30);group.add(hemi);
 const sun=new T.DirectionalLight(0xf0ffcd,2.05);sun.position.set(mx-12,11,mz+6);sun.target.position.set(mx,0,mz);sun.castShadow=true;sun.shadow.mapSize.set(768,768);const clip=Math.max(spanX,spanZ)*.71;Object.assign(sun.shadow.camera,{left:-clip,right:clip,top:clip,bottom:-clip,near:.3,far:65});sun.shadow.normalBias=.021;sun.shadow.bias=-.00028;group.add(sun,sun.target);
 const blue=new T.DirectionalLight(0xabcce6,.53);blue.position.set(mx+3,5,mz-10);blue.target.position.set(mx,0,mz);group.add(blue,blue.target);
 const glow=new T.PointLight(0xffc982,28,10,2);glow.position.set(landmarks[2][0],1.62,landmarks[2][1]);group.add(glow);
 const stats={arch:'glazed-winter-court',seed:ss,walkableCells:grid.size,edges:links/2,cycles:links/2-grid.size+1,junctions,windows,plants,originalLeafBlades:numLeaves,coloredLightShards:lightPieces,drawBatches:calls,triangles,entryFloorY:0,propColliders:colliders.length,layoutHash:[...grid.keys()].sort().join(';'),walkCells:[...grid.values()].map(([x,z])=>[x*P,z*P]),cellPitch:P,newSurfaceMaterials:2};
 const count=Math.min(7,lightApertures.length),windowsForLight=Array.from({length:count},(_,i)=>lightApertures[Math.floor((i+.50)*lightApertures.length/count)]);
 return {...(forge?{equipment}:{}),spawn,bounds,colliders,nodes,windows:windowsForLight,topology:names[kind],stats,group};
}

return {makeGarden};
})();

const module_17=(()=>{
// Original portal-and-extractor architectural grammar. No art is embedded, no texture/RT added.
// The machinery is re-mounted from Afterlight's proven sweeps and its physical camera/mask uniforms.
function makeRotorHall(T,scene,materials,seed=0,fanFactory,opts={}){
 // Forge adapters register semantic source equipment in authored coordinates, not renderer batch names.
 // x,z = footprint centre; y = bottom; w/h/d are local metres before the Y yaw (+Z face). Day retains its own meshes.
 const forge=opts?.forge===true,equipment=[];
 const registerForge=(id,family,x,y,z,yaw,w,h,d,role)=>equipment.push({id,family,x,y,z,yaw,scale:[w/1.5,h/2.25,d/1.1],role});

 const s=(Math.trunc(+seed)||0)>>>0,mode=s%3,P=Math.PI,TA=2*P;let rs=(s^0x46bb251d)>>>0;const R=()=>{rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296};
 const G=new T.Group();G.name='Старая вытяжная / '+mode;scene.add(G);
 const half=[5.37,6.95,5.37][mode]+((s>>>2)%3)*.17,back=[-13.4,-16.25,-10.55][mode],front=13.6+(s%2)*.55,wing=mode===2?14.55:half;
 const cells=mode===2?[[-half,half,-6.40,front],[-.85,wing,back,-2.06]]:[[-half,half,back,front]];
 const bounds={minX:-half,maxX:wing,minZ:back,maxZ:front},colliders=[],nodes=[],windows=[],batches=new Map(),fixed=new Map(),own=[],geos=new Set(),colors=new Map(),uT={value:0};
 const mat={...materials},vec=(a,b)=>a.map((v,j)=>v-b[j]),add=(a,b)=>a.map((v,j)=>v+b[j]),mul=(a,n)=>a.map(k=>k*n),unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],rgb=n=>{if(!colors.has(n)){const c=new T.Color(n);colors.set(n,[c.r,c.g,c.b]);}return colors.get(n);};
 const block=(x1,x2,z1,z2)=>colliders.push({minX:Math.min(x1,x2),maxX:Math.max(x1,x2),minZ:Math.min(z1,z2),maxZ:Math.max(z1,z2)});
 const frost=materials.plaster.clone(),faience=materials.tile.clone(),floorMat=materials.tile.clone();own.push(frost,faience,floorMat);mat.wall=frost;mat.tilework=faience;mat.flags=floorMat;
 // Reuse the installed albedo+normal atlas. World-fixed weathering preserves the material UVs and the
 // original wet shader; stains pool under the drip-line, rust follows individual leaks rather than stripes.
 function age(m,id){const original=m.onBeforeCompile,cache=m.customProgramCacheKey.bind(m);m.onBeforeCompile=function(sh){original.call(this,sh);if(!sh.fragmentShader.includes('varying vec3 vAlWetWorld;'))return;
 sh.fragmentShader=sh.fragmentShader.replace('varying vec3 vAlWetWorld;',`varying vec3 vAlWetWorld;
 float rhHash(vec2 q){vec3 s=fract(vec3(q.xyx)*.1071);s+=dot(s,s.yzx+19.19);return fract((s.x+s.z)*s.y);}
 float rhNoise(vec2 u){vec2 a=floor(u),b=fract(u);b=b*b*(3.-2.*b);return mix(mix(rhHash(a),rhHash(a+vec2(1.,0.)),b.x),mix(rhHash(a+vec2(0.,1.)),rhHash(a+1.),b.x),b.y);}
 `);
 const cmd=id===0?`vec2 rhW=vec2(vAlWetWorld.x*.77+vAlWetWorld.z*.83,vAlWetWorld.y);float rhG=.49*rhNoise(rhW*1.21)+.27*rhNoise(rhW*3.6)+.16*rhNoise(rhW*11.6)+.08*rhNoise(rhW*36.4);float rhDown=rhNoise(rhW*vec2(4.4,.52));float rhM=smoothstep(.35,.68,rhG+.105*rhDown);float rhLeak=smoothstep(.52,.80,.64*rhNoise(rhW*vec2(7.5,.71))+.36*rhNoise(rhW*vec2(17.,1.21)));vec3 rhBase=mix(vec3(.83,.86,.80),vec3(.23,.31,.25),rhM);rhBase=mix(rhBase,vec3(.35,.236,.155),rhLeak*rhM*.79);diffuseColor.rgb*=rhBase;`:id===1?`vec2 rhW=vec2(vAlWetWorld.x*.74+vAlWetWorld.z*.82,vAlWetWorld.y);float rhF=rhNoise(rhW*vec2(5.5,.75));diffuseColor.rgb*=mix(vec3(.56,.81,.72),vec3(.205,.36,.315),smoothstep(.29,.76,rhF));`:`vec2 rhW=vAlWetWorld.xz;float rhF=.68*rhNoise(rhW*.92)+.32*rhNoise(rhW*5.1);diffuseColor.rgb*=mix(vec3(.38,.57,.50),vec3(.73,.81,.67),rhF);`;
 sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n'+cmd);};m.customProgramCacheKey=()=>cache()+'-rotor-court-'+id;}
 age(frost,0);age(faience,1);age(floorMat,2);
 const trim=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.66,metalness:.29,side:T.DoubleSide});own.push(trim);mat.detail=trim;
 const opaque=new T.MeshBasicMaterial({color:0x829f94,transparent:true,opacity:.51,side:T.DoubleSide,depthWrite:false});opaque.forceSinglePass=true;own.push(opaque);mat.pane=opaque;
 const glow=new T.MeshBasicMaterial({color:0xc4d7be,toneMapped:false});own.push(glow);mat.iris=glow;
 function tri(k,a,b,c,normal,co){let B=batches.get(k);if(!B){B={p:[],n:[],uv:[],c:[]};batches.set(k,B)}let n=unit(cross(vec(b,a),vec(c,a)));if(normal&&n.reduce((x,v,j)=>x+v*normal[j],0)<0){[b,c]=[c,b];n=mul(n,-1);}
  const t=Math.abs(n[1])>.61?0:Math.abs(n[2])>.47?1:2,S=k==='flags'?3.25:k==='tilework'?2.05:1.58,col=co?rgb(co):null;
  for(const q of [a,b,c]){B.p.push(...q);B.n.push(...n);B.uv.push(...(t===0?[q[0]/S,-q[2]/S]:t===1?[q[0]/S,q[1]/S]:[q[2]/S,q[1]/S]));if(col)B.c.push(...col);}}
 const quad=(k,a,b,c,d,n,co)=>{tri(k,a,b,c,n,co);tri(k,a,c,d,n,co);};
 const cube=new T.BoxGeometry(1,1,1),cy=new T.CylinderGeometry(1,1,1,12,1),obj=new T.Object3D(),vv=new T.Vector3(),up=new T.Vector3(0,1,0);geos.add(cube);geos.add(cy);
 function stamp(type,m,pos,scale,q){const id=type+m;let B=fixed.get(id);if(!B){B={g:type==='b'?cube:cy,m,data:[]};fixed.set(id,B)}obj.position.set(...pos);obj.scale.set(...scale);obj.quaternion.identity();if(q)obj.quaternion.copy(q);obj.updateMatrix();B.data.push(obj.matrix.clone());}
 const box=(m,x,y,z,w,h,d)=>stamp('b',m,[x,y,z],[w,h,d]);function rod(m,A,B,R){vv.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);const l=vv.length();if(l<.001)return;let q=new T.Quaternion().setFromUnitVectors(up,vv.multiplyScalar(1/l));stamp('c',m,A.map((v,i)=>(v+B[i])*.5),[R,l,R],q);}
 function pipe(m,A,B,r,fl=0.92){rod(m,A,B,r);const d=vec(B,A),l=Math.hypot(...d);for(let i=.27;i<l-.13;i+=fl){const k=mul(d,1/l),p=add(A,mul(k,i));rod('rust',add(p,mul(k,-.047)),add(p,mul(k,.047)),r*1.23);}}
 const A={x:[.00,.12,-.18][mode],half:[2.24,2.40,2.17][mode],spring:[2.19,2.24,2.03][mode],rise:[1.17,1.26,1.30][mode],z:0, r:[1.91,2.08,1.94][mode],fx:[.80,.79,.59][mode],y:[5.86,6.15,5.88][mode],H:[8.87,9.25,9.02][mode],reach:[12.15,12.65,12.08][mode]};
 const wallZ=.24,fx=A.fx,fanR=A.r;const pnormal=[0,0,1];
 // F01: cut the masonry itself. Side impellers get smaller or larger with the real
 // available spandrel, rather than scaling a copy through a jamb. The 3 plans retain
 // their own route, offsets and intake character, but always read as one bank.
 const leftGap=half+fx-fanR*1.20,rightGap=half-fx-fanR*1.20;
 const lr=Math.min([1.17,1.25,1.05][mode],leftGap*.351),
       rr=Math.min([.83,.97,.87][mode],rightGap*.361);
 const auxPorts=[
  {id:'rotor-scavenger',x:-half+leftGap*[.49,.46,.53][mode],y:A.y-[.57,.83,.39][mode],r:lr,seat:[-.08,.045,.10][mode],tilt:[-.09,.08,-.04][mode],phase:.87+.30*mode,speed:.42},
  {id:'rotor-return-impeller',x:half-rightGap*[.49,.47,.54][mode],y:A.y-[.79,.37,.64][mode],r:rr,seat:[.08,-.05,-.09][mode],tilt:[.04,-.12,.07][mode],phase:2.15-.19*mode,speed:-.51}];
 const ports=[{x:fx,y:A.y,r:fanR*.981},...auxPorts.map(h=>({x:h.x,y:h.y,r:h.r*.983}))];
 const axpts=(x,y,z)=>[x,y,z];function panel(X0,X1,a,b,c,d,z,m,n){if(Math.max(c-a,d-b)>.0001)quad(m,[X0,a,z],[X1,b,z],[X1,d,z],[X0,c,z],n);}
 function coated(X0,X1,lo0,lo1,hi0,hi1,z,n){panel(X0,X1,lo0,lo1,Math.max(lo0,Math.min(1.48,hi0)),Math.max(lo1,Math.min(1.48,hi1)),z,'tilework',n);
  panel(X0,X1,Math.max(lo0,Math.min(1.48,hi0)),Math.max(lo1,Math.min(1.48,hi1)),hi0,hi1,z,'wall',n);}
 // Tessellate *both* faces around every hole; add angular samples near tangencies
 // so the near-vertical endpoints never leave a long straight mordent in a ring.
 const faceXs=[-half,A.x-A.half,A.x+A.half,half];
 for(const h of ports)for(let j=0;j<=30;j++)faceXs.push(h.x+h.r*Math.cos(j*P/30));
 for(let k=1;k<85;k++)faceXs.push(-half+2*half*k/85);faceXs.sort((a,b)=>a-b);
 for(let k=1;k<faceXs.length;k++){const x=faceXs[k-1],y=faceXs[k],mid=(x+y)*.5;if(y-x<1e-5)continue;
  const doorway=Math.abs(mid-A.x)<A.half,h=ports.find(v=>Math.abs(mid-v.x)<v.r),
   dh=u=>doorway?A.spring+A.rise*Math.sqrt(Math.max(0,1-((u-A.x)/A.half)**2)):0,
   fh=u=>Math.sqrt(Math.max(0,h.r*h.r-(u-h.x)**2));
  for(const z of [wallZ,-wallZ]){const n=[0,0,z>0?1:-1];
   coated(x,y,dh(x),dh(y),h?h.y-fh(x):A.H,h?h.y-fh(y):A.H,z,n);
   if(h)coated(x,y,h.y+fh(x),h.y+fh(y),A.H,A.H,z,n);}}
 function mainArch(){const p=(ang,outer,z)=>[A.x+(A.half+outer)*Math.cos(ang),A.spring+(A.rise+outer)*Math.sin(ang),z];for(let i=0;i<25;i++){
   const a=P*i/25+.004,b=P*(i+1)/25-.004;quad(i%6===1?'brick':'stone',p(a,0,.279),p(b,0,.279),p(b,.30,.30),p(a,.30,.30),pnormal);
   quad('brick',p(a,0,-wallZ),p(b,0,-wallZ),p(b,0,.279),p(a,0,.279),[0,-1,0]);if(i%3===0){const f=(a+b)/2;
    rod('lead',p(f,.20,.312),p(f,.20,.333),.019);}}
  for(const sign of [-1,1]){const xx=A.x+sign*(A.half+.13);box('stone',xx,A.spring/2,.025,.255,A.spring,.57);box('lead',xx,.19,.055,.35,.38,.58);box('steel',xx,A.spring-.03,.06,.39,.15,.61);box('lead',xx,.40,.05,.34,.09,.60);}}
 mainArch();block(-half,A.x-A.half,-.245,.245);block(A.x+A.half,half,-.245,.245);
 // Tile borders, broad rusted angle and regular chemical pipe fasteners visibly separate wall age bands.
 for(const end of [[-half,A.x-A.half-.02],[A.x+A.half+.02,half]]){box('lead',(end[0]+end[1])*.5,1.49,.271,end[1]-end[0],.048,.062);box('rust',(end[0]+end[1])*.5,1.56,.267,end[1]-end[0],.031,.043);}
 box('rust',0,3.68,.290,half*2,.135,.15);box('lead',0,3.78,.285,half*2,.040,.09);
 for(let z=0;z<=2;z++)for(let k=0;k<38;k++){const xx=-half+.13+(half*2-.26)*(k+.21*R())/38,yy=3.70-z*.035;
 const len=.06+R()**2*.54;if(yy-len>A.spring+A.rise*Math.sqrt(Math.max(0,1-((xx-A.x)/A.half)**2))||Math.abs(xx-A.x)>A.half+.26)
  tri('detail',[xx-.026,yy,.288],[xx+.025,yy,.288],[xx+.012,yy-len,.288],pnormal,[0x414038,0x534333,0x303d38][z]);}
 // Cylindrical reveal joins the real near and far wall faces. The downstream
 // louvres have air gaps; neither side intake is a black disc pasted on plaster.
 for(const h of ports){const count=h===ports[0]?52:32;
  const fs=Array.from({length:count},(_,k)=>{const a=k/count*TA;return [h.x+h.r*.999*Math.cos(a),h.y+h.r*.999*Math.sin(a)];});
  for(let k=0;k<count;k++){const a=fs[k],b=fs[(k+1)%count];quad('lead',[...a,-wallZ],[...b,-wallZ],[...b,wallZ],[...a,wallZ],[h.x-a[0],h.y-a[1],0]);}}
 // Whole visible silhouette of two-axis extents; fill never-walkable rectangular voids in the L plan with colliders.
 const X=[...new Set(cells.flatMap(r=>r.slice(0,2)))].sort((a,b)=>a-b),Z=[...new Set(cells.flatMap(r=>r.slice(2)))].sort((a,b)=>a-b);
 const isIn=(x,z)=>cells.some(q=>x>q[0]&&x<q[1]&&z>q[2]&&z<q[3]),rect=(x1,x2,z1,z2,y,m,n)=>quad(m,[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2],n);
 function exterior(u,v,y,z1,z2,axis,n){const b=axis===0?(t,h)=>[t,h,y]:(t,h)=>[y,h,t];quad('tilework',b(u,0),b(v,0),b(v,1.48),b(u,1.48),n);quad('wall',b(u,1.48),b(v,1.48),b(v,z1),b(u,z1),n);
 if(axis===0)box('lead',(u+v)*.5,1.5,y,v-u,.059,.073);else box('lead',y,1.5,(u+v)*.5,.073,.059,v-u);}
 for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){const x1=X[i-1],x2=X[i],z1=Z[j-1],z2=Z[j],x=(x1+x2)/2,z=(z1+z2)/2;
 if(!isIn(x,z)){block(x1,x2,z1,z2);continue;}rect(x1,x2,z1,z2,0,'flags',[0,1,0]);rect(x1,x2,z1,z2,A.H+.04,'lead',[0,-1,0]);
 for(const f of [[0,z1,x1,x2,0,1],[0,z2,x1,x2,0,-1],[1,x1,z1,z2,1,0],[1,x2,z1,z2,-1,0]]){const [ax,y,u,v,dx,dz]=f;const xx=ax===0?x:y-dx*.03,zz=ax===0?y-dz*.03:z;if(isIn(xx,zz))continue;
   // The back wall has a true glazed industrial opening, not an image in place of architecture.
   if(ax===0&&Math.abs(y-back)<.04&&v-u>4.2){const lo=u+.31,hi=v-.31,point=(xx,h)=>[xx,h,y+.025];
    quad('tilework',point(u,0),point(v,0),point(v,.65),point(u,.65),[0,0,1]);quad('wall',point(u,4.91),point(v,4.91),point(v,A.H),point(u,A.H),[0,0,1]);exterior(u,lo,y,A.H,0,ax,[0,0,1]);exterior(hi,v,y,A.H,0,ax,[0,0,1]);
    const cols=Math.max(3,Math.round((hi-lo)/1.18));for(let k=0;k<cols;k++){const a=lo+(hi-lo)*k/cols,b=lo+(hi-lo)*(k+1)/cols;quad('pane',point(a,.65),point(b,.65),point(b,4.91),point(a,4.91),[0,0,1]);rod('lead',point(a,.62),point(a,4.96),.048);}
    for(const h of [.65,2.09,3.51,4.91])rod('steel',point(lo,h),point(hi,h),.043);
    for(let h=0;h<5;h++){const bx=lo+(hi-lo)*(h+.27*R())/5;const a=[bx,-.02,y-.75-h*.25],c=[bx+.35,3.63+R(),y-.84-h*.25];rod('wood',a,c,.043);rod('wood',add(a,mul(vec(c,a),.48)),[bx-.56,3.28,y-1.07-h*.24],.022);}
    windows.push({at:[(lo+hi)*.5,3.40,y+.083],to:[(lo+hi)*.5+.68,.10,y+5.30],width:1.20});
   }else exterior(u,v,y,A.H,0,ax,[dx,0,dz]);}}
 // A gritty closed back plane behind actual glass panes avoids a view into an unbounded clear color.
 if(mode!==2)box('wall',0,2.92,back-2.3,half*2+2,6.1,.08);
 else box('wall',6.0,2.92,back-2.3,16,6.1,.08);
 function smallArch(z,cx,r,spring,rise,l,rgt){const top=5.50,pt=(x,y,z0=z)=>[x,y,z0];for(const sign of [-1,1]){const a=sign<0?l:cx+r,b=sign<0?cx-r:rgt;if(b>a){box('wall',(a+b)/2,top*.5,z,b-a,top,.27);block(a,b,z-.135,z+.135);box('tilework',(a+b)/2,.75,z+.13,b-a,1.5,.11);}}
  for(let i=0;i<16;i++){const a=P*i/16,b=P*(i+1)/16,X=cx+r*Math.cos(a),Y=cx+r*Math.cos(b),h=spring+rise*Math.sin(a),v=spring+rise*Math.sin(b);quad('wall',pt(X,h,z+.15),pt(Y,v,z+.15),pt(Y,top,z+.15),pt(X,top,z+.15),[0,0,1]);
   const po=(t,r0)=>pt(cx+(r+r0)*Math.cos(t),spring+(rise+r0)*Math.sin(t),z+.18);quad('stone',po(a,0),po(b,0),po(b,.15),po(a,.15),[0,0,1]);}}
 let tankNo=0;function tank(x,z,r,h){if(forge){registerForge('rotor-vessel-'+(++tankNo),tankNo===1?'barrel':'boiler',x,0,z,0,r*2.07,h+.80,r*2.07,tankNo===1?'auxiliary-storage-receiver':'pressurized-filter-tank');block(x-r,x+r,z-r,z+r);return;}stamp('c','steel',[x,.15,z],[r*1.02,.3,r*1.02]);stamp('c','rust',[x,h*.5+.12,z],[r,h,r]);for(const y of [.32,h*.53,h+.09])stamp('c','lead',[x,y,z],[r*1.035,.065,r*1.035]);stamp('c','steel',[x,h+.16,z],[r*.76,.18,r*.76]);rod('rust',[x,h+.19,z],[x,h+.78,z],r*.17);block(x-r,x+r,z-r,z+r);}
 let valveNo=0;function valve(x,y,z,size,axis=0){if(forge){registerForge('rotor-stop-'+(++valveNo),'valve',x,y-size,z,axis?Math.PI/2:0,2*size,2*size,.09,valveNo===1?'separator-stopwheel':'wall-return-stopwheel');return;}const pos=t=>axis===0?[x+size*Math.cos(t),y+size*Math.sin(t),z]:[x,y+size*Math.sin(t),z+size*Math.cos(t)];const mid=[x,y,z];for(let i=0;i<14;i++)rod('rust',pos(TA*i/14),pos(TA*(i+1)/14),size*.092);for(let i=0;i<5;i++)rod('steel',mid,pos(TA*i/5+.14),size*.075);}
 function pendant(x,y,z){rod('wire',[x,A.H-.03,z],[x,y+.25,z],.013);stamp('c','rust',[x,y+.21,z],[.26,.15,.26]);stamp('c','lead',[x,y+.11,z],[.34,.06,.34]);stamp('c','iris',[x,y+.07,z],[.19,.035,.19]);}
 function node(x,z,name){nodes.push({x,z,name});}
 node(A.x,1.25,'Порог машинного зала');node(A.x,-1.62,'По ту сторону вытяжки');
 if(mode===0){smallArch(-6.73,-.22,1.53,1.97,1.02,-half,half);tank(-half+1.01,-3.79,.62,1.55);tank(half-1.12,-10.17,.78,2.19);node(-.22,-9.05,'Второй свод');node(.35,back+1.25,'Старая остеклённая фильтрация');}
 else if(mode===1){const zz=-7.68;box('stone',0,.19,zz,3.45,.38,6.17);box('tilework',0,.73,zz,3.26,1.14,5.97);block(-1.73,1.73,zz-3.08,zz+3.08);
  for(let j=0;j<9;j++){const z=zz-2.61+j*.65;box('lead',0,1.35,z,3.39,.10,.067);if(j%3===0)rod('rust',[-1.33,1.56,z],[1.33,1.56,z],.15);}
  tank(-half+.98,-3.34,.63,1.92);tank(half-1.0,-11.57,.73,2.42);node(-3.26,zz,'Западный проход вдоль фильтра');node(3.26,zz,'Восточный проход вдоль фильтра');node(.30,zz-4.83,'Общий обратный коллектор');}
 else{const x=half,z0=-6.4,z1=-2.06,c=(z0+z1)*.5,w=1.31;for(const [lo,hi] of [[z0,c-w],[c+w,z1]]){box('wall',x,2.25,(lo+hi)*.5,.36,4.50,hi-lo);block(x-.18,x+.18,lo,hi);}
  for(let k=0;k<15;k++){const aa=P*k/15,bb=P*(k+1)/15,po=(a,r)=>[x-.19,2.08+(1.12+r)*Math.sin(a),c+(w+r)*Math.cos(a)];
   quad('wall',po(aa,0),po(bb,0),[x-.19,4.50,po(bb,0)[2]],[x-.19,4.50,po(aa,0)[2]],[-1,0,0]);quad('stone',po(aa,0),po(bb,0),po(bb,.16),po(aa,.16),[-1,0,0]);}
  tank(2.45,-8.17,.83,2.57);tank(10.21,-8.23,.99,2.13);node(half-.93,c,'Поперечный портал');node(8.9,-4.15,'Боковая машинная галерея');node(wing-1.39,-7.21,'Конец Г-образного крыла');}
 const side=-half+.31;pipe('rust',[side,7.59,front-.36],[side,7.59,back+.38],.24,1.51);
 for(let j=0;j<5;j++){const z=-.62+(front-.30)*j/5;pipe('steel',[half-.21,3.62,z],[half-.21,.28,z],.073,1.14);}
 // Filter separator at the left jamb, with two heavy flange belts, a stop-wheel and a return line.
 const jarX=A.x-A.half-.70,jarZ=.67;if(forge){registerForge('rotor-separator','barrel',jarX,.04,jarZ,0,.85,1.55,.85,'flanged-filter-separator');}else{stamp('c','rust',[jarX,.73,jarZ],[.37,1.26,.37]);stamp('c','lead',[jarX,.16,jarZ],[.425,.24,.425]);
 for(const yy of [.41,.89,1.31])stamp('c','steel',[jarX,yy,jarZ],[.409,.078,.409]);stamp('c','rust',[jarX,1.46,jarZ],[.29,.25,.29]);
 }pipe('rust',[jarX,1.58,jarZ],[jarX,2.22,jarZ],.114,.37);valve(jarX,1.99,jarZ+.14,.216);pipe('steel',[jarX,.39,jarZ],[jarX-.63,.39,jarZ],.09,.37);
 block(jarX-.41,jarX+.41,jarZ-.4,jarZ+.4);
 const bx=A.x+A.half+.69;
 if(forge){
  // The old solid switchbox is gone, not concealed under a second box. Its lightning
  // plaque and the two original cable feeds remain on one bracket with a live regulator.
  registerForge('rotor-extractor-regulator','gauge',bx+.48,1.90,.409,0,.63,.88,.24,'extractor-power-regulation-manifold');
  for(const y of [1.96,2.62]){
   box('steel',bx+.20,y,.304,.99,.054,.134);
   for(const x of [bx-.17,bx+.63]){rod('rust',[x,y,.245],[x,y,.408],.036);}
  }
  rod('wire',[bx+.12,2.65,.321],[bx+.47,2.65,.351],.018);
  rod('wire',[bx+.47,2.65,.351],[bx+.47,2.54,.397],.018);
 }else box('rust',bx,2.30,.314,.49,.77,.20);
 box('lead',bx,2.30,.423,.41,.64,.041);
 for(const K of [[[bx+.02,2.53,.452],[bx-.09,2.26,.452],[bx+.02,2.30,.452]],[[bx+.02,2.30,.452],[bx-.035,2.10,.452],[bx+.12,2.36,.452]]])tri('detail',...K,pnormal,0xa59055);
 pipe('rust',[bx-.12,2.65,.32],[bx-.12,3.65,.32],.025,.43);pipe('steel',[bx+.12,2.66,.32],[bx+.12,3.69,.32],.028,.54);
 for(const xx of [A.x-A.half-.55,A.x+A.half+1.62]){pipe('rust',[xx,.16,.28],[xx,2.85,.28],.075,.84);valve(xx,1.31,.43,.231);}
 for(let z=-.5;z<front-.21;z+=3.46){box('steel',.01,A.H-.37,z,half*2,.18,.091);const zz=Math.max(z,0);for(const xx of [-half+.14,half-.14])box('lead',xx,A.H*.49,zz,.095,A.H,.115);}
 pendant(A.x-.51,3.06,-4.35);pendant(half-.79,3.43,1.95);if(mode===2)pendant(wing-3.1,3.48,-5.17);else pendant(-1.17,3.19,back+2.33);
 // Drain slots and butt-joints sit flush with the real floor; no wall or collider crosses the passage.
 for(const z of [.79,7.88]){box('lead',0,.006,z,half*2,.011,.12);for(let x=-half+.12;x<half;x+=.21)box('steel',x,.014,z,.087,.009,.095);}
 const sx=mode===2?-.71:-.63,sy=11.72+mode*.24,spawn={x:sx,z:sy,y:0,yaw:Math.atan2(sx-.04,sy),pitch:-.047};
 for(const [k,arr] of batches){const g=new T.BufferGeometry();for(const [n,v,d]of [['position',arr.p,3],['normal',arr.n,3],['uv',arr.uv,2],['color',arr.c,3]])if(v.length)g.setAttribute(n,new T.Float32BufferAttribute(v,d));g.computeBoundingSphere();const m=new T.Mesh(g,mat[k]);m.name='Rotor works · '+k;if(k==='pane')m.renderOrder=2;m.receiveShadow=true;G.add(m);geos.add(g);}
 for(const [k,v]of fixed){const m=new T.InstancedMesh(v.g,mat[v.m],v.data.length);v.data.forEach((q,i)=>m.setMatrixAt(i,q));m.computeBoundingSphere();m.instanceMatrix.needsUpdate=true;m.name='Built-up ironwork · '+k;m.receiveShadow=true;G.add(m);}
 const hemi=new T.HemisphereLight(0xbac9be,0x58534a,1.4);G.add(hemi);const sky=new T.DirectionalLight(0xd9ddc7,1.76);sky.position.set(-4,7,6);sky.target.position.set(1,2,0);G.add(sky,sky.target);const fill=new T.PointLight(0xb7d9c0,31,15,2);fill.position.set(0,2.85,-4.35);G.add(fill);const rim=new T.PointLight(0xc1bc99,13,8,2);rim.position.set(half-.9,3.17,1.64);G.add(rim);
 scene.background=new T.Color(0x80998d);scene.fog=new T.FogExp2(0x71918c,.019);
 const prep=typeof fanFactory==='function'?fanFactory:typeof makeHorrorFans==='function'?makeHorrorFans:null;
 if(!prep)throw Error('Mount requires the shared local Afterlight fan optics.');
 const kit=new T.Group();kit.name='Aperture mounts';G.add(kit);const fan=prep(T,kit,materials,'laundry',{bounds:{minZ:-.065}}),poster=kit.getObjectByName('Industrial exhaust · horror only'),mount=poster.children[0],mainRot=mount.getObjectByName('Five cambered blades and spindle'),caseMesh=mount.getObjectByName('Bolted casing · wire guard'),lamp=mount.getObjectByName('Recessed light behind the rotor'),beam=mount.getObjectByName('Volumetric shell · rotating pupil'),gobo=mount.getObjectByName('Wet projected light below fan');
 const reach=A.reach,rad=fanR,zc=.269,Y=A.y,x0=fx,L=reach/rad,u=beam.material.uniforms,oldLen=u.optic.value.x,oldDown=u.optic.value.z,newDown=Y/(reach*.70),skew=-.12,oldSkew=u.optic.value.y,oldExp=u.optic.value.w,newExp=.26/L;
 mount.position.set(x0,Y,zc);mount.scale.setScalar(rad);mount.children[0].scale.z=.48/rad;mount.name='Monumental extractor over the actual open arch';
 u.source.value.set(x0,Y,zc);u.side.value.set(1,0,0);u.normalFan.value.set(0,0,1);u.radius.value=rad;u.optic.value.set(L,skew,newDown,newExp);
 const ap=beam.geometry.attributes.position,ar=beam.geometry.attributes.limits;for(let i=0;i<ap.count;i++){const z=ap.getZ(i),zr=z*L/oldLen,wOld=1.025+oldExp*z,wNew=1.025+newExp*zr;ap.setXYZ(i,skew*zr+(ap.getX(i)-oldSkew*z)*wNew/wOld,-newDown*zr+(ap.getY(i)+oldDown*z)*wNew/wOld,zr);ar.setXY(i,ar.getX(i)*L/oldLen,ar.getY(i)*L/oldLen);}ap.needsUpdate=ar.needsUpdate=true;beam.geometry.computeBoundingSphere();
 const gp=gobo.geometry.attributes.position;for(let i=0;i<4;i++){const far=i===1||i===2;gp.setXYZ(i,(i<2?-2.48:2.48)+(far?skew*L:0),(.027-Y)/rad,far?L:.04);}gp.needsUpdate=true;gobo.geometry.computeBoundingSphere();
 // Fragmenting the same projection by actual tile-scale dampness removes a giant stamped disc.
 // Edges still rotate at the actual blade angle. The optical drawing does not precede a shaft or use a screen-space board.
 gobo.material.fragmentShader=gobo.material.fragmentShader.replace('uniform float phase;',`uniform float phase;uniform vec3 source;uniform float radius;float rhDrop(vec2 p){vec3 t=fract(vec3(p.xyx)*.1207);t+=dot(t,t.yzx+19.75);return fract((t.x+t.z)*t.y);}float rhPuddle(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(rhDrop(i),rhDrop(i+vec2(1.,0.)),f.x),mix(rhDrop(i+vec2(0.,1.)),rhDrop(i+1.),f.x),f.y);}`)
 .replace('iris(spot,.07+.10*u)','iris(spot,.038+.051*u)').replace('*.52;','*.57;')
 .replace('float value=(transmitted*.71+mirror*ripple)*wet;', `vec2 world=source.xz+vec2(p.x,p.z)*radius;
   vec2 streakUV=vec2(world.x*.85+world.y*.25,world.y*.23-world.x*.10);
   float humidity=.51*rhPuddle(streakUV*vec2(3.90,1.2))+.30*rhPuddle(streakUV*vec2(7.8,2.1))+.19*rhPuddle(world*4.65);
   float liquid=.045+.795*smoothstep(.33,.68,humidity);
   vec2 q=abs(mod(world+.270833,.541667)-.270833);float mortar=smoothstep(.009,.037,min(q.x,q.y));
   float footprints=.80+.20*rhPuddle(world*vec2(5.2,13.4));float transmission=transmitted*(.33+.14*mortar);
   float value=(transmission+mirror*.48*ripple)*wet*liquid*footprints*mix(.46,1.,mortar);`);gobo.material.needsUpdate=true;
 beam.material.fragmentShader=beam.material.fragmentShader.replace('float shaft=iris(backproject(p),penumbra)', 'vec2 pupilAt=backproject(p);float shaSource=.29+.62*smoothstep(-.58,.71,pupilAt.x*.8+pupilAt.y*.64);float shaft=shaSource*iris(pupilAt,penumbra)').replace('exp(-.31*v','exp(-.155*v').replace('vec4(.38,.74,.66,min(.36,a))','vec4(.34,.56,.48,min(.27,a))');beam.material.needsUpdate=true;
 lamp.material.fragmentShader=lamp.material.fragmentShader.replace('mix(vec3(.084,.174,.169),vec3(.44,.72,.61),(.25+.71*rim)*(.85+.15*p.y))','mix(vec3(.007,.016,.015),vec3(.325,.49,.465),(.065+.80*exp(-2.46*dot(p-vec2(.52,.35),p-vec2(.52,.35))))*(.70+.29*rim))');lamp.material.needsUpdate=true;
 // Atlas × Lithium: one static prototype + one kinetic prototype for BOTH secondary
 // fans, not two copies of the full hero/volumetric pass. Separate matrices per fan
 // keep the two speeds/phases, while 0 extra textures, targets, lights or local clocks.
 const darkBack=new T.MeshBasicMaterial({color:0x283631,toneMapped:true});own.push(darkBack);const litBack=lamp.material;
 const S={p:[],n:[],c:[]},K={p:[],n:[],c:[]},cp=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 function atAux(B,a,b,c,col){
  const n=unit(cross(vec(b,a),vec(c,a))),cc=rgb(col);
  for(const p of [a,b,c]){B.p.push(...p);B.n.push(...n);B.c.push(...cc);}
 }
 const aq=(B,a,b,c,d,col)=>{atAux(B,a,b,c,col);atAux(B,a,c,d,col);};
 function ring(B,prof,pal,segs){for(let j=0;j<segs;j++){const a=TA*j/segs,b=TA*(j+1)/segs;
  for(let i=0;i<prof.length-1;i++)aq(B,cp(prof[i][0],a,prof[i][1]),cp(prof[i+1][0],a,prof[i+1][1]),cp(prof[i+1][0],b,prof[i+1][1]),cp(prof[i][0],b,prof[i][1]),pal[i%pal.length]);}}
 function wire(B,a,b,r,col,jj=4){const axis=unit(vec(b,a)),e=unit(cross(axis,Math.abs(axis[2])>.85?[0,1,0]:[0,0,1])),f=cross(axis,e),pt=(p,t)=>add(p,add(mul(e,r*Math.cos(t)),mul(f,r*Math.sin(t))));
  for(let j=0;j<jj;j++){const q=j*TA/jj,v=(j+1)*TA/jj;aq(B,pt(a,q),pt(a,v),pt(b,v),pt(b,q),col);}}
 // Patinated ferrule, scuffed turned bead, thick bolts. Vertex colours reuse the
 // room's existing double-sided batched metal; rust follows the shoulder and joints.
 ring(S,[[.965,-.445],[.965,-.012],[.991,.030],[1.04,.054],[1.10,.048],[1.135,.015],[1.137,-.102]], [0x1a2523,0x35443d,0x59635a,0x443e31,0x31372e,0x191f1c],32);
 for(const r of [.39,.61,.84])ring(S,[[r-.010,.144],[r+.010,.15],[r+.012,.127]],[0x37423c,0x1b2420],28);
 for(let i=0;i<8;i++){const a=i*TA/8+.13;wire(S,cp(.185,a,.170),cp(.976,a+.094,.087),.012,i%3?0x383e34:0x595549);
  const b=cp(1.073,a+.11,.046);wire(S,b,[b[0],b[1],.074],.027,0x655543,6);}
 ring(S,[[.188,.139],[.175,.169],[.074,.186],[.001,.188]],[0x303a34,0x576158,0x2b332e],18);
 // Short real louvers behind the wall: they catch light at different depths; their
 // gaps remain transparent from BOTH sides, including an off-axis viewing position.
 for(let j=-3;j<=3;j++){const y=j*.25,xt=Math.sqrt(.93*.93-y*y);
  aq(S,[-xt,y-.027,-.61],[xt,y-.027,-.61],[xt,y+.013,-.55],[-xt,y+.013,-.55],j>0?0x606a5e:0x434d43);
  aq(S,[-xt,y+.013,-.55],[xt,y+.013,-.55],[xt,y+.035,-.57],[-xt,y+.035,-.57],0x293531);}
 // Six curved, pitched iron leaves; real thickness and edge highlights show movement,
 // especially with a darker wall and independently phased rotors.
 for(let i=0;i<6;i++){const a0=i*TA/6;
  function v(t,q,back){const a=a0+.51*t+.20*t*t+q*(.082+.171*Math.sin(P*t)+.11*t);
   return cp(.142+.794*t,a,-.101+q*(.032+.051*t)+.030*Math.sin(t*P)-(back?.028:0));}
  for(let j=0;j<6;j++){const u=j/6,vv=(j+1)/6;
   for(let k=0;k<3;k++){const q=-1+k*2/3,qq=q+2/3,co=k===0?0x34413d:k===1?(i%2?0x43524c:0x4f5950):0x343f39;
    aq(K,v(u,q,false),v(vv,q,false),v(vv,qq,false),v(u,qq,false),co);
    aq(K,v(u,qq,true),v(vv,qq,true),v(vv,q,true),v(u,q,true),0x1d2825);}
   aq(K,v(u,-1,true),v(vv,-1,true),v(vv,-1,false),v(u,-1,false),0x625a45);
   aq(K,v(u,1,false),v(vv,1,false),v(vv,1,true),v(u,1,true),0x35443c);}
  aq(K,v(1,-1,true),v(1,1,true),v(1,1,false),v(1,-1,false),0x566156);}
 ring(K,[[.001,-.157],[.198,-.148],[.22,-.064],[.143,-.012],[.001,-.003]],[0x1e2825,0x293730,0x4a5043,0x343d37],16);
 function oneAux(B,label){const g=new T.BufferGeometry();
  for(const [k,vv]of [['position',B.p],['normal',B.n],['color',B.c]])g.setAttribute(k,new T.Float32BufferAttribute(vv,3));
  g.computeBoundingSphere();geos.add(g);const m=new T.InstancedMesh(g,trim,auxPorts.length);m.name=label;poster.add(m);return m;}
 const staticAux=oneAux(S,'Twin impellers / cowl, open louvers and grille'),liveAux=oneAux(K,'Twin impellers / independently driven wheels');
 const auxObj=new T.Object3D(),auxTurn=new T.Quaternion(),auxBase=new T.Quaternion(),axZ=new T.Vector3(0,0,1),axY=new T.Vector3(0,1,0);
 liveAux.instanceMatrix.setUsage(T.DynamicDrawUsage);
 function auxMatrix(h,phi){
  auxObj.position.set(h.x,h.y,wallZ+.035);
  auxBase.setFromAxisAngle(axY,h.tilt);auxTurn.setFromAxisAngle(axZ,phi);
  auxObj.quaternion.copy(auxBase).multiply(auxTurn);auxObj.scale.set(h.r,h.r,1);
  auxObj.updateMatrix();return auxObj.matrix;}
 for(let i=0;i<auxPorts.length;i++){const h=auxPorts[i];
  staticAux.setMatrixAt(i,auxMatrix(h,h.seat));liveAux.setMatrixAt(i,auxMatrix(h,h.phase));}
 staticAux.instanceMatrix.needsUpdate=liveAux.instanceMatrix.needsUpdate=true;staticAux.computeBoundingSphere();liveAux.computeBoundingSphere();
 // Rotation changes orientation but not the conservative radius of either group.
 const auxTris=(S.p.length+K.p.length)/9*auxPorts.length;
 const topology=['rotor-axial-nave','rotor-split-filter','rotor-elbow-gallery'][mode];
 const stats={description:'A real arched aperture beneath a pierced masonry oculus, built around a common moving pupil',topology,seed:s,mode,heroDiameter:rad*2*1.19,doorWidth:2*A.half,fanToDoor:+(1.19*rad/A.half).toFixed(3),fanCenter:[fx,Y,zc],fanClearOverDoor:+(Y-rad*1.19-A.spring-A.rise).toFixed(3),floorProjectionReach:reach,fanSpin:true,auxFans:2,physicalBores:ports.length,auxBatches:2,auxTriangles:auxTris,auxBlades:6,auxPorts:auxPorts.map(v=>({...v})),glassWall:true,addedRenderTargets:0,addedTextures:0,architectureBatches:batches.size+fixed.size,triangles:0,dayMetalRetained:true,style:'day'};
 G.traverse(o=>{if(o.isMesh){const g=o.geometry;stats.triangles+=(g.index?.count||g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});fan.setStyle('day');let disposed=false,night=false;
 function setStyle(m){night=m==='horror';fan.setStyle(night?'horror':'day');poster.visible=true;beam.visible=gobo.visible=night;lamp.material=night?litBack:darkBack;opaque.opacity=night?.25:.51;glow.color.setHex(night?0xa1baac:0xc4d7be);stats.style=night?'horror':'day';}setStyle('day');
 function update(t){if(disposed||!Number.isFinite(t))return;if(night){fan.update(t);uT.value=t;}else{mainRot.rotation.z=(.62-t*.31)%TA;}
  for(let i=0;i<auxPorts.length;i++){const h=auxPorts[i];liveAux.setMatrixAt(i,auxMatrix(h,(h.phase+t*h.speed)%TA));}liveAux.instanceMatrix.needsUpdate=true;}
 update(0);
 function dispose(){if(disposed)return;disposed=true;staticAux.dispose?.();liveAux.dispose?.();fan.dispose();G.removeFromParent();for(const g of geos)g.dispose();for(const m of own)m.dispose();}
 return {...(forge?{equipment,nativeEquip:[{id:'rotor-main-aperture',role:'primary-extractor-and-optical-pupil',x:fx,y:Y,z:zc},...auxPorts.map(h=>({id:h.id,role:'high-mounted-secondary-impeller',x:h.x,y:h.y,z:wallZ+.035}))]}:{}),spawn,bounds,colliders,nodes,windows,topology,stats,group:G,fanStats:fan.stats,setStyle,update,dispose};}

return {makeRotorHall};
})();

const module_18=(()=>{
// New authored location. Positions in metres, +Y up, -Z faces the headworks.
function makeCistern(THREE,scene,mat,seed=0,opts={}){
 // Forge adapters register semantic source equipment in authored coordinates, not renderer batch names.
 // x,z = footprint centre; y = bottom; w/h/d are local metres before the Y yaw (+Z face). Day retains its own meshes.
 const forge=opts?.forge===true,equipment=[];
 const registerForge=(id,family,x,y,z,yaw,w,h,d,role)=>equipment.push({id,family,x,y,z,yaw,scale:[w/1.5,h/2.25,d/1.1],role});

 const T=THREE,pi=Math.PI;let si=typeof seed==='number'?(Math.abs(Math.trunc(seed))>>>0):2166136261;if(typeof seed!=='number')for(const ch of String(seed))si=Math.imul(si^ch.charCodeAt(0),16777619)>>>0;
 let rs=(si^0x6af037a7)>>>0;function rand(){rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296;}
 const mode=si%3, names=['Кольцо вокруг водоприёмного колокола','Продольная дамба между затворами','Крестовой переход четырёх камер'];
 const W=8.70+rand()*1.25+(mode===2?.8:0),L=12.45+rand()*2.05+(mode===1?1.20:0),A=W-(2.64+rand()*.37),B=L-(2.66+rand()*.41),hx=1.22+rand()*.16,hz=1.22+rand()*.14;
 const spring=3.43+rand()*.62+(mode===1?.40:0),rise=2.30+rand()*.63+(mode===0?.4:0),wy=-.63,phase=rand()*pi*2,bays=4+(rand()*2|0),root=new T.Group();root.name='Зал водорегуляторов / '+names[mode];scene.add(root);
 const wallTint=new T.Color(mode===0?0x596a62:mode===1?0x59666a:0x696354);
 scene.background=wallTint.clone().multiplyScalar(.24);scene.fog=new T.FogExp2(wallTint.clone().multiplyScalar(.38),.026);
 const palette={stone:0x9c9b85,tile:0x779185,rim:0xaaa18b,plaster:0xaeab94,brick:0x855e48,steel:0x334346,rust:0x7d5741,lead:0x353f3c,glass:0xb0d5ca,wood:0x68533e,gravel:0x66635a,wire:0x354241};
 const m={};for(const [k,v] of Object.entries(palette))m[k]=mat?.[k]||new T.MeshStandardMaterial({color:v,roughness:.75,metalness:k==='steel'||k==='lead'?.38:0});
 m.brass=new T.MeshStandardMaterial({color:0xc29a57,roughness:.53,metalness:.58});m.ink=new T.MeshStandardMaterial({color:0x253c40,roughness:.51,metalness:.48});m.ceramic=new T.MeshStandardMaterial({color:0xcdc4a2,roughness:.58,metalness:.05});m.lumen=new T.MeshBasicMaterial({color:0xffbd70});m.cold=new T.MeshBasicMaterial({color:0x9fd8cb});
 const bat=new Map(),arr=new Map(),obstacles=[],nodes=[],windows=[],WATER=[],up=new T.Vector3(0,1,0),tmp=new T.Vector3(),qrot=new T.Quaternion(),obj=new T.Object3D(),xaxis=new T.Vector3(1,0,0),zaxis=new T.Vector3(0,0,1);
 const shapes={box:new T.BoxGeometry(1,1,1),tube:new T.CylinderGeometry(1,1,1,12,1),fine:new T.CylinderGeometry(1,1,1,7,1),ring:new T.TorusGeometry(1,.087,6,24),ringthin:new T.TorusGeometry(1,.038,5,26),bell:new T.CylinderGeometry(1,.48,1,24,1,true),disc:new T.CylinderGeometry(1,1,1,24,1),ball:new T.SphereGeometry(1,8,5)};
 function put(type,ma,x,y,z,sx,sy,sz,q){if(!(sx>0&&sy>0&&sz>0))return;const key=type+'|'+ma;let a=bat.get(key);if(!a)bat.set(key,a=[]);obj.position.set(x,y,z);obj.quaternion.copy(q||qIdentity);obj.scale.set(sx,sy,sz);obj.updateMatrix();a.push(obj.matrix.clone());}
 const qIdentity=new T.Quaternion(),qx=new T.Quaternion().setFromAxisAngle(xaxis,pi/2),qy=new T.Quaternion().setFromAxisAngle(up,pi/2);
 function edge(ma,a,b,r,flat=0){tmp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=tmp.length();if(len<1e-5)return;qrot.setFromUnitVectors(up,tmp.multiplyScalar(1/len));put(flat?'box':r>.073?'tube':'fine',ma,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,flat?r*2:r,len,flat||r,qrot);}
 function ring(ma,x,y,z,r,orient=0,thin=false){put(thin?'ringthin':'ring',ma,x,y,z,r,r,r,orient===1?qx:orient===2?qy:null);}
 function circle(ma,x,y,z,r,h,face){put('disc',ma,x,y,z,r,h,r,face==='z'?qx:null);}
 // Projected metric UVs keep cut masonry, ceramics and paving at a plausible size (not stretched per box).
 function tri(ma,a,b,c,n){const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],nr=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];let mag=Math.hypot(...nr);if(mag<1e-9)return;if(n&&nr[0]*n[0]+nr[1]*n[1]+nr[2]*n[2]<0){const s=b;b=c;c=s;mag=-mag;}for(let j=0;j<3;j++)nr[j]/=mag;
  let g=arr.get(ma);if(!g)arr.set(ma,g={p:[],n:[],uv:[]});const X=Math.abs(nr[0]),Y=Math.abs(nr[1]),Z=Math.abs(nr[2]);for(const pt of [a,b,c]){g.p.push(...pt);g.n.push(...nr);if(Y>=X&&Y>=Z)g.uv.push(pt[0]/1.65,-pt[2]/1.65);else if(X>Z)g.uv.push(pt[2]/1.65,pt[1]/1.65);else g.uv.push(pt[0]/1.65,pt[1]/1.65);}}
 function quad(ma,a,b,c,d,n){tri(ma,a,b,c,n);tri(ma,a,c,d,n);}
 function box(ma,x,y,z,w,h,d){if(Math.min(w,h,d)<=0)return;if(Math.max(w,h,d)<1.45||ma==='ink'||ma==='brass'||ma==='lumen'||ma==='cold'||ma==='steel'||ma==='wire'||ma==='rust'){put('box',ma,x,y,z,w,h,d);return;}
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2;quad(ma,[l,t,n],[l,t,f],[r,t,f],[r,t,n],[0,1,0]);quad(ma,[l,b,n],[r,b,n],[r,b,f],[l,b,f],[0,-1,0]);quad(ma,[l,b,n],[l,b,f],[l,t,f],[l,t,n],[-1,0,0]);quad(ma,[r,b,n],[r,t,n],[r,t,f],[r,b,f],[1,0,0]);quad(ma,[l,b,n],[l,t,n],[r,t,n],[r,b,n],[0,0,-1]);quad(ma,[l,b,f],[r,b,f],[r,t,f],[l,t,f],[0,0,1]);}
 function rect(x0,x1,z0,z1){return{minX:x0,maxX:x1,minZ:z0,maxZ:z1};}
 function pool(x0,x1,z0,z1){WATER.push(rect(x0,x1,z0,z1));obstacles.push(rect(x0,x1,z0,z1));}
 if(mode===0)pool(-A,A,-B,B);
 if(mode===1){pool(-A,-hx,-B,B);pool(hx,A,-B,B);}
 if(mode===2)for(const [x0,x1] of [[-A,-hx],[hx,A]])for(const [z0,z1] of [[-B,-hz],[hz,B]])pool(x0,x1,z0,z1);
 // Wet shafts are actual voids; perimeter and crossings are independent slabs at y=0.
 function slab(x0,x1,z0,z1){box('stone',(x0+x1)/2,-.14,(z0+z1)/2,x1-x0,.28,z1-z0);}
 slab(-W,W,B,L);slab(-W,W,-L,-B);slab(-W,-A,-B,B);slab(A,W,-B,B);
 if(mode>0)slab(-hx,hx,-B,B);if(mode===2){slab(-A,-hx,-hz,hz);slab(hx,A,-hz,hz);}
 for(let k=0;k<WATER.length;k++){const a=WATER[k],cx=(a.minX+a.maxX)/2,cz=(a.minZ+a.maxZ)/2,dx=a.maxX-a.minX,dz=a.maxZ-a.minZ;
  box('tile',cx,-2.05,cz,dx,.12,dz);for(const xx of [a.minX,a.maxX]){box('tile',xx,-1.04,cz,.095,1.96,dz);box('rim',xx,.020,cz,.16,.065,dz);box('ink',xx,-.40,cz,.100,.052,dz);}
  for(const zz of [a.minZ,a.maxZ]){box('tile',cx,-1.04,zz,dx,1.96,.095);box('rim',cx,.020,zz,dx+.10,.065,.16);box('ink',cx,-.40,zz,dx,.052,.10);}
 }
 const floorY=.064;
 function guard(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),nn=Math.max(1,Math.ceil(len/2.2));for(let j=0;j<=nn;j++){const c=j/nn,x=x1+dx*c,z=z1+dz*c;put('fine','steel',x,.46,z,.037,.90,.037);put('disc','rust',x,.075,z,.114,.095,.114);}
  edge('steel',[x1,.89,z1],[x2,.89,z2],.037);edge('wire',[x1,.49,z1],[x2,.49,z2],.014);}
 for(const a of WATER){const i=.025;guard(a.minX+i,a.minZ+i,a.minX+i,a.maxZ-i);guard(a.maxX-i,a.minZ+i,a.maxX-i,a.maxZ-i);guard(a.minX+i,a.minZ+i,a.maxX-i,a.minZ+i);guard(a.minX+i,a.maxZ-i,a.maxX-i,a.maxZ-i);}
 const step=2*L/bays;
 // Barrel vault with real articulated stone ribs and thick wedge joints.
 function archPt(angle,z,w,top,offset=0){return[(w-offset)*Math.cos(angle),spring+(top-offset)*Math.sin(angle),z];}
 for(let j=0;j<bays;j++){const z0=-L+j*step,z1=z0+step;for(let i=0;i<22;i++){const a=pi*i/22,b=pi*(i+1)/22,c=(a+b)/2;quad(j%3===1?'plaster':'brick',archPt(a,z0,W,rise),archPt(b,z0,W,rise),archPt(b,z1,W,rise),archPt(a,z1,W,rise),[-Math.cos(c),-Math.sin(c),0]);}}
 for(let j=0;j<=bays;j++){const z=-L+j*step,deep=j===0||j===bays?.14:.24;
  for(let i=0;i<17;i++){const a=pi*i/17+.0025,b=pi*(i+1)/17-.0025,c=(a+b)/2,inn=i===8?.445:.33,outer=.045,kn='rim';
   const ia=archPt(a,z-deep,W,rise,inn),ib=archPt(b,z-deep,W,rise,inn),ic=archPt(b,z+deep,W,rise,inn),id=archPt(a,z+deep,W,rise,inn);
   const oa=archPt(a,z-deep,W,rise,outer),ob=archPt(b,z-deep,W,rise,outer),oc=archPt(b,z+deep,W,rise,outer),od=archPt(a,z+deep,W,rise,outer);
   quad(i%5===2?'stone':kn,ia,ib,ic,id,[-Math.cos(c),-Math.sin(c),0]);quad(kn,oa,ob,ib,ia,[0,0,-1]);quad(kn,od,id,ic,oc,[0,0,1]);}
  for(const s of [-1,1]){box('stone',s*(W-.22),spring*.50,z,.50,spring,.62);box('rim',s*(W-.31),spring-.15,z,.67,.35,.83);box('rim',s*(W-.27),.24,z,.59,.46,.75);}
 }
 for(const s of [-1,1]){const x=s*W;box('brick',x,1.09,0,.30,2.18,2*L);box('stone',x,2.12,0,.36,.16,2*L);
  for(let j=0;j<bays;j++){const mid=-L+(j+.5)*step,opening=(j+si)%2===0||s===-1,slit=opening?step*.37:0,side=(step-slit)/2;
   for(const d of [-1,1])box('plaster',x,(spring+2.18)*.5,mid+d*(slit+side)/2,.31,spring-2.16,side);
   if(opening){const xx=x+s*.04;if((j+s+5)%2===0||s===-1){const vz=Math.max(-L+.46,mid-1.48);windows.push({at:[x-s*.255,2.96,mid],to:[s*.98,.04,vz],width:Math.min(1.18,slit*.45)});}box(s===-1?'cold':'lumen',xx,2.88,mid,.055,.97,slit-.08);for(let k=0;k<5;k++)box('lead',x-s*.18,2.88,mid+(k-2)*slit/5,.11,1.16,.050);box('stone',x-s*.10,2.24,mid,.38,.18,slit+.23);box('stone',x-s*.10,3.48,mid,.37,.20,slit+.19);
    box('steel',x-s*.16,2.96,mid,.12,.072,slit);}}
  // Pairs of pipe lines at unequal height, with real flanged joins, not striped decals.
  for(let h=0;h<2;h++){const xx=x-s*(.34+h*.20),yy=1.47+h*.34;edge(h?'steel':'rust',[xx,yy,-L+.45],[xx,yy,L-.45],h?.095:.13);for(let j=0;j<bays*2;j++){const zz=-L+(j+.5)*step*.5;put('disc','lead',xx,yy,zz,h?.15:.20,.07,h?.15:.20,qx);}}
 }
 // End walls are closed below the vault: a sealed tidemark portal, plus a sunlit copper bull's-eye.
 for(const side of [-1,1]){const zz=side*L;box('brick',0,spring/2,zz,2*W,spring,.34);
  for(let i=0;i<24;i++){const aa=pi*i/24,bb=pi*(i+1)/24,p1=archPt(aa,zz,W,rise),p2=archPt(bb,zz,W,rise);quad('plaster',[p1[0],spring,zz],p1,p2,[p2[0],spring,zz],[0,0,-side]);}
  if(side===1){box('lead',0,1.02,zz-.19,2.5,2.04,.10);for(let k=0;k<11;k++)box('rust',(k-5)*.21,1.04,zz-.26,.045,2.03,.11);}
 }
 const back=-L+.20;
 // Deep stepped circular portal with real spokes and a concentric pressure door.
 circle('steel',0,2.03,back+.15,1.57,.16,'z');ring('rust',0,2.03,back+.25,1.54);ring('rim',0,2.03,back+.25,1.76);circle('ink',0,2.03,back+.25,1.39,.10,'z');
 for(let i=0;i<14;i++){const a=2*pi*i/14;put('ball','brass',Math.cos(a)*1.53,2.03+Math.sin(a)*1.53,back+.36,.048,.048,.035);}
 for(let i=-3;i<=3;i++)box('steel',i*.24,2.03,back+.31,.055,2*Math.sqrt(1.25*1.25-(i*.24)**2),.13);
 if(forge){registerForge('cistern-hatch-wheel','valve',0,1.39,back+.48,0,1.26,1.26,.15,'pressure-door-handwheel');}else{ring('brass',0,2.02,back+.48,.63);for(let i=0;i<6;i++){const a=pi*i/3;edge('brass',[0,2.02,back+.46],[.63*Math.cos(a),2.02+.63*Math.sin(a),back+.46],.035);}
 }const lensY=spring+rise*.49;circle('cold',0,lensY,back+.08,.84,.11,'z');ring('steel',0,lensY,back+.17,.85);ring('brass',0,lensY,back+.20,.69,0,true);for(let i=-2;i<=2;i++){const x=i*.21;box('lead',x,lensY,back+.21,.035,2*Math.sqrt(.67*.67-x*x),.070);}box('lead',0,lensY,back+.23,1.25,.048,.07);
 // The coved alcove houses a large readable manometer with separate tick marks and moving pointer.
 const gx=si%2?W*.61:-W*.61,gy=2.20,gr=.81;
 let needle=null;if(forge){registerForge('cistern-manometer','gauge',gx,gy-gr*1.09,back+.25,0,gr*2.18,gr*2.18,.33,'large-alcove-manometer');}else{circle('steel',gx,gy,back+.17,gr*1.09,.28,'z');circle('ceramic',gx,gy,back+.32,gr,.042,'z');ring('brass',gx,gy,back+.36,gr);
 for(let j=0;j<=12;j++){const a=pi*(.21+j*1.52/12),rr=j%3===0?.55:.63;edge('ink',[gx+Math.cos(a)*rr,gy+Math.sin(a)*rr,back+.355],[gx+Math.cos(a)*.73,gy+Math.sin(a)*.73,back+.355],j%3===0?.022:.012);}
 needle=new T.Group();needle.position.set(gx,gy,back+.390);const needleBar=new T.Mesh(new T.BoxGeometry(.052,.66,.032),m.ink);needleBar.position.y=.24;needle.add(needleBar);root.add(needle);circle('brass',gx,gy,back+.410,.062,.055,'z');
 }edge('rust',[gx,gy-.85,back+.20],[gx,.47,back+.20],.11);edge('steel',[gx,.47,back+.20],[gx+1.35,.47,back+.20],.11);
 // Each plan has its own functional silhouette rather than a recolour of a common prop.
 function stem(x,z,h,sz=1){put('tube','ink',x,wy+h/2,z,.22*sz,h,.22*sz);for(const y of [wy+.14,wy+h-.20])put('disc','rust',x,y,z,.37*sz,.13,.37*sz);}
 function wheel(x,y,z,r){ring('rust',x,y,z,r);circle('brass',x,y,z,r*.16,.16,'z');for(let j=0;j<5;j++){const a=j*2*pi/5+.14;edge('rust',[x,y,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],.038);}put('ball','brass',x+r*.96,y+r*.14,z+.10,.08,.08,.12);}
 if(mode===0){const cx=.20*Math.sin(phase),cz=-1.10;if(forge){registerForge('cistern-intake','pump',cx,wy,cz,0,2.93,2.83,2.93,'water-intake-bellhead-pump');}else{stem(cx,cz,2.02,1.6);put('bell','rust',cx,1.32,cz,1.70,1.72,1.70);ring('brass',cx,2.18,cz,1.70,1);ring('steel',cx,1.50,cz,1.22,1);circle('ink',cx,2.04,cz,1.58,.035);
  for(let j=0;j<12;j++){const a=pi*j/6;edge('lead',[cx+Math.cos(a)*.78,.47,cz+Math.sin(a)*.78],[cx+Math.cos(a)*1.70,2.14,cz+Math.sin(a)*1.70],.048);edge('steel',[cx+Math.cos(a)*1.50,2.11,cz+Math.sin(a)*1.50],[cx,2.11,cz],.025);}
  }for(const s of [-1,1]){edge('rust',[cx,.33,cz],[s*(A-.35),.33,cz],.22);stem(s*(A-.38),cz,.91,1.1);}
 }else if(mode===1){for(const sign of [-1,1]){const xx=sign*(A+hx)*.5,z=sign*B*.24,half=(A-hx)*.34;
   for(const side of [-1,1]){const x=xx+side*half;box('steel',x,1.17,z,.19,3.60,.29);box('ink',x,2.78,z,.32,.15,.48);edge('rust',[x,2.55,z],[x+side*.56,1.86,z],.051);}
   box('steel',xx,2.93,z,half*2+.60,.28,.44);box('rust',xx,.20,z,half*1.90,1.03,.24);
   for(let j=-2;j<=2;j++)box('steel',xx+j*half*.36,.20,z+.15,.045,.90,.08);
   if(forge){registerForge('cistern-screw-'+(sign<0?'north':'south'),'piston',xx,.03,z-.14,0,.24,3.19,.24,'sluice-threaded-lift');}else{edge('steel',[xx,.03,z-.14],[xx,3.24,z-.14],.087);for(let k=0;k<13;k++)put('disc','brass',xx,2.24+k*.082,z-.14,.122,.029,.122);
   }if(forge)registerForge('cistern-stop-'+(sign<0?'north':'south'),'valve',xx,2.45,z+.29,0,.98,.98,.12,'sluice-handwheel');else wheel(xx,2.94,z+.29,.49);ring('brass',xx,1.11,z+.23,.33);}}
 else{for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*(hx+.64),z=sz*(hz+.65);stem(x,z,3.85,.98);edge('rust',[x,3.02,z],[0,3.02,0],.16);put('disc','brass',x,2.79,z,.31,.12,.31);}
  if(forge){registerForge('cistern-overhead','barrel',0,2.91,0,0,2.06,.68,2.06,'suspended-distribution-drum');}else{put('disc','steel',0,3.23,0,.97,.62,.97);ring('brass',0,2.93,0,1.00,1);ring('rust',0,3.55,0,1.03,1);
  }for(let j=0;j<8;j++){const a=pi*j/4;edge('wire',[Math.cos(a)*.77,3.53,Math.sin(a)*.77],[Math.cos(a)*1.24,spring+rise-.30,Math.sin(a)*1.24],.035);}
 }
 // Tapered, hooded wall lamps; solid fittings cast silhouettes across the brickwork.
 for(const sx of [-1,1])for(let j=0;j<bays;j++){const zz=-L+(j+.32)*step,xx=sx*(W-.43);box('steel',xx,1.94,zz,.26,.39,.34);box('lumen',xx-sx*.145,1.94,zz,.028,.23,.18);box('lead',xx-sx*.10,2.15,zz,.32,.07,.39);}
 // Build one draw per material for masonry, shared per primitive/material for fittings.
 let draws=0,instances=0,tris=0;
 for(const [ma,g] of arr){const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(g.p,3));bg.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));bg.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));bg.computeBoundingSphere();const mesh=new T.Mesh(bg,m[ma]);mesh.name='Cistern stonework / '+ma;mesh.receiveShadow=true;root.add(mesh);draws++;tris+=g.p.length/9;}
 for(const [key,list] of bat){const [type,ma]=key.split('|'),g=shapes[type],ms=new T.InstancedMesh(g,m[ma],list.length);ms.name='Cistern fittings / '+key;list.forEach((matrix,i)=>ms.setMatrixAt(i,matrix));ms.instanceMatrix.needsUpdate=true;ms.computeBoundingSphere();ms.receiveShadow=true;root.add(ms);draws++;instances+=list.length;tris+=(g.index?.count??g.attributes.position.count)/3*list.length;}
 // One shared wet-surface draw. The distorted, projected light bars are analytical (no RT).
 const pos=[],idx=[];for(const a of WATER){const k=pos.length/3;pos.push(a.minX,wy,a.minZ,a.minX,wy,a.maxZ,a.maxX,wy,a.maxZ,a.maxX,wy,a.minZ);idx.push(k,k+1,k+2,k,k+2,k+3);}
 const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(pos,3));wg.setIndex(idx);wg.computeBoundingSphere();
 const um={clock:{value:phase},halfX:{value:W},halfZ:{value:L},mirrorBays:{value:bays}};const wm=new T.ShaderMaterial({name:'Cistern water / sluice light',uniforms:um,transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:'varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
  fragmentShader:`varying vec3 P;uniform float clock,halfX,halfZ,mirrorBays;
  void main(){vec2 p=P.xz;float a=dot(p,vec2(1.8,.8))+clock*.65,b=dot(p,vec2(-1.4,2.4))-clock*.48,c=dot(p,vec2(.42,3.8))+clock*.63;
  vec2 n=vec2(.042,.020)*cos(a)+vec2(-.018,.030)*cos(b)+vec2(.004,.012)*sin(c);
  vec3 V=normalize(cameraPosition-P),N=normalize(vec3(-n.x,1.,-n.y)),R=reflect(-V,N);
  float f=.11+.74*pow(max(1.-clamp(dot(V,N),0.,1.),0.),3.7);vec3 light=mix(vec3(.027,.051,.051),vec3(.14,.21,.195),clamp(R.y*.73+.09,0.,1.));
  if(abs(R.x)>.035){float dist=(sign(R.x)*halfX-P.x)/R.x;vec3 at=P+R*dist;float span=2.*halfZ/mirrorBays;float uz=mod(at.z+halfZ,span)-span*.5;float edge=smoothstep(.75,.93,1.-abs(uz)/(span*.52));float pulse=smoothstep(2.31,2.49,at.y)*(1.-smoothstep(3.26,3.45,at.y))*step(abs(at.z),halfZ)*edge;
   float bars=smoothstep(.06,.17,abs(fract((uz/span+.5)*5.)-.5));light+=pulse*bars*(R.x<0.?vec3(.37,.52,.46):vec3(.63,.35,.14));}
  if(R.z<-.04){vec3 wall=P+R*((-halfZ-P.z)/R.z);vec2 o=(wall.xy-vec2(0.,5.15))/vec2(.9,.8);float halo=exp(-dot(o,o)*2.4);light+=halo*.4*vec3(.44,.69,.60);}
  float band=.014*(.5+.5*cos(a+.40*sin(b)));vec3 bed=vec3(.024,.068,.060)+band;vec3 rgb=mix(bed,light,f);gl_FragColor=vec4(rgb,.78+.19*f);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});const water=new T.Mesh(wg,wm);water.renderOrder=2;water.name='Standing water in '+WATER.length+' cells';root.add(water);
 // Area lights are authored for this location and cheap: no per-frame shadow or reflection pass.
 root.add(new T.HemisphereLight(0xc3d4c6,0x655644,1.30));const sun=new T.DirectionalLight(0xd5e9d5,1.04);sun.position.set(-5,6,-8);root.add(sun,sun.target);
 const glow=new T.PointLight(0xf4ad63,91,20,2);glow.position.set(W*.38,3.49,-L+2.0);root.add(glow);const spill=new T.PointLight(0x9dd4ca,70,18,2);spill.position.set(-W+.85,3.15,-L*.15);root.add(spill);
 function mark(x,z,name){nodes.push({x,z,name});}
 const sx=mode===0?(si%2?-1:1)*.40:0,sz=(L+B)/2;mark(sx,sz,'Входной тамбур');mark(-(W+A)/2,0,'Галерея старых труб');mark((W+A)/2,0,'Смотрительское окно');mark(0,-(B+L)/2,'Круглый водяной затвор');
 if(mode===0){mark(-(W+A)/2,-B*.60,'Вид на водоприёмный колокол');}else if(mode===1){mark(0,-B*.25,'Регулятор нижнего шлюза');mark(0,B*.25,'Регулятор верхнего шлюза');}else{mark(0,0,'Подвесной коллектор');mark(A*.56,0,'Восточный мосток');mark(-A*.56,0,'Западный мосток');}
 return {...(forge?{equipment}:{}),spawn:{x:sx,z:sz,y:0,yaw:mode===0?-.065:0,pitch:-.07},bounds:rect(-W+.37,W-.37,-L+.39,L-.43),colliders:obstacles,nodes,windows,topology:['cistern-ring','cistern-longitudinal-dam','cistern-crossroads'][mode],stats:{location:'Цистерна',layout:names[mode],seed:si,basins:WATER.length,bays,arches:bays+1,walkWidth:Math.min(W-A,L-B),nodes:nodes.length,drawBatches:draws+2,instances,triangles:tris+idx.length/3+12,reflectionTargets:0,lights:4},update(t){if(Number.isFinite(t)){um.clock.value=t+phase;if(needle)needle.rotation.z=.34+.10*Math.sin(t*.48+phase)+.025*Math.sin(t*1.13);}}};
}

return {makeCistern};
})();

const module_19=(()=>{
// Original supplemental implementation; Three.js supplied by host.
function weatherSurface(THREE, mesh, {seed=1, moss=.35, rust=.25, damp=.4}={}) {
 const old=mesh.material; if(Array.isArray(old)) throw Error('Single material required');
 const mat=old.clone(), prior=mat.onBeforeCompile, key=old.customProgramCacheKey();
 mat.onBeforeCompile=function(s,r){prior.call(this,s,r); s.vertexShader='varying vec3 fxLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfxLocal=position;');
 s.fragmentShader=`varying vec3 fxLocal;
 float fxHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
 float fxNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fxHash(i),fxHash(i+vec3(1,0,0)),f.x),mix(fxHash(i+vec3(0,1,0)),fxHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(fxHash(i+vec3(0,0,1)),fxHash(i+vec3(1,0,1)),f.x),mix(fxHash(i+vec3(0,1,1)),fxHash(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=fxLocal+vec3(${Number(seed).toFixed(3)});float n=fxNoise(p*4.)*.65+fxNoise(p*19.)*.35;float streak=fxNoise(p*vec3(16.,.7,16.));float wet=smoothstep(.48,.8,streak)*${Number(damp).toFixed(3)};float m=smoothstep(.45,.75,n)*${Number(moss).toFixed(3)};float r=smoothstep(.55,.8,fxNoise(p*8.))*${Number(rust).toFixed(3)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.15,.055),m);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.12,.045),r);diffuseColor.rgb*=1.-wet*.55;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.28,wet);');};
 mat.customProgramCacheKey=()=>key+'|weather:'+JSON.stringify([seed,moss,rust,damp]);mesh.material=mat;return ()=>{if(mesh.material===mat)mesh.material=old;mat.dispose();};
}
function createLeaks(THREE, scene, anchors, {floorY=0, rate=3, capacity=96, gravity=9.81}={}){
 const group=new THREE.Group();scene.add(group);const geo=new THREE.SphereGeometry(.018,6,5),mat=new THREE.MeshStandardMaterial({color:0x839a9c,transparent:true,opacity:.65,roughness:.16});const drops=new THREE.InstancedMesh(geo,mat,capacity);drops.frustumCulled=false;group.add(drops);const ringGeo=new THREE.RingGeometry(.8,1,20),ringMat=new THREE.MeshBasicMaterial({color:0x829b9e,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide});const pool=Array.from({length:capacity},()=>({age:-1,p:new THREE.Vector3(),v:0,ring:new THREE.Mesh(ringGeo,ringMat),splash:-1}));for(const d of pool){d.ring.rotation.x=-Math.PI/2;d.ring.visible=false;group.add(d.ring);}const dummy=new THREE.Object3D();let acc=0,cursor=0;function update(dt){dt=Math.max(0,Math.min(.1,dt));acc+=dt*rate*anchors.length;while(acc>=1){acc--;const d=pool.find(x=>x.age<0&&x.splash<0);if(!d||!anchors.length)break;d.p.copy(anchors[cursor++%anchors.length]);d.age=0;d.v=0;}pool.forEach((d,i)=>{if(d.age>=0){d.age+=dt;d.v+=gravity*dt;d.p.y-=d.v*dt;if(d.p.y<=floorY){d.age=-1;d.splash=0;d.ring.position.set(d.p.x,floorY+.003,d.p.z);}}if(d.splash>=0){d.splash+=dt;d.ring.visible=d.splash<.5;d.ring.scale.setScalar(.025+d.splash*.35);if(d.splash>=.5)d.splash=-1;}dummy.position.copy(d.p);dummy.scale.set(d.age>=0?1:0,d.age>=0?1+Math.min(4,d.v*.35):0,d.age>=0?1:0);dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix);});drops.instanceMatrix.needsUpdate=true;}update(0);return {update,dispose(){scene.remove(group);geo.dispose();mat.dispose();ringGeo.dispose();ringMat.dispose();drops.dispose();}};
}

return {weatherSurface,createLeaks};
})();

const module_20=(()=>{
// Explicit world bounds in shared XZ coordinates; no source geometry mutation.
class WorldTopology {
 constructor(worlds,{minGap=4,maxGap=200}={}){
  if(!Number.isFinite(minGap)||!Number.isFinite(maxGap)||minGap<=0||maxGap<minGap)throw RangeError('Invalid gap limits');
  this.worlds=new Map();this.edges=new Map();
  for(const w of worlds){if(!w.bounds)continue;const b=w.bounds;if(![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite)||b.minX>=b.maxX||b.minZ>=b.maxZ||this.worlds.has(w.id))throw Error('Invalid world bounds');this.worlds.set(w.id,b);this.edges.set(w.id,[]);}
  for(const [a,A] of this.worlds)for(const [b,B] of this.worlds){if(a===b)continue;for(const axis of ['x','z']){const k=axis.toUpperCase(),q=axis==='x'?'Z':'X',start=A['max'+k],end=B['min'+k],gap=end-start,lo=Math.max(A['min'+q],B['min'+q]),hi=Math.min(A['max'+q],B['max'+q]);if(gap<minGap||gap>maxGap||hi-lo<minGap)continue;
   const blocked=[...this.worlds].some(([id,C])=>id!==a&&id!==b&&C['min'+k]<end&&C['max'+k]>start&&C['min'+q]<hi&&C['max'+q]>lo);if(blocked)continue;
   this.edges.get(a).push({from:a,to:b,cost:gap,corridor:{axis,start,end,organic:true,bend:Math.min(6,gap*.15)},span:[lo,hi]});
  }}
  for(const [a,edges] of this.edges)for(const e of [...edges])if(!this.edge(e.to,a))this.edges.get(e.to).push({...e,from:e.to,to:a,corridor:{...e.corridor,reverse:true}});
 }
 edge(a,b){return this.edges.get(a)?.find(e=>e.to===b)??null;}
 route(a,b){if(!this.worlds.has(a)||!this.worlds.has(b))return null;const d=new Map([[a,0]]),prev=new Map(),open=new Set(this.worlds.keys());while(open.size){let u=null,best=Infinity;for(const id of open){const v=d.get(id)??Infinity;if(v<best){u=id;best=v;}}if(u===null)break;open.delete(u);if(u===b){const path=[];while(prev.has(u)){const e=prev.get(u);path.unshift(e);u=e.from;}return path;}for(const e of this.edges.get(u)){const n=best+e.cost;if(open.has(e.to)&&n<(d.get(e.to)??Infinity)){d.set(e.to,n);prev.set(e.to,e);}}}return null;}
}

return {WorldTopology};
})();

const module_21=(()=>{
// Standalone transition math; not yet integrated with any game.
function transitionWeight(distance, start, end) {
  if (![distance,start,end].every(Number.isFinite) || !(end > start)) throw new RangeError('Invalid transition interval');
  const t = Math.max(0, Math.min(1, (distance-start)/(end-start)));
  return t*t*(3-2*t);
}
const blend = (a,b,t) => a+(b-a)*t;
function blendEnvironment(a,b,t) {
  return Object.fromEntries(Object.keys(a).filter(k=>Number.isFinite(a[k])&&Number.isFinite(b[k])).map(k=>[k,blend(a[k],b[k],t)]));
}

return {transitionWeight,blend,blendEnvironment};
})();

const module_0=(()=>{
// Original Afterlight cross-skill scene generator. Host owns camera, vehicle and collision transactions.


const {architecturePlan,signature,graphDistance}=module_3;
const {routeArchitecture}=module_5;
const {surfaceNetVolume,indexMesh}=module_4;
const {slabGeometry}=module_6;
const {fieldHash,potholeLayers,brokenPatch,roadShoulderOffset}=module_8;
const {surfaceHistory,jointGrowth,debrisAtBreak}=module_9;
const {correlatedMotion,irregularStain,weatherResponse}=module_10;
const {makeMaterials}=module_11;
const {makeHorrorFans}=module_12;
const {makeWindowHaze}=module_13;
const {makeWater}=module_14;
const {makeHall}=module_15;
const {makeGarden}=module_16;
const {makeRotorHall}=module_17;
const {makeCistern}=module_18;
const {weatherSurface,createLeaks}=module_19;
const {WorldTopology}=module_20;
const {transitionWeight,blendEnvironment}=module_21;
const LOCATION_TYPES=Object.freeze({
 tunnel:{name:'Сырой арочный тоннель',family:'carved-sanctuary',half:6.3,length:48,wet:.88,age:.85,fog:.037,green:0,pool:false},
 greenhouse:{name:'Мёртвая оранжерея',family:'terraced-palace',half:7.1,length:50,wet:.75,age:.76,fog:.029,green:1,pool:false},
 reservoir:{name:'Затопленный резервуар',family:'viaduct',half:9.1,length:48,wet:1,age:.92,fog:.034,green:.18,pool:true},
 extractor:{name:'Вытяжной коллектор',family:'cliff-city',half:6.9,length:46,wet:.79,age:.9,fog:.041,green:.05,pool:false}
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const asSeed=n=>Number(n)>>>0;
const ids=Object.keys(LOCATION_TYPES);
function planHorrorLocation(kind='tunnel',seed=1,{vehicleWidth=2.1,history=[]}={}){
 const p=LOCATION_TYPES[kind];if(!p)throw Error('unknown location type');
 seed=asSeed(seed);if(!(Number.isFinite(vehicleWidth)&&vehicleWidth>=.8&&vehicleWidth<=3.3))throw Error('vehicle width 0.8–3.3 m');
 let grammar;for(let i=0;i<96;i++){const candidate=architecturePlan(p.family,(seed+Math.imul(i,0x9e3779b9))>>>0);if(history.every(q=>graphDistance(candidate,q)>=.5)){grammar=candidate;break;}}if(!grammar)throw Error('architecture diversity exhausted');
 const half=Math.max(p.half+(grammar.style-1)*.44,vehicleWidth*.5+3.2),length=p.length+grammar.n*2,
 bay=6.0+grammar.layout*.6,rise=2.7+grammar.roof*.42,spring=3.2+grammar.tiers*.32,
 halfRoad=Math.max(vehicleWidth*.5+.70,p.pool?2.15:2.8),bend=p.pool?.85+.28*grammar.layout:.32+.19*grammar.layout;
 const center=z=>bend*Math.sin((-z/length)*Math.PI*1.5+grammar.style*.6)-bend*Math.sin(grammar.style*.6);
 const route=Array.from({length:Math.ceil(length)+1},(_,i)=>({x:center(-i),y:0,z:-i}));
 const bayZ=[];for(let z=1;z>-length+2;z-=bay)bayZ.push(z);
 return {kind,seed,grammar,signature:signature(grammar),half,length,bay,spring,rise,halfRoad,bayZ,route,center,wet:p.wet,age:p.age,fog:p.fog,pool:p.pool,green:p.green,vehicleWidth,
  bounds:{minX:-half,maxX:half,minZ:-length,maxZ:4},topologyId:kind+'-'+seed};
}
function planHorrorWorld(seed=1,order=ids){
 const plans=order.map((kind,i)=>planHorrorLocation(kind,(asSeed(seed)+Math.imul(i,2654435761))>>>0));
 let at=0;const worlds=plans.map((p,i)=>{const bounds={minX:-p.half,maxX:p.half,minZ:at-p.length,maxZ:at+4};at=bounds.minZ-12;return{id:String(i),bounds,plan:p,offsetZ:bounds.maxZ-4};});
 const topology=new WorldTopology(worlds,{minGap:4,maxGap:64});return{worlds,topology,route:(a,b)=>topology.route(String(a),String(b))};
}
// Carve a true open masonry arch. The generic original SDF surface-net implementation is used
// with a vehicle-scale field, a non-overlapping opening, and restrained weathered surfaces.
function archGeometry(T,width,spring,rise,thick,depth,seed){
 const bound=[[-width-thick-.3,-.25,-depth-.3],[width+thick+.3,spring+rise+thick+.3,depth+.3]];
 const dims=[72,48,10],step=bound[0].map((q,i)=>(bound[1][i]-q)/(dims[i]-1)),values=new Float32Array(dims[0]*dims[1]*dims[2]);
 let k=0;const f=(x,y,z)=>{const q=Math.abs(x),u=Math.max(0,y-spring),outer=Math.sqrt((q/(width+thick))**2+(u/(rise+thick))**2)-1,inner=Math.sqrt((q/width)**2+(u/rise)**2)-1,
  rough=.035*Math.sin(x*7.8+z*3+seed%29)*Math.cos(y*8.1-z*6.2);return Math.max(outer*width,-inner*width,Math.abs(z)-depth/2,-y)+rough;};
 for(let z=0;z<dims[2];z++)for(let y=0;y<dims[1];y++)for(let x=0;x<dims[0];x++)values[k++]=f(bound[0][0]+x*step[0],bound[0][1]+y*step[1],bound[0][2]+z*step[2]);
 const raw=indexMesh(surfaceNetVolume({values,dims,bounds:bound,step})),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(raw.positions,3));g.setIndex(new T.BufferAttribute(raw.indices,1));g.computeVertexNormals();
 const uv=[];for(let i=0;i<raw.positions.length;i+=3)uv.push(raw.positions[i]/1.65,raw.positions[i+1]/1.65);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingSphere();return g;
}
function mergeSlabs(T,items){const pos=[],idx=[],uv=[];for(const {g,x,y,z} of items){const v=g.attributes.position.array,base=pos.length/3;for(let j=0;j<v.length;j+=3){pos.push(v[j]+x,v[j+1]+y,v[j+2]+z);uv.push((v[j]+x)/1.65,(v[j+2]+z)/1.65);}for(const n of g.index.array)idx.push(n+base);g.dispose();}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.setIndex(idx);out.computeVertexNormals();out.computeBoundingSphere();return out;
}
function mesh(T,g,m,parent,pos){const o=new T.Mesh(g,m);if(pos)o.position.set(...pos);o.castShadow=false;o.receiveShadow=true;parent.add(o);return o;}
function box(T,parent,m,x,y,z,w,h,d){return mesh(T,new T.BoxGeometry(w,h,d),m,parent,[x,y,z]);}
function rod(T,parent,m,a,b,r){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=mesh(T,new T.CylinderGeometry(r,r,v.length(),8),m,parent,a.map((q,i)=>(q+b[i])*.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
// Merge immutable architectural batches by material, keeping animated/native meshes independent.
function batchStatic(T,parent){const by=new Map();for(const o of [...parent.children]){if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!o.geometry.attributes.position||!o.geometry.attributes.normal)continue;let group=by.get(o.material);if(!group)by.set(o.material,group=[]);group.push(o);}
 const discarded=new Set();for(const [m,group] of by){if(group.length<2)continue;const p=[],n=[],uv=[],ix=[],v=new T.Vector3(),normal=new T.Vector3(),nm=new T.Matrix3();
 for(const o of group){o.updateMatrix();nm.getNormalMatrix(o.matrix);const g=o.geometry,base=p.length/3,A=g.attributes.position,N=g.attributes.normal;
 for(let i=0;i<A.count;i++){v.fromBufferAttribute(A,i).applyMatrix4(o.matrix);normal.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();p.push(v.x,v.y,v.z);n.push(normal.x,normal.y,normal.z);const nx=Math.abs(normal.x),ny=Math.abs(normal.y),nz=Math.abs(normal.z);uv.push((nx>nz&&nx>ny?v.z:v.x)/1.65,(ny>nx&&ny>nz?v.z:v.y)/1.65);}if(g.index)for(const i of g.index.array)ix.push(i+base);else for(let i=0;i<A.count;i++)ix.push(i+base);discarded.add(g);o.removeFromParent();}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeBoundingSphere();mesh(T,G,m,parent);}
 for(const g of discarded)g.dispose();
}
function polygon(T,points,material,parent,y){const shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);return mesh(T,g,material,parent,[0,y,0]);}
function buildHorrorLocation(T,scene,options={}){
 if(!T?.Group||!scene?.add)throw Error('Three.js scene required');
 const p=options.plan??planHorrorLocation(options.kind,options.seed,options),{seed,half:W,length:L,center,halfRoad,kind}=p;
 const root=new T.Group();root.name='Afterlight horror · '+p.topologyId;
 if(options.site){const {origin=[0,0,0],yaw=0,heightAt,maxDrop=2}=options.site;const placement=globalThis.MetaArchitectureSite.survey({footprint:[[-W,0,3],[W,0,3],[W,0,-L],[-W,0,-L]],origin,yaw,heightAt,maxDrop});if(!placement.valid)throw Error('site support exceeds allowable drop');root.position.set(...placement.origin);root.rotation.y=placement.yaw;}scene.add(root);
 const structure=new T.Group(),floor=new T.Group(),details=new T.Group(),mechanisms=new T.Group(),atmo=new T.Group();root.add(structure,floor,details,mechanisms,atmo);
 const materials=options.materials??makeMaterials(T),ownedMaterials=new Set(),baseMaterials=new Set(Object.values(materials)),cleanup=[],animated=[],anchors=[],colliders=[],hazards=[],r=(a,b,c=0)=>fieldHash(seed,a,b,c);
 const own=(m)=>{ownedMaterials.add(m);return m;};
 const m={...materials,grout:own(new T.MeshStandardMaterial({color:0x152025,roughness:.66})),dirt:own(new T.MeshStandardMaterial({color:0x2b3022,roughness:.93})),leaf:own(new T.MeshStandardMaterial({color:0x344c27,roughness:.77,side:T.DoubleSide})),brass:own(new T.MeshStandardMaterial({color:0x8b5431,roughness:.48,metalness:.57})),lamp:own(new T.MeshBasicMaterial({color:0xffb565,toneMapped:false})),cyan:own(new T.MeshBasicMaterial({color:0x7fbeca,toneMapped:false})),void:own(new T.MeshStandardMaterial({color:0x080f10,roughness:.39})),puddle:own(new T.MeshStandardMaterial({color:0x122b2c,roughness:.16,metalness:.76,transparent:true,opacity:.75,depthWrite:false})),glass2:own(new T.MeshStandardMaterial({color:0x7ea7a2,roughness:.22,metalness:.14,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}))};
 let weather={wet:p.wet,dirt:p.age*.5,fatigue:.2};materials.setWet?.(true,[-W+1,6,-L*.5]);
 scene.background=new T.Color(0x081316);scene.fog=new T.FogExp2(0x10292c,p.fog);
 const hemi=new T.HemisphereLight(0xa2cecc,0x34271f,.74),sun=new T.DirectionalLight(0x9ce0e8,1.65);sun.position.set(-W-4,13,-L*.62);sun.target.position.set(0,0,-L*.5);atmo.add(hemi,sun,sun.target);
 // Floor: real chipped slabs with metric UVs, no overlay duplicate; protected route remains continuous.
 const pit=kind==='extractor'?{x:-W+1.65,z:-L*.40,rx:1.05,rz:1.85}:null;
 if(pit)hazards.push({...pit,type:'pothole',...potholeLayers({...pit,seed})});
 if(!p.pool)box(T,floor,m.grout,0,-.28,-L/2+2,2*W+.1,.12,L+4);
 const slabs=[];const step=.86,rows=Math.ceil((L+4)/step);
 for(let j=0;j<rows;j++){const z=3.6-j*step;const cx=center(z);for(let i=-Math.ceil(W/step);i<=Math.ceil(W/step);i++){const x=i*step+(r(i,j)-.5)*.045;if(Math.abs(x)>W-.35)continue;
  if(p.pool&&Math.abs(x-cx)>halfRoad+.04&&Math.abs(x)<W-1.15&&z>-L+3&&z<.8)continue;
  if(pit&&((x-pit.x)/(pit.rx+.24))**2+((z-pit.z)/(pit.rz+.25))**2<1)continue;
  const h=surfaceHistory({seed,x,z,age:p.age,wet:p.wet,traffic:Math.abs(x-cx)<halfRoad?.9:.10});
  slabs.push({x,y:-.16+(r(i,j,2)-.5)*.013,z,g:slabGeometry(T,{width:step-.018,depth:step-.015,height:.16,seed:seed+i*539+j*739,damage:clamp(h.chip*.78+.10,.1,.8)})});
 }}
 mesh(T,mergeSlabs(T,slabs),m.tile,floor);
 if(pit){const h=hazards[0];polygon(T,h.lip,m.void,floor,-.18);polygon(T,h.bed,m.puddle,floor,-.16);
  for(const c of h.cracks){const g=new T.BufferGeometry().setFromPoints(c.map(([x,z])=>new T.Vector3(x,.008,z)));floor.add(new T.Line(g,own(new T.LineBasicMaterial({color:0x121718}))));}
 }
 const water=p.pool?makeWater(T,scene,{reflectionSize:options.site?0:(options.reflectionSize??256)}):null;
 if(water){floor.add(water.mesh);water.mesh.scale.set((W-.34)/5.7,1,(L+2)/22);water.mesh.position.z=-L*.5+1;cleanup.push(()=>{water.mesh.removeFromParent();water.dispose();});}
 if(!p.pool)for(let i=0;i<p.bayZ.length;i++){const z=p.bayZ[i]-p.bay*.45,side=i%2?1:-1,x=side*(W-1.05);if(pit&&Math.abs(z-pit.z)<3)continue;polygon(T,brokenPatch({x,z,rx:.34+r(i,7)*.40,rz:.65+r(i,9)*.60,seed:seed+i*971,count:15,wear:.23}),m.puddle,floor,.017);}
 // Masonry, open window apertures, glazed roofs. Keep roof cut away from the elevated camera.
 const histories=[];
 for(const s of [-1,1])for(let i=0;i<p.bayZ.length;i++){const z=p.bayZ[i],next= p.bayZ[i+1]??-L,mid=(z+next)/2,d=Math.abs(next-z),x=s*(W+.02);
  const history=surfaceHistory({seed,x,z:mid,material:'stone',age:p.age,wet:p.wet,traffic:.02});histories.push(history);
  const low=box(T,structure,m.brick,x,.58,mid,.39,1.20,d+.04);box(T,structure,m.tile,x-s*.205,.66,mid,.035,1.20,d+.02);
  if(kind==='greenhouse'||kind==='reservoir'||(kind==='extractor'&&s===-1&&i===2)){
   const height=p.spring+1.65;box(T,structure,m.steel,x,height/2+1.1,z,.20,height,.16);box(T,structure,m.steel,x,height/2+1.1,next,.20,height,.16);
   box(T,structure,m.rust,x,1.27,mid,.23,.18,d);box(T,structure,m.steel,x,height+1.05,mid,.22,.19,d);
   for(let a=1;a<4;a++)box(T,structure,m.steel,x,height/2+1.35,z+(next-z)*a/4,.085,height-.32,.09);
   for(let a=1;a<3;a++)box(T,structure,m.steel,x,1.3+(height-.5)*a/3,mid,.09,.09,d);
   if(kind==='greenhouse')for(let a=0;a<4;a++){if(r(i,a,s+2)<.29)continue;const pane=box(T,structure,m.glass2,x,2.5,z+(next-z)*(a+.5)/4,.024,2.25,d/4-.10);pane.rotation.z=(r(i,a,7)-.5)*.013;}
   anchors.push({at:[x-s*.16,4.4,mid],to:[x-s*W*.84,.2,mid-3.1],width:1.4});
  }else{const wall=box(T,structure,m.plaster,x,(p.spring+3.1)/2+1.05,mid,.38,p.spring+3.1,d+.08);
   if(i===0)cleanup.push(weatherSurface(T,wall,{seed:seed%999,moss:history.moss,rust:history.rust,damp:p.wet}));
  }
  colliders.push({id:'wall:'+s+':'+i,minX:x-.22,maxX:x+.22,minZ:Math.min(z,next),maxZ:Math.max(z,next),minY:0,maxY:p.spring+3.9});
  // Conductive rust streaks follow each gravity path, not uniform grime stripes.
  for(let a=0;a<4;a++){const u=mid+(r(i,a,s+9)-.5)*d*.88,st=irregularStain({seed:seed+i*41+a,x:u,z:2.8,kind:'rust',length:1.5+r(a,i)*1.5,gravity:[0,-1]});
   const g=new T.BufferGeometry().setFromPoints(st.path.map(([v,y])=>new T.Vector3(x-s*.227,y,v)));details.add(new T.Line(g,own(new T.LineBasicMaterial({color:0x57362b,transparent:true,opacity:.52}))));
  }
  if(i%2===0){let lx=x-s*.51,ly=2.85,lz=mid;box(T,details,m.rust,lx,ly,lz,.32,.48,.39);box(T,details,m.lamp,lx-s*.18,ly,lz,.05,.33,.25);for(let a=-1;a<=1;a++)box(T,details,m.steel,lx-s*.215,ly,lz+a*.106,.05,.39,.025);
   if(i<6){const light=new T.PointLight(0xffad62,29,9,2);light.position.set(lx-s*.5,ly,lz);atmo.add(light);const motion=correlatedMotion({seed,x:lx,z:lz,type:'wire',wet:p.wet});animated.push(t=>{light.intensity=27+motion(t).angle*30+Math.pow(Math.max(0,Math.sin(t*1.7+i)),20)*4;});}}
  if(i%2===1){const px=x-s*.38;rod(T,details,m.rust,[px,2.0,z],[px,2,next],.12);for(let a=1;a<=3;a++)rod(T,details,m.brass,[px,2,z-d*a/4-.05],[px,2,z-d*a/4+.05],.155);}
 }
 if(routeArchitecture({role:'arch'})==='sdf-csg'&&kind!=='greenhouse'){
  const g=archGeometry(T,W-.47,p.spring,p.rise,.52,.77,seed);for(const z of p.bayZ){mesh(T,g,m.brick,structure,[0,0,z]);}
 }else if(kind==='greenhouse'){
  for(const z of p.bayZ){const a=[-W,4.85,z],b=[0,7.9+(.3*p.grammar.roof),z],c=[W,4.85,z];rod(T,structure,m.rust,a,b,.155);rod(T,structure,m.rust,b,c,.155);rod(T,structure,m.steel,a,c,.095);
   for(const s of [-1,1]){const x=s*W*.63;rod(T,structure,m.rust,[x,4.85,z],[x,6.1,z],.07);}}
 }
 for(const s of [-1,1])for(let i=0;i<p.bayZ.length-1;i++){const z=p.bayZ[i],next=p.bayZ[i+1];rod(T,structure,m.rust,[s*(W-.18),p.spring+1,z],[s*(W-.18),p.spring+1,next],.105);}
 // Narrow bridge rail follows an irregular, curved centerline. No layout element crosses the route.
 if(p.pool){for(const s of [-1,1])for(let z=2;z>-L+2;z-=1.6){const x=center(z)+s*(halfRoad+.22+roadShoulderOffset(z,s,seed)*.055),nz=z-1.6,nx=center(nz)+s*(halfRoad+.22+roadShoulderOffset(nz,s,seed)*.055);
 const post=rod(T,details,m.rust,[x,0,z],[x+(r(s,z)-.5)*.08,.83,z],.045);rod(T,details,m.rust,[x,.82,z],[nx,.82,nz],.038);rod(T,details,m.steel,[x,.38,z],[nx,.38,nz],.022);
 colliders.push({id:'rail:'+s+':'+z,minX:Math.min(x,nx)-.08,maxX:Math.max(x,nx)+.08,minZ:nz,maxZ:z,minY:0,maxY:.85});}}
 // Organic growth is driven by wetness, surface age and traffic. Leaves and stems are genuine geometry.
 const vines=new T.Group();details.add(vines);const leaves=[],stems=[];
 for(const s of [-1,1])for(let i=0;i<p.bayZ.length;i++){const z=p.bayZ[i];const count=kind==='greenhouse'?8:2;
  for(let j=0;j<count;j++){if(kind!=='greenhouse'&&r(i,j,s+13)>.45)continue;let x=s*(W-.32-r(i,j,9)*.45),zz=z-r(j,i,8)*p.bay*.76,h=kind==='greenhouse'?4.7+r(i,j,2)*1.8:1.5+r(i,j,6)*1.8,len=(.7+r(i,j,4)*2.3)*(kind==='greenhouse'?1:.5);
   let last=[x,h,zz];for(let q=1;q<=8;q++){const point=[x+Math.sin(q*.65+i)*.10,h-len*q/8,zz+Math.cos(q*.8+j)*.15];stems.push([last,point]);last=point;for(let l=0;l<2;l++)leaves.push({x:point[0]+(l?1:-1)*.15,y:point[1],z:point[2]+(r(i,j,q+l)-.5)*.27,s:.10+r(i,j,q*2+l)*.19,angle:r(i,j,q)*6.28});}
  }
  for(const g of jointGrowth({seed:seed+i+10,x:s*(W-1.0),z:z-1,length:.58,wet:p.wet,traffic:0,age:p.age})){leaves.push({x:g.x,y:.10+g.height,z:g.z,s:.12+g.height,angle:r(i,s)*6});}
  for(const chip of debrisAtBreak({seed:seed+i*83,x:s*(W-.64),z:z-.83,radius:.43,count:6})){const a=box(T,details,m.stone,chip.x,.045,chip.z,chip.size*3,.09,chip.size*2);a.rotation.y=chip.rotation;}
 }
 const leafGeo=new T.PlaneGeometry(1,1),inst=new T.InstancedMesh(leafGeo,m.leaf,leaves.length),dummy=new T.Object3D();
 leaves.forEach((l,i)=>{dummy.position.set(l.x,l.y,l.z);dummy.rotation.set(-.25,l.angle,Math.sin(l.angle)*.6);dummy.scale.set(l.s,l.s*1.8,1);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);});inst.instanceMatrix.needsUpdate=true;vines.add(inst);
 // Batch stems, not one material or draw call per vine segment.
 if(stems.length){const g=new T.CylinderGeometry(.018,.024,1,5),b=new T.InstancedMesh(g,m.leaf,stems.length);stems.forEach(([a,c],i)=>{const v=new T.Vector3(...c).sub(new T.Vector3(...a));dummy.position.set(...a.map((q,j)=>(q+c[j])*.5));dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());dummy.scale.set(1,v.length(),1);dummy.updateMatrix();b.setMatrixAt(i,dummy.matrix);});vines.add(b);}
 const sway=correlatedMotion({seed,x:W,z:-L/2,type:'foliage',wind:.24,wet:p.wet});animated.push(t=>{vines.rotation.z=sway(t).angle*.07;});
 if(kind==='greenhouse'){const red=own(new T.MeshStandardMaterial({color:0x9a272d,roughness:.78,side:T.DoubleSide})),poppies=new T.InstancedMesh(new T.IcosahedronGeometry(.13,1),red,360);for(let i=0;i<360;i++){const x=(r(i,17)-.5)*(W*1.8),z=-L-1-r(i,23)*9;dummy.position.set(x,.3+r(i,9)*.28,z);dummy.rotation.set(r(i,1),r(i,2)*6,0);dummy.scale.setScalar(.75+r(i,8)*.7);dummy.updateMatrix();poppies.setMatrixAt(i,dummy.matrix);}details.add(poppies);}
 // Original Afterlight rotor, blade animation and analytical light shafts. Retain native transforms.
 let fan=null;if(kind==='extractor'||kind==='reservoir'){const fanParent=new T.Group();mechanisms.add(fanParent);
  // Native mount is (0,6,-16.66), orientation +Z. The entire local mechanism remains intact.
  fan=makeHorrorFans(T,fanParent,materials,'pool',null);fan.setStyle('horror');fanParent.position.z=kind==='extractor'?-L+16.66:16.66-L*.77;
  const mountZ=fanParent.position.z-16.66;const clear=halfRoad+Math.abs(center(mountZ))+.32,sideWidth=W-clear;for(const side of [-1,1])box(T,mechanisms,m.steel,side*(clear+sideWidth*.5),3.5,mountZ-.45,sideWidth,6.1,.28);box(T,mechanisms,m.steel,0,6.8,mountZ-.45,clear*2,1.25,.28);
  const backLight=new T.PointLight(0x79daea,100,17);backLight.position.set(0,5.9,mountZ-.8);atmo.add(backLight);cleanup.push(()=>fan.dispose());
 }
 for(const group of [structure,details,mechanisms])batchStatic(T,group);
 const haze=makeWindowHaze(T,atmo,anchors.slice(0,12));haze.setStyle('horror');cleanup.push(()=>haze.dispose());
 // Low suspended ground haze: one depth-tested animated particle batch, no image assets.
 const fogGeo=new T.BufferGeometry(),fogP=[],fogSize=[],fogPhase=[];for(let i=0;i<105;i++){fogP.push((r(i,51)-.5)*(2*W-.7),.22+r(i,52)*1.1,-1-r(i,53)*(L-2));fogSize.push(1.2+r(i,54)*2.2);fogPhase.push(r(i,55)*6.28318);}
 fogGeo.setAttribute('position',new T.Float32BufferAttribute(fogP,3));fogGeo.setAttribute('size',new T.Float32BufferAttribute(fogSize,1));fogGeo.setAttribute('phase',new T.Float32BufferAttribute(fogPhase,1));
 const fogMat=own(new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},alpha:{value:.065+p.wet*.035}},vertexShader:`attribute float size;attribute float phase;uniform float uTime;varying float vPhase;void main(){vPhase=phase;vec3 p=position+vec3(sin(phase+uTime*.13)*.65,sin(phase+uTime*.18)*.15,cos(phase+uTime*.11)*.50);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(size*270./max(1.,-mv.z),4.,165.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform float alpha;uniform float uTime;varying float vPhase;void main(){vec2 q=(gl_PointCoord-.5)*vec2(2.,3.6);float d=length(q),a=pow(abs(max(0.,1.-d)),2.)*alpha*(.79+.21*sin(vPhase+uTime*.35));gl_FragColor=vec4(.24,.42,.44,a);}`}));
 const mist=new T.Points(fogGeo,fogMat);mist.frustumCulled=false;atmo.add(mist);animated.push(t=>{fogMat.uniforms.uTime.value=t;fogMat.uniforms.alpha.value=.056+weather.wet*.052;});
 const leaks=createLeaks(T,atmo,Array.from({length:7},(_,i)=>new T.Vector3((i%2?1:-1)*(W-1.0),4.6,-3-i*(L-8)/7)),{floorY:.004,rate:.35,capacity:22});cleanup.push(()=>leaks.dispose());
 // Stage ordering reuses Living Architecture, while collider definitions are exported, not committed.
 const stages=[{id:'structure',seconds:1.2,object:structure},{id:'surface',seconds:.8,object:floor},{id:'wear',seconds:1.1,object:details},{id:'machinery',seconds:.7,object:mechanisms},{id:'atmosphere',seconds:.9,object:atmo}];
 const timeline=globalThis.MetaArchitecture.createTimeline(stages.map(s=>({id:s.id,seconds:s.seconds,parts:1})),{buildId:p.topologyId});
 const setBuild=globalThis.MetaArchitecture.bindThree(timeline,stages.map(s=>({stage:s.id,object:s.object})));setBuild(timeline.duration);
 let time=0,disposed=false;
 function update(dt,renderer,camera,quality='low'){if(disposed)return;dt=clamp(Number(dt)||0,0,.1);time+=dt;for(const fn of animated)fn(time);fan?.update(time);haze.update(time);leaks.update(dt);water?.update(time,renderer,camera,quality);weather=weatherResponse(weather,{rain:p.wet*.12,wind:.14,dt});}
 function dispose(){if(disposed)return;disposed=true;for(const fn of cleanup.reverse())fn();const gs=new Set(),ms=new Set(ownedMaterials);root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){for(const mat of [].concat(o.material))if(!baseMaterials.has(mat))ms.add(mat);}if(o.isInstancedMesh)o.dispose?.();});root.removeFromParent();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 function createConstructionAuthority(host,bindings={}){setBuild(0);return globalThis.MetaArchitectureSite.createAuthority(timeline,{commit(tx){const accepted=host.commit({...tx,changes:globalThis.MetaArchitectureSite.stageChanges(tx.events,bindings)});if(accepted!==true)return false;setBuild(tx.operation==='cancel'?0:tx.next);return true;}});}
 return {root,plan:p,colliders,hazards,route:p.route,update,dispose,timeline,setBuild,createConstructionAuthority,get weather(){return {...weather};},mechanism:fan?.stats??null,haze:haze.stats};
}
// Native sources can be selected without adapting them to the new vehicle layout or changing their coordinate system.
function buildNativeAfterlight(T,scene,kind,seed=0,materials=makeMaterials(T)){
 const map={pool:()=>makeHall(T,scene,materials),greenhouse:()=>makeGarden(T,scene,materials,seed),reservoir:()=>makeCistern(T,scene,materials,seed),extractor:()=>makeRotorHall(T,scene,materials,seed,makeHorrorFans)};
 if(!map[kind])throw Error('unknown native scene');const result=map[kind]();result.setStyle?.('horror');return result;
}
function blendHorrorClimate(a,b,distance,start,end){return blendEnvironment(a,b,transitionWeight(distance,start,end));}

return {LOCATION_TYPES,planHorrorLocation,planHorrorWorld,buildHorrorLocation,buildNativeAfterlight,blendHorrorClimate};
})();

const VF=globalThis.VF=globalThis.VF||{};
VF.corridor={types:Object.keys(module_0.LOCATION_TYPES),plan:module_0.planHorrorLocation,world:module_0.planHorrorWorld,build:module_0.buildHorrorLocation,blendAir:module_0.blendHorrorClimate};
VF.surface={age:module_19.weatherSurface,leaks:module_19.createLeaks};
})();
