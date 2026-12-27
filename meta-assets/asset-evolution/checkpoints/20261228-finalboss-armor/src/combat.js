// The same world-space segment poses the weapon and tests contact at 120Hz.
const clamp=x=>Math.max(0,Math.min(x,1))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const reach={0:[4.34,3.77,.21],1:[3.73,2.45,.57],3:[2.32,.99,.096],5:[3.9,2.66,.39],8:[2.1,.42,.32],11:[2.46,1,.16]}
// Offset of the second gauntlet, measured on the impact animation clock.
export const echoDelay=setting=>.24+setting*.82
export const melee=i=>Object.hasOwn(reach,i)
export function engage(start,q,id,bow=false){
 let dx=start.x-q.x,dz=start.z-q.z,d=Math.hypot(dx,dz)
 if(!d){dx=-1;d=1}
 const gap=reach[id][0]+(bow?1.06:0)
 let x=q.x+gap*dx/d,z=q.z+gap*dz/d
 if(Math.hypot(x,z)>11.3){
  const m=Math.hypot(q.x,q.z)||1
  x=q.x-gap*q.x/m;z=q.z-gap*q.z/m
 }
 return {x,z}
}
export function sweep(a,p,q,small,bow=false){
 const u=clamp(a.age/a.delay),[gap,len,radius]=reach[a.kind]
 const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1
 const x=dx/d,z=dz/d,scale=small?.52:1
 // The head pivots around the waist on a deep bow.
 const offset=bow?1.06:0,cx=q.x-x*offset,cz=q.z-z*offset
 const head=(bow?1.44:2.24)*scale
 const stage=smooth((u-.34)/.66),angle=(1-stage)*1.74-.43*stage
 const forward=Math.min(1.52,gap-.62),side=.65*(1-stage)
 let start={x:p.x+x*forward-z*side,y:head+.25+(1-stage)*(3.46-head),z:p.z+z*forward+x*side}
 const dir={x:x*Math.cos(angle),y:Math.sin(angle),z:z*Math.cos(angle)}
 const toHead=(cx-start.x)*dir.x+(head-start.y)*dir.y+(cz-start.z)*dir.z
 const along=Math.min(len,Math.max(a.kind===1?2.24:a.kind===5?2.48:.18,toHead))
 const tip={x:start.x+dir.x*along,y:start.y+dir.y*along,z:start.z+dir.z*along}
 const gapToHead=Math.hypot(cx-tip.x,head-tip.y,cz-tip.z)
 const factor=Math.min(1,.255*scale/(gapToHead||1))
 const spark={x:cx+(tip.x-cx)*factor,y:head+(tip.y-head)*factor,z:cz+(tip.z-cz)*factor}
 return {start,dir,tip,spark,along,u,contact:u>.52&&gapToHead<radius+.255*scale}
}
export function equipKit(k,id){
 if(!k.weapons.includes(id))k.weapons.push(id)
 k.stowed=false;k.oils[k.id]=k.coat;k.id=id;k.coat=k.oils[id]||0
}
export function prepareKit(k){
 k.weapons??=[k.id]
 k.calls??=k.call==='wave'?['wave']:['wave',k.call]
 k.oils??={[k.id]:k.coat}
 k.rings??=k.ring<0?[]:[k.ring]
 k.buffs??=[]
 return k
}
export const wears=(k,i)=>k.rings.includes(i)
export function toggle(list,item){
 if(list.includes(item))list.splice(list.indexOf(item),1)
 else list.push(item)
 return list.includes(item)
}
