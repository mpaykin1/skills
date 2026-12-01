import {createReliableReceiver} from './reliable-events.mjs';
// Socket.IO recovers the optional event channel; Colyseus remains the room authority.
export function attachReliableEvents({room,eventLane,onEvent,onState,onStatus=()=>{}}){
 const receiver=createReliableReceiver({onEvent,onState});let closed=false,socket=null,lastTicket=0,lastPull=0,pending=false,watchdog=null;
 const report=s=>{try{onStatus(s);}catch{}};
 const wsPull=()=>{if(closed)return;try{room.send('reliable-sync-v1',receiver.cursor());}catch{}};
 const accept=msg=>{if(!closed)receiver.accept(msg);};
 const pull=()=>{if(closed||pending||performance.now()-lastPull<220)return;lastPull=performance.now();
  if(socket?.connected){pending=true;const current=socket;current.timeout(1500).emit('reliable-sync-v1',receiver.cursor(),(err,msg)=>{pending=false;if(closed)return;if(err||!msg||current!==socket)wsPull();else accept(msg);});}
  else wsPull();
 };
 const changed=seq=>{if(Number.isSafeInteger(seq)&&seq>receiver.cursor())pull();};
 room.onMessage('reliable-sync-v1',accept);room.onMessage('reliable-changed-v1',changed);
 let endpoint=null;
 if(eventLane){try{const u=new URL(eventLane.url);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/'||typeof eventLane.io!=='function')throw Error('Invalid events endpoint');endpoint=u.origin;}catch{report('colyseus');}}
 const request=()=>{if(closed||!endpoint||socket?.connected||performance.now()-lastTicket<10000&&lastTicket!==0)return;lastTicket=performance.now()||1;try{room.send('events-ticket-request-v1',{});}catch{}};
 room.onMessage('events-ticket-v1',data=>{if(closed||!endpoint||!lastTicket||socket?.connected||typeof data?.ticket!=='string'||! /^[a-f0-9]{64}$/.test(data.ticket))return;
  socket?.disconnect();try{const s=eventLane.io(endpoint,{auth:{ticket:data.ticket},reconnection:true,reconnectionAttempts:5,timeout:4000,forceNew:true,autoConnect:false});socket=s;
   s.on('connect',()=>{if(!closed&&socket===s){report('socket.io');lastPull=0;pull();}});
   s.on('reliable-changed-v1',changed);s.on('disconnect',()=>{if(socket===s&&!closed){report('colyseus');wsPull();}});
   s.on('connect_error',()=>{if(socket===s&&!closed)report('colyseus');});s.connect();
  }catch{report('colyseus');}
 });
 wsPull();request();watchdog=setInterval(()=>{pull();request();},2500);
 return {close(){if(closed)return;closed=true;clearInterval(watchdog);socket?.disconnect();socket=null;}};
}
