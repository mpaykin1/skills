// Explicit bindings to original game state; no model extraction or guessed globals.
export function createRecoveryAdapter({player,physics,scene,story,clock,resources}) {
 const domains={player,physics,scene,story};
 for(const [name,d] of Object.entries(domains)) for(const k of ['capture','restore','validate']) if(typeof d?.[k]!=='function') throw Error(`Missing ${name}.${k}`);
 for(const [d,keys] of [[clock,['freeze','resume']],[resources,['retain','release']]]) for(const k of keys) if(typeof d?.[k]!=='function') throw Error(`Missing ${k}`);
 return {
 freeze:()=>clock.freeze(), resume:()=>clock.resume(),
 async capture(){const state={};for(const [name,d] of Object.entries(domains)) state[name]=await d.capture();return state;},
 retain:s=>resources.retain(s.scene),release:s=>resources.release(s.scene),
 async restore(s){for(const name of ['scene','physics','player','story']) await domains[name].restore(s[name]);},
 async validate(){for(const d of Object.values(domains)) if(!await d.validate()) return false;return true;}
 };
}
export function knightRecovery(bindings){return createRecoveryAdapter(bindings);}
export function afterlightRecovery(bindings){return createRecoveryAdapter(bindings);}
