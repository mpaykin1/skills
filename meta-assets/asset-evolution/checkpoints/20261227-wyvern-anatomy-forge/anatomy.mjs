// Controlled source-derived anatomical variations for a verified, already rigged Tailfin mesh.
// No new movement or rig. Source files remain immutable. Original index, skin and all morphs retained.
export const profiles=Object.freeze([
  Object.freeze({name:'reference',claw:0,tooth:0,tail:0,iris:'source'}),
  Object.freeze({name:'iron-talon',claw:.16,tooth:.07,tail:.13,iris:'amber'}),
  Object.freeze({name:'forest-fang',claw:-.12,tooth:-.075,tail:-.16,iris:'emerald'}),
  Object.freeze({name:'glacier-bite',claw:.085,tooth:.04,tail:.08,iris:'ice'})
]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), smooth=(a,b,v)=>{let u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)};
const hash=(i,seed)=>{let h=Math.imul(i+1,0x9e3779b1)^Math.imul(seed+17,0x85ebca6b);h=Math.imul(h^(h>>>16),0x7feb352d);return ((h^(h>>>15))>>>0)/4294967295};
function base64(s){let a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b}
function meshByName(root,name){let hit=null;root.traverse(o=>{if(o.isSkinnedMesh&&(o.name===name||o.geometry?.name===name||o.material?.name===name)){if(hit&&hit!==o)throw Error('duplicate anatomy mesh '+name);hit=o}});if(!hit)throw Error('missing anatomy mesh '+name);return hit}
function viewAttr(a,i){return[a.getX(i),a.getY(i),a.getZ(i)]}
function checkRecipe(spec){
 if(spec.schema!=='META-Anatomy-1'||!['Ironback','Needlewing','Crownback','Reedclaw'].includes(spec.name)||!Array.isArray(spec.records)||spec.counts.tooth!==72)throw Error('invalid source recipe');
 const raw=base64(spec.entriesB64),dv=new DataView(raw.buffer);if(raw.length!==spec.entriesCount*4)throw Error('invalid semantic table size');
 let last=-1;for(let k=0;k<spec.entriesCount;k++){let p=k*4,index=dv.getUint16(p,true),r=dv.getUint8(p+2),ring=dv.getUint8(p+3);if(index<=last||index>=spec.hornCount||!spec.records[r]||ring>spec.records[r].m)throw Error('invalid source label');last=index}
 return dv;
}
function centerAt(centers,z){
 let lo=0,hi=centers.length-1;if(z<centers[lo][2]||z>centers[hi][2])return null;
 while(hi-lo>1){const m=(hi+lo)>>1;if(centers[m][2]<z)lo=m;else hi=m}
 let a=centers[lo],b=centers[hi],t=clamp((z-a[2])/(b[2]-a[2]),0,1);return[a[0]+t*(b[0]-a[0]),(b[0]-a[0])/(b[2]-a[2])];
}
function copyArray(a){return a.array.slice()}
function restore(a,base){if(a.array.length!==base.length)throw Error('geometry identity changed');a.array.set(base);a.needsUpdate=true}
function getWeight(a,i,j){return [a.getX(i),a.getY(i),a.getZ(i),a.getW(i)][j]}
function bindNames(o){return o.skeleton.bones.map(b=>b.name)}
function tailWeight(o,i){
 const w=o.geometry.attributes.skinWeight,j=o.geometry.attributes.skinIndex;if(!w||!j)return 0;
 let total=0;for(let a=0;a<4;a++){const n=o.skeleton.bones[getWeight(j,i,a)]?.name;if(/^Tail\d+$/.test(n||''))total+=getWeight(w,i,a)}return total;
}
function ancestry(o,i,re){const w=o.geometry.attributes.skinWeight,j=o.geometry.attributes.skinIndex;let sum=0;for(let k=0;k<4;k++)if(re.test(o.skeleton.bones[getWeight(j,i,k)]?.name||''))sum+=getWeight(w,i,k);return sum}
const palettes={amber:[.82,.31,.055],emerald:[.09,.67,.31],ice:[.13,.49,.94]};
const lum=(a)=>a[0]*.2126+a[1]*.7152+a[2]*.0722;
export function createAnatomyForge(THREE,root,spec){
 const dv=checkRecipe(spec);
 const horn=meshByName(root,'Horn'), iris=meshByName(root,'Iris'),hide=meshByName(root,'Hide'),osteoderms=meshByName(root,'Osteoderms');
 if(horn.geometry.attributes.position.count!==spec.hornCount)throw Error('wrong donor topology');
 if(!iris.geometry.attributes.color||!iris.skeleton.bones.some(b=>b.name==='EyeL')||!iris.skeleton.bones.some(b=>b.name==='EyeR'))throw Error('wrong source eyes');
 const targets=[horn,hide,osteoderms],saved=new Map(),irisColor=copyArray(iris.geometry.attributes.color);
 for(const o of targets){let p=o.geometry.attributes.position,n=o.geometry.attributes.normal;
  if(o.geometry.morphAttributes?.position?.length)throw Error('morph surface cannot receive this operation');
  saved.set(o,{p:copyArray(p),n:copyArray(n)});
 }
 // Verify actual donor bone identity for every source-classified horn vertex. No guessed near-head labels.
 let classified={tooth:0,claw:0,rootTip:0},roleIndices={tooth:[],claw:[]},leftClaw=[];
 for(let k=0;k<spec.entriesCount;k++){let off=k*4,i=dv.getUint16(off,true),r=spec.records[dv.getUint8(off+2)],ring=dv.getUint8(off+3);const matches=ancestry(horn,i,new RegExp('^'+r.bone+'$'));
  if(matches<.99)throw Error('source bone mismatch '+r.bone+' '+i+' '+matches);
  classified[r.role]++;roleIndices[r.role].push(i);if(r.role==='claw'&&(/L/.test(r.bone)))leftClaw.push(i);if(ring===0||ring===r.m)classified.rootTip++;
 }
 function reset(){for(const [o,b] of saved){restore(o.geometry.attributes.position,b.p);restore(o.geometry.attributes.normal,b.n)}restore(iris.geometry.attributes.color,irisColor)}
 function apply(config=profiles[0],seed=1){
  const c={...config};if(!Number.isFinite(c.claw)||!Number.isFinite(c.tooth)||!Number.isFinite(c.tail)||Math.abs(c.claw)>.18||Math.abs(c.tooth)>.09||Math.abs(c.tail)>.18||!['source',...Object.keys(palettes)].includes(c.iris)||!Number.isInteger(seed))throw Error('unsafe deformation profile');
  reset();const hp=horn.geometry.attributes.position,hn=horn.geometry.attributes.normal;let report={profile:c.name,seed,teethChanged:0,clawsChanged:0,tailChanged:0,irisChanged:0,blackPupilUnchanged:0,anchorDisplacement:0,maxHornDelta:0,maxTailDelta:0,tailSkinnedSurfaces:{}};
  // Sweep radial thickness variation: exact source ring centres, zero displacement of root and tip.
  // Articulated matrices, skin weights, joint indices, animation clips and index buffer never touched.
  const p=new THREE.Vector3(),normal=new THREE.Vector3(),a=new THREE.Vector3(),tangent=new THREE.Vector3(),npar=new THREE.Vector3();
  const touched=new Set();
  for(let k=0;k<spec.entriesCount;k++){const off=k*4,i=dv.getUint16(off,true),rid=dv.getUint8(off+2),ring=dv.getUint8(off+3),r=spec.records[rid];
   touched.add(i);const amp=r.role==='claw'?c.claw:c.tooth;const q=ring/r.m,env=(ring===0||ring===r.m)?0:Math.sin(Math.PI*q)**2;const scale=1+amp*env*(.72+.28*hash(rid,seed));if(scale===1)continue;
   const ctr=r.rings[ring];p.fromArray(viewAttr(hp,i));a.fromArray(ctr);const x=p.clone().sub(a).multiplyScalar(scale).add(a);const delta=x.distanceTo(p);if(delta===0)continue;
   hp.setXYZ(i,x.x,x.y,x.z);
   tangent.fromArray(r.rings[Math.min(r.m,ring+1)]).sub(new THREE.Vector3().fromArray(r.rings[Math.max(0,ring-1)])).normalize();
   normal.fromArray(viewAttr(hn,i));npar.copy(tangent).multiplyScalar(normal.dot(tangent));
   normal.sub(npar).multiplyScalar(1/scale).add(npar).normalize();hn.setXYZ(i,normal.x,normal.y,normal.z);
   report[r.role==='claw'?'clawsChanged':'teethChanged']++;report.maxHornDelta=Math.max(report.maxHornDelta,delta);
  }
  // Tail only in source mid-tail before rear sail attachment. Preserve z and vertical rest position,
  // shape width in a continuous source centreline field. Blend using original tail skin weights.
  const centers=spec.tailCenters,min=centers[0][2],max=centers.at(-1)[2],span=max-min;
  for(const o of targets){const pos=o.geometry.attributes.position,nor=o.geometry.attributes.normal;let count=0;
   for(let i=0;i<pos.count;i++){if(o===horn&&touched.has(i))continue;let z=pos.getZ(i),x=pos.getX(i);if(z<=min||z>=max||!c.tail)continue;
    const w=tailWeight(o,i);if(w<.75)continue;let q=(z-min)/span;let env=Math.sin(Math.PI*q)**2* smooth(.75,1,w);
    const mid=centerAt(centers,z);if(!mid)continue;const f=1+c.tail*env,dF=c.tail*Math.sin(2*Math.PI*q)*Math.PI/span*smooth(.75,1,w);
    const xp=mid[0]+(x-mid[0])*f,delta=Math.abs(xp-x);if(delta<1e-10)continue;
    pos.setX(i,xp);
    normal.fromArray(viewAttr(nor,i));const deriv=mid[1]*(1-f)+(x-mid[0])*dF;normal.set(normal.x/f,normal.y,normal.z-deriv*normal.x/f).normalize();nor.setXYZ(i,normal.x,normal.y,normal.z);
    report.tailChanged++;count++;report.maxTailDelta=Math.max(report.maxTailDelta,delta);
   }report.tailSkinnedSurfaces[o.name]=count;pos.needsUpdate=true;nor.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
  }
  // Native iris geometry and source fibres preserved. Recolour only chromatic iris, never pupil/black rim.
  const ic=iris.geometry.attributes.color;
  for(let i=0;i<ic.count;i++){const col=viewAttr(ic,i),light=lum(col);if(Math.max(...col)<.045){report.blackPupilUnchanged++;continue}if(c.iris==='source')continue;
    const tint=palettes[c.iris],ratio=light/Math.max(.07,lum(tint)),strength=.83;
    // Original per-vertex radial highlight/luminance pattern, same black pupil and physical cornea.
    const target=tint.map(v=>clamp(v*ratio,0,1));ic.setXYZ(i,...col.map((v,j)=>v*(1-strength)+target[j]*strength));report.irisChanged++;
  }ic.needsUpdate=true;
  for(let k=0;k<spec.entriesCount;k++){const off=k*4,i=dv.getUint16(off,true),r=spec.records[dv.getUint8(off+2)],ring=dv.getUint8(off+3);if(ring!==0&&ring!==r.m)continue;const b=saved.get(horn).p;const d=Math.hypot(hp.getX(i)-b[i*3],hp.getY(i)-b[i*3+1],hp.getZ(i)-b[i*3+2]);report.anchorDisplacement=Math.max(report.anchorDisplacement,d)}
  if(report.anchorDisplacement>1e-6)throw Error('tooth or talon anchor moved');
  root.updateMatrixWorld(true);return report;
 }
 const leftIris=Array.from({length:iris.geometry.attributes.position.count},(_,i)=>i).filter(i=>ancestry(iris,i,/^EyeL$/)>.99);
 function worldFocus(role,sampleBudget=0){
  root.updateMatrixWorld(true);root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update()});
  if(role==='tail'){const b=root.getObjectByName('Tail5');if(!b)throw Error('no tail joint');return b.getWorldPosition(new THREE.Vector3())}
  let o=role==='iris'?iris:horn,ids=role==='iris'?leftIris:role==='claw'?leftClaw:roleIndices.tooth;
  const center=new THREE.Vector3(),v=new THREE.Vector3(),p=o.geometry.attributes.position;
  if(!ids.length)throw Error('no anatomy focus '+role);
  const step=sampleBudget>0?Math.max(1,Math.ceil(ids.length/sampleBudget)):5;for(let j=0;j<ids.length;j+=step){let i=ids[j];v.fromBufferAttribute(p,i);o.applyBoneTransform(i,v);o.localToWorld(v);center.add(v)}
  return center.multiplyScalar(1/Math.ceil(ids.length/step));
 }
 function integrity(){// byte identity of invariant attributes + arrays of clip motion compared by caller
  let h=2166136261;let count=0;const add=a=>{const b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(const v of b){h=Math.imul(h^v,16777619);count++}};
  root.traverse(o=>{if(!o.isSkinnedMesh)return;const g=o.geometry;for(const x of [g.attributes.skinIndex,g.attributes.skinWeight,g.attributes.uv,g.index,...Object.values(g.morphAttributes||{}).flat()])if(x)add(x);});
  return{hash:(h>>>0).toString(16),bytes:count};
 }
 return{apply,reset,integrity,worldFocus,classified,sourceCounts:spec.counts,hindForwardDigits:spec.hindForwardDigits};
}
