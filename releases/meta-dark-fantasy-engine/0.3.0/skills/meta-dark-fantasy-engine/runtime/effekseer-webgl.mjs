// Adapter for the existing META legacy EffekseerForWebGL 1.80.3 profile.
// Runtime and approved effect assets must be provided separately; no CDN or second RAF.
export function createEffekseerBackend(context, effects, {releaseContext=()=>{}}={}) {
  if(!context || !['play','update','draw','setProjectionMatrix','setCameraMatrix','setRestorationOfStatesFlag'].every(k=>typeof context[k]==='function')) throw new Error('Effekseer context not initialized');
  context.setRestorationOfStatesFlag(true);
  let disposed=false;
  return {
    spawn(e){if(disposed)return null;const effect=effects.get(e.cue);if(!effect)return null;const h=context.play(effect,...e.position);if(!h)return null;return h;},
    stop(h){h.stop();},
    update(dt){if(!disposed)context.update(dt*60);},
    draw(renderer,camera){if(disposed)return;try{context.setProjectionMatrix(camera.projectionMatrix.elements);context.setCameraMatrix(camera.matrixWorldInverse.elements);context.draw();}finally{renderer.resetState();}},
    dispose(){if(!disposed){disposed=true;releaseContext(context);}}
  };
}
