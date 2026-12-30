import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {sourceGLB} from './asset.mjs';
import {profiles,restRaw,footPath,solveIK,variants,mobProfile,attackBody,attackFoot} from './gait.mjs';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
(async()=>{
const V=(x,y,z)=>new T.Vector3(x,y,z),arr=v=>v.toArray(),smo=(a,b,x)=>T.MathUtils.smoothstep(x,a,b), qvec=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const cv=document.querySelector('canvas'), renderer=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.66;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.background=new T.Color(0x11191b);scene.fog=new T.FogExp2(0x11191b,.095);
const cam=new T.PerspectiveCamera(38,1,.025,30);let yaw=.67,pitch=.38,zoom=3.15;
const hemi=new T.HemisphereLight(0xb9d6df,0x544538,2.1);scene.add(hemi);
const key=new T.DirectionalLight(0xf5ddbd,3.1);key.position.set(1.7,3.5,2.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-1.5;key.shadow.camera.right=1.5;key.shadow.camera.top=1.5;key.shadow.camera.bottom=-1.5;key.shadow.normalBias=.009;scene.add(key);
const rim=new T.DirectionalLight(0x79bcd5,2.5);rim.position.set(-1.5,1.8,-2.4);scene.add(rim);
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(atob(sourceGLB),c=>c.charCodeAt(0)).buffer,'');
let source;gltf.scene.traverse(o=>{if(o.isMesh)source=o});if(!source)throw Error('source mesh missing');
const src=source.geometry;const mat=source.material.clone();mat.side=T.DoubleSide;for(const m of [mat.map,mat.normalMap,mat.metalnessMap,mat.roughnessMap])if(m)m.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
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
const idMap=(p,n)=>[p.clone(),n.clone()];
const legRegions=[-1,1].map(side=>region('Titan source boot-leg '+side,[p=>.224-p.y,p=>.245-Math.abs(p.x)-.18*Math.max(0,p.y-.105),p=>side*p.x-.043],idMap));
const headG=region('Titan original central mask',[p=>p.y-.69,p=>.813-p.y,p=>.093-Math.abs(p.x)],(p,n)=>[V(p.x+.009,p.y-.69,p.z-.025),n.clone()]);
// Rotate original chest +Z up and headward +Y rearward, retaining handedness (rotation about source X).
const horizontal=(center)=>(p,n)=>[V(p.x,p.z-.028,-(p.y-center)),V(n.x,n.z,-n.y)];
const shellG=region('Titan exact chest carapace',[p=>p.y-.435,p=>.69-p.y,p=>.148-Math.abs(p.x)],horizontal(.56));
const abdomenG=region('Titan waist and skirt armor',[p=>p.y-.245,p=>.445-p.y,p=>.16-Math.abs(p.x)],horizontal(.344));
const plateGs=[-1,1].map(side=>region('Titan real shoulder shell '+side,[p=>p.y-.55,p=>.735-p.y,p=>side*p.x-.17,p=>.29-side*p.x],(p,n)=>[V(p.x-side*.23,p.y-.63,p.z-.02),n.clone()]));
const exhaustG=region('Titan original exhaust tower',[p=>p.y-.749,p=>p.x-.12,p=>.29-p.x],(p,n)=>[V(p.x-.20,p.y-.749,p.z),n.clone()]);
const report={sourceVertices,sourceTriangles,regions:[...legRegions,headG,shellG,abdomenG,...plateGs,exhaustG].map(g=>({name:g.name,vertices:g.attributes.position.count,tris:g.index.count/3,bounds:{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}}))};
function mesh(g,m=mat){let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:0x333b38,roughness:.93}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
// Ground is a true world-relative ruler: scroll it under the camera at the exact root velocity.
const tile=new T.GridHelper(80,160,0x526762,0x45544e);tile.position.y=.0007;scene.add(tile);
// A closed bevelled foundry barrel bridges the real source chest/waist cuts. Surface UV is an actual
// central chest sample, repeated as a small matched metal patch; this is new connective geometry, not a replacement actor.
const dark=mat.clone();dark.color.setRGB(.60,.62,.63);dark.side=T.DoubleSide;
let minUV=Infinity,plateUV=new T.Vector2(.45,.42);for(let i=0;i<P.count;i++){const p=pos(i),d=p.distanceToSquared(V(-.082,.516,.065));if(d<minUV){minUV=d;plateUV.set(U.getX(i),U.getY(i))}}
function barrel(rings=24,segments=32){
 const p=[],uv=[],ix=[];
 for(let k=0;k<=rings;k++){let t=k/rings,z=-1+2*t,bevel=Math.pow(Math.max(0.006,Math.sin(Math.PI*t)),.38),band=1-.07*Math.cos(t*12*Math.PI),r=bevel*band;
  for(let n=0;n<segments;n++){let ang=n/segments*Math.PI*2,rc=Math.cos(ang),rs=Math.sin(ang);p.push(Math.sign(rc)*Math.pow(Math.abs(rc),.65)*r,Math.sign(rs)*Math.pow(Math.abs(rs),.82)*r,z);uv.push(plateUV.x+.018*Math.sin(ang*2),plateUV.y+.017*Math.cos(t*12*Math.PI));}}
 for(let k=0;k<rings;k++)for(let n=0;n<segments;n++){let a=k*segments+n,b=k*segments+(n+1)%segments,c=a+segments,d=b+segments;ix.push(a,b,c,b,d,c)}
 // end caps share ring vertices, no open border.
 for(let end of [0,rings]){let idx=p.length/3;p.push(0,0,end===0?-1:1);uv.push(plateUV.x,plateUV.y);for(let n=0;n<segments;n++){let a=end*segments+n,b=end*segments+(n+1)%segments;end===0?ix.push(idx,b,a):ix.push(idx,a,b)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
const coreGeometry=barrel(),seam=barrel(10,24);
const root=new T.Group();scene.add(root);
const models={};
function buildCreature(count,key='base'){
 const pr=mobProfile(count,key),v=pr.v,group=new T.Group(),body=new T.Group();group.add(body);
 group.name='Titan_'+count+'_'+key;body.name='foundry_hull';
 const len=(count===4?.43:.64)*v.len;
 const hull=mesh(coreGeometry,dark);hull.scale.set(.179*v.w,.094,len);body.add(hull);
 // Original armour including the visible chest cog points skywards. Waist skirt plates shield the stern.
 const shell=mesh(shellG);shell.scale.set(1.32*v.w,.88,(count===4?2.20:3.35)*v.len);shell.position.y=.013;body.add(shell);
 const abdomen=mesh(abdomenG);abdomen.scale.set(1.14*v.w,.96,(count===4?1.85:2.12)*v.len);abdomen.position.set(0,-.018,(count===4?-.25:-.43)*v.len);body.add(abdomen);
 const stern=mesh(shellG);stern.scale.set(.95*v.w,.80,(count===4?.70:.83)*v.len);stern.rotation.y=Math.PI;stern.position.set(0,-.051,-len*.70);body.add(stern);
 // Source exhaust stack(s) make the six-legged foundry crawler a distinct silhouette.
 for(let n=0;n<(count===6?2:1);n++){const ex=mesh(exhaustG);ex.scale.setScalar((key==='siege'?1.22:1.0)*(n===1?.79:1));ex.position.set(n===0?.091:-.088,.075,-len*(n===1?.52:.77));ex.rotation.y=n*.7;body.add(ex)}
 const neck=new T.Group();neck.name='head';neck.position.set(0,.018+(v.head-1)*.03,len*.94);body.add(neck);
 const collar=mesh(seam,dark);collar.scale.set(.075,.069,.071);neck.add(collar);
 const head=mesh(headG);head.position.set(0,-.017,.045);head.scale.set(1.25*v.head,1.20*v.head,1.27*v.head);neck.add(head);
 let legs=[];
 for(let row=0;row<pr.rows.length;row++)for(let s=0;s<2;s++){
 const side=s?1:-1,srcidx=s?1:0,scale=pr.scales[row],g=legRegions[srcidx].clone(),pa=g.attributes.position,na=g.attributes.normal;
 const sx=1.07*(key==='siege'?1.08:1),sy=scale,sz=1.22*(key==='siege'?1.08:1),sc=V(sx,sy,sz);
 const soleY=legRegions[srcidx].boundingBox.min.y;const rest=restRaw[side].map(a=>V(a[0],a[1]-soleY,a[2]).multiply(sc));
 for(let i=0;i<pa.count;i++){let p=V(pa.getX(i),pa.getY(i)-soleY,pa.getZ(i)).multiply(sc),n=V(na.getX(i)/sx,na.getY(i)/sy,na.getZ(i)/sz).normalize();pa.setXYZ(i,...arr(p));na.setXYZ(i,...arr(n))}pa.needsUpdate=true;na.needsUpdate=true;g.computeBoundingSphere();
 const ids=[],weights=[];
 for(let i=0;i<pa.count;i++){let y=pa.getY(i)/sy+soleY;const k=smo(.112,.168,y),a=smo(.037,.082,y);let ww=[k,(1-k)*a,(1-k)*(1-a)];ids.push(0,1,2,0);weights.push(...ww,0)}
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const sk=new T.SkinnedMesh(g,mat);sk.castShadow=sk.receiveShadow=true;sk.frustumCulled=false;group.add(sk);
 const bones=rest.map((r,i)=>{let b=new T.Bone();b.name='leg-'+row+'-'+side+'-'+['hip','knee','ankle'][i];b.position.copy(r);sk.add(b);return b});
 sk.updateMatrixWorld(true);sk.bind(new T.Skeleton(bones));
 const L1=rest[0].distanceTo(rest[1]),L2=rest[1].distanceTo(rest[2]);
 const plate=mesh(plateGs[srcidx]);plate.scale.set(1.03*v.w,.93,1.13);plate.rotation.z=side*-.23;body.add(plate);plate.position.set(side*pr.widths[row],.025,pr.rows[row]);
 const socket=mesh(seam,dark);socket.scale.set(.074,.075,.084);body.add(socket);socket.position.set(side*pr.widths[row],-.008,pr.rows[row]);
 legs.push({row,s,side,scale,rest,bones,L1,L2,pr,sk,sx,sy,sz});
 }
 // Group source static surfaces by identical material while preserving all positions/UVs/normals.
 for(const material of [mat,dark]){
   const nodes=body.children.filter(o=>o.isMesh&&o.material===material),geometries=nodes.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)});
   if(geometries.length>1){const merged=mergeGeometries(geometries,false);if(!merged)throw Error('body merge failed');for(const o of nodes)body.remove(o);for(const g of geometries)g.dispose();let o=mesh(merged,material);o.name=material===mat?'Titan source carapace':'foundry connective hull';body.add(o)}
 }
 root.add(group);return {count,key,group,body,neck,head,legs,pr};
}
const sharedGeos=new Set([src,...legRegions,headG,shellG,abdomenG,exhaustG,...plateGs,seam,coreGeometry]);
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
let count=4,variant='base',action='walk',paused=false,time=0,last=0,frame=0,lastStats=[],viewTarget=V(0,.30,0);
function pose(t){
 for(const m of Object.values(models))m.group.visible=m.count===count&&m.key===variant;
 const m=getModel(count,variant),pr=m.pr,v=pr.v;m.group.visible=true;
 const idle=action==='idle',fast=action==='run',attacking=action==='attack';
 const duration=attacking?1.48:(fast?.77:1.48)/v.speed,cycle=idle?0:t/duration,duty=fast?.65:pr.walkDuty,stride=idle||attacking?0:(fast?.225:.16)*v.speed,lift=fast?.082:.057;
 const ab=attacking?attackBody(cycle,v):null;
 const height=ab?ab.y:v.height+(idle?.004:.009)*Math.sin(t*2*Math.PI/duration*2);
 m.body.position.set(0,height,ab?ab.z:0);m.body.rotation.set(ab?ab.pitch:0,0,ab?ab.weight:idle?0:.012*Math.sin(cycle*Math.PI*2));m.neck.rotation.x=ab?ab.headPitch:.04+.025*Math.sin(cycle*Math.PI*2+.4);
 const stat=[];
 for(const l of m.legs){
 const {row,s,side,scale,rest,bones,L1,L2}=l;
 let phase=count===4&&fast?((row+s)%2)*.5:pr.phases[row][s];
 let path=idle?{z:0,y:0,stance:true}:attacking?attackFoot(cycle,row,s,count):footPath(cycle,phase,duty,stride,lift);
 let hip=V(side*pr.widths[row],-.008,pr.rows[row]).applyEuler(m.body.rotation).add(m.body.position);
 let ankle=V(side*(pr.feet[row]+(path.x||0)),rest[2].y+path.y,pr.rows[row]+path.z+(row===0?.028:row===pr.rows.length-1?-.029:0));
 // Outward and longitudinally divergent knees, never a shared vertical axis.
 let pole=[side, .38, row===0?.32:row===pr.rows.length-1?-.32:0];
 let knee=new T.Vector3(...solveIK(arr(hip),arr(ankle),L1,L2,pole));
 for(const [i,a,b] of [[0,hip,knee],[1,knee,ankle]]){bones[i].position.copy(a);bones[i].quaternion.copy(qvec(rest[i+1].clone().sub(rest[i]),b.clone().sub(a)))}
 bones[2].position.copy(ankle);bones[2].quaternion.setFromAxisAngle(V(0,1,0),side*.28+(row===0?side*.08:0));
 stat.push({row,side,hip:arr(hip),knee:arr(knee),ankle:arr(ankle),stance:path.stance,l1:L1,l2:L2,rootZ:cycle*stride});
 }
 tile.position.z=-(cycle*stride%0.5);return stat;
}
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(paused)render()}
function render(){const d=zoom*(innerHeight>innerWidth?1.35:1);viewTarget.set(0,count===2?.43:.29,0);cam.position.set(Math.sin(yaw)*Math.cos(pitch)*d,Math.sin(pitch)*d+viewTarget.y,Math.cos(yaw)*Math.cos(pitch)*d);cam.lookAt(viewTarget);lastStats=pose(time);renderer.render(scene,cam);frame++;window.__frames=frame}
function tick(ms){if(last&&!paused)time+=Math.min(.1,(ms-last)/1000);last=ms;if(!paused)render();requestAnimationFrame(tick)}
function setState(c,a,k=variant){if(![4,6].includes(c)||k!=='base')throw Error('Unsupported delivery model');count=c;action=a;variant=k;time=0;document.querySelectorAll('[data-count]').forEach(el=>el.classList.toggle('active',+el.dataset.count===c));document.querySelectorAll('[data-action]').forEach(el=>el.classList.toggle('active',el.dataset.action===a));document.querySelectorAll('[data-variant]').forEach(el=>el.classList.toggle('active',el.dataset.variant===k));if(paused)render()}
document.querySelectorAll('[data-variant]').forEach(x=>x.onclick=()=>setState(count===2?4:count,action,x.dataset.variant));document.querySelectorAll('[data-count]').forEach(x=>x.onclick=()=>setState(+x.dataset.count,action));document.querySelectorAll('[data-action]').forEach(x=>x.onclick=()=>setState(count,x.dataset.action));
document.querySelector('#pause').onclick=()=>{paused=!paused;document.querySelector('#pause').textContent=paused?'▶':'Ⅱ'};
document.querySelector('#reset').onclick=()=>{yaw=.67;pitch=.38;zoom=3.15;if(paused)render()};
let drag=null,active=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY]});
cv.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;const prev=active.get(e.pointerId);if(active.size===2){let other=[...active].find(([k])=>k!==e.pointerId)[1];let old=Math.hypot(prev[0]-other[0],prev[1]-other[1]),now=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(now>0)zoom=T.MathUtils.clamp(zoom*old/now,.55,3.7)}else {yaw-=(e.clientX-prev[0])*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-prev[1])*.008,-.08,1.2)}active.set(e.pointerId,[e.clientX,e.clientY]);if(paused)render()});
for(let ev of ['pointerup','pointercancel'])cv.addEventListener(ev,e=>active.delete(e.pointerId));cv.addEventListener('wheel',e=>{zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.55,3.7);e.preventDefault();if(paused)render()},{passive:false});
window.addEventListener('resize',resize);resize();
window.__multi={set(c,a,t=0,y=.67,p=.38,z=3.15,k='base'){setState(c,a,k);paused=true;time=t;yaw=y;pitch=p;zoom=z;render();return lastStats},report,get stats(){return lastStats},get camera(){return {yaw,pitch,zoom}},get gl(){return renderer.getContext().getError()},get counts(){return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,models:Object.keys(models).length}},auditFeet(){if(count===2)return [];let m=getModel(count,variant);m.group.updateMatrixWorld(true);return m.legs.map((l,i)=>{let min=Infinity,max=-Infinity,footMin=Infinity;let p=l.sk.geometry.attributes.position;for(let j=0;j<p.count;j++){let v=V(p.getX(j),p.getY(j),p.getZ(j));l.sk.applyBoneTransform(j,v);min=Math.min(min,v.y);max=Math.max(max,v.y);if(p.getY(j)/l.scale<.04)footMin=Math.min(footMin,v.y)}return {min,max,footMin,stance:lastStats[i].stance,ankle:lastStats[i].ankle}})}};
window.__multiReady=true;document.getElementById('controls').style.display='flex';requestAnimationFrame(tick);
})().catch(e=>{window.__multiFailure=String(e);throw e});
