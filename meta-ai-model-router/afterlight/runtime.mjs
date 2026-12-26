// Runtime composition for independently initialized Afterlight modules.
export function createAfterlightRuntime({renderer,scene,camera,architecture,lighting,postFX,indirectLight,doorInteraction,apparitions,volumetric,renderOpaque,renderVolume,readLamp}){
 if(!renderer||!scene||!camera)throw new Error('Renderer, scene and camera required');
 if(volumetric&&(!renderOpaque||!renderVolume||!readLamp))throw new Error('Volume requires explicit depth and compositing adapters');
 let disposed=false;
 return {
 frame(dt){if(disposed)return;dt=Math.max(0,Math.min(.05,Number(dt)||0));
 architecture?.update?.(dt);doorInteraction?.update(dt);apparitions?.update(dt);
 camera.updateMatrixWorld();lighting?.update?.(dt);
 if(volumetric){volumetric.update(readLamp());renderOpaque();}
 if(postFX)postFX.render(dt);else renderer.render(scene,camera);
 if(volumetric)renderVolume(volumetric.mesh);
 },
 resize(w,h){if(disposed||w<1||h<1)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);postFX?.resize(w,h);},
 dispose(){if(disposed)return;disposed=true;for(const module of [apparitions,doorInteraction,volumetric,postFX,indirectLight,lighting,architecture]){module?.cancel?.();module?.dispose?.();}}
 };
}
