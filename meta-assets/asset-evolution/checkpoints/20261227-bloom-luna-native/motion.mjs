// MIT upstream Pallav Agarwal, Source/Bloom/Silkwind.cpp Silkmoth, Fly, Rise.
// Exact source wing behavior isolated from the Unreal world/actor hierarchy.
// Neutral driven mode: no steering, no kicks, speed 1, lift 0.
// Root translation/world route deliberately excluded. Hover attitude is retained.
// Wing pivot axes transformed source (Blender x,y,z) to THREE (x,z,-y).
const f=Math.fround, sin=Math.sin, cos=Math.cos, pi=Math.PI;
export const clamp=x=>Math.min(1,Math.max(0,x));
export function ease(a,b,x){const y=clamp((x-a)/(b-a));return y*y*(3-2*y);}
export function pulse(a,b,c,d,x){return ease(a,b,x)*(1-ease(c,d,x));}
const lerp=(a,b,x)=>a+(b-a)*x;
export const MODELS=['Luna','ForeL','HindL','ForeR','HindR'];
export function wingAngle(name,elapsed,t,beat,quiet=0){
 if(name==='Luna')return 0;
 const driven=t>=0, carry=driven?pulse(.084,.94,33.81,34.546,t):0;
 const rear=name[0]==='H',sign=name.endsWith('R')?1:-1;
 const phase=beat-(rear?.467:0);
 let wave=sin(phase)+.092*sin(2*phase+.18);
 const glide=pulse(8.451,9.815,11.922,13.66,t)+pulse(26,27.31,29.9,31.632,t);
 wave=lerp(wave,wave*.46-.28,glide);
 const cup=pulse(.772,1.469,8.18,9.228,t)+pulse(27.951,30.01,33.341,34.28,t);
 wave=lerp(wave,wave*.658+.283,cup);
 const tilt=lerp((24-15*carry)+(rear?28.2:38.1)*wave,41+7*sin(elapsed*3.24),quiet);
 return sign*tilt*pi/180;
}
export function hoverAngles(elapsed){return MODELS.map(n=>wingAngle(n,elapsed,-1,elapsed*18.07));}
export function neutralFlightFrames(hz=120){
 const dt=1/hz,out=[];let beat=0,t=0;
 for(let i=0;i<=Math.floor(34.56*hz);i++){
  out.push({t,beat,angles:MODELS.map(n=>wingAngle(n,t,t,beat))});
  const tempo=lerp(18.07,7.127,ease(.84,2.301,t));beat+=dt*(tempo+.67*cos(.878*t));t+=dt;
 }return out;
}
export function sourceHoverEuler(t){return [4*sin(t*3),94*sin(t*.97)+43,12.7*sin(t*2.39)];}
