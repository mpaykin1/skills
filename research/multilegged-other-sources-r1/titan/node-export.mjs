import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {sourceGLB} from './asset.mjs';
import {profiles,restRaw,footPath,solveIK,variants,mobProfile,attackBody,attackFoot} from './gait.mjs';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import fs from 'node:fs';import crypto from 'node:crypto';import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.self=globalThis;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');const imageHashes=new Set(['4afb7e9f775519c8efb2182e0ef522a69b4b629cd37c0c8f7ab9f6f221ee207d','e4147e6d6875b6aca0efc2c8e19d88bb47bdf05668cf759c63c606028b866751','1af5f570c75424ff91374829fce041aae7ea9be5e4ccfd50dd6d5b2df3adaa37']);
globalThis.createImageBitmap=async blob=>{const bytes=Buffer.from(await blob.arrayBuffer());if(!imageHashes.has(sha(bytes)))throw Error('source image SHA mismatch: '+sha(bytes));return {width:512,height:512,bytes,close(){}}};
globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h}getContext(){const o=this;return{translate(){throw Error('unexpected flip')},scale(){throw Error('unexpected scale')},drawImage(image,x,y,w,h){if(x||y||w!==image.width||h!==image.height||!image.bytes)throw Error('unexpected image transform');o.bytes=image.bytes}}}async convertToBlob(opts){if(!this.bytes||opts.type!=='image/jpeg')throw Error('unsupported image output '+opts.type);return new Blob([this.bytes],{type:'image/jpeg'})}};
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(v=>{this.result='data:'+b.type+';base64,'+Buffer.from(v).toString('base64');this.onloadend?.()})}};

(async()=>{
const V=(x,y,z)=>new T.Vector3(x,y,z),arr=v=>v.toArray(),smo=(a,b,x)=>T.MathUtils.smoothstep(x,a,b), qvec=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const scene=new T.Scene();const renderer={capabilities:{getMaxAnisotropy:()=>1}};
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
   if(false&&geometries.length>1){const merged=mergeGeometries(geometries,false);if(!merged)throw Error('body merge failed');for(const o of nodes)body.remove(o);for(const g of geometries)g.dispose();let o=mesh(merged,material);o.name=material===mat?'Titan source carapace':'foundry connective hull';body.add(o)}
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
const original=mesh(src,mat);original.rotation.y=0; // source +Z forward measured.
root.add(original);
let count=4,variant='base',action='walk',paused=false,time=0,last=0,frame=0,lastStats=[],viewTarget=V(0,.30,0);
function pose(t){
 for(const m of Object.values(models))m.group.visible=m.count===count&&m.key===variant;
 original.visible=count===2;
 if(count===2){tile.position.z=0;return []}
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

const out=[];fs.writeFileSync('region-receipt.json',JSON.stringify(report,null,2));
for(const c of [4,6])for(const k of ['base','siege','scout']){
 count=c;variant=k;action='idle';const m=getModel(c,k),nodes=[m.body,m.neck,...m.legs.flatMap(l=>l.bones)];m.group.name='Titan_'+c+'_'+k;m.body.name='foundry_hull';m.neck.name='head';m.group.userData={source:'Industrial-Titan-original',legCount:c,variant:k,gait:'in-place; drive speed externally',walkSpeed:.16*m.pr.v.speed*m.pr.v.speed/1.48,runSpeed:.225*m.pr.v.speed*m.pr.v.speed/.77,attackContactWindow:[.48*1.48,.58*1.48],attack:'planted armored boot stomp'};
 const clips=[];let audits=[];for(const act of ['idle','walk','run','attack']){
  action=act;let dur=act==='attack'?1.48:(act==='run'?.77:1.48)/m.pr.v.speed,TIMES=[],data=nodes.map(()=>({p:[],q:[]}));let minSupport=c,minY=Infinity,maxStanceFloor=-Infinity,minStanceFloor=Infinity,maxSwingFloor=-Infinity,penetrations=0,checks=0,maxOverlapPairs=0,clearance=Infinity;
  for(let f=0;f<=60;f++){const t=f/60*dur;TIMES.push(t);const stats=pose(t);for(let i=0;i<nodes.length;i++){data[i].p.push(...nodes[i].position.toArray());data[i].q.push(...nodes[i].quaternion.toArray())}minSupport=Math.min(minSupport,stats.filter(s=>s.stance).length);
   if(f%4===0){m.group.updateMatrixWorld(true);const boxes=[];for(let q=0;q<m.legs.length;q++){const l=m.legs[q],pa=l.sk.geometry.attributes.position;let mn=Infinity,box=new T.Box3();for(let j=0;j<pa.count;j++){const p=V(pa.getX(j),pa.getY(j),pa.getZ(j));l.sk.applyBoneTransform(j,p);mn=Math.min(mn,p.y);if(pa.getY(j)/l.sy<.07)box.expandByPoint(p)}minY=Math.min(minY,mn);checks++;if(mn<-.003)penetrations++;if(stats[q].stance){maxStanceFloor=Math.max(maxStanceFloor,mn);minStanceFloor=Math.min(minStanceFloor,mn)}else maxSwingFloor=Math.max(maxSwingFloor,mn);boxes.push(box)}
    let overlaps=0;for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){if(boxes[a].intersectsBox(boxes[b]))overlaps++;let p=boxes[b].getCenter(new T.Vector3());clearance=Math.min(clearance,boxes[a].distanceToPoint(p));}maxOverlapPairs=Math.max(maxOverlapPairs,overlaps);}
  }
  const tracks=[];for(let i=0;i<nodes.length;i++)tracks.push(new T.VectorKeyframeTrack(nodes[i].uuid+'.position',TIMES,data[i].p),new T.QuaternionKeyframeTrack(nodes[i].uuid+'.quaternion',TIMES,data[i].q));clips.push(new T.AnimationClip(act,dur,tracks));audits.push({act,duration:dur,poseSamples:61,meshContactChecks:checks,minSupport,minY,maxStanceFloor,minStanceFloor,maxSwingFloor:Number.isFinite(maxSwingFloor)?maxSwingFloor:null,penetrations,maxBootAABBOverlapPairs:maxOverlapPairs,minBootCenterBoxDistance:clearance});
 }
 action='idle';pose(0);m.group.updateMatrixWorld(true);
 const data=await new GLTFExporter().parseAsync(m.group,{binary:true,animations:clips,trs:true,onlyVisible:false,maxTextureSize:512});const bytes=Buffer.from(data);fs.writeFileSync('glb/Titan'+c+'-'+k+'.glb',bytes);out.push({count:c,key:k,bytes:bytes.length,sha:sha(bytes),audits});fs.writeFileSync('export-receipt.json',JSON.stringify(out,null,2));console.log(c,k,bytes.length,JSON.stringify(audits));
}
})().catch(e=>{console.error(e);process.exitCode=1});