import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {rng} from './surface-forge.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import fs from 'node:fs';import crypto from 'node:crypto';
const scene=new T.Scene(),root=new T.Group();scene.add(root);const m=()=>new T.MeshStandardMaterial({vertexColors:true});const art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),barkwood:m()};const ctx={addProp(){},colliders:[],motionObjects:[],rng,box(){throw Error('unexpected box')},V:(x,y,z)=>new T.Vector3(x,y,z)};
let stats=buildCityArchitecture(T,root,scene,art,materials,ctx);root.updateMatrixWorld(true);const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:32,inheritWorldWeather:false,wet:true});
const hash=(omit=new Set())=>{let h=crypto.createHash('sha256'),n=0;root.traverse(o=>{if(!o.isMesh||omit.has(o))return;n++;h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));for(let [k,a]of Object.entries(o.geometry.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))}if(o.geometry.index)h.update(Buffer.from(o.geometry.index.array.buffer));});return {count:n,hash:h.digest('hex')}};
const initial=hash(),controller=installArcadeMasonryLayers(T,root),selected=new Set(controller.chosen.map(v=>v.o)),candidate=hash(),others=hash(selected);controller.restore();const restored=hash(),othersRestored=hash(selected);controller.apply();const reapplied=hash();
// Dense actual front ray comparison across source caps: never leave added surface ahead of old geometry.
let rayAudit={samples:0,valid:0,uncovered:0,maxOutward:0,maxRecess:0,outwardOver1mm:0,rows:[]};const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
for(let q of controller.chosen){let a=new T.Mesh(q.src,mat),b=new T.Mesh(q.dst,mat);a.updateMatrixWorld(true);b.updateMatrixWorld(true);q.src.computeBoundingBox();let bb=q.src.boundingBox,lo=bb.min,hi=bb.max,ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1),0,10),r={kind:q.r.kind,owner:q.r.owner,tested:0,maxOutward:0,outwardOver1mm:0,missing:0,maxRecess:0};
 for(let i=1;i<18;i++)for(let j=1;j<18;j++){const x=lo.x+(hi.x-lo.x)*i/18,y=lo.y+(hi.y-lo.y)*j/18;ray.ray.origin.set(x,y,hi.z+.5);const h0=ray.intersectObject(a,false),h1=ray.intersectObject(b,false);rayAudit.samples++;if(!h0.length)continue;rayAudit.valid++;r.tested++;if(!h1.length){r.missing++;rayAudit.uncovered++;continue}let d=h0[0].distance-h1[0].distance;r.maxOutward=Math.max(r.maxOutward,d);rayAudit.maxOutward=Math.max(rayAudit.maxOutward,d);if(d>.001){r.outwardOver1mm++;rayAudit.outwardOver1mm++}r.maxRecess=Math.max(r.maxRecess,-d);rayAudit.maxRecess=Math.max(rayAudit.maxRecess,-d);}
 rayAudit.rows.push(r)}
