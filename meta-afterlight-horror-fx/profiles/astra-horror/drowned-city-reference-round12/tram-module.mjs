/* A02-STD-03: original source-derived station tram, from exact R4 railcar and prop-weathering.
 * Standalone module only. The parent scene pose/contact is never changed here.
 */
import {dressTram} from './prop-weathering.mjs';
import {bakeDetail} from './material-detail-v2.mjs';
export const SOURCE_R4='8d8eb4f878c307198a391848509d4a7340d93576';
export const SOURCE_R3='151963c155accf63e8ff9c6e1d1e88f6b26ee8ce';
export const R4_POSE={position:[6.10,.035,-6.6],rotation:[-.115,.47,.23],scale:1.22,waterY:.225};
export const DEFAULT={seed:19,length:8.6,windows:5,roof:'round',age:.78,damage:.40,doorBay:4,secondDoorBay:0,repair:.72,variant:'station-19'};
export const VARIANTS=[DEFAULT,{seed:83,length:7.8,windows:4,roof:'low',age:.54,damage:.24,doorBay:3,secondDoorBay:0,repair:.20,variant:'district-83'},{seed:109,length:9.4,windows:6,roof:'round',age:.93,damage:.68,doorBay:5,secondDoorBay:1,repair:.92,variant:'foundry-109'}];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hashArrays=(a)=>{let h=2166136261;for(const x of a){if(!x)continue;const b=new Uint8Array(x.array.buffer,x.array.byteOffset,x.array.byteLength);for(let j=0;j<b.length;j++)h=Math.imul(h^b[j],16777619);}return h>>>0;};
function donorPalette(T){const m={};for(const k of ['metal','paint','wood','glass','brass','dark','rail'])m[k]=new T.MeshStandardMaterial({color:0xffffff});return m;}
function mesh(T,p,g,m,name,xyz=[0,0,0],rot=null){const o=new T.Mesh(g,m);o.name=name;o.position.set(...xyz);if(rot)o.rotation.set(...rot);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o;}
function subgroup(T,p,name){const g=new T.Group();g.name=name;p.add(g);return g;}
function block(T,p,m,name,xyz,dims,rot=null){return mesh(T,p,new T.BoxGeometry(...dims),m,name,xyz,rot);}
function cyl(T,p,m,name,p0,p1,r0,r1=r0,n=10){const a=new T.Vector3(...p0),b=new T.Vector3(...p1),d=b.clone().sub(a),o=mesh(T,p,new T.CylinderGeometry(r1,r0,d.length(),n),m,name,a.clone().addScaledVector(d,.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
function path(T,p,m,name,pts,r=.025,seg=18){return mesh(T,p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),seg,r,7,false),m,name);}
function torus(T,p,m,name,xyz,R,r,rot=null,n=24){return mesh(T,p,new T.TorusGeometry(R,r,7,n),m,name,xyz,rot);}
function extrude(T,p,m,name,pts,d,xyz,rot=null,bevel=.009){const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return mesh(T,p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1,curveSegments:8}),m,name,xyz,rot);}
function irregular(w,h,r,loss=.035){return [[-w*.5,-h*.5+h*loss*r()],[-w*.16,-h*.5],[w*.34,-h*.5+h*.018*r()],[w*.5,-h*.35],[w*.5-w*.014*r(),h*.38],[w*.31,h*.5],[-w*.20,h*.5-h*.012*r()],[-w*.5,h*.36]];}
/* Closed dented panel. Positions are generated in source-local metres, not a flat texture.
 * Winding is checked separately from material. The central cap is actually displaced.
 */
