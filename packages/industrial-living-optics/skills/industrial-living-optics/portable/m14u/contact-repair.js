// META WINTER FIGHT CONTACT — source-only correction. The authored joints, clip samples and xz trajectories remain authoritative.
const fightSoleCache=new WeakMap();
function fightSoleVertices(shoe){
 let cached=fightSoleCache.get(shoe);if(cached)return cached;
 shoe.updateWorldMatrix(true,true);let inverse=shoe.matrixWorld.clone().invert(),p=V(),data=[],seen=new Set();
 shoe.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry?.attributes.position)return;
  const m=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld),pos=o.geometry.attributes.position;
  for(let k=0;k<pos.count;k++){p.fromBufferAttribute(pos,k).applyMatrix4(m);
   const key=[p.x,p.y,p.z].map(x=>Math.round(x*1e6)).join(':');
   if(!seen.has(key)){seen.add(key);data.push(p.x,p.y,p.z);}
  }
 });cached=new Float32Array(data);fightSoleCache.set(shoe,cached);return cached;
}
function fightFootSupport(i,feet,yaw){
 const ground=terrainHeights.get(sceneA),a=fightActors[i],sy=Math.sin(yaw),cy=Math.cos(yaw);
 for(let j=0;j<2;j++){
  const f=feet[j],l=a.legs[j],local=fightSoleVertices(l.shoe),q=yaw+l.side*.07,s=Math.sin(q),c=Math.cos(q),x0=f.x-.050*sy,z0=f.z-.050*cy,y0=f.y-.008,lift=Math.max(0,f.y-ground(f.x,f.z)-.081);let support=Infinity;
  for(let k=0;k<local.length;k+=3){const x=x0+c*local[k]+s*local[k+2],z=z0-s*local[k]+c*local[k+2],gap=y0+local[k+1]-ground(x,z);support=Math.min(support,gap);}
  if(Number.isFinite(support))f.y+=lift+.001-support;
 }
 return feet;
}
function fightVisibleSurfaceMin(a){
 const ground=terrainHeights.get(sceneA),p=V();let minimum=Infinity;
 a.o.updateMatrixWorld(true);a.o.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  let node=o;while(node!==a.o){if(!node.visible)return;node=node.parent;}
  const v=o.geometry.attributes.position;
  for(let k=0;k<v.count;k++){p.fromBufferAttribute(v,k).applyMatrix4(o.matrixWorld);minimum=Math.min(minimum,p.y-ground(p.x,p.z));}
 });return minimum;
}
