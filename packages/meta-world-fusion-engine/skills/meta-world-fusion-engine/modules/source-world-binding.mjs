import {sharedSceneAdapter} from './shared-scene-adapter.mjs';
// Explicit binding of an original game's scene builder and simulation to the shared host.
export function bindSourceWorld(id,host,source,frame={}){
 for(const key of ['build','tick','destroy'])if(typeof source?.[key]!=='function')throw new TypeError(`Missing source hook: ${key}`);
 return sharedSceneAdapter(id,host,async ({context,resources,gpuPool})=>{
  const root=new host.THREE.Group();root.name=id;
  const cleanup=[];let state,active=false,closed=false;
  const api={root,THREE:host.THREE,resources,gpuPool,context,cleanup(fn){if(closed)throw Error('Closed binding');cleanup.push(fn);}};
  const dispose=async()=>{if(closed)return;closed=true;const errors=[];try{await source.destroy(state,api);}catch(e){errors.push(e);}for(const fn of cleanup.reverse())try{await fn();}catch(e){errors.push(e);}root.clear();if(errors.length)throw new AggregateError(errors);};
  try{state=await source.build(api);}catch(e){try{await dispose();}catch(c){throw new AggregateError([e,c]);}throw e;}
  return {root,async activate(ctx){await source.resume?.(state,ctx);active=true;},async deactivate(){active=false;await source.pause?.(state);},update(dt,ctx){if(active)source.tick(state,dt,ctx);},dispose};
 },frame);
}
