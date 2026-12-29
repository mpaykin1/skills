/* Vendored from META adapter v1.30.0, portable-flock.mjs + fibonacci-directions.mjs.
MIT License

Copyright (c) 2019 Sebastian Lague

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const MetaFlockLayer=(()=>{
// Adaptation of BoidHelper.cs, Sebastian Lague (MIT), pinned fdda4db1368df92fbacd8a644bbe6dc61d705441.
// Generic directions for flock avoidance rays, not a Unity physics or flock simulation.
function fibonacciDirections(count=300){
 if(!Number.isInteger(count)||count<1||count>65536) throw new RangeError("count");
 const data=new Float32Array(count*3), phi=(1+Math.sqrt(5))/2;
 for(let i=0;i<count;i++){
  const z=1-2*i/count, r=Math.sqrt(Math.max(0,1-z*z)), a=2*Math.PI*phi*i;
  data[3*i]=r*Math.cos(a);data[3*i+1]=r*Math.sin(a);data[3*i+2]=z;
 }
 return data;
}

// Based on the steering and neighbor calculations in Sebastian Lague, Boids (MIT).
// Pinned fdda4db1368df92fbacd8a644bbe6dc61d705441. License: ../references/BOIDHELPER-MIT.txt.
// Independent CPU runtime: spatial hash, synchronous stepping, robust zero distances,
// bounded turn acceleration, swept obstacle callback, and no renderer ownership.

const defaults={minSpeed:2,maxSpeed:5,perceptionRadius:2.5,avoidanceRadius:1,maxSteerForce:3,
 alignWeight:1,cohesionWeight:1,separateWeight:1,targetWeight:1,boundsRadius:.27,
 avoidCollisionWeight:10,collisionAvoidDst:5,rayCount:48};
const norm=(x,y,z)=>Math.hypot(x,y,z);
function unit(x,y,z){let d=norm(x,y,z); return d>1e-10?[x/d,y/d,z/d]:[0,0,0]}
function limit(x,y,z,m){let d=norm(x,y,z);return d>m&&d>0?[x*m/d,y*m/d,z*m/d]:[x,y,z]}
const key=(x,y,z)=>x+','+y+','+z;
function finite3(a){return a&&a.length===3&&Array.from(a).every(Number.isFinite)}
class PortableFlock{
 constructor(positions,velocities,settings={}){
  if(!positions?.length||positions.length%3||positions.length!==velocities?.length||
    !Array.from(positions).every(Number.isFinite)||!Array.from(velocities).every(Number.isFinite))throw new TypeError('finite packed xyz arrays required');
  this.settings={...defaults,...settings};const s=this.settings;
  for(const k of Object.keys(defaults))if(!Number.isFinite(s[k])||s[k]<0)throw new RangeError(k);
  if(!s.perceptionRadius||s.maxSpeed<s.minSpeed||s.avoidanceRadius>s.perceptionRadius||!Number.isInteger(s.rayCount)||s.rayCount<1||s.rayCount>300)throw new RangeError('settings');
  this.count=positions.length/3;this.positions=Float64Array.from(positions);this.velocities=Float64Array.from(velocities);
  this.nextPos=new Float64Array(positions.length);this.nextVel=new Float64Array(positions.length);
  // Original helper's direction axis +Z is the local forward.
  this.rays=fibonacciDirections(s.rayCount);this.stats={neighborChecks:0,blocked:0};
 }
 // sweepSphere(origin,direction,range,radius,index) returns true for any collision on segment.
 // Adapter must use authoritative scene collider geometry. No callback = no obstacle guarantee.
 step(dt,{target=null,sweepSphere=null}={}){
  if(!Number.isFinite(dt)||dt<=0||dt>1/15)throw new RangeError('fixed dt in (0, 1/15] required');
  if(target!==null&&!finite3(target))throw new TypeError('target xyz');
  if(sweepSphere!==null&&typeof sweepSphere!=='function')throw new TypeError('sweepSphere');
  const s=this.settings,p=this.positions,v=this.velocities,n=this.count,sp=s.perceptionRadius,grid=new Map();
  const cells=new Int32Array(n*3);
  for(let i=0;i<n;i++){let a=i*3,x=Math.floor(p[a]/sp),y=Math.floor(p[a+1]/sp),z=Math.floor(p[a+2]/sp);
   if([x,y,z].some(q=>q<-2147483648||q>2147483647))throw new RangeError('world extent');
   cells.set([x,y,z],a);let k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i)}
  let checks=0,blocked=0;
  const pr2=sp*sp,ar2=s.avoidanceRadius*s.avoidanceRadius;
  for(let i=0;i<n;i++){
   let a=i*3,x=p[a],y=p[a+1],z=p[a+2],vx=v[a],vy=v[a+1],vz=v[a+2],forward=unit(vx,vy,vz);
   if(!norm(...forward))forward=[0,0,1];
   let hx=0,hy=0,hz=0,cx=0,cy=0,cz=0,ax=0,ay=0,az=0,neighbors=0;
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
    for(const j of grid.get(key(cells[a]+dx,cells[a+1]+dy,cells[a+2]+dz))||[]){
     if(i===j)continue;checks++;let b=j*3,ox=p[b]-x,oy=p[b+1]-y,oz=p[b+2]-z,d2=ox*ox+oy*oy+oz*oz;
     if(d2>=pr2)continue;neighbors++;let h=unit(v[b],v[b+1],v[b+2]);hx+=h[0];hy+=h[1];hz+=h[2];cx+=p[b];cy+=p[b+1];cz+=p[b+2];
     if(d2<ar2){
      if(d2>1e-10){ax-=ox/d2;ay-=oy/d2;az-=oz/d2}
      else{ // identical positions receive opposite, deterministic separating impulses
       let axis=(Math.min(i,j)+Math.max(i,j))%3,sgn=i<j?-1:1; if(axis===0)ax+=sgn*100;else if(axis===1)ay+=sgn*100;else az+=sgn*100;
      }
     }
    }
   }
   let fx=0,fy=0,fz=0;
   const steer=(X,Y,Z,w)=>{if(w===0||norm(X,Y,Z)<1e-10)return;let d=unit(X,Y,Z);
    let f=limit(d[0]*s.maxSpeed-vx,d[1]*s.maxSpeed-vy,d[2]*s.maxSpeed-vz,s.maxSteerForce);
    fx+=f[0]*w;fy+=f[1]*w;fz+=f[2]*w};
   if(target)steer(target[0]-x,target[1]-y,target[2]-z,s.targetWeight);
   if(neighbors){steer(hx,hy,hz,s.alignWeight);steer(cx/neighbors-x,cy/neighbors-y,cz/neighbors-z,s.cohesionWeight);steer(ax,ay,az,s.separateWeight)}
   const origin=[x,y,z];
   const hit=(d,range)=>sweepSphere&&range>0&&sweepSphere(origin,d,range,s.boundsRadius,i)===true;
   if(hit(forward,s.collisionAvoidDst)){
    let up=Math.abs(forward[1])>.95?[1,0,0]:[0,1,0];
    let right=unit(up[1]*forward[2]-up[2]*forward[1],up[2]*forward[0]-up[0]*forward[2],up[0]*forward[1]-up[1]*forward[0]);
    up=[forward[1]*right[2]-forward[2]*right[1],forward[2]*right[0]-forward[0]*right[2],forward[0]*right[1]-forward[1]*right[0]];
    for(let k=0;k<this.rays.length;k+=3){let [rx,ry,rz]=this.rays.subarray(k,k+3);
     let d=[right[0]*rx+up[0]*ry+forward[0]*rz,right[1]*rx+up[1]*ry+forward[1]*rz,right[2]*rx+up[2]*ry+forward[2]*rz];
     if(!hit(d,s.collisionAvoidDst)){steer(...d,s.avoidCollisionWeight);break}
    }
   }
   vx+=fx*dt;vy+=fy*dt;vz+=fz*dt;
   let speed=norm(vx,vy,vz),dir=speed>1e-10?unit(vx,vy,vz):forward;
   speed=Math.max(s.minSpeed,Math.min(s.maxSpeed,speed));
   // Final swept collision check prevents tunneling; stop if no safe advance.
   if(hit(dir,speed*dt)){speed=0;blocked++}
   this.nextPos.set([x+dir[0]*speed*dt,y+dir[1]*speed*dt,z+dir[2]*speed*dt],a);
   this.nextVel.set(dir.map(t=>t*speed),a);
  }
  [this.positions,this.nextPos]=[this.nextPos,this.positions];[this.velocities,this.nextVel]=[this.nextVel,this.velocities];
  this.stats={neighborChecks:checks,blocked};return this;
 }
}
// Renderer-neutral bridge. Three.js Object3D/Vector3 compatible duck interface;
// no additional physics loop or imposed models. Preserve model orientation via caller transform.
function applyFlockTransforms(flock,objects,orient=null){
 if(objects.length!==flock.count)throw new RangeError('object count');
 for(let i=0;i<objects.length;i++){let a=i*3,o=objects[i];o.position.set(flock.positions[a],flock.positions[a+1],flock.positions[a+2]);
  if(orient)orient(o,flock.velocities.subarray(a,a+3),i)}
}

 const states=new Map(),supported=new Set(['garden','harbor','warrior']);
 function make(id){
  let seed=({garden:17,harbor:51,warrior:81})[id];
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const p=[],v=[],phase=[];for(let i=0;i<33;i++){
   p.push((random()-.5)*8,(random()-.5)*2,(random()-.5)*5);
   v.push(2+random(),(random()-.5)*.4,(random()-.5)*.5);phase.push(random()*6.283);
  }
  return {f:new PortableFlock(p,v,{minSpeed:1.5,maxSpeed:3.6,perceptionRadius:3.3,avoidanceRadius:.7,maxSteerForce:2.5,cohesionWeight:.65,alignWeight:1.05,separateWeight:1.4,targetWeight:1.6}),phase,t:null,acc:0,clock:0};
 }
 function paint(ctx,id,time,w,floor){
  if(!supported.has(id)||!Number.isFinite(time)||w<=0||floor<=0)return;
  let s=states.get(id);if(!s){s=make(id);states.set(id,s);}
  // Existing painter supplies milliseconds. Fixed-step catchup bounded; no new RAF.
  if(s.t!==null&&time>=s.t)s.acc+=Math.min(.1,(time-s.t)/1000);else if(s.t!==null){s=make(id);states.set(id,s);}
  s.t=time;let n=0;while(s.acc>=1/60&&n++<6){s.clock+=1/60;
   let target=[Math.sin(s.clock*.21)*13,Math.sin(s.clock*.36)*1.2,Math.cos(s.clock*.21)*4];
   s.f.step(1/60,{target});s.acc-=1/60;
  }
  const f=s.f,scale=Math.max(.4,Math.min(1.2,w/430));
  ctx.save();ctx.beginPath();ctx.rect(0,0,w,floor*.52);ctx.clip();
  const order=Array.from({length:f.count},(_,i)=>i).sort((i,j)=>f.positions[j*3+2]-f.positions[i*3+2]);
  for(let i of order){let a=i*3,px=f.positions[a],py=f.positions[a+1],pz=f.positions[a+2],dep=Math.max(.6,Math.min(1.4,1-pz*.045));
   let x=w*.5+px*w*.022*dep,y=floor*.23-py*floor*.035*dep+pz*floor*.008;
   let z=scale*dep*(.85+(i%5)*.08),flap=Math.sin(s.clock*(8.5+i%3)+s.phase[i]),heading=Math.atan2(-f.velocities[a+1],f.velocities[a]);
   ctx.save();ctx.translate(x,y);ctx.rotate(heading*.55);ctx.scale(z,z);
   ctx.fillStyle='rgba(23,37,42,.78)';ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(0,-.65);ctx.lineTo(-2,-.3);ctx.lineTo(-3.3,.4);ctx.lineTo(-1,.8);ctx.lineTo(1,.55);ctx.closePath();ctx.fill();
   for(let side of [-1,1]){ctx.beginPath();ctx.moveTo(.6,0);ctx.quadraticCurveTo(-.5,side*(1.7+flap*.75),-3.8,side*(2.7+flap*1.7));ctx.lineTo(-2.3,side*(.9+flap*.45));ctx.lineTo(-.6,side*.35);ctx.closePath();ctx.fill();}
   ctx.restore();
  }
  ctx.restore();
 }
 return {paint};
})();
