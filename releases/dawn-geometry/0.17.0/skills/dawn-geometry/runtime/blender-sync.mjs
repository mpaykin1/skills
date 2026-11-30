import {assertDawnDelivery} from './dawn-delivery.mjs';
import {requireDawnColor} from './dawn-color.mjs';
import {sampleDawnPose} from './dawn-renderer.mjs';
// GLB from the same one-clip Blender scene. Caller loads/attaches root and atlas.
export function bindBlenderDawn(THREE,gltf,manifest,{edges,stack,depth,palette=null}={}){
 assertDawnDelivery(gltf,manifest);
 if(manifest.clips?.length!==1||gltf.animations?.length!==1)throw new Error('one matched clip required');
 const clip=manifest.clips[0], animation=gltf.animations[0];
 if(Math.abs(animation.duration-clip.duration)>Math.min(1e-3,0.1/clip.fps))throw new Error('GLB/volume timeline mismatch');
 if(!stack||!edges)throw new Error('both hybrid layers required');
 if(manifest.colorProfileSha256){requireDawnColor(palette,manifest.colorProfileSha256);if(edges.colorProfileSha256!==palette.sha256||stack.colorProfileSha256!==palette.sha256||manifest.atlasColorSpace!=='srgb')throw Error('hybrid color profile mismatch');}
 else if(palette||edges.colorProfileSha256||stack.colorProfileSha256)throw Error('legacy atlas has no matching palette; rebake new authorized source');
 if(!clip.frames.every((f,i)=>Math.abs(f.t-i/clip.fps)<1e-5&&f.edges?.length&&f.slices?.length))throw new Error('incomplete evaluated frames');
 if(manifest.depthPoses&&(!depth||depth.recipeSha256!==manifest.depthPoses.recipeSha256))throw new Error('matching refined depth proxy required');
 if(depth&&!manifest.depthPoses)throw new Error('unexpected depth proxy');
 const hidden=[];
 if(depth)gltf.scene.traverse(o=>{if(o.isMesh){hidden.push([o,o.visible]);o.visible=false;}});
 const mixer=new THREE.AnimationMixer(gltf.scene);const action=mixer.clipAction(animation);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;
 return {sample(elapsed,options={}){return sampleDawnPose(clip,elapsed,{...options,edges,stack,pages:manifest.atlasPages,applyRig(t){depth?.sample(Math.round(t*clip.fps));action.enabled=true;action.time=t;mixer.update(0);gltf.scene.updateMatrixWorld(true);},edgesAt(t){return clip.frames[Math.round(t*clip.fps)].edges;}});},dispose(){mixer.stopAllAction();mixer.uncacheRoot(gltf.scene);for(const [o,v] of hidden)o.visible=v;}};
}
