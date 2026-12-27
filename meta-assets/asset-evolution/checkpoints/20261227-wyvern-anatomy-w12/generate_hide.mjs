// Native source-derived parametric body/upper skull/lower jaw grids.
// MIT Tailfin pinned studio/wyvern/form.py, skull.py, _shared/skinning.py.
// Vertex order, UVs and topology are exactly mapped to owner W10 donor.
import {SECTIONS,FACE} from './source-tables.mjs';
const F=Math.fround,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sat=x=>clamp(x,0,1),ease=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)}, TAU=Math.PI*2;
const {sin,cos,exp,abs,max,min,sqrt}=Math;
const vec=p=>p.map(F), add=(a,b)=>a.map((x,i)=>F(x+b[i])), mul=(a,s)=>a.map(x=>F(x*F(s))), lerp=(a,b,u)=>a.map((x,i)=>F(x+F(F(b[i]-x)*F(u)))), hex=s=>s.match(/../g).map(x=>F((parseInt(x,16)/255)**2.2));
const BASALT=hex('363533'),SAND=hex('80654d'),PLATE=hex('54504b'),RIDGE=hex('6a5e50'),WINE=hex('431918'),DARK=hex('0b0707'),SHADE=hex('665c53');
function spline(keys,t){let i=keys.length-2;for(let j=0;j<keys.length-2;j++){if(keys[j+1][0]>=t){i=j;break}}
 const a=keys[max(i-1,0)],b=keys[i],c=keys[i+1],d=keys[min(keys.length-1,i+2)],s=c[0]-b[0],u=sat((t-b[0])/s),v=1-u;
 return b.slice(1).map((q,k)=>{const p=a[k+1],r=c[k+1],w=d[k+1];return q*(1+2*u)*v*v+r*(1+2*v)*u*u+(r-p)*s/(c[0]-a[0])*u*v*v-(w-q)*s/(d[0]-b[0])*v*u*u})
}
export function core(y){const [z,w,h,d,x]=spline(SECTIONS,y);return [vec([x,y,z]),w,h,d]}
export function trunk(y,angle){const [p,w,h,d]=core(y),c=cos(angle),s=sin(angle),flank=abs(s)**.66,scapula=exp(-(((y-.52)/1.52)**2)),throat=ease(2,4,y),ribs=(1-c*c)**.8*(sin(y*12.6-3*c)+.4*sin(y*8.1-6*c)),sternum=max(0,-c)**4*scapula;
 const wid=w*(1+scapula*(.066*c+.067*sin(angle*5)**2)+.021*ribs+.048*throat*sin(angle*3)**4),zz=(c>0?h:d)*c*(1-.055*flank+.018*ribs+.041*sternum);
 return add(p,vec([wid*s,0,zz]));
}
function naris(y,a){const u=(y-10.449)/.194,v=(abs(a)-.953+u*.13)/.254;return [sqrt(u*u+(v*(1+.284*u))**2),u,v]}
function maxilla(y,a,upper){const [w,lip,bridge,jaw,chin]=spline(FACE,y),s=sin(a),c=cos(a),length=y-7.86;let width,z;
 if(upper){const socket=exp(-(((y-8.991)/.234)**2)-((abs(a)-1.077)/.29)**2);width=w*abs(s)**.72*(1-.12*socket+.034*sin(6*a)**2);z=lip+(bridge-lip)*max(0,c)**.89;
  if(c<0)z+=.06*c;else{z+=(.021*abs(sin(a*3))+.026*sin(length*6)*c)*ease(10.889,10.631,y);const [d,u,v]=naris(y,a),fold=exp(-((d-1.02)**2)*14.6),rise=(.049-.009*u+.012*v)*fold-.136*ease(.969,.382,d);width+=.774*rise;z+=.671*rise}
 }else{width=jaw*abs(s)**.819;z=lip-(lip-chin)*max(0,c)**.74-.043;if(c<0)z-=.046*c}
 return vec([width*(s>=0?1:-1),y,z])
}
function sourcePoint(kind,u,v){const a=TAU*(v-.5),c=cos(a);
 if(kind==='body'){const y=-16.4+u*24.89,p=trunk(y,a),edge=.79+.16*sin(a*7.5+sin(y)*.56)**2+.113*cos(y*9+3*sin(a));let tint=lerp(BASALT,SHADE,.46*ease(.62,.8,abs(sin(a))));tint=mul(lerp(tint,SAND,.46*ease(-.29,-.95,c)),edge);return [p,tint,[v*3,y*.68]]}
 const upper=kind==='upper';if(!upper&&kind!=='lower')throw Error('unknown hide grid');const y=7.52+(upper?u*(1.71-.71*u)*3.37:u*3.307),q=maxilla(y,a,upper);
 const thin=max(ease(-.029,.091,c),ease(10.628,10.855,y));let tint=lerp(BASALT,PLATE,.17+.36*sin(a*5+y)**2);
 if(!upper)tint=lerp(tint,RIDGE,.312);else if(y>10.03&&c>0){const [d]=naris(y,a);tint=mul(lerp(DARK,tint,ease(.613,1.042,d)),1+.341*exp(-((d-1.09)**2)*54))}
 const ridge=ease(1.21,1.51,abs(a))*ease(1.61,1.534,abs(a)),lobe=sin(53*y+sin(y*21)+sin(8.3*a))*.5+.5;
 q[0]=F(q[0]*(1+ridge*(.031*lobe+.022*lobe**4)));tint=mul(tint,1+ridge*(.669*lobe-.181));tint=lerp(WINE,tint,thin);
 const [,lip,bridge,,chin]=spline(FACE,y),depth=upper?bridge-q[2]:q[2]-chin,lateral=q[0]+(a>=0?.47:-.47)*depth*ease(10.86,10.53,y),fall=(q[2]-lip)*(upper?-.51:.47),field=.847*y+fall;
 return [q,tint,[lateral*.94,field]]
}
export function profilePoint(q,p,scale){const [x,y,z]=q,[armor,tail,span,neck]=p,torso=exp(-((y/4)**2))*exp(-((x/3.2)**2)),wing=ease(2,15,abs(x));
 const m=mul(vec([x*(1+armor*torso+span*wing),y+tail*min(y+3,0)+neck*max(y-3,0),z*(1+armor*torso)]),scale);return [m[0],m[2],-m[1]]
}
export const toSRGB=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055,toLinear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export function color16(x){return Math.round(toLinear(Math.round(sat(toSRGB(sat(x)))*255)/255)*65535)}
function gridNormals(pos,normals,r){
 const row=r.closed?r.n:r.n+1,count=(r.m+1)*row,sums=new Float64Array(count*3),base=r.start,p=i=>pos.subarray((base+i)*3,(base+i)*3+3);
 const face=f=>{let nx=0,ny=0,nz=0;for(let i=0;i<f.length;i++){const a=p(f[i]),b=p(f[(i+1)%f.length]);nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}
  let l=Math.hypot(nx,ny,nz);if(l<1e-20)return;nx/=l;ny/=l;nz/=l;
  for(let i=0;i<f.length;i++){const a=p(f[i]),b=p(f[(i+f.length-1)%f.length]),c=p(f[(i+1)%f.length]),x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],xx=c[0]-a[0],yy=c[1]-a[1],zz=c[2]-a[2],den=Math.hypot(x,y,z)*Math.hypot(xx,yy,zz);if(den<1e-20)continue;const w=Math.acos(clamp((x*xx+y*yy+z*zz)/den,-1,1)),j=f[i]*3;sums[j]+=nx*w;sums[j+1]+=ny*w;sums[j+2]+=nz*w}
 };
 for(let i=0;i<r.m;i++)for(let j=0;j<r.n;j++){const a=i*row+j,b=i*row+(j+1)%row,f=[a,a+row,b+row,b];if(r.flip)f.reverse();face(f)}
 if(r.caps){for(const [start,reverse] of [[0,r.flip],[r.m*row,!r.flip]]){const f=Array.from({length:row},(_,i)=>start+i);if(reverse)f.reverse();face(f)}}
 for(let i=0;i<count;i++){let k=i*3,l=Math.hypot(sums[k],sums[k+1],sums[k+2]);if(l>0)normals.set([sums[k]/l,sums[k+1]/l,sums[k+2]/l],(base+i)*3)}
}
const sub=(a,b)=>a.map((x,i)=>F(x-b[i])),dot=(a,b)=>F(F(F(a[0]*b[0])+F(a[1]*b[1]))+F(a[2]*b[2])),cross=(a,b)=>vec([F(a[1]*b[2])-F(a[2]*b[1]),F(a[2]*b[0])-F(a[0]*b[2]),F(a[0]*b[1])-F(a[1]*b[0])]),normal=a=>{const l=F(Math.sqrt(dot(a,a)));return l>0?mul(a,F(1/l)):[0,0,0]};
function orthogonal(a){const x=abs(a[0]),y=abs(a[1]),z=abs(a[2]);if(x>=y&&x>=z)return vec([-a[1]-a[2],a[0],a[0]]);if(y>=z)return vec([a[1],-a[0]-a[2],a[1]]);return vec([a[2],a[2],-a[0]-a[1]])}
function sourceFrames(r){
 const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);const limb=r.kind==='limb';if(!finite3(r.ref)||!Number.isFinite(r.length)||r.length<=0)throw Error('bad original ring reference');if(limb){if(!Array.isArray(r.landmarks)||r.landmarks.length<2||r.landmarks.length>30||!r.landmarks.every(x=>Array.isArray(x)&&finite3(x[0])&&x.slice(1).length===2&&x.slice(1).every(y=>Number.isFinite(y)&&y>0)))throw Error('bad source limb landmarks')}else if(!Array.isArray(r.path)||!Array.isArray(r.widths)||r.path.length!==r.widths.length||r.path.length<2||r.path.length>30||!r.path.every(finite3)||!r.widths.every(x=>Number.isFinite(x)&&x>=0)||!finite3(r.tint)||![r.ratio,r.flutes,r.uvScale].every(Number.isFinite))throw Error('bad source sweep landmarks');const keys=limb?r.landmarks.map(([p,w,h],i)=>[i,...p,w,h]):r.path.map((p,i)=>[i,...p,r.widths[i]]);let ref=r.ref;const out=[];
 for(let i=0;i<=r.m;i++){const t=i/r.m*(keys.length-1),s=spline(keys,t),p=vec(s.slice(0,3)),axis=normal(sub(vec(spline(keys,t+.01).slice(0,3)),vec(spline(keys,t-.01).slice(0,3))));if(!limb&&abs(dot(axis,ref))>.995)ref=orthogonal(axis);const x=normal(sub(ref,mul(axis,dot(axis,ref)))),y=limb?cross(x,axis):normal(cross(x,axis));if(!limb)ref=x;out.push([p,limb?mul(x,s[3]):max(.0006,s[3]),limb?mul(y,s[4]):x,y]);}return out;
}
function sourceExtra(r,u,v,frames){
 if(r.kind==='lid'){if(![-1,1].includes(r.side)||![-1,1].includes(r.sign))throw Error('bad source eyelid handedness');const mid=vec([.652*r.side,8.98,1.395]),out=normal(vec([.88*r.side,.54,.047])),along=normal(cross(out,[0,0,1])),up=cross(along,out),meridian=(u-.5)*3.1,arc=.589+1.628*v,R=.201+.003*cos(27*v)+.008*exp(-((v-.07)**2)*190);
  const p=add(add(mid,mul(mul(along,.207),sin(meridian))),mul(mul(add(mul(out,cos(arc)),mul(mul(up,r.sign),sin(arc))),cos(meridian)),R));return[p,lerp(hex('0d1018'),r.sign<0?RIDGE:PLATE,.86*ease(0,.19,v)),[u*.183,v*.201]];
 }
 const [p,a,b,c]=frames[Math.round(u*r.m)],phi=v*TAU;
 if(r.kind==='limb'){const tendon=sin(phi*2.98-u*2.7)**4*sin(Math.PI*u),vein=sin(phi*7+u*8+sin(phi+u*3)),outline=mul(add(mul(a,cos(phi)),mul(b,sin(phi))),.97+.13*tendon+.023*vein);return[add(p,outline),lerp(BASALT,PLATE,sat(.22+.48*tendon+.13*vein)),[v*2,u*r.length*.67]];}
 const wave=cos(phi*5+u*1.3)*.47+cos(phi*11+u)*.13+sin(60*u+sin(phi)*2)*.4,edge=mul(mul(add(mul(mul(b,cos(phi)),r.ratio),mul(c,sin(phi))),a),1+r.flutes*wave);return[add(p,edge),mul(r.tint,1+r.flutes*wave),[v*r.uvScale,u*r.length*r.uvScale]];
}
export function generateHide(spec){const n=spec.sourceVertices;if(!Number.isInteger(n)||n<1000||n>200000||spec.scale!==1.5||spec.profile.length!==4||spec.records.length<3||spec.records.length>70)throw Error('invalid Hide source descriptor');
 const pos=new Float32Array(n*3),uv=new Float32Array(n*2),color=new Float32Array(n*3),normals=new Float32Array(n*3),valid=new Uint8Array(n),wrap=new Float32Array(n),expected=[['body',158,44,false],['upper',193,148,true],['lower',76,80,true]];
 for(let k=0;k<spec.records.length;k++){const r=spec.records[k],q=expected[k];if(k<3){if(r.kind!==q[0]||r.m!==q[1]||r.n!==q[2]||r.closed!==q[3])throw Error('foreign source grid')}else if(!['limb','lid','sweep'].includes(r.kind)||r.m<1||r.n<3||r.m>100||r.n>40)throw Error('foreign anatomy grid');
  const row=r.closed?r.n:r.n+1;let at=r.start;if(at<0||at+(r.m+1)*row>n)throw Error('source grid range');const frames=['limb','sweep'].includes(r.kind)?sourceFrames(r):null;
  for(let i=0;i<=r.m;i++)for(let j=0;j<row;j++){if(valid[at])throw Error('source grid overlap');const [p,c,t]=k<3?sourcePoint(r.kind,i/r.m,j/r.n):sourceExtra(r,i/r.m,j/r.n,frames);pos.set(profilePoint(p,spec.profile,spec.scale),at*3);color.set(c,at*3);uv.set(t,at*2);if(j===0)wrap[at]=r.wrap||0;valid[at++]=1;}
  gridNormals(pos,normals,r);
 }
 return {pos,uv,color,normals,valid,wrap}
}
export function decodeMapping(bytes,spec){
 if(spec.quantExact===1||spec.quantExact===2)return decodeExactMapping(bytes,spec);
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=d.getUint32(0,true),fallback=d.getUint32(4,true),mappingBytes=d.getUint32(8,true);if(n<1||n>200000||fallback>n)throw Error('hide map header');let at=12;
 const take=(n,C)=>{const len=n*C.BYTES_PER_ELEMENT;if(at+len>bytes.byteLength)throw Error('hide map truncated');const b=Uint8Array.from(bytes.subarray(at,at+len));at+=len;return new C(b.buffer)};
 const map=take(mappingBytes,Uint8Array),gn=n-fallback,cd=take(gn*3,Int16Array),nd=take(gn*3,Int16Array),ud=take(gn*2,Int16Array);
 const fp=take(fallback*3,Float32Array),fu=take(fallback*2,Float32Array),fc=take(fallback*4,Uint16Array),fn=take(fallback*3,Float32Array);
 if(at!==bytes.length)throw Error('unused bytes');
 const g=generateHide(spec),positions=new Float32Array(n*3),texcoords=new Float32Array(n*2),colors=new Uint16Array(n*4),normals=new Float32Array(n*3);let k=0,gi=0,fi=0,mi=0;
 function varint(){let z=0,s=0;while(mi<map.length&&s<=28){const x=map[mi++];z|=(x&127)<<s;if(!(x&128))return z>>>0;s+=7}throw Error('invalid hide varint')}
 for(let i=0;i<n;i++){const q=varint();if(!q){if(fi>=fallback)throw Error('excess fallback');positions.set(fp.subarray(fi*3,fi*3+3),i*3);texcoords.set(fu.subarray(fi*2,fi*2+2),i*2);colors.set(fc.subarray(fi*4,fi*4+4),i*4);normals.set(fn.subarray(fi*3,fi*3+3),i*3);fi++;continue}
  const e=q-1;k+=(e>>>1)^-(e&1);if(k<0||k>=spec.sourceVertices||!g.valid[k]||gi>=gn)throw Error('invalid generated hide index');
  positions.set(g.pos.subarray(k*3,k*3+3),i*3);
  for(let j=0;j<3;j++){const c=color16(g.color[k*3+j])+cd[gi*3+j];if(c<0||c>65535)throw Error('hide color overflow');colors[i*4+j]=c;normals[i*3+j]=F(g.normals[k*3+j]+nd[gi*3+j]/8192)}colors[i*4+3]=65535;
  texcoords[i*2]=F(g.uv[k*2]+ud[gi*2]/65536);texcoords[i*2+1]=F(1-g.uv[k*2+1]+ud[gi*2+1]/65536);gi++;
 }
 if(fi!==fallback||gi!==gn||mi!==map.length)throw Error('hide map count');
 return {positions,texcoords,colors,normals};
}

