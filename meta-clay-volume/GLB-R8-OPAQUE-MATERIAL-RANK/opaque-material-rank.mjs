// Independently authored source-preserving import helper, scoped to Three r185 opaque unique materials.
// Preserve the caller's actual material creation rank, not global painter order or numeric source IDs.
export function stageOpaqueMaterials(T,pairs,create,validate){
 if(String(T.REVISION)!=='185'||!Array.isArray(pairs)||typeof create!=='function'||typeof validate!=='function')throw Error('renderer/source contract');
 const sourceIds=new Set(),imported=new Set(),rank=[];
 for(const p of pairs){const {source,target}=p;
  if(!source?.isMesh||!target?.isMesh||source===target||imported.has(target)||Array.isArray(source.material)||Array.isArray(target.material))throw Error('unique paired mesh contract');
  const m=source.material;if(!m?.isMaterial||sourceIds.has(m.id)||!m.visible||m.transparent||m.transmission>0||!m.depthTest||!m.depthWrite)throw Error('unique opaque source material contract');
  sourceIds.add(m.id);imported.add(target);rank.push(p)
 }
 rank.sort((a,b)=>a.source.material.id-b.source.material.id);
 const staged=[];try{for(const p of rank){const old=p.target.material;const next=create(p.source,p.target);if(!next?.isMaterial||next===old||next===p.source.material||staged.some(x=>x.next===next))throw Error('independent material allocation required');
   staged.push({...p,old,next});if(!validate(p.source,p.target,next))throw Error('original physical/material validation failed');
   if(staged.length>1&&next.id<=staged.at(-2).next.id)throw Error('allocation rank mismatch');
 }}catch(e){for(const p of staged)p.next.dispose();throw e}
 // Caller validates full scene render queues, relative ranks vs other materials, source snapshots, all passes before publication.
 return staged;
}