function dentPanel(T,p,m,name,side,z,y,w,h,thick,r,depth=.012,loss=.025){
 const poly=irregular(w,h,r,loss),N=poly.length,verts=[],uv=[],idx=[],base=side*1.365;
 for(let k=0;k<2;k++)for(let j=0;j<N;j++){const [u,v]=poly[j],xx=base+side*(k*thick+depth*(r()-.43));verts.push(xx,y+v,z+u);uv.push((z+u)/1.42,(y+v)/1.42);}
 for(let k=0;k<2;k++){verts.push(base+side*(k*thick+depth*(k?.65:-.12)),y+.015*(r()-.5),z+.025*(r()-.5));uv.push(z/1.42,y/1.42);}
 for(let j=0;j<N;j++){const a=(j+1)%N;idx.push(2*N,a,j,2*N+1,j+N,a+N,j,a,a+N,j,a+N,j+N);}
 let vol=0;for(let i=0;i<idx.length;i+=3){let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;vol+=verts[a]*(verts[b+1]*verts[c+2]-verts[b+2]*verts[c+1])+verts[a+1]*(verts[b+2]*verts[c]-verts[b]*verts[c+2])+verts[a+2]*(verts[b]*verts[c+1]-verts[b+1]*verts[c]);}if(vol<0)for(let i=0;i<idx.length;i+=3){const v=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=v;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=mesh(T,p,g,m,name);o.userData.closedPanel=true;return o;
}
function roofY(t,roof){return 2.08+4*t*(1-t)*(roof==='round'?.485:.245);}
function roofPatch(T,p,m,name,t0,t1,z0,z1,r,roof,damage=0){
 const nx=5,nz=4,N=(nx+1)*(nz+1),verts=[],uv=[],idx=[];
 const field=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let u=i/nx,v=j/nz,t=t0+(t1-t0)*u,z=z0+(z1-z0)*v;let edge=(i===0||i===nx||j===0||j===nz),dent=(.010+damage*.025)*Math.sin(7*u+4*v+r()*.55)*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);if(!edge)z+=.011*Math.sin(i*3+j*4);else if(damage>.28){if(j===0)z+=.012*r();if(j===nz)z-=.016*r();t+=(i===0?1:i===nx?-1:0)*.010*r();}field.push([-1.35+2.70*t,roofY(t,roof)+dent,z]);}
 for(let k=0;k<2;k++)for(let i=0;i<N;i++){const [x,y,z]=field[i];verts.push(x,y-k*.069,z);uv.push((x+1.35)/1.42,z/1.42);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,a+1,b,b+1);idx.push(a+N,a+1+N,b+N,a+1+N,b+1+N,b+N);}
 const boundary=[];for(let i=0;i<=nx;i++)boundary.push(i);for(let j=1;j<=nz;j++)boundary.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)boundary.push(nz*(nx+1)+i);for(let j=nz-1;j>0;j--)boundary.push(j*(nx+1));
 for(let i=0;i<boundary.length;i++){let a=boundary[i],b=boundary[(i+1)%boundary.length];idx.push(a,b,b+N,a,b+N,a+N);}
 // Orient closed surface outward by signed volume (positive means outward).
 let vol=0;for(let i=0;i<idx.length;i+=3){let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;vol+=verts[a]*(verts[b+1]*verts[c+2]-verts[b+2]*verts[c+1])+verts[a+1]*(verts[b+2]*verts[c]-verts[b]*verts[c+2])+verts[a+2]*(verts[b]*verts[c+1]-verts[b+1]*verts[c]);}if(vol<0)for(let i=0;i<idx.length;i+=3){let a=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=a;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=mesh(T,p,g,m,name);o.userData.closedPanel=true;return o;
}
function frame(T,p,M,side,z,y,w,h,seed,door=false){
 const r=rng(seed),xx=side*1.374,th=.06;
 // deep bevelled profiled rectangular frame, with actual central opening.
 for(const sign of [-1,1]){const u=z+sign*w/2,q=irregular(.095,h+.12,r,.01);extrude(T,p,M.frame,'recessed thick upright window/door jamb',q,.061,[xx-side*.036,y,u],[0,side*Math.PI/2,0],.007);}
 for(const sign of [-1,1]){const yy=y+sign*h/2;extrude(T,p,M.frame,'sill/top rail profile',irregular(w+.14,.084,r,.007),.061,[xx-side*.036,yy,z],[0,side*Math.PI/2,0],.006);}
 // Inward liner set behind outer flange, preserving visible reveal.
 for(const sign of [-1,1]){block(T,p,M.trim,'inner reveal upright',[side*1.318,y,z+sign*(w*.5-.035)],[.045,h,.030]);block(T,p,M.trim,'inner reveal rail',[side*1.318,y+sign*(h*.5-.027),z],[.045,.035,w]);}
 if(!door){for(const sign of [-1,1])for(const yy of [y-h*.32,y+h*.31])cyl(T,p,M.bolt,'frame fixing rivet',[side*1.43,yy,z+sign*w*.5],[side*1.452,yy,z+sign*w*.5],.013,.012,6);}
}
function shard(T,p,M,side,z,y,w,h,kind,r,end=false){
 let P;if(kind===0)P=[[-w/2,-h/2],[w*.05,-h/2],[w*.17,-h*.18],[-w*.19,h*.12],[-w/2,h*.40]];else if(kind===1)P=[[-w/2,-h/2],[w/2,-h/2],[w/2,h*.45],[w*.29,h*.15],[w*.08,-h*.13],[-w*.14,h*.47],[-w/2,h*.49]];else P=[[-w*.5,-h*.5],[w*.5,-h*.5],[w*.5,h*.5],[-w*.5,h*.5]];
 const s=new T.Shape(P.map(a=>new T.Vector2(...a))),g=new T.ShapeGeometry(s),o=mesh(T,p,g,M.glass,'retained glass shard with real missing area',end?[z,y,side*4.3]:[side*1.337,y,z],end?[0,side===1?0:Math.PI,0]:[0,side*Math.PI/2,0]);o.castShadow=false;o.userData.openGlass=true;return o;
}
export function makeTramMaterials(T,size=768){
 const recipes=[['tram-steel',809,[['body',0x90847c],['upper',0xa5a79f]]],['rust-pipe',727,[['frame',0x8b9189],['roof',0x858d89]]],['barkwood-detail',841,[['wood',0x756e61],['seat',0x605b4c]]],['aged-grille',811,[['trim',0x8d8270]]]];
 const M={_recipes:recipes};for(const [role,seed,keys] of recipes){const b=bakeDetail(T,role,seed,size,1.42);for(const [key,c] of keys){const m=b.material.clone();m.vertexColors=false;m.color.setHex(c);m.name='A02 '+key+' '+role;M[key]=m;}}
 M.roof.clearcoat=.075;M.roof.clearcoatRoughness=.47;M.body.clearcoat=.12;M.upper.clearcoat=.10;M.iron=M.frame;M.pipe=M.frame;M.tram=M.body;M.bolt=new T.MeshStandardMaterial({color:0x6a5341,metalness:.42,roughness:.78});M.dark=new T.MeshStandardMaterial({color:0x232723,roughness:.93});M.glass=new T.MeshPhysicalMaterial({name:'A02 actual broken old glass',color:0x71918f,roughness:.36,metalness:.06,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide,clearcoat:.28,clearcoatRoughness:.3});
 M.brass=new T.MeshStandardMaterial({color:0x786348,metalness:.65,roughness:.66});M.leather=new T.MeshStandardMaterial({color:0x51473d,roughness:.89,metalness:0});M.paper=new T.MeshStandardMaterial({color:0x847c64,roughness:.94});
 return M;
}
/* Material layers driven by immutable source position attributes, independently of orbit/inspection.
 * R4 water plane and pose define a fixed oblique wetline; no water response to body heat.
 */
