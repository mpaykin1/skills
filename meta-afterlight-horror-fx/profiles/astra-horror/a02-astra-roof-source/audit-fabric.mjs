import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {rng} from './surface-forge.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {installHangingCableSource} from './hanging-cable-source.mjs';
import fs from 'node:fs';import crypto from 'node:crypto';
const scene=new T.Scene(),root=new T.Group();scene.add(root);const m=()=>new T.MeshStandardMaterial({vertexColors:true}),art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),grille:m(),barkwood:m()};const rngCalls=[];const traced=s=>{let f=rng(s),q={seed:s,count:0};rngCalls.push(q);return()=>{q.count++;return f()}};const ctx={addProp(){},colliders:[],motionObjects:[],rng:traced,box(){throw Error('unexpected box')},V:(x,y,z)=>new T.Vector3(x,y,z)};
const stats=buildCityArchitecture(T,root,scene,art,materials,ctx);root.updateMatrixWorld(true);const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:32,inheritWorldWeather:false,wet:true});const masonry=installArcadeMasonryLayers(T,root);
const hash=(filter=()=>true)=>{let h=crypto.createHash('sha256'),n=0,v=0,t=0,bytes=0;root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||!filter(o))return;n++;let g=o.geometry;v+=g.attributes.position.count;t+=(g.index?.count??g.attributes.position.count)/3;h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));for(let [k,a]of Object.entries(g.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));bytes+=a.array.byteLength}if(g.index){h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));bytes+=g.index.array.byteLength;}});return {count:n,vertices:v,triangles:t,bytes,hash:h.digest('hex')}};
const original=o=>{for(let q=o;q&&q!==root;q=q.parent)if(q.name.startsWith('Overhead cable'))return false;return true};

import {batchRoofFabric,installRoofFabric} from './roof-fabric.mjs';
const cables=installHangingCableSource(T,root,materials,{...ctx,legacy});
const originalSet=new Set();root.traverse(o=>{if(o.isMesh)originalSet.add(o)});
const before=hash(),beforeRng=JSON.stringify(rngCalls),qc=installRoofFabric(T,root,{...ctx,legacy,enabled:true}),after=hash(o=>originalSet.has(o));
const sameOriginal=JSON.stringify(before)===JSON.stringify(after),sameRng=JSON.stringify(rngCalls)===beforeRng;
const V=()=>new T.Vector3(),cache=new Map();
function data(o){if(cache.has(o))return cache.get(o);o.updateWorldMatrix(true,false);let parts=[],g=o.geometry,p=g.attributes.position,ix=g.index?.array,N=ix?.length??p.count;for(let i=0;i<N;i+=3){let q=[0,1,2].map(j=>V().fromBufferAttribute(p,ix?ix[i+j]:i+j).applyMatrix4(o.matrixWorld));parts.push({q,b:new T.Box3().setFromPoints(q)});}
let d={parts,b:new T.Box3().setFromObject(o,true)};cache.set(o,d);return d;}
const ray=new T.Ray(),H=V(),D=V(),eps=2.5e-6;
function cross(u,v,q){D.subVectors(v,u);let len=D.length();if(!len)return false;ray.set(u,D.divideScalar(len));let h=ray.intersectTriangle(...q,false,H);return h&&H.distanceTo(u)<=len+eps}
function nearestTriangle(p,q){let tr=new T.Triangle(...q);return tr.closestPointToPoint(p,H).distanceTo(p)}
function contact(o,h){let A=data(o),B=data(h);if(!A.b.intersectsBox(B.b))return 0;let count=0;for(let u of A.parts)for(let v of B.parts){if(!u.b.intersectsBox(v.b))continue;if([0,1,2].some(j=>cross(u.q[j],u.q[(j+1)%3],v.q)||cross(v.q[j],v.q[(j+1)%3],u.q))||u.q.some(p=>nearestTriangle(p,v.q)<eps)||v.q.some(p=>nearestTriangle(p,u.q)<eps))count++;}return count}
function topo(o){const d=data(o),idx=new Map(),seen=new Map();let degen=0,volume=0,center=d.b.getCenter(V()),pairs=0,flip=0;
const key=p=>p.toArray().map(x=>Math.round(x*1e5)).join(',');
for(const {q}of d.parts){let [a,b,c]=q,aa=a.clone().sub(center),bb=b.clone().sub(center),cc=c.clone().sub(center);
 let norm=V().subVectors(b,a).cross(V().subVectors(c,a));if(norm.length()<1e-10)degen++;volume+=aa.dot(bb.cross(cc))/6;
 for(let j=0;j<3;j++){const a=key(q[j]),b=key(q[(j+1)%3]);let k=a<b?a+'|'+b:b+'|'+a,dir=a<b?1:-1;let seq=seen.get(k)||[];seq.push(dir);seen.set(k,seq);}}
 for(let r of seen.values()){if(r.length!==2)pairs++;else if(r[0]===r[1])flip++;}return{pairs,flip,degen,volume};}
