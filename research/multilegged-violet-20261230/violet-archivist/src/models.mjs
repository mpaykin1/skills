import * as T from 'three';import {asset} from './heroAsset-meshopt.mjs';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';import {clipAction,cfg,rest,scaleFor,sourceLeg} from './gait.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z),f=(s,C,scale=1)=>{const a=Uint8Array.from(atob(s),x=>x.charCodeAt(0));return Float32Array.from(new C(a.buffer),x=>x/scale)},ind=(s,C)=>new C(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
let S,wireG,head,shell,chestPanel,mechShoulder,limb;export let sourceInfo;
export async function initialize(){if(S)return;await MeshoptDecoder.ready;
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),out=new Uint8Array(asset.count*16),iout=new Uint8Array(asset.indexCount*4);
MeshoptDecoder.decodeVertexBuffer(out,asset.count,16,bytes(asset.v));MeshoptDecoder.decodeIndexSequence(iout,asset.indexCount,4,bytes(asset.i));
let pv=new Float32Array(asset.count*3),uv=new Float32Array(asset.count*2),nv=new Float32Array(asset.count*3),d=new DataView(out.buffer);
for(let i=0;i<asset.count;i++){let o=i*16;for(let k=0;k<3;k++){pv[i*3+k]=d.getInt16(o+2*k,true)/60000;nv[i*3+k]=d.getInt8(o+10+k)/127}for(let k=0;k<2;k++)uv[i*2+k]=d.getUint16(o+6+2*k,true)/65535}
S=new T.BufferGeometry();S.setAttribute('position',new T.BufferAttribute(pv,3));S.setAttribute('normal',new T.BufferAttribute(nv,3));S.setAttribute('uv',new T.BufferAttribute(uv,2));S.setIndex(new T.BufferAttribute(new Uint32Array(iout.buffer),1));
wireG=asset.wires.map(w=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f(w.p,Int16Array,60000),3));g.setAttribute('normal',new T.BufferAttribute(f(w.n,Int8Array,127),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));g.setIndex(new T.BufferAttribute(ind(w.i,Uint16Array),1));return g});