function attachWeather(T,m,mode,opt){
 const pose=opt.contextPose||R4_POSE;const tr=new T.Matrix4().compose(new T.Vector3(...pose.position),new T.Quaternion().setFromEuler(new T.Euler(...pose.rotation)),new T.Vector3().setScalar(pose.scale)).elements;
 const water=new T.Vector4(tr[1],tr[5],tr[9],tr[13]-pose.waterY),seed=opt.seed*.031,age=opt.age;
 m.onBeforeCompile=sh=>{sh.uniforms.waterRow={value:water};sh.uniforms.age={value:age};sh.uniforms.seedOffset={value:seed};
 sh.vertexShader='attribute vec3 sourceMetres; varying vec3 sourceP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsourceP=sourceMetres;');
 const f=`varying vec3 sourceP;uniform vec4 waterRow;uniform float age;uniform float seedOffset;
 float th(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
 float tn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
 let code=`vec3 p=sourceP+vec3(seedOffset,0.,seedOffset*.37);float wetH=dot(waterRow,vec4(sourceP,1.));float wet=1.-smoothstep(-.08,.38,wetH);float salt=exp(-pow((wetH-.055)/.07,2.));float macro=tn(p*1.9);float streak=tn(p*vec3(26.,1.1,22.));float meso=tn(p*17.);float pixelWidth=max(length(dFdx(p)),length(dFdy(p)));float fade=1.-smoothstep(.015,.065,pixelWidth);float micro=mix(.5,tn(p*123.),fade);float chip=smoothstep(.59,.82,meso*.69+micro*.31);float oxide=smoothstep(.46,.75,macro*.40+streak*.38+meso*.22)*age;diffuseColor.rgb*=mix(.68,1.19,macro*.7+meso*.3);diffuseColor.rgb*=1.-wet*.24;float grime=smoothstep(.60,.83,streak)*age;diffuseColor.rgb*=1.-grime*.28;float microRelief=(meso-.5)*.0019+(micro-.5)*.0008-oxide*.0014;`;
 if(mode==='metal')code+=`float edgeFlake=smoothstep(.63,.83,meso*.61+macro*.30+micro*.09);float flow=smoothstep(.52,.81,streak)*(1.-smoothstep(.61,.94,p.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.19,.17),edgeFlake*.19);diffuseColor.rgb*=1.-flow*.20;vec3 oxideColor=mix(vec3(.034,.019,.011),vec3(.20,.093,.035),meso);diffuseColor.rgb=mix(diffuseColor.rgb,oxideColor,oxide*.53);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.050,.049),chip*.30);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.15,.13),salt*.15*(1.-wet));`;
 if(mode==='wood')code+=`float grain=tn(p*vec3(44.,3.3,8.0));float split=smoothstep(.60,.83,grain*.72+micro*.28);diffuseColor.rgb*=1.-split*.26;float lum=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum),.34);oxide=0.;`;
 if(mode==='glass')code+=`float vein=1.-smoothstep(.012,.035,abs(tn(p*29.)-.50));diffuseColor.rgb*=.77+macro*.28+meso*.13;diffuseColor.a*=.75+streak*.18+vein*.12;oxide=0.;`;
 sh.fragmentShader=f+'\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.79+.22*meso)+oxide*.24-wet*.16,.22,.98);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-oxide*.65;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 rx=cross(sy,normal),ry=cross(normal,sx);float det=dot(sx,rx);if(abs(det)>1e-11){vec3 grad=sign(det)*(dFdx(microRelief)*rx+dFdy(microRelief)*ry);normal=normalize(abs(det)*normal-grad*.90);}');};m.customProgramCacheKey=()=>mode+'-source-metre-v1';
}
function sourceAttributes(T,q,M,opt){
 q.updateMatrixWorld(true);let inv=q.matrixWorld.clone().invert(),weather=new Map([[M.body,'metal'],[M.upper,'metal'],[M.frame,'metal'],[M.roof,'metal'],[M.trim,'metal'],[M.wood,'wood'],[M.seat,'wood'],[M.glass,'glass']]);
 for(const [m,mode] of weather)attachWeather(T,m,mode,opt);
 q.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!weather.has(o.material))return;let a=o.geometry.attributes.position,uv=o.geometry.attributes.uv,arr=new Float32Array(a.count*3),m=inv.clone().multiply(o.matrixWorld),v=new T.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);arr.set(v.toArray(),i*3);}
 // original geometry is not shared by separately transformed meshes in this source module.
 o.geometry.setAttribute('sourceMetres',new T.BufferAttribute(arr,3));
 // Metric UV projection on actual planar structural members. Keep explicitly metric roof/dent panels,
 // tubes and rounded parts with their original axial mapping. No metre-long painted pixel stretching.
 if(uv&&!o.userData.closedPanel&&/BoxGeometry|ExtrudeGeometry/.test(o.geometry.type)){
  const n=o.geometry.attributes.normal,nm=new T.Matrix3().getNormalMatrix(m),nv=new T.Vector3();
  for(let i=0;i<a.count;i++){nv.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();let ax=Math.abs(nv.x),ay=Math.abs(nv.y),az=Math.abs(nv.z),j=i*3;const x=arr[j]/1.42,y=arr[j+1]/1.42,z=arr[j+2]/1.42;
    if(ax>=ay&&ax>=az)uv.setXY(i,z,y);else if(ay>=az)uv.setXY(i,x,z);else uv.setXY(i,x,y);
  }uv.needsUpdate=true;
 }
 });
}
export function refineTramSource(T,q,art,M,opt0={}){
 const opt={...DEFAULT,...opt0},r=rng(opt.seed+887),l=opt.length/2,step=opt.length/opt.windows,w=1.35,windowOpenings=[],roofMissing=[];
 const initial=q.children.slice(),originalPose={position:q.position.toArray(),quaternion:q.quaternion.toArray(),scale:q.scale.toArray()},sourceHash=[],keep=[];
 for(let i=0;i<initial.length;i++){let o=initial[i];if(!o.isMesh)continue;const g=o.geometry,role=(o.material===art.rail?'wheel':o.material===art.dark?'lens':o.material===art.brass&&g.type==='TorusGeometry'?'headlamp flange':i===0?'source underframe':g.type==='ExtrudeGeometry'?'roof donor':o.material===art.glass?'glass donor':o.material===art.paint?'hull donor':'frame donor');const sha=hashArrays([g.attributes.position,g.attributes.normal,g.index]);sourceHash.push({id:i,role,hash:sha,type:g.type,position:o.position.toArray()});if(['wheel','lens','headlamp flange','source underframe'].includes(role))keep.push({o,i,role,hash:sha});}
 // Execute exact R4 original prop dressing. Keep original real repair sheets and rooted foliage;
 // selectively remove pieces in the new door swept volume. Pivots/wheels/underframe remain donor data.
 const leafTime={value:0};const detail=dressTram(T,q,M,art,leafTime,()=>{},119+opt.seed-19);q.userData.std03LeafTime=leafTime;
 detail.leafMesh.material.color.setHex(0x4e5742);for(let k=0;k<detail.leafMesh.count;k++){const c=new T.Color();detail.leafMesh.getColorAt(k,c);c.lerp(new T.Color(0x5b6045),.49).multiplyScalar(.64);detail.leafMesh.setColorAt(k,c);}detail.leafMesh.instanceColor.needsUpdate=true;const sourceDetail=q.children.find(o=>o.name==='tram plates rivets and rooted leaf clusters');
 const isDoor=(side,z)=>{const j=side===1?opt.doorBay:opt.secondDoorBay,mid=-l+(j+.5)*step;return Math.abs(z-mid)<Math.min(step*.42,.70);};
 let visiblePlates=0,visibleRivets=0,visibleLeaves=0,plateKeep=[];
 if(sourceDetail){sourceDetail.scale.z=opt.length/8.6;const repairRng=rng(opt.seed+352);sourceDetail.traverse(o=>{if(o.name==='worn repair sheet'){const allowed=!isDoor(Math.sign(o.position.x),o.position.z*opt.length/8.6)&&repairRng()<Math.min(1,opt.repair/DEFAULT.repair);o.visible=allowed;plateKeep.push(allowed);if(allowed)visiblePlates++;}});
 // filter source instanced rivets/leaves whose centre intersects deliberately empty side opening.
 for(const o of sourceDetail.children){if(!o.isInstancedMesh)continue;let mat=new T.Matrix4(),col=new T.Color(),v=new T.Vector3(),out=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);v.setFromMatrixPosition(mat);if((/rivets/.test(o.name)&&!plateKeep[Math.floor(i/4)])||(isDoor(Math.sign(v.x),v.z*opt.length/8.6)&&Math.abs(v.x)>1.34&&v.y>.32))continue;o.setMatrixAt(out,mat);if(o.instanceColor){o.getColorAt(i,col);o.setColorAt(out,col);}out++;}o.count=out;if(/rivets/.test(o.name))visibleRivets=out;else if(/leaves/.test(o.name))visibleLeaves=out;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}
 // The inherited combined roots are left intact below the step; remove triangles that project into the door opening.
 for(const o of sourceDetail.children){if(!/rooted vine stems/.test(o.name)||!o.geometry.index)continue;let a=o.geometry.attributes.position,ids=o.geometry.index.array,next=[];for(let i=0;i<ids.length;i+=3){let hit=false;for(let k=0;k<3;k++){let j=ids[i+k];if(isDoor(Math.sign(a.getX(j)),a.getZ(j)*opt.length/8.6)&&Math.abs(a.getX(j))>1.34&&a.getY(j)>.32)hit=true;}if(!hit)next.push(ids[i],ids[i+1],ids[i+2]);}o.geometry.setIndex(next);}
 }
 const preserved=new Set(keep.map(x=>x.o));for(const o of initial)if(!preserved.has(o))q.remove(o);
 for(const {o,role,i} of keep){o.name='exact donor '+role+' '+i;o.material=role==='lens'?M.dark:role==='headlamp flange'?M.brass:M.frame;}
 const structure=subgroup(T,q,'STD03 load-bearing shell and underfloor'),skin=subgroup(T,q,'STD03 dented aged exterior panels'),frames=subgroup(T,q,'STD03 frame and actual doors'),glass=subgroup(T,q,'STD03 retained broken glazing'),roof=subgroup(T,q,'STD03 roof bows and fractured panels'),inside=subgroup(T,q,'STD03 bench seats, floor, passage and rails'),ends=subgroup(T,q,'STD03 front and rear shell'),hardware=subgroup(T,q,'STD03 fasteners and fittings');
 // Fitted wheel/axle details preserve exact original donor wheel contact and outer radius.
 for(const z of [-l*.55,l*.55]){
  cyl(T,structure,M.frame,'load-bearing axle across original wheel centres',[-.98,-.02,z],[.98,-.02,z],.094,.094,16);
  block(T,structure,M.frame,'bogie cross-member below floor',[0,.105,z],[1.70,.15,.31]);
  for(const side of [-1,1]){
   let x=side*1.048;torus(T,structure,M.frame,'weathered wheel outer rim',[x,-.02,z],.393,.022,[0,Math.PI/2,0],40);
   torus(T,structure,M.trim,'wheel hub ring',[x+side*.012,-.02,z],.19,.025,[0,Math.PI/2,0],28);
   cyl(T,structure,M.frame,'axle bearing housing',[side*.99,-.02,z],[side*1.14,-.02,z],.125,.112,16);
   for(let j=0;j<6;j++){let a=j*Math.PI/3;cyl(T,hardware,M.bolt,'bolted hub fastener',[side*1.066,-.02+.153*Math.cos(a),z+.153*Math.sin(a)],[side*1.089,-.02+.153*Math.cos(a),z+.153*Math.sin(a)],.025,.023,6);}
   const spring=[];for(let k=0;k<=35;k++){let t=k/35,a=t*Math.PI*2*4;spring.push([side*.76+.08*Math.cos(a),.04+.155*t,z+.08*Math.sin(a)]);}path(T,structure,M.frame,'visible coiled spring on axle seat',spring,.016,40);
  }
 }
 // Genuine open interior: replace old solid lower hull with supported side/end shell.
 for(const side of [-1,1]){block(T,structure,M.frame,'original-length lower longitudinal rail',[side*1.28,.36,0],[.10,.14,opt.length-.02]);block(T,structure,M.frame,'upper continuous belt beam',[side*1.31,2.03,0],[.12,.13,opt.length-.03]);
 for(let j=0;j<=opt.windows;j++){let z=-l+j*step;if(j===0||j===opt.windows)z+=j===0?.015:-.015;block(T,structure,M.frame,'side load post from sill to roof',[side*1.31,1.19,z],[.105,1.78,.095]);}
 for(let j=0;j<opt.windows;j++){
  const z=-l+(j+.5)*step,door=isDoor(side,z),wid=step-.125;
  if(!door){
    dentPanel(T,skin,M.body,'dented lower steel panel',side,z,.68,wid,.61,.051,r,.026*opt.damage+.011);
    dentPanel(T,skin,M.upper,'narrow faded crown fascia',side,z,1.925,wid,.22,.033,r,.006);
    // Structural belt closure: connects lower dented sheet to true window sill.
    // No artificial broad black gap between painted hull and frame.
    dentPanel(T,skin,M.frame,'closed belt panel under window sill',side,z,1.047,wid,.16,.042,r,.008);
    block(T,inside,M.wood,'interior window stool shelf',[side*1.275,1.043,z],[.095,.10,wid-.035]);
    const frameW=Math.min(wid-.15,1.40);
    frame(T,frames,M,side,z,1.48,frameW,.75,opt.seed+side*17+j*11);
    extrude(T,frames,M.frame,'slender centre glazing mullion',irregular(.063,.79,r,.02),.052,[side*1.385,1.48,z],[0,side*Math.PI/2,0],.005);
    for(const s of [-1,1]){const xx=side*1.431,zm=z+s*frameW*.25,hw=frameW*.245,hh=.348,radius=.048;
      const poly=[[zm-hw+radius,1.48-hh],[zm+hw-radius,1.48-hh],[zm+hw,1.48-hh+radius],[zm+hw,1.48+hh-radius],[zm+hw-radius,1.48+hh],[zm-hw+radius,1.48+hh],[zm-hw,1.48+hh-radius],[zm-hw,1.48-hh+radius],[zm-hw+radius,1.48-hh]];
      path(T,frames,M.trim,'rounded inset glazing bead',poly.map(([z0,y0])=>[xx,y0,z0]),.012,28);
      const kind=(j*3+s+side+opt.seed)%5;const present=kind!==0&&!(opt.damage>.55&&kind===2);if(present)shard(T,glass,M,side,zm,1.48,frameW*.43,.66,kind===4?2:kind%2,r);else windowOpenings.push({side,z:zm,y:1.48});
    }
    // inner weathered wood lower lining with real empty interior behind, separate material.
    extrude(T,inside,M.wood,'inner wall lining panel',irregular(wid-.04,.50,r),.039,[side*1.265,.69,z],[0,-side*Math.PI/2,0],.006);
    for(const yy of [.45,.92]){block(T,hardware,M.trim,'lower rubbing strip metal',[side*1.423,yy,z],[.035,.044,wid-.035]);for(let k=0;k<4;k++){let zz=z-wid*.36+k*wid*.24;cyl(T,hardware,M.bolt,'lower panel rivet',[side*1.421,yy+.005,zz],[side*1.444,yy+.005,zz],.013,.012,6);}}
    // localized vertical drip seam from panel attachment, actual relief.
    for(let k=0;k<2;k++)block(T,skin,M.frame,'repair seam flange',[side*1.428,.72,z+(k?1:-1)*wid*.40],[.028,.40,.027],[0,0,(r()-.5)*.018]);
  }else{
    const dw=Math.min(wid-.10,1.14);frame(T,frames,M,side,z,1.20,dw,1.56,opt.seed+j+51,true);
    // open doorway, sliding leaf displaced into adjoining protected pocket, actual guide tracks and step.
    block(T,frames,M.frame,'door threshold step rail',[side*1.31,.40,z],[.24,.09,dw+.13]);
    for(const yy of [.39,2.00])block(T,frames,M.frame,'door sliding guide track',[side*1.276,yy,z-step*.18],[.06,.045,dw+step*.38]);
    const direction=j===0?1:-1,zz=z+direction*(dw*.45+.17),leaf=subgroup(T,frames,'frozen damaged sliding leaf parked aside');
    const leafW=.32;
    dentPanel(T,leaf,M.body,'parked sliding door lower panel',side,zz,.76,leafW,.65,.055,r,.017);
    for(const s of [-1,1])block(T,leaf,M.frame,'door leaf vertical stiffener',[side*1.409,1.20,zz+s*leafW*.47],[.064,1.49,.045]);
    block(T,leaf,M.frame,'door leaf top',[side*1.407,1.97,zz],[.058,.075,leafW]);block(T,leaf,M.frame,'door leaf belt',[side*1.407,1.12,zz],[.058,.065,leafW]);
    path(T,leaf,M.brass,'worn sliding door grab handle',[[side*1.45,1.12,zz],[side*1.49,1.18,zz],[side*1.49,1.37,zz],[side*1.45,1.41,zz]],.017,10);
    for(const s of [-1,1])cyl(T,leaf,M.bolt,'door latch/hinge socket',[side*1.43,.68+s*.24,zz],[side*1.46,.68+s*.24,zz],.017,.016,6);
    block(T,skin,M.upper,'door upper fascia above opening',[side*1.372,2.01,z],[.047,.10,wid]);
  }
 }
 }
 // roof follows exact source quadratic section, now separated steel bows and irregular closed panels;
 // local holes remain open where panel rows were lost. Every bow attaches both side girders.
 const bays=opt.windows+3;
 for(let j=0;j<=bays;j++){const z=-l-.07+j*(opt.length+.14)/bays,pts=[];for(let k=0;k<=16;k++){let t=k/16;pts.push([-1.325+2.65*t,roofY(t,opt.roof)-.080,z]);}path(T,roof,M.frame,'structural curved roof bow',pts,.043,22);}
 for(let j=0;j<bays;j++)for(let k=0;k<6;k++){
  const z0=-l-.09+j*(opt.length+.18)/bays+.012,z1=-l-.09+(j+1)*(opt.length+.18)/bays-.012,t0=k/6+.003,t1=(k+1)/6-.003;
  const lost=(j<2&&k>3&&r()<opt.damage*.52)||(j===bays-2&&k===1&&opt.damage>.35)||(opt.damage>.6&&j===3&&k===4);
  if(lost){roofMissing.push({bay:j,strip:k});continue;}roofPatch(T,roof,((j*17+k*7+opt.seed)%19===0)?M.upper:M.roof,'dent-sagged closed roof skin panel',t0,t1,z0,z1,r,opt.roof,opt.damage);
 }
 for(let k=1;k<6;k++){let t=k/6;path(T,roof,M.frame,'longitudinal roof stiffener',[[ -1.35+2.70*t,roofY(t,opt.roof)-.072,-l],[ -1.35+2.70*t,roofY(t,opt.roof)-.073,0],[ -1.35+2.70*t,roofY(t,opt.roof)-.072,l]],.021,15);}
 // Roof gutters and brackets, real seams and curled end caps.
 for(const side of [-1,1]){path(T,hardware,M.trim,'aged gutter / corrugated edge',[[side*1.39,2.07,-l-.10],[side*1.40,2.065,-l*.45],[side*1.394,2.052,l*.45],[side*1.39,2.07,l+.10]],.035,28);for(let j=0;j<bays;j++){let z=-l+(j+.5)*opt.length/bays;cyl(T,hardware,M.bolt,'roof gutter lug',[side*1.36,2.001,z],[side*1.42,2.035,z],.018,.016,6);}}
 for(const end of [-1,1]){
  const zz=end*l,rot=[0,end===1?0:Math.PI,0];
  // authentic rounded lower front/back cladding with separate left/right patches and radiator details.
  for(const s of [-1,1])extrude(T,ends,M.body,'curved torn end panel',irregular(1.19,.65,r,.04),.065,[s*.65,.70,zz-end*.035],rot,.018);
  block(T,ends,M.frame,'end centre reinforcement',[0,.75,zz],[.12,.76,.12]);
  const capShape=new T.Shape();capShape.moveTo(-1.35,1.81);capShape.lineTo(1.35,1.81);for(let i=20;i>=0;i--){let t=i/20;capShape.lineTo(-1.35+2.70*t,roofY(t,opt.roof)-.027);}capShape.closePath();
  const ventY=opt.roof==='round'?2.20:2.105,ventH=opt.roof==='round'?.135:.10;
  const vent=new T.Path();vent.moveTo(-.40,ventY-ventH/2);vent.lineTo(-.40,ventY+ventH/2);vent.lineTo(.40,ventY+ventH/2);vent.lineTo(.40,ventY-ventH/2);vent.closePath();capShape.holes.push(vent);
  mesh(T,ends,new T.ExtrudeGeometry(capShape,{depth:.063,bevelEnabled:true,bevelSize:.009,bevelThickness:.008,bevelSegments:1,steps:1}),M.upper,'closed curved donor roof fascia with real vent aperture',[0,0,zz-end*.025],rot);
  for(let k=0;k<3;k++){let y=ventY-ventH*.3+k*ventH*.3;block(T,ends,M.frame,'recessed vent louvre slat',[0,y,zz+end*.012],[.79,.015,.05],[end*.18,0,0]);}
  for(let s of [-1,1])block(T,hardware,M.trim,'vent side seam strip',[s*.423,ventY,zz+end*.045],[.028,ventH+.04,.025]);
  // One physical faded original route plaque. Stencil generated by code, not a fetched image.
  const plaqueZ=zz+end*.049,plaqueY=1.925;
  extrude(T,ends,M.trim,'riveted route number plaque',irregular(.43,.103,r,.04),.021,[0,plaqueY,plaqueZ],rot,.004);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=70;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,256,70);ctx.fillStyle='#b8ac8e';ctx.textAlign='center';ctx.font='bold 56px serif';ctx.fillText(String((opt.seed%83)+7).padStart(2,'0'),128,54);ctx.globalCompositeOperation='destination-out';for(let k=0;k<170;k++){ctx.fillRect(r()*256,r()*70,1+r()*8,1+r()*3);}const st=new T.CanvasTexture(canvas);st.colorSpace=T.SRGBColorSpace;const stMat=new T.MeshStandardMaterial({map:st,transparent:true,alphaTest:.24,roughness:.95,side:T.DoubleSide,depthWrite:false});mesh(T,ends,new T.PlaneGeometry(.37,.083),stMat,'partly erased original route stencil',[0,plaqueY,plaqueZ+end*.034],rot).castShadow=false;
  for(let j=0;j<3;j++){const xx=-.82+j*.82,w0=.68,h0=.69,y=1.49;
   for(const s of [-1,1]){extrude(T,ends,M.frame,'front/back deep window jamb',irregular(.097,h0+.1,r,.01),.071,[xx+s*w0*.5,y,zz-end*.047],rot,.008);extrude(T,ends,M.frame,'end window top/sill',irregular(w0+.08,.083,r,.01),.071,[xx,y+s*h0*.5,zz-end*.045],rot,.007);}
   if((j+end+opt.seed)%4!==0){const pts=j===1?[[-w0*.5,-h0*.5],[w0*.5,-h0*.5],[w0*.5,h0*.2],[.05,-.05],[-w0*.5,h0*.47]]:[[-w0*.5,-h0*.5],[w0*.5,-h0*.5],[w0*.5,h0*.5],[-w0*.5,h0*.5]];mesh(T,glass,new T.ShapeGeometry(new T.Shape(pts.map(a=>new T.Vector2(...a)))),M.glass,'front/back retained dark pane',[xx,y,zz-end*.054],rot).userData.openGlass=true;}
  }
  // roof cap is not a solid primitive: curved stepped brow with layered attachment.
  const pts=[];for(let i=0;i<=18;i++){let t=i/18;pts.push([-1.35+2.70*t,roofY(t,opt.roof)-.025,zz+end*.035]);}path(T,ends,M.upper,'end curved roof brow',pts,.048,26);
  for(const s of [-1,1])for(const y of [.42,.92])for(let k=0;k<3;k++)cyl(T,hardware,M.bolt,'end cladding rivets',[s*(.23+k*.31),y,zz+end*.054],[s*(.23+k*.31),y,zz+end*.079],.014,.014,6);
  // retained exact donor headlamp shell is surrounded by raised bracket, faded trim and glass lens.
  for(const s of [-1,1]){torus(T,ends,M.frame,'headlight aged seal',[s*.86,.68,zz+end*.106],.187,.023,rot,28);cyl(T,hardware,M.frame,'headlight lower brace',[s*.86,.48,zz-end*.035],[s*.86,.58,zz+end*.11],.032,.027,8);}
  // end handhold, coupler socket, weathered number plate (original invented numbering only).
  path(T,hardware,M.brass,'end grab handle',[[.49,1.03,zz+end*.065],[.49,1.20,zz+end*.16],[.49,1.37,zz+end*.16],[.49,1.53,zz+end*.065]],.022,14);
  block(T,ends,M.frame,'end coupler mounting foot',[0,.23,zz],[.52,.17,.21]);cyl(T,ends,M.frame,'solid mechanical tow socket',[0,.26,zz],[0,.26,zz+end*.31],.085,.063,12);
 }
 // Wooden floor slats over retained source underframe, clear central aisle.
 for(let i=0;i<Math.ceil(opt.length/.31);i++){let z=-l+.16+i*.31;if(z>l-.05)break;extrude(T,inside,M.wood,'worn floor plank closed bevel',irregular(2.39,.292,r,.014),.031,[0,.367,z],[-Math.PI/2,0,0],.004);}
 for(const side of [-1,1]){
  for(let j=0;j<opt.windows;j++){let z=-l+(j+.5)*step;if(isDoor(side,z))continue;
   const L=Math.min(step*.58,.84),baseX=side*.87;
   // actual curved wooden seat slab profile and back, broken fabric on top.
   const seatProf=[[-.37,-.055],[.25,-.055],[.33,-.025],[.33,.041],[.22,.077],[-.22,.070],[-.36,.035]];
   extrude(T,inside,M.seat,'curved worn timber bench seat',seatProf,L,[baseX,.86,z-L/2],[0,0,0],.012);
   const backProf=[[-.058,-.27],[.055,-.27],[.077,.17],[.046,.28],[-.048,.28],[-.072,.12]];
   extrude(T,inside,M.seat,'raked cracked seat back',backProf,L,[side*1.115,1.16,z-L/2],[0,0,side*.10],.010);
   for(let k=0;k<3;k++){const yy=.98+k*.17;const q=[[-.026,-.071],[.024,-.071],[.033,.049],[.018,.075],[-.020,.066]];extrude(T,inside,M.wood,'individual chamfered backrest strip',q,L-.045,[side*1.02,yy,z-L/2+.022],[0,0,side*.10],.007);}
   for(const s of [-1,1])path(T,inside,M.frame,'cast curved armrest',[[side*.59,.86,z+s*L*.41],[side*.60,1.03,z+s*L*.41],[side*.76,1.09,z+s*L*.41],[side*1.03,1.04,z+s*L*.41]],.029,12);
   for(const s of [-1,1]){const zz=z+s*L*.37;path(T,inside,M.frame,'seat cast metal leg and brace',[[side*.53,.40,zz],[side*.60,.61,zz],[side*.69,.80,zz],[side*1.10,.82,zz]],.028,12);cyl(T,inside,M.frame,'seat back fixing strut',[side*1.19,.47,zz],[side*1.08,1.11,zz],.025,.024,8);}
   // upholstery remnant only in sheltered seat recess, irregular top patch.
   if(r()<.68){const s=new T.Shape(irregular(.41,L*.76,r,.10).map(a=>new T.Vector2(...a)));mesh(T,inside,new T.ShapeGeometry(s),M.leather,'ragged surviving seat fabric',[baseX,.944,z],[-Math.PI/2,0,0]);}
   for(let s of [-1,1])cyl(T,inside,M.brass,'small bench fixing screw',[baseX+s*.22,.93,z-L*.32],[baseX+s*.22,.95,z-L*.32],.012,.010,6);
  }
  path(T,inside,M.trim,'long interior overhead grab rail',[[side*.73,1.87,-l+.28],[side*.74,1.93,-l*.36],[side*.74,1.93,l*.36],[side*.73,1.87,l-.28]],.031,24);
  for(let j=0;j<opt.windows;j++){const z=-l+(j+.5)*step;if(isDoor(side,z))continue;path(T,inside,M.frame,'overhead rail support bracket',[[side*1.22,2.0,z],[side*.93,1.96,z],[side*.74,1.93,z]],.018,9);}
 }
 // Interior partition at ends, actual open corridor, instrument shelf, driver stool and rails.
 for(const e of [-1,1]){const z=e*(l-.52);
  for(const s of [-1,1]){extrude(T,inside,M.wood,'driver compartment half partition',irregular(.83,.52,r),.07,[s*.88,.85,z],[0,e===1?0:Math.PI,0],.008);cyl(T,inside,M.frame,'driver grab pole',[s*.50,.40,z],[s*.50,2.01,z],.025,.026,10);}
  block(T,inside,M.wood,'weathered driver equipment shelf',[0,.98,e*(l-.22)],[.78,.10,.23]);for(let j=0;j<3;j++)cyl(T,inside,M.brass,'driver old instrument bezel',[-.22+j*.18,1.045,e*(l-.24)],[-.22+j*.18,1.09,e*(l-.24)],.058,.059,14);
 }
 // Tapered leaf stems and authentic source leaf clusters retained; trimming performed above.
 sourceAttributes(T,q,M,opt);
 const retained=keep.map(({o,i,role,hash})=>({id:i,role,sourceHash:hash,derivedHash:hashArrays([o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index]),position:o.position.toArray()}));
 // donor R4 pivot and transform must be unchanged for integration
 if(JSON.stringify(originalPose)!==JSON.stringify({position:q.position.toArray(),quaternion:q.quaternion.toArray(),scale:q.scale.toArray()}))throw Error('source transform changed');
 const contact=[-l*.55,l*.55].flatMap(z=>[-1,1].map(side=>[side*.95,-.45,z]));q.userData.std03={variant:opt.variant,sourceRef:SOURCE_R4,options:opt,sourceHash,retained,contactAnchors:contact,scenePose:opt.contextPose||R4_POSE,motion:{driver:null,reason:'abandoned flooded tram static; damaged sliding leaves parked and mechanically jammed'},windowOpenings,roofMissing,doorOpenings:[{side:1,z:-l+(opt.doorBay+.5)*step},{side:-1,z:-l+(opt.secondDoorBay+.5)*step}],sourceDetail:{originalPlates:detail.plates,originalRivets:detail.rivets,originalLeaves:detail.leaves,visiblePlates,visibleRivets,visibleLeaves,repairDensity:opt.repair},localCollider:{min:[-1.56,-.45,-l-.37],max:[1.56,roofY(.5,opt.roof)+.04,l+.37],scope:'conservative exterior occupancy, real parent integration requires narrowphase against doorway and scene'}};
 return q;
}
export function createTramAsset(T,parent,kit,M,opt0={}){
 const opt={...DEFAULT,...opt0},art=donorPalette(T),q=kit.railcar(parent,art,{x:0,z:0,seed:opt.seed,length:opt.length,windows:opt.windows,roof:opt.roof});q.position.set(0,0,0);q.rotation.set(0,0,0);q.scale.setScalar(1);q.name='Original source-derived A02 tram '+opt.variant;return refineTramSource(T,q,art,M,opt);
}
