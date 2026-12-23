import {fieldHash} from './road-surface.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
export function correlatedMotion({seed=1,x=0,z=0,type='foliage',wind=1,wet=0}={}){
 const p=fieldHash(seed,Math.floor(x*3),Math.floor(z*3))*6.28318;
 const f=type==='wire'?.77:type==='cloth'?.42:type==='drip'?1.8:1.13;
 return time=>{const gust=.64+.36*Math.sin(time*.19+p*.7)+.14*Math.sin(time*.53-p);const v=Math.sin(time*f+p)*.66+Math.sin(time*f*1.91-p*.4)*.23+Math.sin(time*f*.41+p*2)*.11;
  return {angle:v*wind*gust*(type==='wire'?.09:type==='cloth'?.18:.13),offset:wet*gust*.015,visible:type==='drip'?Math.sin(time*f+p)>.88:true};};
}
export function weatherResponse(history,{rain=0,wind=0,temperature=.5,dt=1}={}){
 const next={...history};next.wet=clamp((history.wet||0)+rain*dt*.32-(1-rain)*dt*(.035+.08*temperature));
 next.dirt=clamp((history.dirt||0)+next.wet*dt*.003-wind*dt*.0005);
 next.fatigue=clamp((history.fatigue||0)+Math.abs(wind)*dt*.0003+Math.max(0,1-temperature)*next.wet*dt*.0004);
 return next;
}
export function irregularStain({seed=1,x=0,z=0,kind='rust',length=1,gravity=[0,1],steps=9}={}){
 const path=[];let px=x,pz=z;for(let i=0;i<steps;i++){
  const h=fieldHash(seed,i,Math.floor(x*19+z*13));
  px+=gravity[0]*length/steps+(h-.5)*length*.08;pz+=gravity[1]*length/steps+(fieldHash(seed,i,9)-.5)*length*.07;
  path.push([px,pz]);}return {kind,path,width:.01+.04*fieldHash(seed,steps,2)};
}
