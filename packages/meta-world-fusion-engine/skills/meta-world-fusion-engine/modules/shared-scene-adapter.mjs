import {WorldAdapter} from './world-adapter.mjs';
// Source factory must return a detached Three.js Group and explicit lifecycle hooks.
// The host owns the only renderer, camera, input and animation loop.
export function sharedSceneAdapter(id, host, factory, frame={}) {
 if (!host?.scene || typeof factory !== 'function') throw new TypeError('Shared scene and source factory required');
 let source=null, attached=false;
 const cleanup=async()=>{if(!source)return;const s=source;source=null;attached=false;s.root?.removeFromParent();await s.dispose?.();};
 return new WorldAdapter(id,{
  async prepare(context){
   try {source=await factory({context,scene:host.scene,resources:context.resources,gpuPool:context.gpuPool});
    if(!source?.root?.isObject3D || source.root.parent)throw Error('Source must provide detached Object3D');
    const p=frame.position??[0,0,0], scale=frame.scale??1, yaw=frame.yaw??0;
    if(p.length!==3||!p.every(Number.isFinite)||!Number.isFinite(scale)||scale<=0||!Number.isFinite(yaw))throw Error('Invalid world frame');
    source.root.position.set(...p);source.root.scale.setScalar(scale);source.root.rotation.y=yaw;
    source.root.updateMatrixWorld(true);
   }catch(e){await cleanup();throw e;}
  },
  async attach(context){if(!source)throw Error('Source not prepared');host.scene.add(source.root);try{await source.activate?.(context);attached=true;}catch(e){source.root.removeFromParent();await source.deactivate?.();throw e;}},
  async detach(){if(!attached)return;await source.deactivate?.();source.root.removeFromParent();attached=false;},
  update(dt,context){if(attached)source.update?.(dt,context);},
  async dispose(){await cleanup();}
 });
}