// Exact reconstruction on the source donor's decoded Meshopt shared-component lattice.
// Exponents are inferred from the actual W10 target views; signed 8-bit residuals preserve
// every target float bit while retaining source equations and source semantic mapping.
function quantums(spec){const e=spec.quantExponents;if(!e||!['position','normal','uv'].every(k=>Array.isArray(e[k])&&e[k].length===(k==='uv'?2:3)&&e[k].every(x=>Number.isInteger(x)&&x>=-30&&x<=0)))throw Error('invalid source quantization lattice');return Object.fromEntries(Object.entries(e).map(([k,v])=>[k,v.map(x=>2**x)]))}
export function decodeExactMapping(bytes,spec){
 const q=quantums(spec),d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=d.getUint32(0,true),fallback=d.getUint32(4,true),mappingBytes=d.getUint32(8,true);if(n<1||n>200000||fallback>n)throw Error('hide map header');let at=12;
 const take=(n,C)=>{const len=n*C.BYTES_PER_ELEMENT;if(at+len>bytes.byteLength)throw Error('hide exact map truncated');const b=Uint8Array.from(bytes.subarray(at,at+len));at+=len;return new C(b.buffer)};
 const map=take(mappingBytes,Uint8Array),seams=spec.quantExact===2?take(Math.ceil(n/8),Uint8Array):new Uint8Array(Math.ceil(n/8)),gn=n-fallback,pd=take(gn*3,Int8Array),cd=take(gn*3,Int16Array),nd=take(gn*3,Int8Array),ud=take(gn*2,Int8Array);
 const fp=take(fallback*3,Float32Array),fu=take(fallback*2,Float32Array),fc=take(fallback*4,Uint16Array),fn=take(fallback*3,Float32Array);if(at!==bytes.length)throw Error('unused exact bytes');
 const g=generateHide(spec),positions=new Float32Array(n*3),texcoords=new Float32Array(n*2),colors=new Uint16Array(n*4),normals=new Float32Array(n*3);let k=0,gi=0,fi=0,mi=0;
 const restore=(x,res,step)=>F((Math.round(x/step)+res)*step);
 function varint(){let z=0,s=0;while(mi<map.length&&s<=28){const x=map[mi++];z|=(x&127)<<s;if(!(x&128))return z>>>0;s+=7}throw Error('invalid hide exact varint')}
 for(let i=0;i<n;i++){const a=varint();if(!a){if(fi>=fallback)throw Error('excess fallback');positions.set(fp.subarray(fi*3,fi*3+3),i*3);texcoords.set(fu.subarray(fi*2,fi*2+2),i*2);colors.set(fc.subarray(fi*4,fi*4+4),i*4);normals.set(fn.subarray(fi*3,fi*3+3),i*3);fi++;continue}
  const e=a-1;k+=(e>>>1)^-(e&1);if(k<0||k>=spec.sourceVertices||!g.valid[k]||gi>=gn)throw Error('invalid generated hide index');if(((seams[i>>3]>>(i&7))&1)&&!g.wrap[k])throw Error('invalid source seam');
  for(let j=0;j<3;j++){positions[i*3+j]=restore(g.pos[k*3+j],pd[gi*3+j],q.position[j]);normals[i*3+j]=restore(g.normals[k*3+j],nd[gi*3+j],q.normal[j]);const c=color16(g.color[k*3+j])+cd[gi*3+j];if(c<0||c>65535)throw Error('hide color overflow');colors[i*4+j]=c}
  colors[i*4+3]=65535;
  texcoords[i*2]=restore(g.uv[k*2]+(((seams[i>>3]>>(i&7))&1)?g.wrap[k]:0),ud[gi*2],q.uv[0]);texcoords[i*2+1]=restore(1-g.uv[k*2+1],ud[gi*2+1],q.uv[1]);gi++;
 }
 if(fi!==fallback||gi!==gn||mi!==map.length)throw Error('hide exact map count');return{positions,texcoords,colors,normals}
}
