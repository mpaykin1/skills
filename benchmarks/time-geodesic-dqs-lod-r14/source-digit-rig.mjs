// Original META source-derived hand skeleton, shared normalized anatomical coordinates.
// Exact original authorized hand meshes are retained. No authored source animation existed.
// Quantized up-to-four-influence weights are generated once from the actual source world positions.
import {packDQ,skinPoint} from './dual-quaternion.mjs';
import {XR_TARGETS} from './xr-donor.mjs';
import {HINTS} from './hints.mjs';
import {evaluate,mul} from './hand-skin-core.mjs';
const I=()=>new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const tr=p=>{let m=I();m.set(p,12);return m};
const sub=(a,b)=>a.map((x,i)=>x-b[i]), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>{let n=Math.hypot(...a);return a.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const transform=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const bounds=()=>({lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
function add(b,p){for(let i=0;i<3;i++){b.lo[i]=Math.min(b.lo[i],p[i]);b.hi[i]=Math.max(b.hi[i],p[i])}}
const corners=b=>Array.from({length:8},(_,i)=>[i&1?b.hi[0]:b.lo[0],i&2?b.hi[1]:b.lo[1],i&4?b.hi[2]:b.lo[2]]);
// Centers from exact source x/z slices and orthographic hinge positions, common scale.
export const DIGITS=[
 {name:'pinky',p:[[-.056,.110,-.205],[-.077,.085,-.251],[-.087,.063,-.287],[-.101,.045,-.325]],angles:[[5,12,9],[5,14,10]]},
 {name:'ring',p:[[-.023,.114,-.220],[-.041,.090,-.280],[-.037,.073,-.334],[-.043,.052,-.378]],angles:[[5,14,10],[5,14,10]]},
 {name:'middle',p:[[.022,.117,-.231],[.018,.088,-.295],[.016,.074,-.348],[.009,.052,-.398]],angles:[[5,14,10],[5,2,1]]},
 {name:'index',p:[[.067,.113,-.228],[.064,.090,-.283],[.064,.069,-.339],[.060,.049,-.389]],angles:[[5,14,10],[5,2,1]]},
 {name:'thumb',p:[[.096,.074,-.126],[.126,.067,-.174],[.141,.041,-.217],[.148,.019,-.258]],angles:[[3,6,5],[3,4,3]]}
];
function axisRotation(axis,theta,pivot){let [x,y,z]=axis,c=Math.cos(theta),s=Math.sin(theta),t=1-c;
 let M=new Float64Array([t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1]);
 return mul(tr(pivot),mul(M,tr(pivot.map(v=>-v))));
}
function lineX(d,z){let p=d.p;if(z>=p[0][2])return p[0][0];for(let j=0;j<3;j++)if(z>=p[j+1][2]){let f=(p[j][2]-z)/(p[j][2]-p[j+1][2]);return p[j][0]+(p[j+1][0]-p[j][0])*f;}return p[3][0]}
// continuous influence partition across anatomical centerlines in XZ with palm root at joint base.
function lineY(d,z){let p=d.p;if(z>=p[0][2])return p[0][1];for(let j=0;j<3;j++)if(z>=p[j+1][2]){let f=(p[j][2]-z)/(p[j][2]-p[j+1][2]);return p[j][1]+(p[j+1][1]-p[j][1])*f;}return p[3][1]}
export function weightsFor(x,y,z,hint=-1){
 if(hint===-2){let w=Math.round(65535*smooth((-.025-z)/.110));return [[0,16,0,0],[65535-w,w,0,0]];}
 const weights=new Float64Array(17),candidates=[];
 let total=0;
 for(let i=0;i<5;i++){
  const def=DIGITS[i],p=def.p;
  let dx=x-lineX(def,z),dy=y-lineY(def,z);
  let avail=smooth((z-p[3][2]+.032)/.022);
  if(i===4)avail*=smooth((x-.067)/.045);
  // Restrict proximal deformation to connected joint region, while distal
  // source geometry must not blend to the palm merely because it is wide.
  let m=hint>=0?(i===hint?1:0):Math.exp(-(dx*dx+.7*dy*dy)/.00020)*avail;
  let base=smooth((p[0][2]+.035-z)/.070);
  candidates.push([m,base]);total+=m;
 }
 if(total<1e-12){let w=Math.round(65535*smooth((-.025-z)/.110));return [[0,16,0,0],[65535-w,w,0,0]];}
 let palm=0;
 for(let i=0;i<5;i++){
  let [m,base]=candidates[i],p=DIGITS[i].p,id=1+i*3,share=m/total;
  // At wrist/palm root retain the original pose. Never feed remote palm
  // material into a digit from an infinitesimal Gaussian tail.
  let activation=base;
  let distal=smooth((-.190-z)/.075);if(hint<0)activation*=distal+(1-distal)*smooth((m-.000001)/.005);
  palm+=share*(1-activation);
  let mass=share*activation;if(mass<1e-12)continue;
  let assigned=false;
  for(let j=1;j<3;j++){
   let mid=p[j][2],h=j===1?.022:.018;
   if(z>mid+h){weights[id+j-1]+=mass;assigned=true;break}
   if(z>=mid-h){let u=smooth((mid+h-z)/(2*h));weights[id+j-1]+=mass*(1-u);weights[id+j]+=mass*u;assigned=true;break}
  }
  if(!assigned)weights[id+2]+=mass;
 }
 let wrist=smooth((-.025-z)/.110);weights[0]=palm*(1-wrist);weights[16]=palm*wrist;
 let sorted=Array.from(weights,(w,i)=>[i,w]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4);
 let n=sorted.reduce((s,p)=>s+p[1],0),q=sorted.map(p=>Math.round(p[1]*65535/n));q[0]+=65535-q.reduce((a,b)=>a+b,0);
 return [sorted.map(p=>p[0]),q];
}
export function installDigitRig(asset){
 const orig=evaluate(asset),all=bounds();let n=0;
 for(const q of asset.primitives){let m=orig.world[q.node],p=q.P;
  for(let i=0;i<p.length;i+=3)add(all,transform(m,[p[i],p[i+1],p[i+2]]));n+=q.count;}
 const scale=(all.hi[2]-all.lo[2])/.7442566379424;
 if(!Number.isFinite(scale)||scale<.95||scale>2.35||Math.abs(all.lo[0]/scale+.126114)>.004||Math.abs(all.lo[2]/scale+.404258)>.004)throw Error('unexpected exact-hand proportions');
 const h=HINTS[scale>1.5?1:0];if(h.length!==asset.primitives.length)throw Error("source hint shape");
 let qi=0;let boneBoxes=Array.from({length:17},bounds),counts=new Uint32Array(17),weighted=0,rootOnly=0;
 for(const q of asset.primitives){
  let runs=h[qi++],hint=new Int8Array(q.count),offset=0;for(let [len,id] of runs){hint.fill(id,offset,offset+len);offset+=len;}if(offset!==q.count)throw Error("source hint count");
  let m=orig.world[q.node],p=q.P,j=new Uint8Array(q.count*4),w=new Uint16Array(q.count*4),moving=0;
  for(let i=0;i<q.count;i++){
   let wp=transform(m,[p[i*3],p[i*3+1],p[i*3+2]]),[ids,ws]=weightsFor(wp[0]/scale,wp[1]/scale,wp[2]/scale,hint[i]),at=4*i;
   j.set(ids,at);w.set(ws,at);let live=false;for(let u=0;u<4;u++){let a=ids[u],c=ws[u];if(c){add(boneBoxes[a],wp);counts[a]++;if(a)live=true;}}if(live)moving++;
  }
  if(moving){q.J=j;q.W=w;q.skin=0;q.runtimeSourceSkin=true;weighted+=moving;}else rootOnly++;
 }
 // Generated runtime palette only. Original source GLB and accessor arrays untouched.
 asset.skins=[{joints:Array.from({length:17},(_,i)=>i),sourceRuntime:true}];
 const rest=orig.world,neutral=new Float32Array(17*16);for(let i=0;i<17;i++)neutral.set(I(),16*i);
 function pose(side,phase,idle=0,digits=true){
  phase=smooth(phase);if(phase<1e-8&&Math.abs(idle)<1e-8)return {world:rest,palettes:[neutral],runtimeActive:false,box:all};
  const matrices=[I()],pal=new Float32Array(17*16);pal.set(matrices[0]);
  const pivot=[.009,.102,-.065].map(v=>v*scale),wr=side===0?phase*16+idle*7:phase*-14+idle*6,sideBend=side===0?phase*-12:phase*13;
  const wrist=mul(axisRotation([1,0,0],wr*Math.PI/180,pivot),axisRotation([0,1,0],sideBend*Math.PI/180,pivot));
  for(let f=0;f<5;f++){
   let d=DIGITS[f],prev=wrist;
   for(let i=0;i<3;i++){
    let pivot=d.p[i].map(v=>v*scale),axis=f===4?norm(cross(sub(d.p[i+1],d.p[i]),[-.7,-1,0])):[-1,0,0];
    let donor=XR_TARGETS[side][f][i],limit=f===4?[3,6,4][i]:[0,32,32][i],factor=(side===0?1:(f===3||f===4?1:0)),angle=Math.max(0,Math.min(limit,-donor[2]*.85))*phase*factor*(digits?1:0);let turn=axisRotation(axis,angle*Math.PI/180,pivot);prev=mul(prev,turn);matrices.push(prev);pal.set(prev,16*(1+f*3+i));
   }
  }
  // Conservative transformed per-bone AABB encloses every LBS convex combination.
  matrices.push(wrist);pal.set(wrist,16*16);let box=bounds();for(let i=0;i<17;i++){let b=boneBoxes[i];if(counts[i])for(let p of corners(b))add(box,transform(matrices[i],p));}
  for(let i=0;i<3;i++){box.lo[i]-=.025*scale;box.hi[i]+=.025*scale;}return {world:rest,palettes:[pal],dq:packDQ(matrices),runtimeActive:true,box};
 }
 return {pose,scale,counts:Array.from(counts),weighted,rootOnly,vertices:n,originalBounds:all,boneBoxes};
}
export function skinRuntime(q,pose){
 const P=q.P,out=new Float32Array(P.length),m=pose.world[q.node],pal=pose.palettes[0];
 for(let i=0;i<q.count;i++){let p=transform(m,[P[3*i],P[3*i+1],P[3*i+2]]);
  if(!pose.runtimeActive||!q.runtimeSourceSkin){out.set(p,3*i);continue}
  if(pose.dq){out.set(skinPoint(p,q.J.subarray(4*i,4*i+4),q.W.subarray(4*i,4*i+4),pose.dq.real,pose.dq.dual),3*i);continue}let o=[0,0,0];for(let u=0;u<4;u++){let w=q.W[4*i+u]/65535;if(!w)continue;let a=q.J[4*i+u],x=transform(pal.subarray(a*16,a*16+16),p);for(let k=0;k<3;k++)o[k]+=w*x[k];}out.set(o,3*i);
 }
 return out;
}
