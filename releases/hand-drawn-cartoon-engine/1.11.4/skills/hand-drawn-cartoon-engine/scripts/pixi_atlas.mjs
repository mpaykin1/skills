// Shared PixiJS texture pages; preserves canonical cel metadata and source dimensions.
// Local resolver must verify page SHA256 before decode; use one existing Pixi renderer.
export async function loadAtlasClip(scene,manifest,resolveVerifiedPage){
 const {Texture,Rectangle}=await import('pixi.js');
 const clip=manifest?.clip, pages=manifest?.pages;
 if(manifest?.schema!==1||manifest.packer!=='maxrects-packer@3.0.0'||clip?.schema!==1||clip.approved!==true||!clip.actorId||!clip.clipId||!Array.isArray(pages)||!pages.length||!Array.isArray(clip.frames)||!clip.frames.length||typeof clip.loop!=='boolean')throw Error('Invalid atlas manifest');
 const positive=n=>Number.isSafeInteger(n)&&n>0, nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
 if(!positive(clip.width)||!positive(clip.height))throw Error('Invalid cel size');
 let prev=null,labels=null;
 for(const f of clip.frames){
  const a=f.atlas,p=pages[a?.page],keys=Object.keys(f.angles??{}).sort(),key=JSON.stringify(keys);
  if(!positive(f.number)||(prev!==null&&f.number!==prev+1)||!Number.isFinite(f.duration)||f.duration<=0||!Number.isFinite(f.pivotX)||!Number.isFinite(f.pivotY)||f.pivotX<0||f.pivotY<0||f.pivotX>clip.width||f.pivotY>clip.height||!keys.length||keys.some(k=>!k||!Number.isFinite(f.angles[k]))||(labels!==null&&labels!==key)||!p||!nonnegative(a.page)||!nonnegative(a.x)||!nonnegative(a.y)||a.w!==clip.width||a.h!==clip.height||a.x+a.w>p.width||a.y+a.h>p.height)throw Error('Invalid atlas frame');prev=f.number;labels=key;
 }
 const pageTextures=[];const made=new Map();
 try {
  for(const p of pages){if(!/^atlas\.\d+\.png$/.test(p.file)||!/^[a-f0-9]{64}$/.test(p.sha256)||!positive(p.width)||!positive(p.height))throw Error('Invalid page');const t=await scene.texture(await resolveVerifiedPage(p.file,p.sha256));if(t.orig.width!==p.width||t.orig.height!==p.height)throw Error('Atlas texture dimensions mismatch');pageTextures.push(t);}
  const frames=clip.frames.map(f=>{const a=f.atlas,key=[a.page,a.x,a.y,a.w,a.h].join(':');if(!made.has(key))made.set(key,new Texture({source:pageTextures[a.page].source,frame:new Rectangle(a.x,a.y,a.w,a.h)}));return {...f,texture:made.get(key)};});
  // Call after removing all sprites using these textures. Pages are caller-owned; unload separately.
  return {...clip,frames,dispose(){for(const t of made.values())t.destroy(false);made.clear();}};
 } catch(e){for(const t of made.values())t.destroy(false);throw e;}
}
