import {attachReliableEvents} from './socket-events.mjs';
import {attachFastLane} from './geckos-fast.mjs';
import {createAvatarBuffer, validInput, valid, validGameId} from './protocol.mjs';
export async function createServerTransport({client,gameId,roomId,accountRoom=false,matchmaking=false,sampleInput,fastLane,eventLane,onReliableEvent,onReliableState,onState,onLeave,onError=()=>{},onSelf=()=>{},onDisconnect=()=>{}}){
 if(!validGameId(gameId)||typeof sampleInput!=='function')throw Error('Invalid server options');
 if(matchmaking&&!accountRoom)throw Error('Account-backed matchmaking requires Nakama');
 const opts={gameId,protocol:1,...(accountRoom?{queue:matchmaking?'public':'invite'}:{})};
 const name=accountRoom?'meta-account-v1':'meta-v1';
 const room=roomId?await client.joinById(roomId,opts):matchmaking?await client.joinOrCreate(name,opts):await client.create(name,opts);
 if(room.name!==name){await room.leave();throw Error('Room type mismatch');}
 const buffer=createAvatarBuffer({onState,onLeave});let seq=0,closed=false,lastTick=-1;const seen=new Set();let fast=null,reliable=null;
 const accept=msg=>{
  if(closed||!msg||!Number.isSafeInteger(msg.tick)||msg.tick<=lastTick||!Array.isArray(msg.players)||msg.players.length>4)return false;
  if(!msg.players.every(p=>p&&typeof p.id==='string'&&valid(p)))return false;
  const interval=lastTick<0?1000/15:Math.max(1000/30,Math.min(1000/15,(msg.tick-lastTick)*1000/30));lastTick=msg.tick;const current=new Set();
  for(const p of msg.players){if(p.id===room.sessionId){onSelf(p);continue;}current.add(p.id);buffer.push(p.id,p,performance.now(),interval);}
  for(const id of seen)if(!current.has(id))buffer.remove(id);seen.clear();for(const id of current)seen.add(id);return true;
 };
 room.onMessage('snapshot-v1',accept);
 if(fastLane){try{fast=attachFastLane({...fastLane,room,accept});}catch(e){onError(e);}}
 if(eventLane||onReliableEvent||onReliableState){try{reliable=attachReliableEvents({room,eventLane,onEvent:onReliableEvent,onState:onReliableState,onStatus:eventLane?.onStatus});}catch(e){onError(e);}}
 const timer=setInterval(()=>{if(closed)return;try{const a=sampleInput();const p={v:1,seq:seq++,dx:a.dx,dz:a.dz};if(validInput(p))room.send('input-v1',p);}catch(e){onError(e);}},1000/15);
 function cleanup(){if(closed)return false;closed=true;fast?.close();reliable?.close();clearInterval(timer);buffer.clear();seen.clear();return true;}
 room.onError((code,message)=>{if(!closed)onError(Error(`${code}: ${message}`));});
 room.onLeave(code=>{if(cleanup())onDisconnect(code);});
 return {room,roomId:room.roomId,ready:Promise.resolve(room.sessionId),getInterpolated:buffer.getInterpolated,async leave(){if(cleanup())await room.leave();}};
}
