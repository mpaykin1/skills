import {requireDawnColor} from './dawn-color.mjs';
// Dawn event bridge: original authored adapter; actual Effekseer runtime is external.
import {dawnAnchor} from './dawn-quarks.mjs';
const scenes=new WeakSet();
export const DAWN_CUES=Object.freeze({light_hit:'light_slash',heavy_hit:'heavy_slash',air_hit:'air_slash',takeoff:'jump_burst',land:'landing_dust',impact:'hit_sparks',destroy:'dissolve',transform:'transform'});
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function validMeta(m){
 if(m?.schema!=='effekseer-combat-v1'||!Number.isInteger(m.count)||m.count<2||m.count>240||!Number.isInteger(m.columns)||!Number.isInteger(m.rows)||m.columns<1||m.rows<1||m.columns*m.rows<m.count||![m.width,m.height].every(v=>Number.isInteger(v)&&v>=1&&v<=512)||m.columns*m.width>4096||m.rows*m.height>4096||!Number.isFinite(m.fps)||m.fps<1||m.fps>60||!Number.isFinite(m.duration)||m.duration<=0||m.duration>8||Math.abs(m.duration-m.count/m.fps)>1e-6||!/^[a-f0-9]{64}$/.test(m.sha256))throw Error('invalid Effekseer atlas metadata');
}
// Verify and decode exactly the supplied original PNG bytes, no unverified replacement texture.
export async function loadDawnEffectAtlas(THREE,bytes,meta){
 validMeta(meta);if(!(bytes instanceof Uint8Array)||bytes.byteLength>32*1024*1024||bytes.byteLength<24)throw Error('atlas byte budget');
 const data=bytes.slice();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==meta.sha256)throw Error('Effekseer atlas hash mismatch');
 const view=new DataView(data.buffer);if(view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||view.getUint32(16)!==meta.columns*meta.width||view.getUint32(20)!==meta.rows*meta.height)throw Error('PNG header/dimensions');
 const url=URL.createObjectURL(new Blob([data],{type:'image/png'}));
 try{const image=new Image();image.src=url;await image.decode();if(image.naturalWidth!==meta.columns*meta.width||image.naturalHeight!==meta.rows*meta.height)throw Error('decoded atlas dimensions');
 const texture=new THREE.Texture(image);texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=true;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;return {texture,meta:Object.freeze({...meta}),verified:true};}finally{URL.revokeObjectURL(url);}
}
export function effectFrame(meta,age){validMeta(meta);if(!Number.isFinite(age))throw Error('invalid age');const i=clamp(Math.floor(age*meta.fps),0,meta.count-1);return {i,col:i%meta.columns,row:Math.floor(i/meta.columns)};}
// A marker anchor is evaluated from the SAME selected baked frame as body and Quarks.
export function resolveDawnCue(THREE,actor,manifest,pose,anchor){
 const clip=manifest?.clips?.[0];if(!actor?.isObject3D||manifest.clips.length!==1||!Number.isInteger(pose?.frameIndex)||!clip?.frames[pose.frameIndex])throw Error('matched pose required');
 const p=dawnAnchor(clip.frames[pose.frameIndex],anchor);actor.updateWorldMatrix(true,false);return actor.localToWorld(new THREE.Vector3(...p.position)).toArray();
}
function makeBaked(THREE,scene,bloom,asset,position){
 const {texture,meta}=asset.atlas;const tex=texture.clone();tex.needsUpdate=true;
 const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,color:0xffffff,opacity:.72});
 const sprite=new THREE.Sprite(mat);const scale=asset.scale??.6;sprite.position.fromArray(position);sprite.scale.set(scale*meta.width/meta.height,scale,1);sprite.renderOrder=18;scene.add(sprite);bloom?.selection.add(sprite);
 function update(age){const {col,row}=effectFrame(meta,age),w=meta.columns*meta.width,h=meta.rows*meta.height;tex.repeat.set((meta.width-1)/w,(meta.height-1)/h);tex.offset.set((col*meta.width+.5)/w,1-((row+1)*meta.height-.5)/h);}
 update(0);return {update,dispose(){bloom?.selection.delete(sprite);sprite.removeFromParent();mat.dispose();tex.dispose();}};
}
// Native context is host-initialized, already loaded, with verified depth/composer pass.
// No second RAF, no inferred hit events, no gameplay callbacks.
export function createDawnEffekseer(THREE,scene,{assets,bloom,native=null,nativePassVerified=false,maxActive=8,onError=console.warn,palette=null}={}){
 if(!scene?.isScene||scenes.has(scene)||!assets||!Number.isInteger(maxActive)||maxActive<1||maxActive>16)throw Error('invalid scene/effect budget');
 if(native&&(!nativePassVerified||!['play','update','draw','setCameraMatrix','setProjectionMatrix'].every(k=>typeof native[k]==='function')))throw Error('verified Effekseer composer/depth integration required');
 if(palette)requireDawnColor(palette);
 for(const [name,a] of Object.entries(assets)){if(palette&&a.colorProfileSha256!==palette.sha256)throw Error('effect authoring palette mismatch');if(!Object.values(DAWN_CUES).includes(name)||!Number.isFinite(a.duration)||a.duration<=0||a.duration>8||!Number.isFinite(a.scale??.6)||(a.scale??.6)<=0||(a.scale??.6)>3)throw Error('invalid effect asset');if(a.atlas){validMeta(a.atlas.meta);if(a.atlas.verified!==true||!a.atlas.texture?.isTexture||Math.abs(a.duration-a.atlas.meta.duration)>1e-6)throw Error('unverified effect atlas');}}
 scenes.add(scene);let ctx=native,clock=0,lastTick=-1,dead=false,impactAt=-Infinity;const active=[],seen=new Set();
 const stop=(a)=>{try{a.handle?.stop();}catch(e){onError(e);}try{a.baked?.dispose();}catch(e){onError(e);}};
 const clear=()=>{for(const a of active)stop(a);active.length=0;impactAt=-Infinity;};
 const bake=(a,age)=>{if(!a.asset.atlas)return false;try{a.baked=makeBaked(THREE,scene,bloom,a.asset,a.position);a.baked.update(age);return true;}catch(e){a.baked?.dispose();a.baked=null;onError(e);return false;}};
 function fail(e){onError(e);ctx=null;for(let i=active.length-1;i>=0;i--){const a=active[i];if(!a.handle)continue;try{a.handle.stop();}catch{}a.handle=null;if(!bake(a,clock-a.start))active.splice(i,1);}}
 function emit(ev){
  if(dead||!ev||ev.authorized!==true||typeof ev.id!=='string'||!ev.id||ev.id.length>192||!Object.hasOwn(DAWN_CUES,ev.cue)||!finite3(ev.position))return false;
  if(seen.has(ev.id))return false;seen.add(ev.id);if(seen.size>2048)seen.delete(seen.values().next().value);
  const asset=assets[DAWN_CUES[ev.cue]];if(!asset||active.length>=maxActive)return false;
  const a={asset,position:[...ev.position],start:clock,handle:null,baked:null};
  if(ctx&&asset.effect){try{a.handle=ctx.play(asset.effect,...a.position);if(!a.handle||typeof a.handle.stop!=='function')throw Error('Effekseer play failed');}catch(e){a.handle=null;fail(e);}}
  if(!a.handle&&!bake(a,0))return false;active.push(a);if(['impact','light_hit','heavy_hit','air_hit','land','destroy'].includes(ev.cue))impactAt=clock;return true;
 }
 return {emit,step(dt,tick,{reset=false}={}){if(dead||!Number.isSafeInteger(tick)||tick<=lastTick||!Number.isFinite(dt)||dt<0)throw Error('single increasing host tick required');lastTick=tick;
   if(reset||dt>.25){clear();return;}clock+=dt;try{ctx?.update(dt*60);}catch(e){fail(e);}
   for(let i=active.length-1;i>=0;i--){const a=active[i],age=clock-a.start;if(age>=a.asset.duration){stop(a);active.splice(i,1);}else a.baked?.update(age);}
  },impact(){return clamp(1-(clock-impactAt)/.24,0,1);},drawNative(renderer,camera){if(dead||!ctx)return;try{camera.updateMatrixWorld();ctx.setProjectionMatrix(Float32Array.from(camera.projectionMatrix.elements));ctx.setCameraMatrix(Float32Array.from(camera.matrixWorldInverse.elements));ctx.draw();}catch(e){fail(e);}finally{renderer.resetState();}},contextLost(){fail(Error('Effekseer context lost'));},dispose(){if(dead)return;clear();seen.clear();ctx=null;scenes.delete(scene);dead=true;}};
}
