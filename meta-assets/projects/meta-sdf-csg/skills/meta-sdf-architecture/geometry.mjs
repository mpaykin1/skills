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


export {field, sampleVolume, indexMesh, edgeIssues, bake, makeGLB, surfaceNetVolume, polygonizeVolume};
