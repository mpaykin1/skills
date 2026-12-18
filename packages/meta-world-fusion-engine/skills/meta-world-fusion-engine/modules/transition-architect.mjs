import {terrainTile} from './terrain-stitching.mjs';
import {spatialHash,atmosphere} from './biome-morphing.mjs';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(10+t*(-15+6*t));};
export function transitionArchitect(a,b,{start,end,axis='x',seed=1,bend=6,frequency=.035,cell=4,reverse=false}={}){
 if(![start,end,bend,frequency,cell].every(Number.isFinite)||end<=start||cell<=0||frequency<0||!['x','z'].includes(axis))throw RangeError('Invalid corridor');
 const phase=spatialHash(seed,0)*Math.PI*2;
 const weight=(x,z)=>{const u=axis==='x'?x:z,v=axis==='x'?z:x,t=Math.max(0,Math.min(1,(u-start)/(end-start)));const w=smooth(t+Math.sin(v*frequency+phase)*Math.min(.45,Math.abs(bend)/(end-start))*4*t*(1-t));return reverse?1-w:w;};
 const height=(x,z)=>{const t=weight(x,z);const h=t===0?a.height(x,z):t===1?b.height(x,z):a.height(x,z)*(1-t)+b.height(x,z)*t;if(!Number.isFinite(h))throw Error('Invalid terrain height');return h;};
 const normal=(x,z,e=.1)=>{const dx=(height(x+e,z)-height(x-e,z))/(2*e),dz=(height(x,z+e)-height(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);return [-dx/l,1/l,-dz/l];};
 const field={weight,height,normal};
 function populate(ix,iz,{accept=()=>true,maxSlope=.65}={}){
  const x=(ix+spatialHash(ix,iz,seed))*cell,z=(iz+spatialHash(ix,iz,seed+1))*cell,t=weight(x,z);if(t===0||t===1)return null;
  const source=spatialHash(ix,iz,seed+2)<t?b:a, palette=source.corridorProps||[];if(!palette.length)return null;
  const n=normal(x,z),y=height(x,z);if(Math.hypot(n[0],n[2])/n[1]>maxSlope)return null;
  const prop=palette[Math.floor(spatialHash(ix,iz,seed+3)*palette.length)];const item={id:`${seed}:${ix}:${iz}`,worldId:source.id,asset:prop,position:[x,y,z],yaw:spatialHash(ix,iz,seed+4)*Math.PI*2};return accept(item)?item:null;
 }
 return {...field,tile:(ix,iz,options)=>terrainTile(field,ix,iz,options),populate,environment:(x,z)=>atmosphere(a.environment||{},b.environment||{},weight(x,z))};
}
