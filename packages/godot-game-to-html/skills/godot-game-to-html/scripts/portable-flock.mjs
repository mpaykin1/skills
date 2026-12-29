// Based on the steering and neighbor calculations in Sebastian Lague, Boids (MIT).
// Pinned fdda4db1368df92fbacd8a644bbe6dc61d705441. License: ../references/BOIDHELPER-MIT.txt.
// Independent CPU runtime: spatial hash, synchronous stepping, robust zero distances,
// bounded turn acceleration, swept obstacle callback, and no renderer ownership.
import {fibonacciDirections} from './fibonacci-directions.mjs';
const defaults={minSpeed:2,maxSpeed:5,perceptionRadius:2.5,avoidanceRadius:1,maxSteerForce:3,
 alignWeight:1,cohesionWeight:1,separateWeight:1,targetWeight:1,boundsRadius:.27,
 avoidCollisionWeight:10,collisionAvoidDst:5,rayCount:48};
const norm=(x,y,z)=>Math.hypot(x,y,z);
function unit(x,y,z){let d=norm(x,y,z); return d>1e-10?[x/d,y/d,z/d]:[0,0,0]}
function limit(x,y,z,m){let d=norm(x,y,z);return d>m&&d>0?[x*m/d,y*m/d,z*m/d]:[x,y,z]}
const key=(x,y,z)=>x+','+y+','+z;
function finite3(a){return a&&a.length===3&&Array.from(a).every(Number.isFinite)}
export class PortableFlock{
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
export function applyFlockTransforms(flock,objects,orient=null){
 if(objects.length!==flock.count)throw new RangeError('object count');
 for(let i=0;i<objects.length;i++){let a=i*3,o=objects[i];o.position.set(flock.positions[a],flock.positions[a+1],flock.positions[a+2]);
  if(orient)orient(o,flock.velocities.subarray(a,a+3),i)}
}
