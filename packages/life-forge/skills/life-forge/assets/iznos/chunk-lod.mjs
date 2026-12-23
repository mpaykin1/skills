import {instancedRubble} from './pbr-instancing.mjs';
// Deterministic streaming; lower LOD uses a prefix of the same seeded placements.
export function rubbleStreamer(THREE,material,{seed=1,cell=12,radius=4,near=18,far=38,density=3,ground=()=>0,budget=2}={}){
 if(!(cell>0&&near>0&&far>near&&radius>=1&&budget>=1))throw new RangeError('Invalid streaming configuration');
 const group=new THREE.Group(),chunks=new Map();
 function remove(k){const c=chunks.get(k);group.remove(c.asset.group);c.asset.dispose();chunks.delete(k);}
 function update(x,z){const cx=Math.floor(x/cell),cz=Math.floor(z/cell),wanted=new Map();
 for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){const a=cx+i,b=cz+j,k=`${a}:${b}`,ox=(a+.5)*cell,oz=(b+.5)*cell,d=Math.hypot(x-ox,z-oz),old=chunks.get(k),h=cell*.15;
 const level=d<(old?.level===0?near+h:near-h)?0:d<(old?.level===2?far-h:far+h)?1:2; if(d<=radius*cell)wanted.set(k,{k,ox,oz,d,level});}
 for(const k of chunks.keys())if(!wanted.has(k))remove(k);
 let remaining=budget;for(const c of [...wanted.values()].sort((a,b)=>a.d-b.d)){if(chunks.get(c.k)?.level===c.level)continue;if(remaining--<=0)break;
 const count=Math.max(0,Math.floor(cell*cell*density*[1,.35,.08][c.level]));const asset=instancedRubble(THREE,{seed:`${seed}:${c.k}`,count,width:cell,depth:cell,ground:(u,v)=>ground(u+c.ox,v+c.oz)},material);asset.group.position.set(c.ox,0,c.oz);asset.group.traverse(o=>{if(o.isInstancedMesh)o.castShadow=c.level===0;});if(chunks.has(c.k))remove(c.k);group.add(asset.group);chunks.set(c.k,{...c,asset});}
 }
 return {group,update,dispose(){for(const k of chunks.keys())remove(k);}};
}
// Spatial broad phase for active debris. Caller supplies narrow-phase solver.
export function debrisPairs(bodies,cell=1){if(!(cell>0))throw new RangeError('cell');const grid=new Map(),pairs=[],seen=new Set();for(let i=0;i<bodies.length;i++){const {x,y,z,r}=bodies[i];if(![x,y,z,r].every(Number.isFinite)||r<0)continue;for(let a=Math.floor((x-r)/cell);a<=Math.floor((x+r)/cell);a++)for(let b=Math.floor((y-r)/cell);b<=Math.floor((y+r)/cell);b++)for(let c=Math.floor((z-r)/cell);c<=Math.floor((z+r)/cell);c++){const k=`${a}:${b}:${c}`,bucket=grid.get(k)||[];for(const j of bucket){const p=`${j}:${i}`;if(!seen.has(p)){seen.add(p);pairs.push([j,i]);}}bucket.push(i);grid.set(k,bucket);}}return pairs;}