const oriented=qc.parts.map(o=>({name:o.name,...topo(o)})),badOriented=oriented.filter(x=>x.pairs||x.flip||x.degen||x.volume<=0);
const mates=qc.mates.map(({a,b,role})=>({name:a.name,other:b.name,role,hits:contact(a,b)}));const failures=mates.filter(q=>!q.hits);
const byRole={};for(let q of mates){let p=byRole[q.role]??={all:0,passed:0};p.all++;p.passed+=!!q.hits;}
const negative=[];for(const role of ['haunch head to original chord','eaves lap plate','glazing seat to upper chord','sprig retains sheet','secondary rafter on actual longitudinal purlin']){let m=qc.mates.find(v=>v.role===role&&contact(v.a,v.b));if(!m)continue;let x=m.a.clone(false);x.position.add(new T.Vector3(0,2.5,1.25));root.add(x);x.updateWorldMatrix(true,false);let n=contact(x,m.b);negative.push({role,originalHits:contact(m.a,m.b),displacedHits:n});root.remove(x)}
const protectedHits=[];const cableParts=cables.roots.flatMap(q=>q.children),poseProof=cables.probe();for(let o of qc.parts)for(let c of cableParts)if(data(o).b.intersectsBox(data(c).b)){let n=contact(o,c);if(n)protectedHits.push([o.parent.name,o.name,c.parent.name,c.name,n]);}
const forbiddenHits=[],coincident=[],datum={};let overlayOld=0;
const rawOriginal=[...originalSet].filter(o=>o.geometry?.attributes?.position&&o.parent);
const originals=rawOriginal.map(o=>({o,bb:new T.Box3().setFromObject(o,true)}));
function topName(o){while(o.parent&&o.parent!==root)o=o.parent;return o.name}
for(let p of qc.parts){const b=data(p).b;for(let {o,bb}of originals){if(!b.intersectsBox(bb))continue;let roof=/^(riveted steel roof truss|cast iron canopy column)/.test(topName(o));if(roof){overlayOld++;continue}const n=contact(p,o);if(n)forbiddenHits.push([p.parent.name,p.name,topName(o),o.name,n]);}}
const checked=new Map(),surr=[];for(const q of qc.mates)checked.set([q.a.uuid,q.b.uuid].sort().join('/'),q.role);
for(let i=0;i<qc.parts.length;i++)for(let j=i+1;j<qc.parts.length;j++){let p=qc.parts[i],q=qc.parts[j];if(!data(p).b.intersectsBox(data(q).b))continue;if(checked.has([p.uuid,q.uuid].sort().join('/')))continue;let n=contact(p,q);if(n)surr.push([p.parent.name,p.name,q.parent.name,q.name,n]);}
const glassRays=[],blocked=[],rc=new T.Raycaster();for(let o of qc.glazings){let pp=o.geometry.attributes.position,N=pp.count/2,A=V().fromBufferAttribute(pp,0),B=V().fromBufferAttribute(pp,1),C=V().fromBufferAttribute(pp,N-1),u=B.clone().sub(A).normalize(),n=u.clone().cross(C.clone().sub(A)).normalize(),w=n.clone().cross(u),ymax=Math.max(...Array.from({length:N},(_,i)=>V().fromBufferAttribute(pp,i).sub(A).dot(w))),info={owner:o.parent.name,intercept:0,open:0,surfaceZ:[]};
 for(let [rx,ry,open]of[[.24,.034,0],[.48,.026,0],[.74,.04,0],[.47,.91,1],[.68,.96,1]]){let point=A.clone().lerp(B,rx).addScaledVector(w,ymax*ry),origin=point.clone().addScaledVector(n,1.5),direction=n.clone().negate();rc.set(origin,direction);rc.near=0;rc.far=3;let hits=rc.intersectObject(o,false);let h=hits.length;if(open&&!h)info.open++;if(!open&&h)info.intercept++;if(h)info.surfaceZ.push(hits[0].distance);}
 glassRays.push(info);}
