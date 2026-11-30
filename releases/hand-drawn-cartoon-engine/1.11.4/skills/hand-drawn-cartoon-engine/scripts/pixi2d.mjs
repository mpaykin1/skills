// PixiJS 8 adapter. Textures are caller-owned, approved art. No procedural character substitution.
const finite=(n)=>Number.isFinite(n);
const wrap=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
export function frameAt(frames,seconds,loop=true){
 if(!frames.length||!finite(seconds)||frames.some(f=>!finite(f.duration)||f.duration<=0))throw new Error('Invalid cel timeline');
 const total=frames.reduce((s,f)=>s+f.duration,0);
 let t=loop?((seconds%total)+total)%total:Math.max(0,seconds);
 for(const f of frames){if(t<f.duration)return f;t-=f.duration;}
 return frames.at(-1);
}
// Only select original full poses; never stretch/warp raster limbs. Angle metadata in radians, relative to torso.
export function poseCel(frames,snapshot,root,previous=null,hysteresis=.015){
 const bodies=snapshot.bodies, base=bodies[root];if(!base)throw new Error('Missing pose root');
 const score=f=>{const entries=Object.entries(f.angles??{});if(!entries.length)throw new Error('No authored pose labels');return entries.reduce((s,[id,a])=>{if(!bodies[id]||!finite(a))throw new Error('Invalid pose label '+id);return s+wrap(bodies[id].angle-base.angle-a)**2;},0)/entries.length;};
 let best=null,error=Infinity;for(const f of frames){const e=score(f);if(e<error){best=f;error=e;}}
 if(!best)throw new Error('No authored poses');return previous&&frames.includes(previous)&&score(previous)<=error+hysteresis?previous:best;
}
export async function createPixiScene({mount,width=720,height=1280,pixelsPerMetre=100,resolution=1}={}){
 if(!mount||![width,height,pixelsPerMetre,resolution].every(x=>finite(x)&&x>0))throw new Error('Invalid scene options');
 const {Application,Container,Sprite,Assets,Graphics}=await import('pixi.js');
 const app=new Application();await app.init({width,height,resolution:Math.min(resolution,2),autoDensity:true,autoStart:false,sharedTicker:false,preference:'webgl',backgroundAlpha:0,antialias:true});
 mount.appendChild(app.canvas);const layers={};const nodes=new Map();let dead=false;
 for(const k of ['far','middle','cabinBack','actors','cabinGlass','near','screen']){const c=new Container();c.label=k;app.stage.addChild(c);layers[k]=c;}
 const camera={x:0,y:0};
 const screen=p=>({x:app.screen.width/2+(p.x-camera.x)*pixelsPerMetre,y:app.screen.height/2-(p.y-camera.y)*pixelsPerMetre});
 function add(id,object,layer){if(dead||nodes.has(id)||!layers[layer])throw new Error('Invalid scene node '+id);layers[layer].addChild(object);nodes.set(id,object);return object;}
 async function texture(url){return Assets.load(url);}
 function setFrame(sprite,f){if(!f?.texture||!finite(f.pivotX)||!finite(f.pivotY))throw new Error('Missing approved texture or pivot');sprite.texture=f.texture;sprite.anchor.set(0);sprite.pivot.set(f.pivotX,f.pivotY);}
 function sprite(id,{frame,layer='actors',scale=1}={}){if(!finite(scale)||scale<=0)throw new Error('Invalid art scale');const s=new Sprite({texture:frame.texture});setFrame(s,frame);s.scale.set(scale);return add(id,s,layer);}
 function transform(node,state){if(!state||!finite(state.angle)||!finite(state.position?.x)||!finite(state.position?.y))throw new Error('Invalid body transform');const p=screen(state.position);node.position.set(p.x,p.y);node.rotation=-state.angle;}
 function resize(w,h){if(![w,h].every(x=>finite(x)&&x>0))throw new Error('Invalid size');app.renderer.resize(w,h);}
 function render(){if(dead)throw new Error('Disposed scene');app.render();}
 function dispose(){if(dead)return;dead=true;nodes.clear();app.destroy({removeView:true},{children:true,texture:false,textureSource:false});}
 return {app,layers,camera,screen,add,texture,sprite,setFrame,transform,resize,render,dispose,Graphics};
}
// One fixed physics timeline; render only from the resulting world-space snapshot.
// Caller supplies authored clip selection and effects. No second ticker, physics or time accumulator.
export function connectPhysics({physics,scene,beforeStep=()=>{},update=()=>{},onError=console.error}){
 let active=false,raf=0,last=null,closed=false;
 function step(seconds){if(active)throw new Error("Stop the bridge before manual stepping");return renderStep(seconds);}
 function renderStep(seconds){if(closed)throw new Error('Disposed bridge');const clock=physics.advance(seconds,beforeStep);const snapshot=physics.snapshot();update({snapshot,clock,scene});scene.render();return snapshot;}
 function tick(now){if(!active)return;try{renderStep(last===null?0:Math.max(0,(now-last)/1000));last=now;if(active)raf=requestAnimationFrame(tick);}catch(e){stop();onError(e);}}
 function start(){if(closed)throw new Error('Disposed bridge');if(active)return;active=true;last=null;raf=requestAnimationFrame(tick);}
 function stop(){active=false;cancelAnimationFrame(raf);last=null;}
 function dispose(){if(closed)return;stop();closed=true;try{scene.dispose();}finally{physics.dispose();}}
 return {step,start,stop,dispose};
}
