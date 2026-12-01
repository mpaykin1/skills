import {dawnArcColor,requireDawnColor} from './dawn-color.mjs';
// Original Dawn adapter for real three.quarks, not a replacement particle engine.
const activeScenes=new WeakSet();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function dawnAnchor(frame,anchor,reveal=1.1){
 const e=frame?.edges?.[anchor.edge];if(!e||!finite3(e.a)||!finite3(e.b))throw new Error('missing authored edge anchor');
 const u=anchor.u??0.5; if(!Number.isFinite(u)||u<0||u>1)throw new Error('invalid anchor fraction');
 const arc=(e.arc0??0)*(1-u)+(e.arc1??1)*u;
 return {position:e.a.map((v,i)=>v*(1-u)+e.b[i]*u), strength:clamp(e.strength??1,0,1)*clamp((reveal+0.08-arc)/0.16,0,1),arc};
}
// One batch for a scene. Caller samples every actor before a single step.
export function createDawnQuarks(THREE,Q,scene,{bloom,texture,maxEmitters=12,maxRate=24,palette=null}={}){
 for(const k of ['BatchedRenderer','ParticleSystem','SphereEmitter','ConstantValue','ConstantColor','IntervalValue','RenderMode','SizeOverLife','PiecewiseBezier','Bezier'])if(!Q?.[k])throw new Error('real compatible three.quarks required: '+k);
 if(activeScenes.has(scene))throw new Error('Dawn Quarks already owns scene batch');
 if(!texture?.isTexture)throw new Error('approved soft-alpha particle texture required');
 if(!Number.isInteger(maxEmitters)||maxEmitters<1||maxEmitters>24||!Number.isFinite(maxRate)||maxRate<1||maxRate>36)throw new Error('particle budget');
 const batch=new Q.BatchedRenderer();scene.add(batch);activeScenes.add(scene);
 const material=new THREE.MeshBasicMaterial({map:texture,color:0xffffff,transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
 const records=new Set(),selected=new Set();let disposed=false,lastTick=-1;
 const check=()=>{if(disposed)throw new Error('disposed Dawn Quarks')};
 function attach(actor,manifest,anchors){
  check();if(!actor?.isObject3D||manifest?.clips?.length!==1||!Array.isArray(anchors)||!anchors.length||records.size+anchors.length>maxEmitters)throw new Error('invalid actor/anchor budget');
  if(manifest.colorProfileSha256)requireDawnColor(palette,manifest.colorProfileSha256);else if(palette)throw Error('unmatched legacy palette');
  const clip=manifest.clips[0];if(!clip.frames?.length)throw new Error('no source poses');
  const made=[];
  try{for(const a of anchors){
   if(!Number.isInteger(a.edge)||a.edge<0||!['spark','trail'].includes(a.kind)||!clip.frames.every(f=>f.edges?.[a.edge]))throw new Error('anchor missing across pose sequence');
   const rate=a.rate??6;if(!Number.isFinite(rate)||rate<0||rate>maxRate)throw new Error('emission rate budget');
   const initial=dawnAnchor(clip.frames[0],a),c=palette?dawnArcColor(THREE,palette,initial.arc):new THREE.Color('#FFD081');if(!palette){c.lerp(new THREE.Color('#DB699B'),clamp(initial.arc/0.65,0,1));c.lerp(new THREE.Color('#7954C0'),clamp((initial.arc-.65)/.35,0,1));}
   const rateGen=new Q.ConstantValue(0);
   const trail=a.kind==='trail';const p=new Q.ParticleSystem({duration:2,looping:true,prewarm:false,autoDestroy:false,worldSpace:true,
     shape:new Q.SphereEmitter({radius:0.006,thickness:1}),startLife:new Q.IntervalValue(.16,.36),startSpeed:new Q.IntervalValue(.025,.10),startSize:new Q.IntervalValue(.006,.018),startColor:new Q.ConstantColor(new THREE.Vector4(c.r,c.g,c.b,.65)),emissionOverTime:rateGen,emissionOverDistance:new Q.ConstantValue(0),material,renderOrder:19,
     renderMode:trail?Q.RenderMode.Trail:Q.RenderMode.BillBoard,
     ...(trail?{rendererEmitterSettings:{startLength:new Q.ConstantValue(8),followLocalOrigin:false}}:{}),
     behaviors:[new Q.SizeOverLife(new Q.PiecewiseBezier([[new Q.Bezier(1,.75,.25,0),0]]))]});
   const rec={p,a:{...a},rate,rateGen,lastPosition:new THREE.Vector3(),initialized:false};made.push(rec);records.add(rec);actor.add(p.emitter);batch.addSystem(p);p.emitter.position.fromArray(initial.position);
  }}catch(e){for(const r of made){r.p.dispose();r.p.emitter.removeFromParent();records.delete(r);}throw e;}
  let removed=false;let previous=null;
  return {sample(pose,{reveal=1.1,quality=1,reset=false}={}){
    check();if(removed)throw new Error('removed actor');if(!Number.isInteger(pose?.frameIndex)||!clip.frames[pose.frameIndex]||!Number.isFinite(pose.t)||!Number.isFinite(quality)||!Number.isFinite(reveal))throw new Error('invalid sampled pose');
    const f=clip.frames[pose.frameIndex];actor.updateWorldMatrix(true,false);
    for(const r of made){const point=dawnAnchor(f,r.a,reveal);r.p.emitter.position.fromArray(point.position);r.p.emitter.updateWorldMatrix(true,false);const wp=r.p.emitter.getWorldPosition(new THREE.Vector3());
     const teleport=r.initialized&&r.lastPosition.distanceTo(wp)>.75;
     if(reset||teleport||previous!==null&&pose.t<previous){r.p.restart();}
     // ConstantValue.value is the upstream generator's scalar; do not replace the system.
     r.rateGen.value=r.rate*point.strength*clamp(quality,0,1);r.lastPosition.copy(wp);r.initialized=true;
    }previous=pose.t;
   },dispose(){if(removed)return;removed=true;for(const r of made){if(records.delete(r)){r.p.dispose();r.p.emitter.removeFromParent();}}}};
 }
 return {batch,attach,step(dt,tick){check();if(!Number.isFinite(dt)||dt<0||!Number.isSafeInteger(tick)||tick<=lastTick)throw new Error('single increasing frame tick required');lastTick=tick;batch.update(Math.min(dt,0.05));
  // Bloom selects the rendered batch meshes, not the non-rendering emitter nodes.
  const now=new Set();batch.traverse(o=>{if(o.isMesh){now.add(o);if(!selected.has(o)){bloom?.selection.add(o);selected.add(o);}}});for(const o of selected)if(!now.has(o)){bloom?.selection.delete(o);selected.delete(o);}
 },dispose(){if(disposed)return;for(const r of records){r.p.dispose();r.p.emitter.removeFromParent();}records.clear();for(const o of selected)bloom?.selection.delete(o);selected.clear();batch.removeFromParent();batch.dispose?.();material.dispose();activeScenes.delete(scene);disposed=true;}};
}
