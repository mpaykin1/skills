// Run against the ORIGINAL engine's existing __isle handle after boot.
// Read-only: do not spawn, animate, teleport, alter geometry or invoke debug cheats.
export function collectRuntimeInventory(engine){
 if(!engine?.REG||!engine?.ASH?.MODELS||!engine?.TREE)throw Error('Original engine not ready');
 const registry=Object.fromEntries(Object.entries(engine.REG).map(([key,reg])=>[key,[...reg.keys()]]));
 const models=engine.ASH.MODELS.map(d=>({
   id:d.id,name:d.name,category:d.cat,voxel_step:d.vs,modes:[...d.modes],animated:typeof d.anim==='function',
   parts:d.parts.map(p=>({name:p.name,parent:p.parent,joint:[...p.joint],grid:{origin:[p.grid.x0,p.grid.y0,p.grid.z0],size:[p.grid.w,p.grid.h,p.grid.d],occupied:p.grid.count()}}))
 }));
 const structures=(engine.world?.structures??[]).map(s=>({id:s.id??null,kind:s.kind??null,x:s.x,y:s.y,z:s.z,scale:s.s??1,rotation:s.rot??0}));
 return {registry,models,structures,tree:{stage:engine.TREE.Q.stage,phase:engine.TREE.Q.phase,planted:engine.TREE.Q.planted},activeEnemies:(engine.foes??[]).map(f=>({id:f.type,model:f.def?.ash??null,state:f.state})),activeNPCs:(engine.npcs??[]).map(n=>({id:n.def.id,art:n.def.art,hidden:!!n.hid})),limitations:['One snapshot is not full campaign coverage','No animation or collision quality assertion','No renderer path inferred from model definition alone']};
}
