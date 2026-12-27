// Geometry derived from Tailfin MIT studio/_shared/skinning.py:sweep / studio/wyvern/skull.py:crown.
// No vertex buffers shipped for Horn POSITION; source landmarks and generator math only.
const F=Math.fround,PI=Math.PI,TAU=PI*2;
const sat=x=>Math.max(0,Math.min(1,x)),ease=(a,b,x)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const v=p=>p.map(F),add=(a,b)=>a.map((x,i)=>F(x+b[i])),sub=(a,b)=>a.map((x,i)=>F(x-b[i])),mul=(a,b)=>a.map(x=>F(x*F(b))),dot=(a,b)=>F(F(F(a[0]*b[0])+F(a[1]*b[1]))+F(a[2]*b[2])),cross=(a,b)=>v([F(a[1]*b[2])-F(a[2]*b[1]),F(a[2]*b[0])-F(a[0]*b[2]),F(a[0]*b[1])-F(a[1]*b[0])]),normal=a=>{const l=F(Math.sqrt(dot(a,a)));return l>0?mul(a,F(1/l)):[0,0,0]};
function orthogonal(a){const x=Math.abs(a[0]),y=Math.abs(a[1]),z=Math.abs(a[2]);if(x>=y&&x>=z)return v([-a[1]-a[2],a[0],a[0]]);if(y>=z)return v([a[1],-a[0]-a[2],a[1]]);return v([a[2],a[2],-a[0]-a[1]])}
function spline(keys,t){
 let i=keys.length-2;for(let j=0;j<keys.length-2;j++)if(keys[j+1][0]>=t){i=j;break}
 const a=keys[Math.max(i-1,0)],b=keys[i],c=keys[i+1],d=keys[Math.min(keys.length-1,i+2)],s=c[0]-b[0],u=sat((t-b[0])/s),w=1-u;
 return b.slice(1).map((q,k)=>{const p=a[k+1],r=c[k+1],z=d[k+1];return q*(1+2*u)*w*w+r*(1+2*w)*u*u+(r-p)*s/(c[0]-a[0])*u*w*w-(z-q)*s/(d[0]-b[0])*w*u*u});
}
function sweepFrames(record){
 const keys=record.path.map((p,i)=>[i,...p,record.widths[i]]);let ref=record.ref;const out=[];
 for(let i=0;i<=record.m;i++){const t=i/record.m*(keys.length-1),s=spline(keys,t),p=v(s.slice(0,3)),r=s[3],axis=normal(sub(v(spline(keys,t+.01).slice(0,3)),v(spline(keys,t-.01).slice(0,3))));if(Math.abs(dot(axis,ref))>.995)ref=orthogonal(axis);const x=normal(sub(ref,mul(axis,dot(axis,ref)))),y=normal(cross(x,axis));ref=x;out.push([p,Math.max(.0006,r),x,y]);}
 return out;
}
function crownFrames(side){
 const path=[[.439,8.68,1.541],[.613,8.28,1.876],[.864,7.872,2.178],[1.079,7.32,2.34],[1.125,6.799,2.36],[1.073,6.294,2.597],[.955,6.071,2.908]].map(p=>v([p[0]*side,p[1],p[2]])),radii=[.299,.321,.253,.177,.119,.059,.003],keys=path.map((p,i)=>[i,...p,radii[i]]);let ref=[1,0,0],out=[];
 for(let i=0;i<=166;i++){const t=6*i/166,s=spline(keys,t),d=normal(sub(v(spline(keys,t+.02).slice(0,3)),v(spline(keys,t-.02).slice(0,3))));ref=normal(sub(ref,mul(d,dot(ref,d))));out.push([v(s.slice(0,3)),s[3],ref,cross(ref,d)])}
 return out
}
function profilePoint(q,p,scale){
 const [x,y,z]=q,[armor,tail,span,neck]=p,torso=Math.exp(-((y/4)**2))*Math.exp(-((x/3.2)**2)),wing=ease(2,15,Math.abs(x));
 const m=mul(v([x*(1+armor*torso+span*wing),y+tail*Math.min(y+3,0)+neck*Math.max(y-3,0),z*(1+armor*torso)]),scale);
 return [m[0],m[2],-m[1]];
}
const hex=s=>s.match(/../g).map(x=>F((parseInt(x,16)/255)**2.2)),lerp=(a,b,u)=>a.map((x,i)=>F(x+F(F(b[i]-x)*F(u))));
export function generateHorn(spec,{useCapturedRings=false}={}){
 const pos=new Float32Array(spec.sourceVertices*3),uv=new Float32Array(spec.sourceVertices*2),colors=new Float32Array(spec.sourceVertices*3);let seen=0;
 for(const r of spec.records){if(r.start!==seen)throw Error('noncontiguous recipe');let frames=useCapturedRings?r.rings:r.kind==='crown'?crownFrames(r.side):sweepFrames(r);if(frames.length!==r.m+1)throw Error('frame count');
  for(let i=0;i<=r.m;i++)for(let j=0;j<r.n;j++){const t=i/r.m,f=j/r.n,a=f*TAU,[p,rad,x,y]=frames[i];let q,tint,u,w;
   if(r.kind==='sweep'){
    const wave=Math.cos(a*5+t*1.3)*.47+Math.cos(a*11+t)*.13+Math.sin(60*t+Math.sin(a)*2)*.4,edge=mul(mul(add(mul(mul(x,Math.cos(a)),r.ratio),mul(y,Math.sin(a))),rad),1+r.flutes*wave);
    q=add(p,edge);u=f*r.uvScale;w=t*r.length*r.uvScale;
    const streak=.86+.14*Math.sin(19*TAU*f+t*2.1)+.09*Math.sin(t*58+f*TAU);
    tint=mul(mul(lerp(r.root,r.tip,.018+.94*t**3),streak),1+r.flutes*wave);
   }else{
    const curl=1.03*Math.sin(3*a+13*t)+.474*Math.sin(9*a-39*t),rings=22.6*t+.61*Math.sin(16*t+r.side*.57)+.092*curl+.043*Math.sin(5*a+23*t),ridge=(.5-.5*Math.cos(TAU*rings))**3,furrow=Math.sin(TAU*rings+1.241)*.5+.5,age=ease(.108,.247,t)*ease(.886,.49,t),wear=.167*Math.sin(7*a+32*t)+.178*Math.sin(11*a+1.3*curl),ridged=1+.052*curl+.02*Math.sin(a*13+8*t)+age*(.113+wear*.193)*ridge;
    q=add(p,mul(add(mul(mul(x,Math.cos(a)),.858),mul(y,Math.sin(a))),rad*ridged));u=f;w=t*3.1;
    tint=mul(lerp(lerp(hex('49352d'),hex('8a6a4d'),ease(.08,.761,t)),hex('c3b18d'),ease(.634,.97,t)),(.881+wear)*(1+age*(.257*ridge-.24*furrow)));
   }
   pos.set(profilePoint(q,spec.profile,spec.scale),seen*3);uv.set([F(u),F(w)],seen*2);colors.set(tint,seen*3);seen++;
  }
 }
 if(seen!==spec.sourceVertices)throw Error('vertex count');return {pos,uv,colors};
}
const toSRGB=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const toLinear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export function hornColor16(x){return Math.round(toLinear(Math.round(sat(toSRGB(sat(x)))*255)/255)*65535)}
export function emitMappedHorn(spec,delta,seams,residual){
 const src=generateHorn(spec),n=delta.length,positions=new Float32Array(n*3),texcoords=new Float32Array(n*2),colors=new Uint16Array(n*4);let k=0;
 for(let i=0;i<n;i++){k=(k+delta[i])&65535;if(k>=spec.sourceVertices)throw Error('invalid source map '+k);
  positions.set(src.pos.subarray(k*3,k*3+3),i*3);texcoords[i*2]=(seams[i>>3]>>(i&7)&1)?1:src.uv[k*2];texcoords[i*2+1]=F(1-src.uv[k*2+1]);
  for(let j=0;j<3;j++){const q=hornColor16(src.colors[k*3+j])+(residual?residual[i*3+j]:0);if(q<0||q>65535)throw Error('invalid color');colors[i*4+j]=q}colors[i*4+3]=65535;
 }
 return {positions,texcoords,colors};
}
export function generateHornNormals(spec,positions,mode='angle'){
 const sums=new Float64Array(positions.length),take=i=>positions.subarray(i*3,i*3+3);
 const addFace=face=>{
  let nx=0,ny=0,nz=0;for(let i=0;i<face.length;i++){let a=take(face[i]),b=take(face[(i+1)%face.length]);nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}
  const len=Math.hypot(nx,ny,nz);if(len<1e-20)return;nx/=len;ny/=len;nz/=len;
  for(let i=0;i<face.length;i++){const a=take(face[i]),p=take(face[(i+face.length-1)%face.length]),q=take(face[(i+1)%face.length]);let w=1;
   if(mode==='area')w=len;
   else if(mode==='angle'){const ax=p[0]-a[0],ay=p[1]-a[1],az=p[2]-a[2],bx=q[0]-a[0],by=q[1]-a[1],bz=q[2]-a[2];const d=Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz);if(d<1e-20)continue;w=Math.acos(Math.max(-1,Math.min(1,(ax*bx+ay*by+az*bz)/d)))}
   const j=face[i]*3;sums[j]+=nx*w;sums[j+1]+=ny*w;sums[j+2]+=nz*w;
  }
 };
 for(const r of spec.records){const n=r.n,m=r.m,base=r.start;for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=base+i*n+j,b=base+i*n+(j+1)%n;addFace([a,a+n,b+n,b]);}addFace(Array.from({length:n},(_,i)=>base+i));addFace(Array.from({length:n},(_,i)=>base+m*n+n-1-i))}
 const out=new Float32Array(sums.length);for(let i=0;i<sums.length;i+=3){const d=Math.hypot(sums[i],sums[i+1],sums[i+2]);if(d>0){out[i]=sums[i]/d;out[i+1]=sums[i+1]/d;out[i+2]=sums[i+2]/d;}}return out;
}
export function emitFullHorn(spec,delta,seams,colorResidual,normResidual,skin){
 const src=generateHorn(spec),n=delta.length,positions=new Float32Array(n*3),texcoords=new Float32Array(n*2),colors=new Uint16Array(n*4),normals=new Float32Array(n*3),joints=new Uint8Array(n*4),weights=new Float32Array(n*4),normalSrc=generateHornNormals(spec,src.pos,'angle');
 const shape=new Uint16Array(spec.sourceVertices);for(let i=0;i<spec.records.length;i++){const r=spec.records[i];shape.fill(i,r.start,r.start+(r.m+1)*r.n);}
 const dv=new DataView(skin.buffer,skin.byteOffset,skin.byteLength);let k=0;
 for(let i=0;i<n;i++){k=(k+delta[i])&65535;if(k>=spec.sourceVertices)throw Error('invalid source map');const t=shape[k]*20;
  positions.set(src.pos.subarray(k*3,k*3+3),i*3);texcoords[i*2]=(seams[i>>3]>>(i&7)&1)?1:src.uv[k*2];texcoords[i*2+1]=F(1-src.uv[k*2+1]);
  for(let j=0;j<3;j++){const q=hornColor16(src.colors[k*3+j])+colorResidual[i*3+j];if(q<0||q>65535)throw Error('color');colors[i*4+j]=q;normals[i*3+j]=F(normalSrc[k*3+j]+normResidual[i*3+j]/(spec.normalResidualScale||65536))}
  colors[i*4+3]=65535;for(let j=0;j<4;j++){joints[i*4+j]=dv.getUint8(t+j);weights[i*4+j]=dv.getFloat32(t+4+j*4,true)}
 }
 return {positions,texcoords,colors,normals,joints,weights};
}
export function decodeFullMapping(raw,spec){const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);const n=dv.getUint32(0,true),s=dv.getUint32(4,true),shapes=dv.getUint32(8,true);if(s!==Math.ceil(n/8)||shapes!==spec.records.length)throw Error('mapping header');let o=12;
 const read=(len,Ctor)=>{const a=raw.slice(o,o+len);o+=len;return Ctor===Uint8Array?a:new Ctor(a.buffer)};
 const delta=read(n*2,Uint16Array),seams=read(s,Uint8Array),color=read(n*6,Int16Array),norm=read(n*6,Int16Array),skin=read(shapes*20,Uint8Array);
 if(o!==raw.length)throw Error('mapping length');return emitFullHorn(spec,delta,seams,color,norm,skin)}
