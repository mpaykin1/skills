import {Room,Server} from 'colyseus';
import R from '@dimforge/rapier3d-compat';
import {validGameId,validInput} from '../protocol.mjs';
import {createPhysics,DT} from '../physics.mjs';
import {verifyNakamaAccount} from './nakama-auth.mjs';
import {createFastLane} from './geckos-fast.mjs';
import {createRoomJournal} from '../reliable-events.mjs';
import {createEventLane} from './socket-events.mjs';
import {createPublisher} from './directory-publisher.mjs';
await R.init();
let fast=null, events=null;
if(process.env.META_EVENTS_ORIGIN){
 try{const {Server:SocketServer}=await import('socket.io');events=await createEventLane({Server:SocketServer,origin:process.env.META_EVENTS_ORIGIN,port:Number(process.env.META_EVENTS_PORT||9209)});}
 catch(e){console.warn('Optional Socket.IO lane unavailable; retaining Colyseus:',e.message);}
}
if(process.env.META_FAST_ORIGIN){
 try{const {default:geckos}=await import('@geckos.io/server');fast=createFastLane({geckos,origin:process.env.META_FAST_ORIGIN,port:Number(process.env.META_FAST_PORT||9208),min:Number(process.env.META_FAST_UDP_MIN||10000),max:Number(process.env.META_FAST_UDP_MAX||10100),iceServers:JSON.parse(process.env.META_FAST_ICE_JSON||'[]')});}
 catch(e){console.warn('Optional fast lane unavailable; retaining WebSocket:',e.message);}
}
// Demo walking arena; replace static geometry with a trusted server-side level manifest before production.
class MetaRoom extends Room {
 maxClients=4;players=new Map();tick=0;acc=0;
 onCreate(options){
  if(!validGameId(options.gameId)||options.protocol!==1)throw Error('Invalid game/protocol');
  this.gameId=options.gameId;this.physics=createPhysics(R);this.journal=createRoomJournal();
  this.onMessage('input-v1',(client,input)=>{
   const p=this.players.get(client.sessionId),now=Date.now();
   if(!p||!validInput(input)||input.seq<=p.inputSeq||now-p.lastInput<25)return;
   p.inputSeq=input.seq;p.lastInput=now;p.dx=input.dx;p.dz=input.dz;
  });
  this.onMessage('fast-ticket-request-v1',client=>{if(!this.players.has(client.sessionId))return;const ticket=fast?.issue(this.roomId,client.sessionId);if(ticket)client.send('fast-ticket-v1',{ticket});});
  this.onMessage('events-ticket-request-v1',client=>{if(!this.players.has(client.sessionId))return;const ticket=events?.issue(this.roomId,client.sessionId);if(ticket)client.send('events-ticket-v1',{ticket});});
  this.onMessage('reliable-sync-v1',(client,after)=>{const p=this.players.get(client.sessionId),now=Date.now();if(!p||now-(p.lastEventSync||0)<200)return;p.lastEventSync=now;client.send('reliable-sync-v1',this.journal.sync(after));});
  this.setSimulationInterval(ms=>{this.acc=Math.min(this.acc+Math.max(0,ms/1000),DT*5);while(this.acc>=DT){this.step();this.acc-=DT;}},DT*1000);
 }
 onAuth(client,options){return options.gameId===this.gameId&&options.protocol===1;}
 // Recheck room namespace even if static authentication supplied client.auth.
 onJoin(client,options){if(options.gameId!==this.gameId||options.protocol!==1)throw Error('Room mismatch');const used=new Set([...this.players.values()].map(p=>p.slot));const slot=[0,1,2,3].find(i=>!used.has(i));if(slot===undefined)throw Error('Full room');this.physics.add(client.sessionId,{x:(slot-1.5)*2,y:0.05,z:0});this.players.set(client.sessionId,{slot,dx:0,dz:0,inputSeq:-1,lastInput:0});fast?.admit(this.roomId,client.sessionId);events?.admit(this.roomId,client.sessionId,after=>this.journal.sync(after));this.recordEvent('member-join',client.sessionId);}
 recordEvent(type,id){const event=this.journal.record(type,id);if(event){this.broadcast('reliable-changed-v1',event.seq);events?.changed(this.roomId,event.seq);}}
 onLeave(client){fast?.revoke(this.roomId,client.sessionId);events?.revoke(this.roomId,client.sessionId);this.physics.remove(client.sessionId);this.players.delete(client.sessionId);this.recordEvent('member-leave',client.sessionId);}
 onDispose(){for(const id of this.players.keys()){fast?.revoke(this.roomId,id);events?.revoke(this.roomId,id);}this.physics?.dispose();this.players.clear();}
 step(){const now=Date.now();this.tick++;for(const p of this.players.values())if(now-p.lastInput>350)p.dx=p.dz=0;
  this.physics.step(this.players);
  if(fast||this.tick%2===0){const snapshot={tick:this.tick,players:[...this.players.keys()].map(id=>({id,v:1,seq:this.tick,...this.physics.sample(id)}))};
   if(this.tick%2===0)this.broadcast('snapshot-v1',snapshot);
   if(fast)for(const id of this.players.keys())fast.publish(this.roomId,id,snapshot);
  }
 }
}
class AccountRoom extends MetaRoom {
 static async onAuth(token,options){
  if(!validGameId(options.gameId)||options.protocol!==1||!['public','invite'].includes(options.queue))return false;
  return await verifyNakamaAccount(token,process.env.NAKAMA_API_ORIGIN);
 }
 async onCreate(options){
  if(!['public','invite'].includes(options.queue))throw Error('Invalid queue');
  this.queue=options.queue;super.onCreate(options);
  if(this.queue==='invite')await this.setPrivate(true);
  else if(process.env.META_DIRECTORY_ORIGIN){try{this.directory=createPublisher({origin:process.env.META_DIRECTORY_ORIGIN,secret:process.env.META_DIRECTORY_SECRET,gameId:this.gameId,roomId:this.roomId,count:()=>this.players.size});}catch{console.warn('Optional room directory unavailable');}}
 }
 onJoin(client,options,auth){
  if(!auth?.userId||options.queue!==this.queue)throw Error('Account or queue mismatch');
  if([...this.players.values()].some(p=>p.userId===auth.userId))throw Error('Account already joined');
  super.onJoin(client,options);this.players.get(client.sessionId).userId=auth.userId;this.directory?.changed();
 }
 onLeave(client){super.onLeave(client);this.directory?.changed();}
 onDispose(){this.directory?.close();super.onDispose();}
}
const server=new Server();server.define('meta-v1',MetaRoom);
if(process.env.NAKAMA_API_ORIGIN)server.define('meta-account-v1',AccountRoom).filterBy(['gameId','protocol','queue']);
await server.listen(Number(process.env.PORT||2567));
