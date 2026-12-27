// Original elaboration of the owner's eight observed weathering families.
// Real architecture retains its closed plates. These maps add pores, mineral salts,
// stains and fine roughness without adding a second false layer of brick mortar.
import {sample} from './weathered-materials.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function hash(x,y,s){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function n(x,y,s){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
function f(x,y,s){return n(x,y,s)*.5+n(x*2.17,y*2.17,s+11)*.27+n(x*4.13,y*4.13,s+23)*.15+n(x*9.27,y*9.27,s+37)*.08}
const colorMix=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
export const roles=['masonry-face','mortar','pavement','deep-plaster','flaking-plaster','rust-pipe','painted-steel','aged-grille','wood-fibre','brick','bark','tram-steel','barkwood-detail'];
export function detail(role,x,y,s=73){
 if(!roles.includes(role))throw Error('unknown role '+role);
 const d=f(x*3.4,y*3.4,s+19),w=f(x*13,y*2.5,s+44),p=f(x*85,y*83,s+79),pore=clamp((.36-p)*7),grit=f(x*190,y*170,s+91),salt=clamp((f(x*29,y*25,s+98)-.57)*3.8),chip=clamp((f(x*32,y*28,s+41)-.56)*4);
 let q;
 if(role==='masonry-face'||role==='mortar'){
  const grain=f(x*22,y*21,s+1),iron=clamp((f(x*5,y*7,s+4)-.35)*1.8);
  const base=role==='mortar'?colorMix([119,119,108],[165,164,151],grain):colorMix([140,133,120],[180,145,115],iron);
  let c=colorMix(base,[190,185,167],salt*.44);c=colorMix(c,[72,78,74],clamp((d-.52)*2.1)*.36);
  q={c,h:(grain-.5)*.005-pore*.0025+chip*.0015,r:.85,metal:0};
 }else if(role==='tram-steel'){
  // Light, weathered original painted steel: fine ochre freckles and rust expanding from
  // chipped edges, dark blue-black exposed steel, uneven vertical moisture staining.
  const rare=f(x*29,y*26,s+97),fine=f(x*102,y*99,s+101),edge=f(x*3.1,y*2.9,s+73),streak=f(x*21,y*1.8,s+43);
  const rust=clamp((rare-.55)*4.0)*.58+clamp((edge-.57)*4.1)*.54+clamp((streak-.62)*2.4)*.26;
  const freckles=clamp((fine-.60)*5)*.65;
  const flake=clamp((edge-.69)*11),light=colorMix([158,168,167],[196,191,173],d),oxide=colorMix([101,68,46],[179,130,77],p);
  let c=colorMix(light,oxide,clamp(rust+freckles*.42));c=colorMix(c,[68,76,82],flake*.7);c=colorMix(c,[216,214,199],salt*.12);
  q={c,h:-rust*.004-pore*.0015+flake*.003+(grit-.5)*.0009,r:clamp(.61+rust*.27-streak*.15,.34,.95),metal:clamp(.26+flake*.52-rust*.20)};
 }else if(role==='barkwood-detail'){
  // Split aged wood: narrow longitudinal ribs with direction changes, splinter lips,
  // warm dark knots. No bark grid pattern or imitation of painted wood.
  let bend=x+(f(x*3.0,y*2.1,s+61)-.5)*.10+Math.sin(y*4.2+s*.07)*.011;
  const long=f(bend*43,y*2.3,s+79),fine=n(bend*250,y*6,s+82),split=clamp((.38-long)*6),knot=f(x*6,y*4,s+94),warp=clamp((knot-.52)*3.8);
  let c=colorMix([66,43,29],[173,132,101],clamp(long*.85+fine*.24));
  c=colorMix(c,[192,163,128],clamp((d-.48)*1.8)*.32);c=colorMix(c,[61,41,28],split*.62+warp*.18);
  q={c,h:long*.009-split*.006+(fine-.5)*.0018,r:.89,metal:0};
 }else if(role==='wood-fibre'){
  const b=sample('bark',x*.78,y,s); q={...b,h:b.h*.27,c:colorMix(b.c,[100,83,64],.42),metal:0,r:.83};
 }else q=sample(role,x,y,s);
 const isMetal=['rust-pipe','painted-steel','aged-grille','tram-steel'].includes(role);
 const mineral=['masonry-face','mortar','pavement','deep-plaster','flaking-plaster','brick'].includes(role);
 if(mineral){
  // fine pinholes with dark interiors, whitish salt granules and weathered soot.
  q.c=colorMix(q.c,[75,74,65],pore*.32);q.c=colorMix(q.c,[217,211,190],salt*.35);
  q.h+=-pore*.0018+(grit-.5)*.0011+salt*.0008;
  q.r=clamp(.51+.33*clamp((q.r-.4)/.6)+pore*.05-.30*clamp((w-.36)*2.4)+salt*.06,.32,.95);
  if(role==='pavement'){q.r=clamp(q.r-.16,.26,.83);q.c=colorMix(q.c,[95,108,100],.22+clamp((d-.44)*1.2)*.22);}
  if(role==='masonry-face')q.c=colorMix(q.c,[87,93,85],.26+clamp((d-.41)*1.5)*.26);
 }
 if(isMetal){
  const rusty=clamp((q.c[0]-q.c[2]-8)/36);
  const stroke=clamp((w-.52)*3.5)*(.2+.8*rusty);
  const glint=clamp((f(x*135,y*16,s+87)-.65)*4)*(.15+.85*(1-rusty));
  q.c=colorMix(q.c,[84,53,38],stroke*.34);q.c=colorMix(q.c,[153,151,140],glint*.44);
  q.h+=-pore*.0015+chip*.0013+(grit-.5)*.0007;
  q.r=clamp(q.r-stroke*.17-glint*.24-.16*clamp((w-.25)*1.4),.24,.92);q.metal=clamp(q.metal+glint*.32);
  if(role==='painted-steel'){q.c=colorMix(q.c,[103,112,107],.30*(1-rusty));q.r=clamp(q.r-.08,.25,.90)}
 }
 if(role==='bark'||role==='wood-fibre'||role==='barkwood-detail'){
  let fibre=n(x*260,y*7,s+3);q.c=colorMix(q.c,[58,44,31],clamp((.30-fibre)*2)*.32);
  q.h+=(fibre-.5)*.0008-pore*.0006;
 }
 q.c=q.c.map(x=>clamp(x+(grit-.5)*12,0,255));return q;
}
// Blend corresponding opposite texture margins, not entire texture. Continuous repeat
// avoids hard seam. Four shifted domains eliminate a mirrored symmetry.
export function wrapped(role,x,y,seed,L){
 let u=x/L+.5,v=y/L+.5,margin=.10,ux=u<margin?smooth((margin-u)/margin)*.5:u>1-margin?smooth((u-1+margin)/margin)*.5:0,
 vy=v<margin?smooth((margin-v)/margin)*.5:v>1-margin?smooth((v-1+margin)/margin)*.5:0;
 let a=detail(role,x,y,seed),xx=x+(u<margin?L:-L),yy=y+(v<margin?L:-L);
 function blend(a,b,t){return {c:colorMix(a.c,b.c,t),h:mix(a.h,b.h,t),r:mix(a.r,b.r,t),metal:mix(a.metal,b.metal,t)}}
 if(ux>0)a=blend(a,detail(role,xx,y,seed),ux);
 if(vy>0){let b=detail(role,x,yy,seed);if(ux>0)b=blend(b,detail(role,xx,yy,seed),ux);a=blend(a,b,vy)}
 return a;
}
export function generateArrays(role,seed,size=512,L=1.42){
 const N=size*size,C=new Uint8Array(4*N),R=new Uint8Array(4*N),M=new Uint8Array(4*N),H=new Float32Array(N);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){let k=j*size+i,q=wrapped(role,(i/(size-1)-.5)*L,(j/(size-1)-.5)*L,seed,L);C.set([...q.c.map(Math.round),255],k*4);R.set([255,Math.round(q.r*255),Math.round(q.metal*255),255],k*4);H[k]=q.h;}
 let h=(i,j)=>H[((j+size-1)%(size-1))*size+(i+size-1)%(size-1)],step=L/(size-1);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){let dx=(h(i+1,j)-h(i-1,j))/(2*step),dy=(h(i,j+1)-h(i,j-1))/(2*step),z=1/Math.hypot(dx,dy,1);M.set([Math.round((-.5*dx*z+.5)*255),Math.round((-.5*dy*z+.5)*255),Math.round((z*.5+.5)*255),255],(j*size+i)*4);}
 return {C,R,M,H};
}
export function makeDetailMaterial(T,role,arrays,size=512,L=1.42){
 const {C,R,M,H}=arrays;
 function tx(a,srgb=false){const t=new T.DataTexture(a,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
 const map=tx(C,true),roughnessMap=tx(R),normalMap=tx(M);
 const wet=role==='pavement'||role==='painted-steel'||role==='aged-grille'||role==='rust-pipe'||role==='tram-steel'; const Mat=wet?T.MeshPhysicalMaterial:T.MeshStandardMaterial;const material=new Mat({name:'Owner reference detail '+role,map,roughnessMap,metalnessMap:roughnessMap,normalMap,roughness:1,metalness:1,normalScale:new T.Vector2(.46,.46),vertexColors:true});
 if(wet){material.clearcoat=role==='pavement'?.36:.24;material.clearcoatRoughness=.26;material.clearcoatRoughnessMap=roughnessMap;}
 return{material,arrays:{C,R,M,H},extent:L};
}
export function bakeDetail(T,role,seed,size=512,L=1.42){return makeDetailMaterial(T,role,generateArrays(role,seed,size,L),size,L)}
