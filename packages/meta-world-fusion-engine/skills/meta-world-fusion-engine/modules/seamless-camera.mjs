const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export class SeamlessCamera {
 constructor(host,{response=7,maxSpeed=25,maxFovSpeed=35}={}){this.host=host;this.response=response;this.maxSpeed=maxSpeed;this.maxFovSpeed=maxFovSpeed;this.state=null;}
 snapshot(){return this.state?structuredClone(this.state):null;}
 restore(s){this.state=s?structuredClone(s):null;if(this.state)this.host.apply(this.snapshot());}
 update({position,active,next,weight,dt}){
 const a=this.host.profile(active,position),b=next?this.host.profile(next,position):a;
 for(const p of [a,b])if(!vec(p.offset)||!vec(p.lookOffset)||!Number.isFinite(p.fov))throw Error('Invalid camera profile');
 const t=clamp(weight,0,1),u=t*t*(3-2*t),h=clamp(dt,0,.1),k=1-Math.exp(-this.response*h);
 const mix=(a,b)=>a+(b-a)*u;
 const target={position:position.map((x,i)=>x+mix(a.offset[i],b.offset[i])),look:position.map((x,i)=>x+mix(a.lookOffset[i],b.lookOffset[i])),fov:clamp(mix(a.fov,b.fov),15,110)};
 const s=this.state??target;
 const move=(a,b)=>{const d=b.map((x,i)=>x-a[i]),n=Math.hypot(...d),f=n?Math.min(k,this.maxSpeed*h/n):0;return a.map((x,i)=>x+d[i]*f);};
 const look=move(s.look,target.look);let eye=move(s.position,target.position);
 if(this.host.resolveCollision)eye=this.host.resolveCollision(look,eye);
 if(!vec(eye)||Math.hypot(...eye.map((x,i)=>x-look[i]))<1e-5)throw Error('Invalid camera clearance');
 this.state={position:eye,look,fov:s.fov+clamp((target.fov-s.fov)*k,-this.maxFovSpeed*h,this.maxFovSpeed*h)};this.host.apply(this.snapshot());return this.snapshot();
 }
}
