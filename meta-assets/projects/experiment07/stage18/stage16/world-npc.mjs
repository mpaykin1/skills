import {createNpcController} from './npc-controller.mjs';
import {profileForRole} from '../stage13/profiles.mjs';
// Conservative local movement for explicitly enrolled noncombat scavenger roles only.
// No attack, healing, teleport, faction change or fake interaction receipt.
const allowed=new Set(['lyra','legacy','fugitive','memory_owner','suspect']);
export function createWorldNpc(){
 const control=createNpcController();let run=0;
 const reset=r=>{run=r;control.reset(r);};
 function enable(identity){
  if(identity?.run!==run||identity.status!=='present'||identity.type!=='ash_scav'||!allowed.has(identity.role))throw Error('Unsupported NPC role');
  control.enable({run,id:identity.id,role:identity.role,noncombat:true});
 }
 function decide({identity,clock,position,hp,maxHp,affect,localCandidates}){
  if(!identity||!control.has(identity.id))return null;
  if(identity.status!=='present'){control.disable(identity.id);return null;}
  const profile=profileForRole(identity.role);
  const state=affect??profile.baseline;
  return control.decide({run,id:identity.id,clock,position,hpRatio:Math.max(0,Math.min(1,hp/maxHp)),profile,affect:state,candidates:localCandidates});
 }
 return Object.freeze({reset,enable,disable:control.disable,has:control.has,decide,view:control.view});
}