const glass=qc.glazings.map(o=>({sheet:o.name,side:o.material.side,realAlpha:o.material.transparent&&o.material.alphaMap!==null,thickness:o.userData.roofCapFaces.length>0,capFaces:o.userData.roofCapFaces.length,...topo(o)}));
const source=qc.probe(),partHash=hash(o=>qc.parts.includes(o));
const dm=new WeakMap(),rb=batchRoofFabric(T,mergeGeometries,root,qc,dm);const mapChecks=[];
const sameVertex=(a,b,c,d)=>a.getX(b)===c.getX(d)&&a.getY(b)===c.getY(d)&&a.getZ(b)===c.getZ(d);
for(const output of rb.outputs){const spans=dm.get(output),g=output.geometry,ii=g.index?.array,attrs=g.attributes,srcs=new Map();for(const gr of qc.roots){const ar=[];gr.traverse(o=>{if(o.isMesh&&o.material===output.material&&!!o.geometry.index===!!ii)ar.push(o)});srcs.set(gr,ar)}
let matches=0,total=0,identity=true,rawCount=0;const consumed=new Map();
if(output.material.transparent){const original=[...rb.glassProxy.entries()].find(([,p])=>p===output)?.[0];identity=original?.geometry===g&&original.material===output.material;rawCount=1;matches=total=(ii?.length??attrs.position.count);}
else for(const sp of spans){const arr=srcs.get(sp.owner),at=consumed.get(sp.owner)||0,o=arr[at];consumed.set(sp.owner,at+1);rawCount++;const src=o.geometry,I=src.index?.array,srcp=src.attributes.position;for(let k=sp.start*3,j=0;k<sp.end*3;k++,j++){const i=ii?ii[k]:k,h=I?I[j]:j;total++;if(sameVertex(attrs.position,i,srcp,h)&&sameVertex(attrs.normal,i,src.attributes.normal,h)&&sameVertex(attrs.color,i,src.attributes.color,h)&&attrs.uv.getX(i)===src.attributes.uv.getX(h)&&attrs.uv.getY(i)===src.attributes.uv.getY(h))matches++;}}
mapChecks.push({material:output.material.name,owners:spans.length,sourceMeshes:rawCount,totalCornerAttributeTuples:total,exactTuples:matches,identity,pass:matches===total&&identity});}
const bore=[];for(let o of qc.parts)for(const h of o.userData.rfBores||[]){rc.near=0;rc.far=1;const dir=new T.Vector3(0,0,-1);rc.set(new T.Vector3(h.x,h.y,h.z+.4),dir);let inside=rc.intersectObject(o,false).length;rc.set(new T.Vector3(h.x+h.r+.006,h.y,h.z+.4),dir);let rim=rc.intersectObject(o,false).length;bore.push({owner:o.parent.name,part:o.name,centerBlocked:inside>0,adjacentRimHits:rim,diameterM:2*h.r});}
const out={source,bore,sourceBatch:rb.receipt,batchExact:mapChecks,sameOriginal,sameRng,before,after,partHash,orientedCount:oriented.length,badOriented,allJoints:mates.length,jointRoles:byRole,failures,negative,protectedHits,forbiddenHits,overlayOld,otherConnections:surr,glassRays,cableCount:poseProof.accepted,partsGlass:glass,
limit:'Closed signed manifold check, declared mating-pair triangle contacts, displacement negatives and all new-versus-cable surface pairs; not a complete collision proof of all unrelated existing meshes.'};
fs.writeFileSync('audit-fabric.json',JSON.stringify(out,null,2));console.log(JSON.stringify({source:source.counts,parts:source.parts,tris:source.triangles,glass:source.glazing,badOriented,byRole,failures:failures.slice(0,12),protectedHits,negative,sameOriginal,sameRng},null,2));
