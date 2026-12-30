// Terrain3D MIT inspired region -> cell -> stable instance organization.
// Actual source: terrain_3d_instancer.cpp, append_location/append_region,
// _update_mmi_by_region, stable LOD master AABB (lines 279-302).
// Implementation authored for META WebGL; no Godot runtime.
export function makeRegionIndex(items,regionSize=64,cellSize=16){
 if(!Array.isArray(items)||!Number.isFinite(regionSize)||!Number.isFinite(cellSize)||cellSize<=0||regionSize%cellSize!==0)throw Error('region shape');
 const regions=new Map(),all=[];
 function node(){return{lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],children:new Map(),entries:[]}}
 function add(box,p){for(let k=0;k<3;k++){box.lo[k]=Math.min(box.lo[k],p.lo[k]);box.hi[k]=Math.max(box.hi[k],p.hi[k])}}
 for(let i=0;i<items.length;i++){let p=items[i];if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Array.isArray(p.lo)||!Array.isArray(p.hi)||p.lo.length!==3||p.hi.length!==3||p.lo.some((v,k)=>!Number.isFinite(v)||!Number.isFinite(p.hi[k])||v>p.hi[k]))throw Error('instance bounds')
  let rx=Math.floor(p.x/regionSize),rz=Math.floor(p.z/regionSize),rkey=rx+','+rz,r=regions.get(rkey);if(!r)regions.set(rkey,r=node());
  let cx=Math.floor((p.x-rx*regionSize)/cellSize),cz=Math.floor((p.z-rz*regionSize)/cellSize),key=cx+','+cz,c=r.children.get(key);if(!c)r.children.set(key,c=node());
  add(r,p);add(c,p);c.entries.push(i);all.push(i);
 }
 function select(matrix,frustum,enabled=true){
  let regionTests=0,cellTests=0,objectTests=0,ids=[],byVariant=new Map();
  if(enabled){for(const r of regions.values()){regionTests++;if(!frustum(r,matrix))continue;for(const c of r.children.values()){cellTests++;if(!frustum(c,matrix))continue;for(const i of c.entries){objectTests++;if(frustum(items[i],matrix))ids.push(i)}}}ids.sort((a,b)=>a-b)}
  else{for(const i of all){objectTests++;if(frustum(items[i],matrix))ids.push(i)}}
  for(const i of ids){let p=items[i],q=byVariant.get(p.variant);if(!q)byVariant.set(p.variant,q=[]);q.push(p)}
  return {ids,byVariant,regionTests,cellTests,objectTests,total:regionTests+cellTests+objectTests};
 }
 return {select,regions:regions.size,cells:[...regions.values()].reduce((n,r)=>n+r.children.size,0)};
}
