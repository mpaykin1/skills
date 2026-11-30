import { frameAt, poseCel } from './pixi2d.mjs';
const finite=Number.isFinite;
// Caller supplies approved manifest and local asset resolver; no external fetch or extra ticker.
export async function loadOpenToonzClip(scene,manifest,resolveAsset){
 if(manifest?.schema!==1||manifest.approved!==true||!manifest.actorId||!manifest.clipId||!Array.isArray(manifest.frames)||!manifest.frames.length||typeof manifest.loop!=='boolean'||!finite(manifest.width)||!finite(manifest.height)||manifest.width<=0||manifest.height<=0)throw new Error('Invalid cel manifest');
 const frames=[];let labels=null,last=null;
 for(const f of manifest.frames){
  if(!/^cel\.\d+\.png$/.test(f.file)||!Number.isInteger(f.number)||f.number<1||(last!==null&&f.number!==last+1)||!finite(f.duration)||f.duration<=0||!finite(f.pivotX)||!finite(f.pivotY)||f.pivotX<0||f.pivotY<0||f.pivotX>manifest.width||f.pivotY>manifest.height)throw new Error('Invalid frame');
  const entries=Object.entries(f.angles??{}).sort(([a],[b])=>a.localeCompare(b));const keys=JSON.stringify(entries.map(([k])=>k));
  if(!entries.length||entries.some(([k,v])=>!k||!finite(v))||(labels!==null&&labels!==keys))throw new Error('Invalid pose labels');labels=keys;last=f.number;
 }
 for(const f of manifest.frames){const texture=await scene.texture(resolveAsset(f.file));if(texture.orig.width!==manifest.width||texture.orig.height!==manifest.height)throw new Error('Canvas mismatch');frames.push({...f,texture});}
 return {...manifest,frames};
}
export function chooseOpenToonzCel(clip,{seconds,snapshot,root,previous=null,maxRmsRadians=.30}={}){
 if(!snapshot)return frameAt(clip.frames,seconds,clip.loop);
 if(!finite(maxRmsRadians)||maxRmsRadians<=0)throw new Error('Invalid pose tolerance');
 const frame=poseCel(clip.frames,snapshot,root,previous);const base=snapshot.bodies[root];
 const errors=Object.entries(frame.angles).map(([id,a])=>{const d=snapshot.bodies[id].angle-base.angle-a;return Math.atan2(Math.sin(d),Math.cos(d))**2;});
 if(Math.sqrt(errors.reduce((s,x)=>s+x,0)/errors.length)>maxRmsRadians)throw new Error('Missing approved pose for physical state');
 return frame;
}
