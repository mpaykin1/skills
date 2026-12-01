import {createAffectStore,expressionHint} from './affect-store.mjs';
import {profileForRole} from './profiles.mjs';
// Only physical HP changes are currently observed. A healing source or attacker is NOT inferred.
// This adapter provides hints; it does not replace the engine's AI or assign narrative identity.
export function createWorldAffect(){
 const store=createAffectStore();let run=0,lastClock=-Infinity,seq=0;const previous=new Map();
 function reset(nextRun){store.reset(nextRun);run=nextRun;lastClock=-Infinity;seq=0;previous.clear();}
 function update({run:worldRun,clock,actors,playing}){
  if(worldRun!==run)reset(worldRun);
  if(!playing||!Number.isFinite(clock)||clock<0||clock-lastClock<.25)return;
  lastClock=clock;
  for(const a of actors){
   const profile=profileForRole(a.role);if(!profile)continue;
   const id=run+':'+a.id;
   if(a.status==='dead'||a.status==='absent'){
    if(previous.has(id)){store.retire(id,clock);previous.delete(id);}
    continue;
   }
   if(!Number.isFinite(a.hp)||!Number.isFinite(a.maxHp)||a.maxHp<=0||a.hp<=0)continue;
   store.bind({id,profile,clock});
   const old=previous.get(id);
   if(old!==undefined&&old!==a.hp){store.signal({id,kind:a.hp<old?'injury':'recovery',intensity:Math.min(1,Math.abs(a.hp-old)/a.maxHp),clock,seq:++seq});}
   previous.set(id,a.hp);
   store.sample(id,clock);
  }
 }
 const view=()=>{const s=store.view();return {run:s.run,actors:s.actors.map(a=>({...a,expression:expressionHint(a)}))};};
 return Object.freeze({reset,update,view});
}