// Existing actual joint profile preservation: boundary strip and closest neighboring physical cap edges.
const seam={stripRays:0,stripMaxDelta:0,missingStrip:0,neighborPairs:0,neighborGapMin:Infinity,neighborGapMax:0,neighborGapDelta:0,samples:[]};
const pp=(g,i)=>new T.Vector3().fromBufferAttribute(g.attributes.position,i);
const edges=(o,g)=>Array.from({length:8},(_,j)=>pp(g,16+j).applyMatrix4(o.matrixWorld));
const dist=(p,a,b)=>new T.Line3(a,b).closestPointToPoint(p,true,new T.Vector3()).distanceTo(p);
const gap=(a,b)=>Math.min(...a.flatMap(p=>b.map((q,j)=>dist(p,q,b[(j+1)%8]))),...b.flatMap(p=>a.map((q,j)=>dist(p,q,a[(j+1)%8]))));
for(let q of controller.chosen){if(!q.src.index||q.src.attributes.position.count!==26)continue;let a=new T.Mesh(q.src,mat),b=new T.Mesh(q.dst,mat);a.updateMatrixWorld(true);b.updateMatrixWorld(true);let ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1),0,10);
 for(let j=0;j<8;j++){let p=pp(q.src,16+j).lerp(pp(q.src,16+(j+1)%8),.5).multiplyScalar(.96);ray.ray.origin.set(p.x,p.y,1);let h0=ray.intersectObject(a,false),h1=ray.intersectObject(b,false);seam.stripRays++;if(!h0.length||!h1.length){seam.missingStrip++;continue;}seam.stripMaxDelta=Math.max(seam.stripMaxDelta,Math.abs(h0[0].distance-h1[0].distance));}
 if(q.r.kind!=='stone-laminated-spall')continue;
 const old=edges(q.o,q.src),now=edges(q.o,q.dst),n=new T.Vector3(0,0,1).transformDirection(q.o.matrixWorld),w=q.o.getWorldPosition(new T.Vector3());let best=null;
 for(const o of q.o.parent.children){if(o===q.o||o.name!=='closed chipped dressed stone'||!o.geometry?.index||o.geometry.attributes.position.count<26)continue;let v=new T.Vector3(0,0,1).transformDirection(o.matrixWorld),p=o.getWorldPosition(new T.Vector3());if(v.dot(n)<.999||w.distanceTo(p)>2)continue;let e=edges(o,o.geometry),d=gap(old,e);if(!best||d<best.d)best={o,e,d};}
 if(best){let d2=gap(now,best.e);seam.neighborPairs++;seam.neighborGapMin=Math.min(seam.neighborGapMin,best.d);seam.neighborGapMax=Math.max(seam.neighborGapMax,best.d);seam.neighborGapDelta=Math.max(seam.neighborGapDelta,Math.abs(best.d-d2));seam.samples.push({owner:q.r.owner,oldGap:best.d,newGap:d2,source:q.r.world,neighbor:best.o.getWorldPosition(new T.Vector3()).toArray()});}
}
mat.dispose();
if(rayAudit.outwardOver1mm||rayAudit.maxOutward>1e-5||rayAudit.rows.filter(q=>q.kind!=='lime-through-flake').some(q=>q.missing)||seam.missingStrip||seam.stripMaxDelta>1e-5||seam.neighborGapDelta!==0)throw Error('actual no-outward/structural-joint source gate failed '+JSON.stringify({ray:{...rayAudit,rows:undefined},seam:{...seam,samples:undefined},bad:rayAudit.rows.filter(q=>q.kind!=='lime-through-flake'&&q.missing)}));
// Actual arch passage ray proof (only the matching source group, not broad AABBs).
const aperture={pairs:[],openChecks:0,solidChecks:0,openClear:0,solidBlocked:0,exactCount:0,maxDistanceDelta:0};
for(let id of [1,2]){const group=root.children.find(o=>o.name==='open stone arcade bay '+id),span=id===1?7.05:6.23,r=(span-1.39)*.5,spring=id===1?4.52:4.34;
 const rows=[];for(let x of [-.65,-.43,-.20,0,.20,.43,.65])for(let y of [-.20,.03,.18,.32,.48])rows.push({x:x*r,y:spring+y*r,open:true});
 for(let x of [-.55,-.30,0,.30,.55])rows.push({x:x*r,y:8.35,open:false});
 const check=()=>rows.map(v=>{let start=new T.Vector3(v.x,v.y,1.5).applyMatrix4(group.matrixWorld),dir=new T.Vector3(0,0,-1).transformDirection(group.matrixWorld),ray=new T.Raycaster(start,dir,0,3);let h=ray.intersectObject(group,true);return h.length?h[0].distance:null});
 controller.restore();const before=check();controller.apply();const after=check();for(let i=0;i<rows.length;i++){const v=rows[i];if(v.open){aperture.openChecks++;if(before[i]===null&&after[i]===null)aperture.openClear++;}else{aperture.solidChecks++;if(before[i]!==null&&after[i]!==null)aperture.solidBlocked++;}
 const eq=before[i]===null?after[i]===null:after[i]!==null;if(eq)aperture.exactCount++;if(before[i]!==null&&after[i]!==null)aperture.maxDistanceDelta=Math.max(aperture.maxDistanceDelta,Math.abs(before[i]-after[i]));aperture.pairs.push({...v,bay:id,before:before[i],after:after[i]});}}
if(aperture.openClear!==aperture.openChecks||aperture.solidBlocked!==aperture.solidChecks||aperture.exactCount!==aperture.pairs.length)throw Error('physical arch aperture/source solid negative gate failed');
const rawBytes=g=>Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength??0);const bytes={before:controller.chosen.reduce((n,q)=>n+rawBytes(q.src),0),after:controller.chosen.reduce((n,q)=>n+rawBytes(q.dst),0),scope:"actual selected source attributes and index byte lengths; not GPU allocation"};
const out={bytes,aperture,seam,rayAudit,initial,candidate,restored,reapplied,others,othersRestored,exactRestore:JSON.stringify(initial)===JSON.stringify(restored),exactReapply:JSON.stringify(candidate)===JSON.stringify(reapplied),untouchedExact:JSON.stringify(others)===JSON.stringify(othersRestored),stats,audit:controller.probe()};
fs.writeFileSync('source-test.json',JSON.stringify(out,null,2));console.log({counts:out.audit.counts,skip:out.audit.skipped,closed:out.audit.allClosed,exact:[out.exactRestore,out.exactReapply,out.untouchedExact],tris:[out.audit.trianglesBefore,out.audit.trianglesAfter]});
