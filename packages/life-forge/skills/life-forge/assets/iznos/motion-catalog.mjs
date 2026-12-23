import {fieldHash} from './road-surface.mjs';
const types=Object.freeze({
 'swinging wires':'sway','fluttering cloth':'flutter','moving grass':'sway','windblown litter':'drift',
 'rattling loose parts':'rattle','dripping cracks':'drop','falling concrete dust':'fall',
 'settling structures':'settle','moving branch shadows':'sway','variable droplet fall speed':'drop',
 'leaf vortices':'vortex','local dust eddies':'vortex','broken smoke trails':'drift',
 'разные амплитуды':'amplitude','асинхронность':'asynchronous','непериодическое мерцание':'flicker',
 'порывы ветра':'gust','неритмичные капли':'drop','неравномерное вращение':'rotation',
 'вибрация креплений':'rattle','скользящие капли':'drift','vibrating webs':'rattle',
 'moving loose threads':'flutter','swaying icicles':'sway','windblown sand':'drift',
 'rattling glass':'rattle','pulsing mud bubbles':'bubble','falling snow clumps':'fall'
});
export const motionCatalog=types;
export function createMotion(name,{seed=1,x=0,z=0,strength=1}={}){
 const kind=types[name.toLowerCase()];if(!kind)throw Error('Unsupported motion: '+name);
 const phase=fieldHash(seed,Math.floor(x*7),Math.floor(z*7))*6.28318;
 const h=n=>fieldHash(seed,n,Math.floor(x*13+z*17));
 const noise=t=>{const i=Math.floor(t),f=t-i,s=f*f*(3-2*f);return h(i)*(1-s)+h(i+1)*s;};
 return time=>{
  const gust=.5+.5*noise(time*.61+phase),osc=Math.sin(time*(.8+.45*fieldHash(seed,4,2))+phase);
  const q={angle:0,dx:0,dy:0,dz:0,opacity:1,scale:1,emit:false};
  if(kind==='sway'||kind==='flutter'||kind==='amplitude'||kind==='asynchronous')q.angle=osc*strength*(kind==='flutter'?.22:.09)*(.45+gust);
  if(kind==='rattle')q.angle=(noise(time*18+phase)-.5)*strength*.045;
  if(kind==='drift'){q.dx=Math.sin(phase+time*.33)*strength*.12;q.dy=-time*strength*.035;q.dz=Math.cos(phase+time*.24)*strength*.07;}
  if(kind==='drop'||kind==='fall'){const period=.5+fieldHash(seed,8,3)*1.1,u=(time+phase)%period/period;q.dy=-(u*u)*strength;q.emit=u<.06;q.opacity=1-u*.65;}
  if(kind==='settle')q.dy=-Math.min(.15,time*.002)*strength;
  if(kind==='vortex'){q.dx=Math.cos(time*.8+phase)*strength*.3;q.dz=Math.sin(time*.8+phase)*strength*.3;q.dy=time*.02;}
  if(kind==='flicker')q.opacity=.6+.4*noise(time*9+phase);
  if(kind==='gust')q.angle=osc*gust*strength*.17;
  if(kind==='rotation')q.angle=(time*.4+Math.sin(time*.23+phase)*.19)*strength;
  if(kind==='bubble'){const u=(time+phase)%2/2;q.scale=.5+u*.8;q.opacity=1-u;q.emit=u<.03;}
  return q;
 };
}
