// Independent original material generator for exact R5 legacy source geometry.
// No owner video pixels, no new city/prop/water geometry, no global exposure changes.
const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),M=(a,b,t)=>a+(b-a)*t,S=x=>{x=C(x);return x*x*(3-2*x)},blend=(a,b,t)=>a.map((v,i)=>M(v,b[i],C(t)));
function H(i,j,s){let q=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(s,1442695041);q=Math.imul(q^(q>>>13),1274126177);return ((q^(q>>>16))>>>0)/4294967295}
function n(u,v,fx,fy,s){let x=u*fx,y=v*fy,i=Math.floor(x),j=Math.floor(y),a=S(x-i),b=S(y-j),w=(x,m)=>(x%m+m)%m;return M(M(H(w(i,fx),w(j,fy),s),H(w(i+1,fx),w(j,fy),s),a),M(H(w(i,fx),w(j+1,fy),s),H(w(i+1,fx),w(j+1,fy),s),a),b)}
function f(u,v,fx,fy,s){return .52*n(u,v,fx,fy,s)+.27*n(u,v,fx*2+1,fy*2+1,s+17)+.14*n(u,v,fx*4+1,fy*4+1,s+37)+.07*n(u,v,fx*8+3,fy*8+3,s+91)}
function cellEdge(u,v,fx,fy,s){let x=u*fx,y=v*fy,i=Math.floor(x),j=Math.floor(y),a=100,b=100,w=(q,m)=>(q%m+m)%m;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let xx=i+dx,yy=j+dy,cx=xx+.16+.68*H(w(xx,fx),w(yy,fy),s),cy=yy+.16+.68*H(w(xx,fx),w(yy,fy),s+39),d=(cx-x)**2+(cy-y)**2;if(d<a){b=a;a=d}else if(d<b)b=d}return Math.sqrt(b)-Math.sqrt(a)}
export const LEGACY_ROLES=['limestone','lime-shell','mortar','roof-iron','roof-glass','rail-web','rail-fastener','rail-crown','rail-wood'];
export const LEGACY_EXTENT={limestone:2.8,'lime-shell':2.8,mortar:2.35,'roof-iron':2.55,'roof-glass':2.6,'rail-web':2.4,'rail-fastener':1.65,'rail-crown':2.4,'rail-wood':2.2};
export function legacySample(role,u,v,seed=51081){
 if(!LEGACY_ROLES.includes(role))throw Error('unknown legacy material '+role);
 const d=f(u,v,3,4,seed+13),mid=f(u,v,15,17,seed+43),fine=n(u,v,157,149,seed+59),grain=n(u,v,211,197,seed+67),run=f(u,v,37,4,seed+91),micro=f(u,v,73,69,seed+101);
 const pore=S((.31-micro)*10),salt=S((n(u,v,96,91,seed+117)-.62)*5),warp=.071*(f(u,v,9,11,seed+131)-.5);
 let color,height=0,rough=.84,metal=0,alpha=1;
 if(role==='limestone'||role==='lime-shell'||role==='mortar'){
  // Owner 7667/68/69: weathered mineral face, irregular chipped lime layer and actual aggregate.
  const edge=cellEdge(u+warp+.028*(micro-.5),v+.060*(f(u,v,11,13,seed+151)-.5),8,10,seed+157),crack=(1-S((edge-.002)/.021))*S((d-.50)*5.4);
  const peel0=f(u+warp,v,9,11,seed+181),exposed=S((peel0-.485)*28),rim=S((peel0-.472)*42)*(1-S((peel0-.525)*40));
  const iron=S((f(u,v,7,5,seed+201)-.55)*6),damp=S((f(u,v,21,3,seed+227)-.55)*4),eros=S((mid-.56)*4);
  if(role==='limestone'){
   color=blend([151,143,129],[184,172,150],d);color=blend(color,[114,96,78],iron*.36);color=blend(color,[75,82,75],damp*.40);
   color=blend(color,[208,203,180],salt*.42+eros*.14);color=blend(color,[76,72,62],crack*.27+pore*.37);color=blend(color,[206,200,177],S((grain-.65)*6)*.15);
   height=(mid-.5)*.0038+(fine-.5)*.0021+(grain-.5)*.0009-pore*.0036-crack*.0019+salt*.0015+eros*.0025;rough=C(.79+d*.12-pore*.04+damp*.055,.66,.96);
  }else if(role==='lime-shell'){
   const top=blend([192,182,159],[224,213,186],d),substrate=blend([73,76,70],[129,127,116],mid);
   color=blend(top,substrate,exposed);color=blend(color,[76,76,68],crack*.37+pore*.38);color=blend(color,[225,215,191],rim*.53+salt*.37);
   height=.018*(1-exposed)+rim*.0034-crack*.0024-pore*.0024+(fine-.5)*.0018+(grain-.5)*.0007;rough=C(.80+exposed*.13+damp*.04,.73,.97);
  }else{
   color=blend([78,80,73],[121,115,102],mid);color=blend(color,[159,151,128],salt*.34+eros*.16);color=blend(color,[44,51,44],damp*.34+pore*.34);
   height=(micro-.5)*.0045-pore*.0027+grain*.0006;rough=C(.89+mid*.07-damp*.10,.74,.98);
  }
 }else if(role==='roof-glass'){
  // No separate owner glass macro: original generic grime/condensation, not claimed optical match.
  let soap=f(u,v,11,7,seed+151),dirty=S((soap-.50)*5),streak=S((f(u,v,51,4,seed+163)-.64)*5);
  let scratch=S((n(u+warp,v,91,6,seed+173)-.73)*6)*S((d-.36)*4);
  color=blend([140,164,168],[103,109,100],dirty*.72);color=blend(color,[205,210,194],scratch*.25+salt*.13);
  height=(fine-.5)*.0003+dirty*.0006;rough=C(.14+dirty*.44+streak*.18,.12,.79);metal=0;alpha=C(.59+dirty*.26+streak*.12,.48,.99);
 }else if(role==='rail-wood'){
  const wav=u+.027*(f(u,v,4,2,seed+151)-.5),fib=f(wav,v,95,4,seed+161),split=S((.33-fib)*7),knot=S((f(u,v,12,8,seed+171)-.65)*7);
  color=blend([111,78,49],[174,128,91],fib);color=blend(color,[55,43,33],split*.67+knot*.36);color=blend(color,[190,154,113],salt*.18);
  height=(fib-.5)*.006-split*.004+knot*.0015;rough=C(.87+split*.08,.79,.98);
 }else{
  // Owner 7671/72/73: brown oxide patches, dark painted iron, irregular scraped exposed metal.
  const patch=f(u+warp,v,8,9,seed+193),spot=f(u,v,32,29,seed+211),rub=n(u,v,124,19,seed+237);
  const pitting=S((.35-micro)*6),rustFreckle=S((n(u,v,119,113,seed+241)-.62)*6),longScratch=S((n(u,v,211,24,seed+253)-.67)*7),oxide=S((patch-.40+(run-.5)*.24)*4.6),rim=S((patch-.38)*12)*(1-S((patch-.63)*13));
  const bare=S((spot-.58)*5)*(.38+.62*(1-oxide)),scrape=S((rub-.62)*6)*(.24+.76*(1-oxide));
  if(role==='rail-crown'){
   const tracks=f(u,v,73,3,seed+263),haze=S((d-.53)*5);
   color=blend([105,109,106],[171,167,148],tracks*.82);color=blend(color,[98,70,49],oxide*.17+haze*.08);
   height=(tracks-.5)*.00095+(fine-.5)*.00024-pitting*.00035;rough=C(.29+.20*haze+.13*oxide,.25,.63);metal=C(.86-.25*oxide,.57,.96);
  }else{
   const base=role==='roof-iron'?blend([88,98,101],[132,136,127],d):role==='rail-fastener'?blend([103,95,82],[141,131,108],d):blend([88,91,83],[121,115,101],d);
   const rust=blend([87,55,36],[173,117,72],spot);
   color=blend(base,rust,oxide*.82);color=blend(color,[62,39,28],rim*.32+pitting*.19);color=blend(color,[165,164,145],bare*.54+scrape*.30+longScratch*.13);color=blend(color,[149,92,53],rustFreckle*.28*(.22+.78*oxide));color=blend(color,[66,53,43],pitting*.13);
   height=-oxide*.0034+rim*.0028-pitting*.0022+(fine-.5)*.0019+(grain-.5)*.00055+scrape*.00065-longScratch*.00035;rough=C(.63+oxide*.27+rim*.06-bare*.23-scrape*.16,.35,.99);metal=C(.54*(1-oxide)+bare*.37+scrape*.22,.025,.90);
  }
 }
 color=color.map(v=>C(v+(grain-.5)*(role==='roof-glass'?5:11),0,255));return {color,height,rough,metal,alpha};
}
export function generateLegacyMaps(role,seed,size=512){
 const L=LEGACY_EXTENT[role],N=size*size,color=new Uint8Array(N*4),orm=new Uint8Array(N*4),normal=new Uint8Array(N*4),alpha=role==='roof-glass'?new Uint8Array(N*4):null,height=new Float32Array(N),step=L/size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let k=y*size+x,s=legacySample(role,x/size,y/size,seed);height[k]=s.height;color.set([...s.color.map(Math.round),255],4*k);orm.set([255,Math.round(s.rough*255),Math.round(s.metal*255),255],4*k);if(alpha)alpha.set([255,Math.round(s.alpha*255),255,255],4*k);}
 const h=(x,y)=>height[((y+size)%size)*size+(x+size)%size];for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*size+x,dx=(h(x+1,y)-h(x-1,y))/(2*step),dy=(h(x,y+1)-h(x,y-1))/(2*step),z=1/Math.hypot(dx,dy,1);normal.set([Math.round((.5-dx*z*.5)*255),Math.round((.5-dy*z*.5)*255),Math.round((.5+z*.5)*255),255],i*4);}
 return {role,seed,size,extent:L,color,orm,normal,alpha,height};
}
export function legacyTextureSet(T,role,seed,size=512){
 const a=generateLegacyMaps(role,seed,size);function tex(arr,srgb=false){let x=new T.DataTexture(arr,size,size,T.RGBAFormat);x.wrapS=x.wrapT=T.RepeatWrapping;x.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;x.generateMipmaps=true;x.minFilter=T.LinearMipmapLinearFilter;x.magFilter=T.LinearFilter;x.anisotropy=4;x.needsUpdate=true;return x}
 // Keep only actual resident texture bytes. Height is a temporary numerical derivative input,
 // and alpha is only generated/retained for real transparent glazing.
 const residentBytes=a.color.byteLength+a.orm.byteLength+a.normal.byteLength+(a.alpha?.byteLength??0);
 return {arrays:{role:a.role,seed:a.seed,size:a.size,extent:a.extent},map:tex(a.color,true),roughnessMap:tex(a.orm),normalMap:tex(a.normal),alphaMap:a.alpha?tex(a.alpha):null,residentBytes};
}
function family(name){if(/^(arcade pier|open stone arcade bay|near floodgate right eroded stone pier)/.test(name))return 'stone';if(/^(riveted steel roof truss|cast iron canopy column)/.test(name))return 'roof';if(/^curved embedded twin tram rails/.test(name))return 'rail';return null}
function roleOf(o,f){const n=o.name||'';if(f==='stone'){if(/lime plaster shell/.test(n))return 'lime-shell';if(/interior structural core|solid masonry spandrel|solid pier core/.test(n))return 'mortar';if(/moisture runnel/.test(n))return null;return 'limestone'}
 if(f==='roof'){if(o.material?.transparent||/glazing$|roof glass/.test(n))return 'roof-glass';return 'roof-iron'}
 if(f==='rail'){if(/I-section/.test(n))return 'rail-web';if(/timber sleeper/.test(n))return 'rail-wood';if(/fastening chair|rail shoe|fishplate/.test(n))return 'rail-fastener';if(o.geometry.type==='TubeGeometry')return 'rail-crown';return 'rail-fastener'}return null;
}
export function legacyTargetGroups(root){return root.children.filter(o=>family(o.name))}
export function applyLegacyMaterialSource(T,root,{seed=51081,size=512,inheritWorldWeather=false,wet=true,groups=null}={}){
 root.updateMatrixWorld(true);const arrays=new Map(),materialCache=new Map(),records=[],chosen=groups??legacyTargetGroups(root),normalMatrix=new T.Matrix3();
 const restUniform={value:wet?1:0},microUniform={value:1};let updated=0,uvVertices=0;
 function getSet(r){if(!arrays.has(r))arrays.set(r,legacyTextureSet(T,r,seed+LEGACY_ROLES.indexOf(r)*311,size));return arrays.get(r)}
 function makeMat(old,role){let k=old.uuid+'|'+role;if(materialCache.has(k))return materialCache.get(k);const set=getSet(role),m=old.clone();if(role==='rail-web')m.color.setHex(0xa79e90);else if(role==='rail-crown')m.color.setHex(0xaaa99f);else if(role==='rail-fastener')m.color.setHex(0x9d9183);m.name='STD08 original '+role;m.map=set.map;m.normalMap=set.normalMap;m.roughnessMap=set.roughnessMap;m.roughness=1;m.normalScale=new T.Vector2(role==='roof-glass'?.32:.78,role==='roof-glass'?.32:.78);m.bumpMap=null;
  if(role==='roof-glass'){m.alphaMap=set.alphaMap;m.opacity=.32;m.transparent=true;m.depthWrite=false;m.metalness=.08;m.metalnessMap=null;if(m.isMeshPhysicalMaterial){m.clearcoat=.18;m.clearcoatRoughness=.22;}}
  else{m.metalness=1;m.metalnessMap=set.roughnessMap;if(m.isMeshPhysicalMaterial){m.clearcoat=role==='rail-crown'?.20:role.includes('rail')?.11:0;m.clearcoatRoughness=.32;}}
  const canWet=!inheritWorldWeather&&(role==='limestone'||role==='mortar'||role==='lime-shell'||role.startsWith('rail-'));
  // Source-space microdetail, evaluated from immutable metric coordinates. Derivative fade prevents
  // aliasing at normal game distance; close material relief remains independent of map resolution.
  const prev=m.onBeforeCompile.bind(m),strength=canWet?(role.startsWith('rail-')?.19:.34):0,amp=role==='roof-glass'?.00008:role==='rail-crown'?.00014:role==='rail-wood'?.00034:role==='lime-shell'?.0007:.00048;
  m.onBeforeCompile=sh=>{prev(sh);sh.uniforms.std08Wet=restUniform;sh.uniforms.std08Micro=microUniform;
   sh.vertexShader='attribute vec3 legacyRest;varying vec3 vStd08Rest;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStd08Rest=legacyRest;');
   sh.fragmentShader=`uniform float std08Wet,std08Micro;varying vec3 vStd08Rest;
   float std08Hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float std08N(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(std08Hash(i),std08Hash(i+vec3(1,0,0)),f.x),mix(std08Hash(i+vec3(0,1,0)),std08Hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(std08Hash(i+vec3(0,0,1)),std08Hash(i+vec3(1,0,1)),f.x),mix(std08Hash(i+vec3(0,1,1)),std08Hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float std08Contact(vec3 p){float n=.5+.5*sin(p.x*8.12+sin(p.z*6.9)+p.z*3.43);float line=1.-smoothstep(.03,.34+.1*n,abs(p.y-.225));float under=1.-smoothstep(.18,.58,p.y);return max(line*.58,under)*std08Wet;}
   float std08Fade(vec3 p){float footprint=max(length(dFdx(p)),length(dFdy(p)));return (1.-smoothstep(.002,.009,footprint))*std08Micro;}
   float std08Grain(vec3 p){return .69*(std08N(p*103.)-.5)+.31*(std08N(p*257.+vec3(7.,3.,11.))-.5);}
   `+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat std08MicroFade=std08Fade(vStd08Rest);float std08G=std08MicroFade>0.?std08Grain(vStd08Rest)*std08MicroFade:0.;diffuseColor.rgb*=1.+std08G*'+(role==='roof-glass'?'.09':'.27')+';diffuseColor.rgb*=1.-'+strength.toFixed(3)+'*std08Contact(vStd08Rest);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+std08G*.11,.08,1.);roughnessFactor*=mix(1.,'+(canWet?'.60':'1.')+',std08Contact(vStd08Rest));')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat std08H=std08G*'+amp.toFixed(6)+';vec3 std08DX=dFdx(-vViewPosition),std08DY=dFdy(-vViewPosition);vec3 std08R1=cross(std08DY,normal),std08R2=cross(normal,std08DX);float std08Det=dot(std08DX,std08R1)*faceDirection;vec3 std08Grad=sign(std08Det)*(dFdx(std08H)*std08R1+dFdy(std08H)*std08R2);if(abs(std08Det)>1e-11&&std08MicroFade>.001)normal=normalize(abs(std08Det)*normal-std08Grad);');
  };m.customProgramCacheKey=()=> 'std08-legacy-micro-rest-'+role+'-'+String(canWet);
  m.userData.std08={role,size,seed,ownWetness:canWet,extent:set.arrays.extent};m.needsUpdate=true;materialCache.set(k,m);return m;
 }
 function assign(o,r){const orig=o.geometry,g=orig.clone(),a=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(a.count*2),rest=new Float32Array(a.count*3),L=LEGACY_EXTENT[r],p=new T.Vector3(),nn=new T.Vector3();normalMatrix.getNormalMatrix(o.matrixWorld);
  const offU=H(13,LEGACY_ROLES.indexOf(r),seed)*8,offV=H(19,LEGACY_ROLES.indexOf(r),seed)*8,rail=r==='rail-web'&&a.count%12===0&&orig.attributes.uv;
  if(rail){for(let i=0;i<a.count;i+=12){let distance=0;for(let j=0;j<12;j++){let q=i+j;if(j){let b=new T.Vector3().fromBufferAttribute(a,q-1);distance+=b.distanceTo(p.fromBufferAttribute(a,q));}uv[2*q]=offU+distance/L;uv[2*q+1]=offV+(orig.attributes.uv.getY(q)/.26)/L;}}}
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);rest.set(p.toArray(),i*3);if(!rail){if(r==='rail-wood'){const local=new T.Vector3().fromBufferAttribute(a,i),ln=new T.Vector3().fromBufferAttribute(n,i),ax=Math.abs(ln.x),ay=Math.abs(ln.y),az=Math.abs(ln.z);let x,y;if(ax>=ay&&ax>=az){x=local.z;y=local.y;}else if(ay>=az){x=local.z;y=local.x;}else{x=local.y;y=local.x;}uv[2*i]=offU+(x+o.matrixWorld.elements[14])/L;uv[2*i+1]=offV+(y+o.matrixWorld.elements[12])/L;}else{nn.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();let ax=Math.abs(nn.x),ay=Math.abs(nn.y),az=Math.abs(nn.z);let x,y;if(ax>=ay&&ax>=az){x=p.z;y=p.y;}else if(ay>=az){x=p.x;y=p.z;}else{x=p.x;y=p.y;}uv[2*i]=offU+x/L;uv[2*i+1]=offV+y/L;}}}
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('legacyRest',new T.BufferAttribute(rest,3));o.geometry=g;o.material=makeMat(o.material,r);updated++;uvVertices+=a.count;records.push({owner:o.parent?.name,name:o.name,role:r,vertices:a.count,indexCount:g.index?.count??0,extent:L,indexed:!!g.index});
 }
 for(let owner of chosen){let f=family(owner.name);if(!f)continue;owner.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.normal||!o.material||Array.isArray(o.material))return;let r=roleOf(o,f);if(r)assign(o,r)});}
 return {seed,size,updated,uvVertices,records,sets:arrays,materials:materialCache,wetUniform:restUniform,microUniform,scope:'exact legacy target groups only; positions/index/normals unchanged, metric UV and rest attributes plus material'};
}
