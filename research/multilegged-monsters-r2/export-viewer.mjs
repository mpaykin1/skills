import * as T from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {sourceGLB} from './asset.mjs';
import {profiles,footPath,solveIK,variants,mobProfile,attackBody,attackFoot} from './gait.mjs';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
(async()=>{
const V=(x,y,z)=>new T.Vector3(x,y,z),arr=v=>v.toArray(),smo=(a,b,x)=>T.MathUtils.smoothstep(x,a,b), qvec=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const cv=document.querySelector('canvas'), renderer=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.42;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.background=new T.Color(0x11191b);scene.fog=new T.FogExp2(0x11191b,.095);
const cam=new T.PerspectiveCamera(38,1,.025,30);let yaw=.82,pitch=.32,zoom=2.45;
const hemi=new T.HemisphereLight(0xb9d6df,0x544538,2.1);scene.add(hemi);
const key=new T.DirectionalLight(0xf5ddbd,3.1);key.position.set(1.7,3.5,2.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-1.5;key.shadow.camera.right=1.5;key.shadow.camera.top=1.5;key.shadow.camera.bottom=-1.5;key.shadow.normalBias=.009;scene.add(key);
const rim=new T.DirectionalLight(0x79bcd5,2.5);rim.position.set(-1.5,1.8,-2.4);scene.add(rim);
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(atob(sourceGLB),c=>c.charCodeAt(0)).buffer,'');
let source;gltf.scene.traverse(o=>{if(o.isMesh)source=o});if(!source)throw Error('source mesh missing');
const src=source.geometry;const mat=source.material.clone();mat.roughness=.76;mat.metalness=.08;mat.side=T.DoubleSide;mat.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
const P=src.attributes.position,N=src.attributes.normal,U=src.attributes.uv,I=src.index;
const sourceVertices=P.count,sourceTriangles=I.count/3;
const nrm=idx=>V(N.getX(idx),N.getY(idx),N.getZ(idx)),pos=idx=>V(P.getX(idx),P.getY(idx),P.getZ(idx));
// Preserve exact original vertices and original UVs away from clips. Only boundary triangles are interpolated.
function region(name,planes,transform){
 const outP=[],outN=[],outU=[],ix=[],map=new Map();
 function vert(i){return {p:pos(i),n:nrm(i),u:new T.Vector2(U.getX(i),U.getY(i)),key:String(i)}}
 function lerp(a,b,t){return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),u:a.u.clone().lerp(b.u,t),key:null}}
 function store(a){if(a.key&&map.has(a.key))return map.get(a.key);let k=outP.length/3;let [p,n]=transform(a.p,a.n);outP.push(...arr(p));outN.push(...arr(n.normalize()));outU.push(a.u.x,a.u.y);if(a.key)map.set(a.key,k);return k}
 for(let k=0;k<I.count;k+=3){
 let poly=[vert(I.getX(k)),vert(I.getX(k+1)),vert(I.getX(k+2))];
 for(const plane of planes){if(!poly.length)break;const res=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],da=plane(a.p),db=plane(b.p);if(da>=0)res.push(a);if((da>=0)!=(db>=0))res.push(lerp(a,b,da/(da-db)))}poly=res}
 if(poly.length>=3){let a=store(poly[0]);for(let j=1;j<poly.length-1;j++)ix.push(a,store(poly[j]),store(poly[j+1]))}
 }
 const g=new T.BufferGeometry();g.name=name;g.setAttribute('position',new T.Float32BufferAttribute(outP,3));g.setAttribute('normal',new T.Float32BufferAttribute(outN,3));g.setAttribute('uv',new T.Float32BufferAttribute(outU,2));g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const legMap=(p,n)=>[V(-p.z,p.y,p.x),V(-n.z,n.y,n.x)];
