// Purely static direct architectural shell batches only. Excludes previous nested repair/window geometry, all characters, mechanisms and dynamic effects.
function m14rOptimizeArchitecture(T,scene,world){
 const ownership=new Map(),roots=[];
 scene.traverse(o=>{if(o.isMesh&&o.geometry)ownership.set(o.geometry,(ownership.get(o.geometry)||0)+1)});
 world.traverse(o=>{if(o.isGroup&&(o.userData.industryHouse||o.userData.pickName==='Дом с заснеженной крышей'))roots.push(o)});
 const audit={residential:0,industrial:0,scopeMeshes:0,converted:0,skipped:0,sourceVertices:0,uniqueVertices:0,triangles:0,parts:0,checkedBits:0,beforeBytes:0,afterBytes:0,savedBytes:0,hashCollisions:0,maxProbe:0,records:[],drawsChanged:0,texturesChanged:0};
 for(let root of roots){
  const category=root.userData.industryHouse?'industrial':'residential';audit[category]++;
  for(let o of root.children){
   if(!o.isMesh||o.isInstancedMesh||!o.userData.m12Ranges?.length)continue;
   const g=o.geometry,attrs=g.attributes,r=o.userData.m12Ranges,bytes=Object.values(attrs).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength||0);
   audit.scopeMeshes++;audit.beforeBytes+=bytes;
   if(ownership.get(g)!==1||g.index||g.groups.length||Object.keys(g.morphAttributes).length||g.morphTargetsRelative||g.drawRange.start!==0||g.drawRange.count!==Infinity||o.userData.m14lRanges||Object.keys(attrs).sort().join(',')!=='normal,position,uv'||Object.entries(attrs).some(([k,a])=>a.isInterleavedBufferAttribute||a.normalized||a.usage!==35044||a.version!==0||!(a.array instanceof Float32Array)||a.itemSize!==(k==='uv'?2:3))||attrs.position.count>65535||
     r.some((q,i)=>!Number.isInteger(q.start)||!Number.isInteger(q.end)||q.start!==(i?r[i-1].end:0)||q.end<=q.start)||r.at(-1).end!==attrs.position.count/3){
    audit.skipped++;audit.afterBytes+=bytes;continue;
   }
   const q=m14rIndexArrays(Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,a.array])));
   if(q.saved<=0){audit.skipped++;audit.afterBytes+=bytes;continue;}
   // The exact tuple sequence and semantic partition were verified above. Reuse original bounds and object/material/visibility.
   const next=new T.BufferGeometry();for(let k of ['position','normal','uv'])next.setAttribute(k,new T.BufferAttribute(q.arrays[k],attrs[k].itemSize));
   next.setIndex(new T.BufferAttribute(q.index,1));next.name=g.name;next.userData={...g.userData};if(g.boundingBox)next.boundingBox=g.boundingBox.clone();if(g.boundingSphere)next.boundingSphere=g.boundingSphere.clone();
   o.geometry=next;
   if(o.userData.m12Ranges!==r||next.index.count!==q.count||o.material==null)throw Error('M14r geometry/semantic mismatch');
   g.dispose();
   audit.converted++;audit.sourceVertices+=q.count;audit.uniqueVertices+=q.unique;audit.triangles+=q.count/3;audit.parts+=r.length;audit.checkedBits+=q.checked;audit.afterBytes+=q.after;audit.savedBytes+=q.saved;audit.hashCollisions+=q.collisions;audit.maxProbe=Math.max(audit.maxProbe,q.maxProbe);
   audit.records.push({category,root:root.userData.pickName,first:r[0].name,parts:r.length,triangles:q.count/3,sourceVertices:q.count,uniqueVertices:q.unique,before:q.before,after:q.after,saved:q.saved,checked:q.checked});
  }
 }
 if(audit.beforeBytes-audit.afterBytes!==audit.savedBytes)throw Error('M14r incorrect aggregate bytes');
 return audit;
}
