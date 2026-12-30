import fs from 'node:fs';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const sha=b=>createHash('sha256').update(b).digest('hex');const sourceSha='d93ae77bac6539a5ef05e93a694200a29d9bc547c72b1dfbfa2da79b7b861010';globalThis.self=globalThis;globalThis.ProgressEvent??=class{constructor(type,init){this.type=type;Object.assign(this,init)}};
const decoded=new Map();
globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),s=sha(b);if(s!==sourceSha)throw Error('unexpected texture '+s);if(!decoded.has(s)){const p=spawnSync('python',['-c',`import sys,io,struct
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read()));im.load();im=im.convert('RGBA');sys.stdout.buffer.write(struct.pack('<II',*im.size)+im.tobytes())`],{input:b,maxBuffer:20*1024*1024});if(p.status!==0)throw Error('JPEG decode failed');let width=p.stdout.readUInt32LE(0),height=p.stdout.readUInt32LE(4);let data=new Uint8Array(p.stdout.buffer,p.stdout.byteOffset+8,p.stdout.length-8);if(data.byteLength!==width*height*4)throw Error('bad JPEG size');decoded.set(s,{width,height,data,rgbaSha:sha(data)})}let x=decoded.get(s);return {width:x.width,height:x.height,data:x.data,close(){}}};
function attrEqual(a,b){return a.itemSize===b.itemSize&&a.count===b.count&&sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))===sha(Buffer.from(b.array.buffer,b.array.byteOffset,b.array.byteLength))}
async function load(path){let buf=fs.readFileSync(path);return await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')}
const V=()=>new T.Vector3();
function skins(root){const m=new Map();root.traverse(o=>{if(o.isSkinnedMesh)m.set(o.skeleton.bones[0].name,o)});return m}
function statics(a,b){const A=a.getObjectByName('thorax'),B=b.getObjectByName('thorax');let maxP=0,maxN=0,vertices=0,tris=0;
 for(let color of [false,true]){const merged=A.children.find(x=>x.isMesh&&!!x.material.vertexColors===color),parts=B.children.filter(x=>x.isMesh&&!!x.material.vertexColors===color);if(!merged||!parts.length)throw Error('missing static material group');
  const g=merged.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,ca=g.attributes.color;let offset=0,ii=0;
  for(const x of parts){x.updateMatrix();const h=x.geometry,m=x.matrix,normalM=new T.Matrix3().getNormalMatrix(m);for(let i=0;i<h.attributes.position.count;i++){let p=V().fromBufferAttribute(h.attributes.position,i).applyMatrix4(m),q=V().fromBufferAttribute(pa,offset+i);maxP=Math.max(maxP,p.distanceTo(q));let n=V().fromBufferAttribute(h.attributes.normal,i).applyNormalMatrix(normalM),nn=V().fromBufferAttribute(na,offset+i);maxN=Math.max(maxN,n.distanceTo(nn));if(h.attributes.uv.getX(i)!==ua.getX(offset+i)||h.attributes.uv.getY(i)!==ua.getY(offset+i))throw Error('uv differ');if(ca)for(let j=0;j<3;j++)if(h.attributes.color.array[i*3+j]!==ca.array[(offset+i)*3+j])throw Error('color differ')}
   for(let i=0;i<h.index.count;i++){if(h.index.getX(i)+offset!==g.index.getX(ii+i))throw Error('merged index differs')};ii+=h.index.count;offset+=h.attributes.position.count;
  }if(offset!==pa.count||ii!==g.index.count)throw Error('mesh count differs');vertices+=offset;tris+=ii/3;
 }
 return {maxP,maxN,vertices,tris}
}
const report=[];
for(const c of [4,6])for(const k of ['base','head','tank','stalker','spined']){
 const name='Chitin'+c+'-'+k+'-Compact.glb';const A=await load(name),B=await load('split/'+name);const sa=skins(A.scene),sb=skins(B.scene);if(sa.size!==c||sb.size!==c)throw Error('skin count');
 let attrChecks=0;for(const [name,a] of sa){const b=sb.get(name);if(!b)throw Error('missing leg');for(let key of Object.keys(a.geometry.attributes)){if(!attrEqual(a.geometry.attributes[key],b.geometry.attributes[key]))throw Error('skin attr differs '+key);attrChecks++}if(!attrEqual(a.geometry.index,b.geometry.index))throw Error('skin index differs');attrChecks++}
 const sta=statics(A.scene,B.scene);if(sta.maxP>1e-6||sta.maxN>1e-5)throw Error('static geom mismatch '+JSON.stringify(sta));
 const ma=new T.AnimationMixer(A.scene),mb=new T.AnimationMixer(B.scene);let maxBone=0,maxAngle=0,frames=0,trackCount=0;
 for(const ca of A.animations){const cb=B.animations.find(x=>x.name===ca.name);if(!cb||ca.duration!==cb.duration||ca.tracks.length!==cb.tracks.length)throw Error('clip mismatch');trackCount+=ca.tracks.length;
  let aa=ma.clipAction(ca).reset().play(),ab=mb.clipAction(cb).reset().play();
  for(let i=0;i<=60;i++){let t=ca.duration*i/61;ma.setTime(t);mb.setTime(t);A.scene.updateMatrixWorld(true);B.scene.updateMatrixWorld(true);
   for(const [name,a] of sa){let b=sb.get(name);for(let j=0;j<3;j++){maxBone=Math.max(maxBone,a.skeleton.bones[j].getWorldPosition(V()).distanceTo(b.skeleton.bones[j].getWorldPosition(V())));maxAngle=Math.max(maxAngle,a.skeleton.bones[j].quaternion.clone().normalize().angleTo(b.skeleton.bones[j].quaternion.clone().normalize()))}}
   for(let name of ['thorax','head']){let a=A.scene.getObjectByName(name),b=B.scene.getObjectByName(name);maxBone=Math.max(maxBone,a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V())));maxAngle=Math.max(maxAngle,a.quaternion.clone().normalize().angleTo(b.quaternion.clone().normalize()))}
   frames++;
  }aa.stop();ab.stop();
 }
 if(maxBone>1e-6||maxAngle>1e-6)throw Error('pose difference '+maxBone+' '+maxAngle);if(B.animations.map(x=>x.name).join(',')!=='idle,walk,run,attack')throw Error('missing attacks');
 let ro={c,k,skinCount:sb.size,boneCount:[...sb.values()].reduce((s,x)=>s+x.skeleton.bones.length,0),clips:B.animations.map(x=>({name:x.name,duration:x.duration,tracks:x.tracks.length})),attrChecks,static:sta,posePairs:frames,maxBone,maxAngle,bytes:fs.statSync('split/'+name).size,originalMergedBytes:fs.statSync(name).size};report.push(ro);console.log(JSON.stringify(ro));fs.writeFileSync('split-verify.json',JSON.stringify({report,texture:[...decoded.entries()].map(([sha,x])=>({sha,width:x.width,height:x.height,rgbaSha:x.rgbaSha})),scope:'CPU actual loaded GLB, geometry/animation equivalence, not new GPU render'},null,2));
}
