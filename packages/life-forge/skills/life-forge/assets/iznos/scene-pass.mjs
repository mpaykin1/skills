import {fieldHash} from './road-surface.mjs';
// Idempotent visual pass. Existing render geometry and collider remain owned by the game.
export function applySceneWear(root,{seed=1,THREE,select=()=>true,budget=1000}={}){
 if(!root?.traverse||!THREE)throw Error('scene and THREE required');let changed=0,skipped=0;
 root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry?.attributes?.position||!select(mesh)||mesh.userData.organicWear){return;}
  if(changed>=budget||mesh.isSkinnedMesh||mesh.isInstancedMesh){skipped++;return;}
  const source=mesh.geometry,p=source.attributes.position;
  if(p.count>12000){skipped++;return;}
  const g=source.clone(),v=g.attributes.position,id=fieldHash(seed,Math.round(mesh.position.x*10),Math.round(mesh.position.z*10),changed);
  g.computeBoundingBox();const box=g.boundingBox,span=box.max.clone().sub(box.min),amp=Math.min(.045,Math.max(.002,Math.min(span.x||1,span.y||1,span.z||1)*.035));
  for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
   const wave=Math.sin(x*2.7+z*1.3+id*31)*.62+Math.sin(x*7.9-z*4.1+id*17)*.38;
   v.setXYZ(i,x+amp*.35*wave,y+amp*.36*Math.sin(x*3.1+z*2.9+id*9),z+amp*.32*wave);}
  v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();mesh.geometry=g;mesh.userData.organicWear={source,seed};changed++;
 });return {changed,skipped,restore(){root.traverse(m=>{const w=m.userData?.organicWear;if(!w)return;m.geometry.dispose();m.geometry=w.source;delete m.userData.organicWear;});}};
}
