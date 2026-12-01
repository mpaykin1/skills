// Measured-contact record guard: complements, never replaces Claude check_contacts.py and source-rig validation.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
export const REQUIRED_CLIPS=Object.freeze(["idle","walk","run","start","stop","turn","jump_anticipation","jump_takeoff","jump_air","jump_land","stairs_up","stairs_down","interact","repair","hit","attack","shutdown","recovery"]);
export function verifyContactRecords(clips,required){
 const errors=[],metrics={},limitations=[];
 if(!clips||typeof clips!=="object"||Array.isArray(clips)||!required.length)return {errors:["missing clips or required inventory"],metrics,limitations};
 for(const n of required)if(!Object.hasOwn(clips,n))errors.push("missing clip "+n);
 const finite=Number.isFinite;
 for(const [name,c] of Object.entries(clips)){
  const malformed=()=>errors.push(name+": invalid/missing measured contact data");
  if(!c||!Number.isInteger(c.frames)||c.frames<2||!finite(c.fps)||c.fps<=0||typeof c.loop!=="boolean"||!["ground","air"].includes(c.kind)||!finite(c.speed_mps)||c.speed_mps<0||!Array.isArray(c.feet)||c.feet.length!==c.frames||c.feet.some(f=>!f||["L","R"].some(k=>!Array.isArray(f[k])||f[k].length!==6||!f[k].every(finite)))){malformed();continue}
  if(c.climb&&(!finite(c.climb.step_h)||!finite(c.climb.step_d)||c.climb.step_d<=0)){malformed();continue}
  if(c.stance!=null&&(!Array.isArray(c.stance)||c.stance.length!==c.frames||c.stance.some(f=>!f||["L","R"].some(k=>typeof f[k]!=="boolean")))){malformed();continue}
  const curve=c.speed_curve??Array(c.frames).fill(c.speed_mps);
  if(!Array.isArray(curve)||![c.frames,c.frames+1].includes(curve.length)||curve.some(v=>!finite(v)||v<0)){malformed();continue}
  if(["start","stop","walk","run","stairs_up","stairs_down"].includes(name)&&(!Array.isArray(c.speed_curve)||!Array.isArray(c.stance))){errors.push(name+": locomotion requires measured speed and stance");continue}
  if(c.loop&&(!finite(c.loop_seam_m)||c.loop_seam_m<0)){malformed();continue}
  let slide=0,penetration=0,planted=0,groundFrames=0;
  const slope=c.climb?c.climb.step_h/c.climb.step_d:0;
  // Preserve Claude's reference contact convention (one surface at the heel).
  const surface=q=>-q[1]*slope;
  const low=q=>Math.min(q[2]-surface(q),q[5]-surface(q));
  for(const side of ["L","R"]){
   for(let i=0;i<c.frames;i++){
    const b=c.feet[i][side];
    penetration=Math.max(penetration,-low(b));
    if(c.stance?c.stance[i][side]:low(b)<.035)groundFrames++;
    if(i===0)continue;
    const a=c.feet[i-1][side],isPlanted=c.stance?c.stance[i][side]&&c.stance[i-1][side]:low(a)<.035&&low(b)<.035;
    if(!isPlanted)continue;
    planted++;
    const k=b[2]-surface(b)<b[5]-surface(b)+.02?1:4;
    const vx=(b[k-1]-a[k-1])*c.fps,vy=(b[k]-a[k])*c.fps-curve[i],vz=c.climb?(b[k+1]-a[k+1])*c.fps+curve[i]*slope:0;
    if(c.kind==="ground"&&name!=="turn")slide=Math.max(slide,Math.hypot(vx,vy,vz));
   }
  }
  if(c.kind==="ground"&&planted===0){
   if(name==="jump_takeoff"&&groundFrames>0)limitations.push(name+": only transient contact; verify takeoff/landing in source and runtime");
   else errors.push(name+": no measured consecutive planted samples");
  }
  if(name==="turn")limitations.push("turn: angular contact requires world-space pivot verification; Claude excludes it from translational slide");
  if(c.loop)limitations.push(name+": seam uses exported frame-N measurement; source-rig parity not independently rerun");
  if(slide>.06||penetration>.03||(c.loop&&c.loop_seam_m>.01))errors.push(name+": contact threshold exceeded");
  metrics[name]={slide_mps:slide,penetration_m:penetration,loop_seam_m:c.loop?c.loop_seam_m:null,planted_samples:planted};
 }
 return {errors,metrics,limitations};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const r=verifyContactRecords(JSON.parse(readFileSync(process.argv[2],"utf8")),REQUIRED_CLIPS);
  console.log(JSON.stringify(r,null,2));process.exitCode=r.errors.length?1:0;
 }catch(e){console.error(e.message);process.exitCode=1}
}