head=region('real Archivist head with organic muzzle',[p=>p.y-.345,p=>.135-Math.abs(p.x)],(p,n)=>{
 const low=1-T.MathUtils.smoothstep(p.y,.358,.417),front=T.MathUtils.smoothstep(p.z,-.033,.064),d=low*front;
 return [V((p.x+.017)*(1-.20*d),p.y-.345+.005*d,p.z*(1+.23*low)+.068*d),n];
});head.computeVertexNormals();
shell=region('real coat carapace',[p=>p.y+.245,p=>.284-p.y,p=>(.151+.025*(1-T.MathUtils.smoothstep(p.y,-.09,.23)))-Math.abs(p.x)],(p,n)=>[V(-p.x,p.z,p.y-.037),V(-n.x,n.z,n.y)]);
chestPanel=region('original buttoned front coat panel',[p=>p.y-.025,p=>.278-p.y,p=>.145-Math.abs(p.x),p=>p.z-.035],(p,n)=>[V(p.x,p.y-.117,p.z-.075),n]);
mechShoulder=region('original metal shoulder cap',[p=>p.x-.131,p=>p.y-.196,p=>.335-p.y],(p,n)=>[p.clone().sub(V(.205,.245,.005)),n]);
limb={armPlus:region('real mechanical arm',[p=>p.x-(.19-.055*T.MathUtils.smoothstep(p.y,.05,.225)),p=>p.y+.085,p=>.245-p.y]),armMinus:region('real natural arm',[p=>-p.x-(.19-.055*T.MathUtils.smoothstep(p.y,.05,.22)),p=>p.y+.095,p=>.33-p.y]),legPlus:region('real right boot',[p=>-.237-p.y,p=>p.x-.008]),legMinus:region('real left boot',[p=>-.237-p.y,p=>-p.x-.008])};
sourceInfo={sourceVertices:S.attributes.position.count,sourceTriangles:S.index.count/3,regions:Object.fromEntries(Object.entries({head,shell,...limb}).map(([k,g])=>[k,{v:g.attributes.position.count,t:g.index.count/3,min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}]))};
}
const originalColor=[[.31,.046,.019],[.035,.051,.055],[.039,.14,.1],[.62,.4,.1],[.72,.21,.064]];
export const createMaterials=(tex)=>{let base=new T.MeshStandardMaterial({map:tex,color:0xffffff,roughness:1,side:T.DoubleSide});let core=base.clone();core.color.setRGB(.65,.61,.63);return {base,core,wires:originalColor.map((a,i)=>new T.MeshStandardMaterial({color:new T.Color().setRGB(...a),metalness:[.12,.05,.18,.78,.88][i],roughness:[.57,.63,.62,.31,.27][i],side:T.DoubleSide}))}};
function region(name,planes,transform=(p,n)=>[p,n]){
 let P=S.attributes.position,N=S.attributes.normal,U=S.attributes.uv,I=S.index;let outP=[],outN=[],outU=[],ix=[],map=new Map();
 const get=i=>({p:new T.Vector3().fromBufferAttribute(P,i),n:new T.Vector3().fromBufferAttribute(N,i),u:new T.Vector2().fromBufferAttribute(U,i),key:i});
 const lerp=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),u:a.u.clone().lerp(b.u,t),key:null});
 function put(a){if(a.key!==null&&map.has(a.key))return map.get(a.key);let k=outP.length/3,[p,n]=transform(a.p,a.n);outP.push(...p);outN.push(...n.normalize());outU.push(...a.u);if(a.key!==null)map.set(a.key,k);return k}
 for(let k=0;k<I.count;k+=3){let poly=[get(I.getX(k)),get(I.getX(k+1)),get(I.getX(k+2))];for(const plane of planes){if(!poly.length)break;let next=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],da=plane(a.p),db=plane(b.p);if(da>=0)next.push(a);if((da>=0)!=(db>=0))next.push(lerp(a,b,da/(da-db)))}poly=next}
  if(poly.length>=3){let a=put(poly[0]);for(let j=1;j<poly.length-1;j++)ix.push(a,put(poly[j]),put(poly[j+1]))}}
 let g=new T.BufferGeometry();g.name=name;g.setAttribute('position',new T.Float32BufferAttribute(outP,3));g.setAttribute('normal',new T.Float32BufferAttribute(outN,3));g.setAttribute('uv',new T.Float32BufferAttribute(outU,2));g.setIndex(ix);g.computeBoundingBox();return g;
}
const skin=(g,rs,sc,key,material,terminal=false)=>{g=g.clone();let p=g.attributes.position,n=g.attributes.normal,idx=[],weights=[],r=rest[key],arm=key.startsWith('arm');
 const joint=(a,b,y)=>T.MathUtils.smoothstep(y,a,b);
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i),nn=V(n.getX(i)/sc[0],n.getY(i)/sc[1],n.getZ(i)/sc[2]).normalize();
  p.setXYZ(i,x*sc[0],y*sc[1],z*sc[2]);n.setXYZ(i,...nn);
  let k=joint(r[1][1]-.028,r[1][1]+.028,y),a=joint(r[2][1]+.005,r[2][1]+.046,y);idx.push(0,1,2,0);weights.push(...(terminal?[0,0,1,0]:[k,(1-k)*a,(1-k)*(1-a),0]))
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.computeBoundingBox();
 const sk=new T.SkinnedMesh(g,material);sk.frustumCulled=false;sk.castShadow=sk.receiveShadow=true;
 const bones=rs.map((r,i)=>{let b=new T.Bone();b.name=key+'-'+['shoulder','joint','terminal'][i];b.position.fromArray(r);sk.add(b);return b});sk.updateMatrixWorld(true);sk.bind(new T.Skeleton(bones));
 return {sk,bones}
};
const mesh=(g,m)=>{let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o};
export function build(count,mats){
 let group=new T.Group(),body=new T.Group(),p=cfg[count];group.add(body);group.name='Archivist_'+count;
 let car=mesh(shell,mats.base);car.scale.set(1.52,1.70,p.bodyLen*1.15);body.add(car);
 let coreG=new T.SphereGeometry(1,24,16);const uv=coreG.attributes.uv;
 // source UV patch for connective spine, sampled from the central coat texture.
 const P=S.attributes.position,U=S.attributes.uv;let best=1e9,uu=.5,vv=.5;
 for(let i=0;i<P.count;i++){let d=(P.getX(i)+.02)**2+(P.getY(i)-.15)**2+(P.getZ(i)-.08)**2;if(d<best){best=d;uu=U.getX(i);vv=U.getY(i)}}
 for(let i=0;i<uv.count;i++)uv.setXY(i,.06942815+(uv.getX(i)-.5)*.010,.9252594+(uv.getY(i)-.5)*.010);
 let core=mesh(coreG,mats.core);core.material=mats.base;core.scale.set(.234,.158,p.rows[0]+.20);core.position.y=-.017;body.add(core);let chest=mesh(coreG,core.material);chest.scale.set(.171,.126,.10);chest.position.set(0,.008,p.rows[0]+.100);body.add(chest);
 let panel=mesh(chestPanel,mats.base);panel.scale.set(1.24,.73,1.23);panel.position.set(0,-.055,p.rows[0]+.220);body.add(panel);
 let skull=mesh(head,mats.base);skull.scale.setScalar(p.head);skull.position.set(0,.046,p.rows[0]+.238);body.add(skull);
 const neckG=coreG.clone();let nuv=neckG.attributes.uv;for(let i=0;i<nuv.count;i++)nuv.setXY(i,.30671474+(nuv.getX(i)-.5)*.008,.32704407+(nuv.getY(i)-.5)*.008);
 let neck=mesh(neckG,mats.base);neck.scale.set(.081,.076,.108);neck.position.set(0,.107,p.rows[0]+.156);body.add(neck);
 // A closed original-color collar surrounds the attached neck; no exposed open ring or empty aperture.
 const collarG=new T.TorusGeometry(.077,.010,10,40);let cuv=collarG.attributes.uv;for(let i=0;i<cuv.count;i++)cuv.setXY(i,.30671474+(cuv.getX(i)-.5)*.004,.32704407+(cuv.getY(i)-.5)*.004);
 let collar=mesh(collarG,mats.base);collar.scale.set(1.04,1.12,1.0);collar.position.set(0,.104,p.rows[0]+.129);body.add(collar);
 let cap=mesh(mechShoulder,mats.base);cap.position.set(p.width+.021,.02,p.rows[0]);cap.scale.set(1.36,1.34,1.30);body.add(cap);
 let legs=[],sole={};
 for(let row=0;row<p.rows.length;row++)for(let side of [-1,1]){
   let key=sourceLeg(row,side),sc=scaleFor(row,key),rs=rest[key].map(v=>v.map((x,i)=>x*sc[i]));
   let primary=skin(limb[key],rs,sc,key,mats.base),parts=[primary];group.add(primary.sk);
   if(row===0){let lk=side>0?'legPlus':'legMinus',ar=rest[key][2],lr=rest[lk][2],boot=region('Original boot grafted to '+key,[p=>-.431-p.y,p=>side*p.x-.008],(p,n)=>[V(ar[0]+(p.x-lr[0])*.88,ar[1]+(p.y-lr[1])*1.50,ar[2]+(p.z-lr[2])*1.08),n]);const b=skin(boot,rs,sc,key,mats.base,true);parts.push(b);group.add(b.sk)}
   if(key==='armPlus'){for(let i=0;i<wireG.length;i++){let w=skin(wireG[i],rs,sc,key,mats.wires[i]);parts.push(w);group.add(w.sk)}}
   let soleY=rs[2][1]-Math.min(...parts.map(a=>a.sk.geometry.boundingBox.min.y));sole[key]=soleY;
   let joint=mesh(coreG,mats.core);joint.scale.set(.054,.051,.054);joint.position.set(side*(p.width-.049),-.004,p.rows[row]);body.add(joint);legs.push({row,side,key,sc,rs,parts})
 }
 return {group,body,skull,legs,sole,count};
}
const qvec=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
export function animate(m,action,t){let pose=clipAction(m.count,action,t,m.sole);m.body.position.set(0,pose.body.y,pose.body.z);m.skull.rotation.y=.10*Math.sin(t*2.6);m.skull.rotation.x=-.12+(action==='jump'?(pose.jump.flight?-.09*Math.cos(pose.jump.u*Math.PI):.08*pose.jump.compress/.074):0)+(action==='attack'?-.11*Math.sin(pose.cycle*Math.PI):0);
 for(let j=0;j<m.legs.length;j++){let l=m.legs[j],s=pose.legs[j];for(let {sk,bones} of l.parts){for(let i=0;i<3;i++){let p=[s.hip,s.knee,s.ankle][i];bones[i].position.fromArray(p);if(i<2){let v=V(...s.rs[i+1]).sub(V(...s.rs[i])),w=V(...[s.hip,s.knee,s.ankle][i+1]).sub(V(...p));bones[i].quaternion.copy(qvec(v,w))}else bones[i].quaternion.identity()}sk.updateMatrixWorld(true);sk.skeleton.update();}}
 m.group.updateMatrixWorld(true);return pose;
}
