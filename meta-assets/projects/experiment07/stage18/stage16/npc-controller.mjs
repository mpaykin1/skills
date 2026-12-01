import {selectNpcGoal} from './goal-selector.mjs';
// The game owns body integration. This controller owns only explicitly enabled NPC movement intents.
export function createNpcController(){
 let run=0;const entries=new Map();
 function reset(r){if(!Number.isSafeInteger(r)||r<run)throw Error('Invalid NPC run');run=r;entries.clear();}
 function enable({run:r,id,role,noncombat}){
  if(r!==run||!Number.isSafeInteger(id)||id<1||typeof role!=='string'||noncombat!==true)throw Error('Explicit noncombat authorization required');
  if(entries.has(id))return;
  if(entries.size>=16)throw Error('NPC capacity');
  entries.set(id,{id,role,goal:null,lastClock:-Infinity,blockedUntil:0,lastPosition:null,progressClock:null});
 }
 function disable(id){entries.delete(id);}
 function decide({run:r,id,clock,position,hpRatio,profile,affect,candidates}){
  const e=entries.get(id);if(r!==run||!e)return null;
  if(!Number.isFinite(clock)||clock<e.lastClock||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))throw Error('Invalid NPC observation');
  if(e.goal?.kind!=='wait'&&e.lastPosition&&e.progressClock!==null&&clock-e.progressClock>=2){
   const d=Math.hypot(position[0]-e.lastPosition[0],position[2]-e.lastPosition[2]);
   if(d<.15)e.blockedUntil=clock+1.5;
   e.lastPosition=position.slice();e.progressClock=clock;
  }
  if(e.progressClock===null){e.lastPosition=position.slice();e.progressClock=clock;}
  const usable=clock<e.blockedUntil?candidates.filter(c=>c.kind==='wait'):candidates;
  const goal=selectNpcGoal({actorId:run+':'+id,clock,hpRatio,traits:profile.traits,affect,candidates:usable,previous:e.goal});
  e.lastClock=clock;e.goal=goal;return {...goal,waypoint:goal.waypoint?.slice()??null};
 }
 const view=()=>({run,actors:[...entries.values()].map(e=>({id:e.id,role:e.role,goal:e.goal?JSON.parse(JSON.stringify(e.goal)):null,blockedUntil:e.blockedUntil}))});
 return Object.freeze({reset,enable,disable,decide,view,has:id=>entries.has(id)});
}
