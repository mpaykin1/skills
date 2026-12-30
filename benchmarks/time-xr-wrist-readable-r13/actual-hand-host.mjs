// Actual source hands in R4 world, independent rigid root activation only.
// Viewmodel collision gate is conservative world AABB vs real triangle AABBs.
// No false world clips, no source finger animation claim.
import {parseHandGLB,evaluate,mul,cpuSkin} from './hand-skin-core.mjs';
import {installDigitRig} from './source-digit-rig.mjs';
import {createHandViewmodel} from './raw-webgl2-viewmodel.mjs';
const tr=(x,y,z)=>new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
function rx(a){let c=Math.cos(a),s=Math.sin(a);return new Float64Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])}
function ry(a){let c=Math.cos(a),s=Math.sin(a);return new Float64Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])}
function rz(a){let c=Math.cos(a),s=Math.sin(a);return new Float64Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])}
const sc=(a,b,c)=>new Float64Array([a,0,0,0,0,b,0,0,0,0,c,0,0,0,0,1]);
function transform(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
function bounds(pts){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let p of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}return{lo,hi}}
function corners(b){return Array.from({length:8},(_,i)=>[i&1?b.hi[0]:b.lo[0],i&2?b.hi[1]:b.lo[1],i&4?b.hi[2]:b.lo[2]])}
function overlap(a,b,pad=0){return [0,1,2].every(k=>a.lo[k]-pad<=b.hi[k]&&a.hi[k]+pad>=b.lo[k]);}
function poseBox(asset,pose){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let a of asset.primitives){let P=cpuSkin(a,pose);for(let i=0;i<P.length;i+=3)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],P[i+j]);hi[j]=Math.max(hi[j],P[i+j]);}}return{lo,hi}}
export function clearWorld(box,instances,groundAt){
 let tested=0,reason=null;for(let ins of instances){if(!overlap(box,ins,.015))continue;let I=ins.asset.I,P=ins.world;
 for(let chunk of ins.chunks){if(!overlap(box,chunk,.015))continue;
  for(let i=chunk.f;i<chunk.f+chunk.count;i+=3){let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,testedBox={lo:[0,1,2].map(k=>Math.min(P[a+k],P[b+k],P[c+k])),hi:[0,1,2].map(k=>Math.max(P[a+k],P[b+k],P[c+k]))};tested++;
   if(overlap(box,testedBox,.015)){reason=ins.d.name;return{ok:false,reason,tested};}}}}
 // Same actual piecewise triangular ground grid as source. Full overlapped
 // cells bound terrain even when extrema fall outside the hand envelope.
 const axis=Array.from({length:181},(_,i)=>{let a=(i/180-.5)*2;return a*72+a*Math.pow(Math.abs(a),9)*135});
 if(box.lo[0]<axis[0]||box.hi[0]>axis.at(-1)||box.lo[2]<axis[0]||box.hi[2]>axis.at(-1))return {ok:false,reason:'terrain bounds',tested};
 let peak=-Infinity;
 for(let i=0;i<180;i++)if(axis[i]<=box.hi[0]&&axis[i+1]>=box.lo[0])for(let j=0;j<180;j++)if(axis[j]<=box.hi[2]&&axis[j+1]>=box.lo[2])for(let x of [axis[i],axis[i+1]])for(let z of [axis[j],axis[j+1]])peak=Math.max(peak,groundAt(x,z));
 if(!Number.isFinite(peak)||box.lo[1]<peak+.015)return {ok:false,reason:'terrain clearance',tested};
 return {ok:true,reason:null,tested,groundGap:box.lo[1]-peak};
}
function makeMatrix(i,k,aspect,idleRoll=0){
 const s=i===0?.57:.249375,mir=i===0?1:-1,x=(i===0?-1:1)*Math.min(.23,aspect*.22),y=-.24+(.10+.03*i)*k,z=-.67-.055*k;
 return mul(tr(x,y,z),mul(rz((i===0?-.20:.20)+(i===0?.20:-.13)*k),mul(rx(.70+(i===0?.28:-.18)*k),mul(ry((i===0?.09:-.09)+(i===0?-.03:.22)*k),mul(rz((i===0?-.62:.62)*k+idleRoll),sc(mir*s,s,s))))));
}
const srcNames=['Robo-Hand-2K.glb','SciFi-Hand-Glove-2K.glb'];
export async function initActualHandHost(gl,loadBytes,groundAt){
 // Source identity verified outside this function before loading, exact
 // runtime UV0 candidates. Local QA provider; production must embed assets.
 const assets=await Promise.all(srcNames.map(async n=>parseHandGLB(await loadBytes(n))));
 const rigs=assets.map(a=>installDigitRig(a)),localBounds=rigs.map(r=>r.originalBounds);
 const vm=await createHandViewmodel(gl,assets);let phases=[0,0],enabled=true,rigEnabled=true,digitsEnabled=true,qaFreeze=false,idleTime=0,last=null;
 function tick(dt,probe){
  if(!qaFreeze)idleTime+=Math.max(0,dt);
  let targets=[probe.rate!==0?1:0,probe.fx.rate!==1?1:0];
  for(let i=0;i<2;i++){let d=targets[i]-phases[i],step=Math.min(Math.abs(d),Math.max(0,dt)*2.5);phases[i]+=Math.sign(d)*step;}
 }
 function draw({camera,invView,instances,aspect,probe,inspect,sample}){
  if(!enabled||inspect){last={enabled,inspect,phases:[...phases],draws:0};return last;}
  // Actual scene lamps contribute in camera space; outdoor ambient from
  // source scene's motivated cool sky. No geometrical blocker bypass.
  const sky=[.16,.20,.26],lights=[{p:[0,.45,-.08],c:[1.1,1.18,1.28]},{p:[-.55,.2,-.45],c:[.52,.45,.36]},{p:[.55,.38,-.92],c:[.22,.25,.29]}];
  for(let i=0;i<Math.min(3,sample.lights.length);i++){let l=sample.lights[i],p=transform(camera.MV,l.position),d=Math.hypot(...p),gain=Math.max(0,Math.min(.8,l.intensity/(1+d*d)));lights[i].c=lights[i].c.map((c,k)=>c+l.color[k]*gain);}
  const evidence=[],gesturePhases=[];
  const slots=assets.map((a,i)=>{
   let wave=idleTime*2.2+i*2.6,idle=qaFreeze?0:(.18+.44*(.5+.5*Math.sin(wave))),phase=rigEnabled?Math.max(phases[i],idle*(1-phases[i])):0,wrist=rigEnabled&&!qaFreeze?.36*Math.sin(wave+.7)*(1-phases[i]):0;gesturePhases.push(phase);let pose=rigs[i].pose(i,phase,wrist,digitsEnabled),m=makeMatrix(i,phases[i],aspect,qaFreeze?0:.16*Math.sin(wave)*(1-phases[i])),cm=bounds(corners(pose.box).map(p=>transform(m,p))),wm=bounds(corners(pose.box).map(p=>transform(mul(invView,m),p)));
   let clearance=cm.hi[2]<-.09?clearWorld(wm,instances,groundAt):{ok:false,reason:'near plane',tested:0};
   evidence.push({role:i===0?'bridge restore':'district clock',near:-cm.hi[2],worldBounds:wm,...clearance});
   return {asset:i,slot:{asset:a,getPose:()=>pose},matrix:m,lights,clearanceConfirmed:clearance.ok,emissiveGain:1+phases[i]*.20};
  });
  const c=vm.draw({projection:camera.PR,slots,ambient:sky,exposure:1.35});last={enabled,rigEnabled,digitsEnabled,phases:[...phases],gesturePhases,idleTime,qaFreeze,...c,evidence,rigs:rigs.map(r=>({scale:r.scale,counts:r.counts,weighted:r.weighted,rootOnly:r.rootOnly,vertices:r.vertices})),sourceTriangles:assets.map(a=>a.primitives.reduce((s,q)=>s+q.I.length/3,0)),actualClock:{bridge:probe.age,bridgeRate:probe.rate,fx:probe.fx.tick,fxRate:probe.fx.rate}};
  return last;
 }
 return {tick,draw,probe:()=>last,setEnabled:v=>enabled=!!v,setRig:v=>rigEnabled=!!v,setDigits:v=>digitsEnabled=!!v,setPhases:(a,b)=>{qaFreeze=true;phases=[Math.max(0,Math.min(1,a)),Math.max(0,Math.min(1,b))]},setIdleTime:t=>{qaFreeze=false;idleTime=t;phases=[0,0]},reset:()=>{qaFreeze=false;idleTime=0;phases=[0,0]},dispose:vm.dispose,localBounds};
}
