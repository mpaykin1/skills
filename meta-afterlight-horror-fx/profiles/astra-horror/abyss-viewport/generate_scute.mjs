// Source-authentic port of MIT Tailfin studio/wyvern/form.py:scute.
// Original source parameters, not a replacement generic mesh.
const F=Math.fround,sat=x=>Math.min(1,Math.max(0,x)),ease=(a,b,x)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const v=p=>p.map(F),add=(a,b)=>a.map((x,i)=>F(x+b[i])),mul=(a,b)=>a.map(x=>F(x*F(b))),dot=(a,b)=>F(F(F(a[0]*b[0])+F(a[1]*b[1]))+F(a[2]*b[2])),cross=(a,b)=>v([F(a[1]*b[2])-F(a[2]*b[1]),F(a[2]*b[0])-F(a[0]*b[2]),F(a[0]*b[1])-F(a[1]*b[0])]),length=a=>F(Math.sqrt(dot(a,a))),normal=a=>{const l=length(a);return l>0?mul(a,F(1/l)):[0,0,0]};
const lerp=(a,b,u)=>a.map((x,i)=>F(x+F(F(b[i]-x)*F(u)))),hex=s=>s.match(/../g).map(x=>F((parseInt(x,16)/255)**2.2));
const CHITIN=hex('473529'),RIDGE=hex('6a5e50');
function profilePoint(q,p,scale){
 const [x,y,z]=q,[armor,tail,span,neck]=p,torso=Math.exp(-((y/4)**2))*Math.exp(-((x/3.2)**2)),wing=ease(2,15,Math.abs(x));
 const m=mul(v([x*(1+armor*torso+span*wing),y+tail*Math.min(y+3,0)+neck*Math.max(y-3,0),z*(1+armor*torso)]),scale);
 return [m[0],m[2],-m[1]];
}
export function generateScutes(spec){
 const pos=new Float32Array(spec.sourceVertices*3),uv=new Float32Array(spec.sourceVertices*2),color=new Float32Array(spec.sourceVertices*3),shape=new Int32Array(spec.sourceVertices).fill(-1),normals=new Float32Array(spec.sourceVertices*3);
 const profile=[[-.09,.452,-.81],[.126,.891,-.167],[.36,1,.102],[.587,.878,.23],[.789,.552,.241],[.922,.274,.203]],vlist=[-1,-.831,-.413,-.061,.297,.72,1];
 for(let ri=0;ri<spec.records.length;ri++){
  const r=spec.records[ri],{p,back,out,half,chip,tall}=r;let tint=r.tint;const across=mul(normal(cross(out,back)),half),seed=p[0]*6.19+p[1]*19.17+p[2]*27.03,worn=ease(-.71,.86,Math.sin(seed*42.14));tint=lerp(tint,CHITIN,.23*worn);
  const u0=F(p[1]*.248+.179*p[0]),v0=F(p[2]*.401-p[1]*.116),bl=length(back);let i=r.start;
  const emit=(q,c,u,w)=>{if(shape[i]!==-1)throw Error('overlap');shape[i]=ri;pos.set(profilePoint(q,spec.profile,spec.scale),3*i);color.set(c,3*i);uv.set([F(u0+F(u)),F(v0+F(w))],i*2);i++};
  for(const [u,width,lift] of profile)for(const v of vlist){const centre=.171*Math.sin(seed+u*2.13),ridge=(1-Math.min(1,Math.abs(v-centre)))**2.61,erode=Math.sin(seed*3.1+u*18.1+v*6.6)+.441*Math.cos(34*v+seed*5+8.71*u),damage=.093*worn*erode,h=lift+ridge*(.91-u*.377)-v*v*.66+damage*.911,d=u+width*(.112-v*v*.107)+chip*v+.024*erode*Math.abs(v);
   const q=add(add(add(p,mul(back,d)),mul(across,(v+.17*u*Math.sin(seed))*width*(1+.328*damage))),mul(out,half*h*.427+tall*half*u));const shade=.478+.41*u+.311*ridge+.193*Math.abs(v)**6+.167*damage;const c=mul(lerp(tint,RIDGE,.095*Math.abs(v)**3+.11*u*worn),shade);emit(q,c,(v+1)*half,u*bl)}
  emit(add(add(add(p,mul(back,1.012+.068*Math.cos(seed*4))),mul(out,half*(.323+tall))),mul(across,.177*Math.sin(seed))),mul(lerp(tint,RIDGE,.282),1.17),half,bl);
  emit(add(add(p,mul(back,.37)),mul(out,-half*.688)),mul(tint,.31),half,.37*bl);
  if(i!==r.start+44)throw Error('count');
  const base=r.start,sums=new Float64Array(132),point=k=>pos.subarray((base+k)*3,(base+k)*3+3);
  const face=f=>{let nx=0,ny=0,nz=0;for(let i=0;i<f.length;i++){const a=point(f[i]),b=point(f[(i+1)%f.length]);nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}const len=Math.hypot(nx,ny,nz);if(len<1e-20)return;nx/=len;ny/=len;nz/=len;for(let i=0;i<f.length;i++){const a=point(f[i]),p=point(f[(i+f.length-1)%f.length]),q=point(f[(i+1)%f.length]);const ax=p[0]-a[0],ay=p[1]-a[1],az=p[2]-a[2],bx=q[0]-a[0],by=q[1]-a[1],bz=q[2]-a[2],den=Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz);if(den<1e-20)continue;const w=Math.acos(Math.min(1,Math.max(-1,(ax*bx+ay*by+az*bz)/den)));const j=f[i]*3;sums[j]+=nx*w;sums[j+1]+=ny*w;sums[j+2]+=nz*w}};
 for(let a=0;a<5;a++)for(let j=0;j<6;j++)face([a*7+j,(a+1)*7+j,(a+1)*7+j+1,a*7+j+1]);for(let j=0;j<6;j++)face([35+j,42,36+j]);
 const rim=[0,7,14,21,28,35,42,41,34,27,20,13,6,5,4,3,2,1];for(let j=0;j<rim.length;j++)face([rim[j],43,rim[(j+1)%rim.length]]);
 for(let j=0;j<44;j++){const k=j*3,d=Math.hypot(sums[k],sums[k+1],sums[k+2]);if(d>0)normals.set([sums[k]/d,sums[k+1]/d,sums[k+2]/d],(base+j)*3)}
 }
 return {pos,uv,color,shape,normals};
}
const toSRGB=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055,toLinear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export function color16(x){return Math.round(toLinear(Math.round(sat(toSRGB(sat(x)))*255)/255)*65535)}
export function decodeSpec(b){
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(0,true),count=d.getUint32(4,true),scale=d.getFloat64(8,true),profile=Array.from({length:4},(_,i)=>d.getFloat64(16+i*8,true)),records=[];if(b.byteLength!==48+count*64)throw Error('scute spec length');
 let o=48;for(let i=0;i<count;i++){const start=d.getUint32(o,true);o+=4;const get=()=>{const a=d.getFloat32(o,true);o+=4;return a},vec=()=>[get(),get(),get()];records.push({start,p:vec(),back:vec(),out:vec(),tint:vec(),half:get(),chip:get(),tall:get()})}return {sourceVertices:n,scale,profile,records}
}
export function decodeMapping(b,spec){
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(0,true),fallback=d.getUint32(4,true),shapes=d.getUint32(8,true),extra=d.getUint32(12,true),mBytes=d.getUint32(16,true);if(shapes!==spec.records.length)throw Error('scute mapping shapes');let at=20;const bytes=(n)=>{if(at+n>b.length)throw Error('scute truncated');const a=Uint8Array.from(b.subarray(at,at+n));at+=n;return a},take=(n,C)=>new C(bytes(n*C.BYTES_PER_ELEMENT).buffer);
 const map=bytes(mBytes),skin=bytes(shapes*20),exceptions=bytes(extra*24),gn=n-fallback,colorsDiff=take(gn*3,Int16Array),normDiff=take(gn*3,Int16Array),uvDiff=take(gn*2,Int16Array);
 const fallbackPos=take(fallback*3,Float32Array),fallbackUV=take(fallback*2,Float32Array),fallbackColor=take(fallback*4,Uint16Array),fallbackNorm=take(fallback*3,Float32Array),fallbackJoints=take(fallback*4,Uint8Array),fallbackWeights=take(fallback*4,Float32Array);
 if(at!==b.length)throw Error('scute mapping length');
 const g=generateScutes(spec),positions=new Float32Array(n*3),texcoords=new Float32Array(n*2),colors=new Uint16Array(n*4),normals=new Float32Array(n*3),joints=new Uint8Array(n*4),weights=new Float32Array(n*4),sd=new DataView(skin.buffer),ed=new DataView(exceptions.buffer);let k=0,mi=0,fi=0,gi=0,ei=0;
 const varint=()=>{let z=0,s=0;while(mi<map.length&&s<=28){const x=map[mi++];z|=(x&127)<<s;if(!(x&128))return z>>>0;s+=7}throw Error('invalid varint')};
 for(let i=0;i<n;i++){const delta=varint();if(!delta){if(fi>=fallback)throw Error('fallback');positions.set(fallbackPos.subarray(fi*3,fi*3+3),i*3);texcoords.set(fallbackUV.subarray(fi*2,fi*2+2),i*2);colors.set(fallbackColor.subarray(fi*4,fi*4+4),i*4);normals.set(fallbackNorm.subarray(fi*3,fi*3+3),i*3);joints.set(fallbackJoints.subarray(fi*4,fi*4+4),i*4);weights.set(fallbackWeights.subarray(fi*4,fi*4+4),i*4);fi++;continue}
  const m=delta-1;k+=(m>>>1)^-(m&1);if(k<0||k>=spec.sourceVertices||g.shape[k]<0)throw Error('source index');positions.set(g.pos.subarray(k*3,k*3+3),i*3);
  for(let j=0;j<3;j++){const c=color16(g.color[k*3+j])+colorsDiff[gi*3+j];if(c<0||c>65535)throw Error('scute color');colors[i*4+j]=c;normals[i*3+j]=F(g.normals[k*3+j]+normDiff[gi*3+j]/8192)}colors[i*4+3]=65535;
  texcoords[i*2]=F(g.uv[k*2]+uvDiff[gi*2]/65536);texcoords[i*2+1]=F(1-g.uv[k*2+1]+uvDiff[gi*2+1]/65536);
  let dv=sd,off=g.shape[k]*20;if(ei<extra&&ed.getUint32(ei*24,true)===i){dv=ed;off=ei*24+4;ei++}
  for(let j=0;j<4;j++){joints[i*4+j]=dv.getUint8(off+j);weights[i*4+j]=dv.getFloat32(off+4+j*4,true)}gi++;
 }
 if(fi!==fallback||gi!==gn||ei!==extra||mi!==map.length)throw Error('scute unused input');
 return {positions,texcoords,colors,normals,joints,weights};
}
