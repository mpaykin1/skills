// Transactional replacement of one static Rapier trimesh collider after geometric damage.
export function replaceStaticCollider({world,body,oldCollider,geometry,THREE}={}){
 if(!world||!body||!geometry||!THREE)throw Error('world, body, geometry and THREE required');
 const p=geometry.attributes.position,ix=geometry.index,vertices=new Float32Array(p.array),indices=ix?new Uint32Array(ix.array):Uint32Array.from({length:p.count},(_,i)=>i);
 if(indices.length<3||indices.length%3)throw Error('invalid triangle mesh');
 const rapier=world.RAPIER||globalThis.RAPIER;if(!rapier?.ColliderDesc?.trimesh)throw Error('Rapier API required');
 const desc=rapier.ColliderDesc.trimesh(vertices,indices);let next;
 try{next=world.createCollider(desc,body);if(!next)throw Error('collider creation failed');}
 catch(e){if(next)world.removeCollider(next,true);throw e;}
 if(oldCollider)world.removeCollider(oldCollider,true);
 return next;
}
export function damageContactAgreement({geometry,collider,margin=.08}={}){
 if(!geometry?.attributes?.position||!collider)return {ok:false,reason:'missing geometry/collider'};
 geometry.computeBoundingBox();const a=geometry.boundingBox;
 const c=collider.computeAABB?.();if(!c)return {ok:false,reason:'collider AABB unavailable'};
 const lo=c.mins||c.min,hi=c.maxs||c.max;
 const ok=lo&&hi&&['x','y','z'].every(k=>Math.abs(a.min[k]-lo[k])<=margin&&Math.abs(a.max[k]-hi[k])<=margin);
 return {ok:!!ok,margin};
}