const legRegions=[-1,1].map(side=>region('source leg '+side,[p=>.495-p.y,p=>.161-Math.abs(p.z),p=>side*p.z-.007],legMap));
const headG=region('source head and neck',[p=>p.y-.815,p=>.139-Math.abs(p.z)],(p,n)=>[V(-p.z,p.y-.815,p.x),V(-n.z,n.y,n.x)]);
const shellG=region('source horizontal carapace',[p=>p.y-.475,p=>.835-p.y,p=>.128-Math.abs(p.z)],(p,n)=>[V(p.z,p.x-.001,p.y-.655),V(n.z,n.x,n.y)]);
// Original source shoulder plates, with real source sculpted spines, become hip armor.
const plateGs=[-1,1].map(s=>region('source shoulder '+s,[p=>p.y-.73,p=>.88-p.y,p=>s*p.z-.103,p=>.209-s*p.z],(p,n)=>[V(-p.z+s*.15,p.y-.78,p.x),V(-n.z,n.y,n.x)]));
const report={sourceVertices,sourceTriangles,regions:[...legRegions,headG,shellG,...plateGs].map(g=>({name:g.name,vertices:g.attributes.position.count,tris:g.index.count/3}))};
function mesh(g,m=mat){let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:0x333b38,roughness:.93}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
// Ground is a true world-relative ruler: scroll it under the camera at the exact root velocity.
const tile=new T.GridHelper(80,160,0x526762,0x45544e);tile.position.y=.0007;scene.add(tile);
// Source texture patch from original rib/chest island; real carved geometry, not smooth balls.
const dark=new T.MeshStandardMaterial({map:mat.map,color:0xc4bfae,vertexColors:true,roughness:.82,metalness:.07,side:T.DoubleSide});
function chitinVolume(seed,elongated=false){
 let g=new T.SphereGeometry(1,40,28),p=g.attributes.position,uv=g.attributes.uv,cols=[];
 for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),angle=Math.atan2(y,x),th=Math.atan2(z,Math.hypot(x,y));
   let bands=Math.pow(Math.max(0,Math.cos((z*6.8+(x*x-y*y)*.20+seed*.17)*Math.PI)),3);
   let striae=.026*Math.sin(28*angle+5*z+seed)*Math.cos(15*z);
   let ridges=.12*bands+.06*Math.cos(6*angle+z*2+seed)+striae+.025*Math.sin(44*z+13*angle);
   let taper=elongated?(.93+.10*Math.cos(2.8*z)):1;
   p.setXYZ(i,x*(1+ridges)*taper,y*(1+ridges)*taper,z*(1+.022*Math.sin(9*angle)*Math.cos(th)));
   // Original atlas UV crop: central dark chest / ribs; mirrored wrap avoids seam.
   let u=uv.getX(i),v=uv.getY(i);uv.setXY(i,.448+.102*(1-Math.abs(2*u-1)),.36+.105*(1-Math.abs(2*v-1)));
   let c=.76+.18*bands+.06*Math.sin(9*angle+z*30+seed);cols.push(c,c*.975,c*.92);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;
}
const seam=chitinVolume(2),coreGeometry=chitinVolume(5,true);
const root=new T.Group();scene.add(root);
const models={};
function buildCreature(count,key='base'){
 const pr=mobProfile(count,key),v=pr.v,group=new T.Group(),body=new T.Group();group.add(body);
 group.name='Chitin_'+count+'_'+key;body.name='thorax';
 let long=(count===4?1.67:2.32)*v.len;
 // Central, elongated horizontal source carapace; continuous inner connective volume hides cut boundaries.
 let bodyCore=mesh(coreGeometry,dark);bodyCore.scale.set(.159*v.w,.105*(key==='tank'?1.16:1),(count===4?.36:.475)*v.len);body.add(bodyCore);
 // Segment exoskeleton: articulated rib plates create a continuous tapered silhouette,
 // preserving original torso and source shoulder horns as overlaid armor.
 for(let n=0;n<(count===4?6:8);n++){
   let z0=(n/((count===4?6:8)-1)-.5)*(count===4?.60:.79)*v.len;
   let shellRib=mesh(seam,dark),taper=1-.28*Math.pow(Math.abs(z0)/(count===4?.34:.43),1.75);
   shellRib.scale.set(.16*taper*v.w,.099*taper,.088*v.len);shellRib.position.set(.004*Math.sin(n*1.7),-.01,z0);shellRib.rotation.z=.07*Math.sin(n*2.1);body.add(shellRib);
 }
 const shell=mesh(shellG);shell.scale.set(1.22*v.w,1.16,long);shell.position.y=.012;body.add(shell);
 // Rear chitin abdominal shield derived from actual torso geometry, narrower than front carapace.
 let abdomen=mesh(shellG);abdomen.scale.set(.98*v.w,1.17,(count===4?.94:1.15)*v.len);abdomen.rotation.y=Math.PI;abdomen.position.set(0,-.01,(count===4?-.24:-.33)*v.len);body.add(abdomen);
 const neck=new T.Group();neck.name="head";neck.position.set(0,.025+(v.head-1)*.055,(count===4?.315:.42)*v.len+(v.head-1)*.11);body.add(neck);
 let neckCore=mesh(seam,dark);neckCore.scale.set(.060*(.8+.2*v.head),.082*(.8+.2*v.head),.064*(.8+.2*v.head));neckCore.position.y=.027;neck.add(neckCore);
 const head=mesh(headG);head.position.set(0,.015,.012);head.scale.set(1.14*v.head,1.10*v.head,1.10*v.head);neck.add(head);
 let legs=[];
 for(let row=0;row<pr.rows.length;row++)for(let s=0;s<2;s++){
 const side=s?1:-1,sourceIdx=s?0:1,scale=pr.scales[row];
 const sideAtSource=sourceIdx===0?1:-1;
 const g=legRegions[sourceIdx].clone();const pa=g.attributes.position;
 const rest=[V(side*.077,.482,.025),V(side*.067,.29,.019),V(side*.066,.065,-.039)];
 for(let i=0;i<pa.count;i++)pa.setXYZ(i,pa.getX(i)*scale,pa.getY(i)*scale,pa.getZ(i)*scale);pa.needsUpdate=true;g.computeBoundingSphere();
 rest.forEach(v=>v.multiplyScalar(scale));
 const ids=[],weights=[];
 for(let i=0;i<pa.count;i++){let y=pa.getY(i)/scale;const k=smo(.255,.325,y),a=smo(.045,.10,y);
 let ww=[k,(1-k)*a,(1-k)*(1-a)];ids.push(0,1,2,0);weights.push(...ww,0)}
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const sk=new T.SkinnedMesh(g,mat);sk.castShadow=sk.receiveShadow=true;sk.frustumCulled=false;group.add(sk);
 const bones=rest.map((r,i)=>{let b=new T.Bone();b.name='leg-'+row+'-'+side+'-'+['hip','knee','ankle'][i];b.position.copy(r);sk.add(b);return b});
 sk.updateMatrixWorld(true);sk.bind(new T.Skeleton(bones));
 const L1=rest[0].distanceTo(rest[1]),L2=rest[1].distanceTo(rest[2]);
 const plate=mesh(plateGs[sourceIdx]);plate.scale.set(1.10*v.plate,1.05*v.plate,1.15*v.plate);plate.rotation.z=side*.36;body.add(plate);
 plate.position.set(side*(pr.widths[row]-.01),0.022,pr.rows[row]);
 const socket=mesh(seam,dark);socket.scale.set(.079*v.plate,.074*v.plate,.089*v.len);body.add(socket);socket.position.set(side*pr.widths[row],-.013,pr.rows[row]);
 legs.push({row,s,side,scale,rest,bones,L1,L2,pr,sk});
 }
 if(key==='spined'){
 for(let row=0;row<pr.rows.length;row++)for(let s=0;s<2;s++){let side=s?1:-1,plate=mesh(plateGs[s?0:1]);plate.scale.set(.87,.97,1.26);plate.rotation.set(.22,side*.30,side*.45);plate.position.set(side*.078,.112,pr.rows[row]-.04);body.add(plate)}
 }
 // Static body meshes grouped by material: bake local matrices and share one draw per material.
 for(const material of [mat,dark]){
   const nodes=body.children.filter(o=>o.isMesh&&o.material===material),geometries=nodes.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)});
   if(geometries.length>1){const merged=mergeGeometries(geometries,false);if(!merged)throw Error('body merge failed');for(const o of nodes)body.remove(o);for(const g of geometries)g.dispose();let o=mesh(merged,material);o.name=material===mat?'texture carapace':'ribbed connective hull';body.add(o)}
 }
 root.add(group);return {count,key,group,body,neck,head,legs,pr};
}
const sharedGeos=new Set([src,...legRegions,headG,shellG,...plateGs,seam,coreGeometry]);
function getModel(c,k){
 const id=c+'-'+k;if(!models[id]){
   for(const [old,m] of Object.entries(models)){if(Object.keys(models).length<2)break;
    root.remove(m.group);m.group.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.isMesh&&!sharedGeos.has(o.geometry))o.geometry.dispose()});delete models[old];
   }
   models[id]=buildCreature(c,k);
 }
 return models[id]
}
getModel(4,'base');
const original=mesh(src,mat);original.rotation.y=-Math.PI/2; // source +X forward maps -Z; camera can orbit.
root.add(original);
let count=4,variant='base',action='walk',paused=false,time=0,last=0,frame=0,lastStats=[],viewTarget=V(0,.30,0);
function pose(t){
 for(const m of Object.values(models))m.group.visible=m.count===count&&m.key===variant;
 original.visible=count===2;
 if(count===2){tile.position.z=0;return []}
 const m=getModel(count,variant),pr=m.pr,v=pr.v;m.group.visible=true;
 const idle=action==='idle',fast=action==='run',attacking=action==='attack';
 const duration=attacking?1.24:(fast?.62:1.22)/v.speed,cycle=idle?0:t/duration,duty=fast?.55:pr.walkDuty,stride=idle||attacking?0:(fast?.32:.22)*v.speed,lift=fast?.10:.075;
 const ab=attacking?attackBody(cycle,v):null;
 const height=ab?ab.y:v.height+(idle?.006:.013)*Math.sin(t*2*Math.PI/duration*2);
 m.body.position.set(0,height,ab?ab.z:0);m.body.rotation.set(ab?ab.pitch:0,0,ab?ab.weight:idle?0:.022*Math.sin(cycle*Math.PI*2));m.neck.rotation.x=ab?ab.headPitch:.10+.045*Math.sin(cycle*Math.PI*2+.4);
 const stat=[];
 for(const l of m.legs){
 const {row,s,side,scale,rest,bones,L1,L2}=l;
 let phase=count===4&&fast?((row+s)%2)*.5:pr.phases[row][s];
 let path=idle?{z:0,y:0,stance:true}:attacking?attackFoot(cycle,row,s,count):footPath(cycle,phase,duty,stride,lift);
 let hip=V(side*pr.widths[row],-.013,pr.rows[row]).applyEuler(m.body.rotation).add(m.body.position);
 let ankle=V(side*(pr.feet[row]+(path.x||0)),.065*scale+path.y,pr.rows[row]+path.z+(row===0?.045:row===pr.rows.length-1?-.035:0));
 // Outward and longitudinally divergent knees, never a shared vertical axis.
 let pole=[side, .26, row===0?.38:row===pr.rows.length-1?-.40:0];
 let knee=new T.Vector3(...solveIK(arr(hip),arr(ankle),L1,L2,pole));
 for(const [i,a,b] of [[0,hip,knee],[1,knee,ankle]]){bones[i].position.copy(a);bones[i].quaternion.copy(qvec(rest[i+1].clone().sub(rest[i]),b.clone().sub(a)))}
 bones[2].position.copy(ankle);bones[2].quaternion.setFromAxisAngle(V(0,1,0),side*.18+(row===0?side*.12:0));
 stat.push({row,side,hip:arr(hip),knee:arr(knee),ankle:arr(ankle),stance:path.stance,l1:L1,l2:L2,rootZ:cycle*stride});
 }
 tile.position.z=-(cycle*stride%0.5);return stat;
}
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(paused)render()}
function render(){const d=zoom*(innerHeight>innerWidth?1.35:1);viewTarget.set(0,count===2?.5:.28,0);cam.position.set(Math.sin(yaw)*Math.cos(pitch)*d,Math.sin(pitch)*d+viewTarget.y,Math.cos(yaw)*Math.cos(pitch)*d);cam.lookAt(viewTarget);lastStats=pose(time);renderer.render(scene,cam);frame++;window.__frames=frame}
function tick(ms){if(last&&!paused)time+=Math.min(.1,(ms-last)/1000);last=ms;if(!paused)render();requestAnimationFrame(tick)}
function setState(c,a,k=variant){count=c;action=a;variant=k;time=0;document.querySelectorAll('[data-count]').forEach(el=>el.classList.toggle('active',+el.dataset.count===c));document.querySelectorAll('[data-action]').forEach(el=>el.classList.toggle('active',el.dataset.action===a));document.querySelectorAll('[data-variant]').forEach(el=>el.classList.toggle('active',el.dataset.variant===k));if(paused)render()}
document.querySelectorAll('[data-variant]').forEach(x=>x.onclick=()=>setState(count===2?4:count,action,x.dataset.variant));document.querySelectorAll('[data-count]').forEach(x=>x.onclick=()=>setState(+x.dataset.count,action));document.querySelectorAll('[data-action]').forEach(x=>x.onclick=()=>setState(count,x.dataset.action));
document.querySelector('#pause').onclick=()=>{paused=!paused;document.querySelector('#pause').textContent=paused?'▶':'Ⅱ'};
document.querySelector('#reset').onclick=()=>{yaw=.82;pitch=.32;zoom=2.45;if(paused)render()};
let drag=null,active=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY]});
cv.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;const prev=active.get(e.pointerId);if(active.size===2){let other=[...active].find(([k])=>k!==e.pointerId)[1];let old=Math.hypot(prev[0]-other[0],prev[1]-other[1]),now=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(now>0)zoom=T.MathUtils.clamp(zoom*old/now,.55,3.7)}else {yaw-=(e.clientX-prev[0])*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-prev[1])*.008,-.08,1.2)}active.set(e.pointerId,[e.clientX,e.clientY]);if(paused)render()});
for(let ev of ['pointerup','pointercancel'])cv.addEventListener(ev,e=>active.delete(e.pointerId));cv.addEventListener('wheel',e=>{zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.55,3.7);e.preventDefault();if(paused)render()},{passive:false});
window.addEventListener('resize',resize);resize();
window.__multi={set(c,a,t=0,y=.82,p=.32,z=2.45,k='base'){setState(c,a,k);paused=true;time=t;yaw=y;pitch=p;zoom=z;render();return lastStats},report,get stats(){return lastStats},get camera(){return {yaw,pitch,zoom}},get gl(){return renderer.getContext().getError()},get counts(){return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,models:Object.keys(models).length}},auditFeet(){if(count===2)return [];let m=getModel(count,variant);m.group.updateMatrixWorld(true);return m.legs.map((l,i)=>{let min=Infinity,max=-Infinity,footMin=Infinity;let p=l.sk.geometry.attributes.position;for(let j=0;j<p.count;j++){let v=V(p.getX(j),p.getY(j),p.getZ(j));l.sk.applyBoneTransform(j,v);min=Math.min(min,v.y);max=Math.max(max,v.y);if(p.getY(j)/l.scale<.04)footMin=Math.min(footMin,v.y)}return {min,max,footMin,stance:lastStats[i].stance,ankle:lastStats[i].ankle}})}};
window.__exportCreature=async(c,k)=>{
 setState(c,'idle',k);paused=true;const m=getModel(c,k),nodes=[m.body,m.neck,...m.legs.flatMap(l=>l.bones)];m.group.name='Chitin_'+c+'_'+k;m.body.name='thorax';m.neck.name='head';
 m.group.userData={source:'ChitinMonster-v1',legCount:c,variant:k,gait:'in-place, apply ground speed externally',walkSpeed:.22*m.pr.v.speed*m.pr.v.speed/1.22,runSpeed:.32*m.pr.v.speed*m.pr.v.speed/.62,attackContactWindow:[.46*1.24,.56*1.24],attack:'planted foreclaw strike'};
 const clips=[];
 for(const act of ['idle','walk','run','attack']){
  action=act;let dur=act==='attack'?1.24:(act==='run'?.62:1.22)/m.pr.v.speed,TIMES=[],data=nodes.map(()=>({p:[],q:[]}));for(let f=0;f<=60;f++){const t=f/60*dur;TIMES.push(t);pose(t);for(let i=0;i<nodes.length;i++){data[i].p.push(...nodes[i].position.toArray());data[i].q.push(...nodes[i].quaternion.toArray())}}
  const tracks=[];for(let i=0;i<nodes.length;i++){tracks.push(new T.VectorKeyframeTrack(nodes[i].uuid+'.position',TIMES,data[i].p),new T.QuaternionKeyframeTrack(nodes[i].uuid+'.quaternion',TIMES,data[i].q))}clips.push(new T.AnimationClip(act,dur,tracks));
 }
 action='idle';pose(0);m.group.updateMatrixWorld(true);
 const data=await new GLTFExporter().parseAsync(m.group,{binary:true,animations:clips,trs:true,onlyVisible:false,maxTextureSize:1024});
 const blob=new Blob([data],{type:'model/gltf-binary'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Chitin'+c+'-'+k+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return data.byteLength
};
window.__validateExport=async(c,k,base64)=>{
 setState(c,'idle',k);paused=true;
 let file=Uint8Array.from(atob(base64),v=>v.charCodeAt(0)),g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer,'');
 let imported=g.scene,mixer=new T.AnimationMixer(imported),nodes=[],skin=[];imported.traverse(o=>{if(o.isBone)nodes.push(o);if(o.isSkinnedMesh)skin.push(o)});
 let out={count:c,variant:k,skins:skin.length,joints:nodes.length,clips:g.animations.map(z=>({name:z.name,duration:z.duration,tracks:z.tracks.length})),samples:[]};
 let m=getModel(c,k);
 for(const clip of g.animations){const a=mixer.clipAction(clip);a.reset();a.play();action=clip.name;
  for(const fraction of [0,.25,.5,.75,.999]){
   const t=clip.duration*fraction;mixer.setTime(t);imported.updateMatrixWorld(true);pose(t);m.group.updateMatrixWorld(true);let maxP=0,maxAngle=0;
   for(const l of m.legs)for(const bone of l.bones){let b=imported.getObjectByName(bone.name);if(!b)throw Error('missing '+bone.name);maxP=Math.max(maxP,b.getWorldPosition(new T.Vector3()).distanceTo(bone.getWorldPosition(new T.Vector3())));maxAngle=Math.max(maxAngle,b.quaternion.angleTo(bone.quaternion))}
   out.samples.push({name:clip.name,t,maxP,maxAngle});
  }a.stop()
 }
 imported.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();if(o.material?.map)o.material.map.dispose();o.material?.dispose()}})
 return out;
};
window.__multiReady=true;document.getElementById('controls').style.display='flex';requestAnimationFrame(tick);
})().catch(e=>{window.__multiFailure=String(e);throw e});
