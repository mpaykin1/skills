import {valid, validGameId, createAvatarBuffer} from './protocol.mjs';
const idOK = id => typeof id==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
const roomOK = id => typeof id==='string' && /^[a-f0-9]{32}$/.test(id);
export function newPeerRoomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');}
const clean = p => ({v:1,seq:p.seq,x:p.x,y:p.y,z:p.z,yaw:p.yaw,anim:p.anim,phase:p.phase});
// Casual host relay: only avatar snapshots, not authoritative physics or verified identities.
export async function createPeerTransport({Peer,peerOptions,gameId,roomId,role,sample,onState=()=>{},onLeave=()=>{},onError=()=>{},onDisconnect=()=>{}}){
 if(typeof Peer!=='function'||!validGameId(gameId)||!['host','join'].includes(role)||typeof sample!=='function')throw Error('Invalid PeerJS options');
 if(role==='host'&&roomId===undefined)roomId=newPeerRoomId();
 if(!roomOK(roomId))throw Error('Invalid PeerJS room ID');
 // Lowercase game ID is mandatory for this provider to avoid namespace aliases.
 if(gameId!==gameId.toLowerCase())throw Error('PeerJS requires lowercase game ID');
 const hostId=`meta-p1-${gameId}-${roomId}`, host=role==='host';
 const opts=peerOptions??{};
 if(opts.host&&opts.secure!==true&&!['localhost','127.0.0.1'].includes(opts.host))throw Error('Use trusted TLS signaling');
 const peer=host?new Peer(hostId,opts):new Peer(opts),buffer=createAvatarBuffer({onState,onLeave});
 const members=new Map(),seen=new Set();let seq=0,tick=0,lastTick=-1,closed=false,timer,deadline,upstream=null,lastHost=0,selfId=null;
 let resolveReady,rejectReady,settled=false;const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
 const report=e=>{try{onError(e);}catch{}};
 function ok(){if(!settled){settled=true;clearTimeout(deadline);resolveReady(selfId);}}
 function shutdown(reason,notify=false){if(closed)return;closed=true;clearTimeout(deadline);clearInterval(timer);if(!settled){settled=true;rejectReady(reason??Error('PeerJS closed'));}buffer.clear();seen.clear();members.clear();try{peer.destroy();}catch{}if(notify)try{onDisconnect(reason);}catch{}}
 function send(c,data){if(!c?.open)return;const queued=c.dataChannel?.bufferedAmount??0;if(queued>65536)return;try{c.send(data);}catch(e){report(e);}}
 function local(){const a=sample();const p={v:1,seq:seq++,...{x:a.x,y:a.y,z:a.z,yaw:a.yaw,anim:a.anim,phase:a.phase}};return valid(p)?p:null;}
 function remove(id,c){const m=members.get(id);if(m?.c!==c)return;members.delete(id);buffer.remove(id);try{c.close();}catch{}}
 function accept(c){
  if(!host||closed||!idOK(c.peer)||c.peer===hostId||c.label!=='meta-avatar-v1'||members.size>=3||members.has(c.peer)){c.close();return;}
  const m={c,at:performance.now(),state:null};members.set(c.peer,m);
  c.on('data',p=>{if(closed||members.get(c.peer)!==m||!valid(p)||performance.now()-m.at<20||(m.state&&p.seq<=m.state.seq))return;m.at=performance.now();m.state=clean(p);buffer.push(c.peer,m.state);});
  c.on('close',()=>remove(c.peer,c));c.on('error',e=>{report(e);remove(c.peer,c);});
 }
 function attachHost(c){upstream=c;
  c.on('data',msg=>{if(closed||!msg||msg.type!=='roster-v1'||!Number.isSafeInteger(msg.tick)||msg.tick<=lastTick||!Array.isArray(msg.players)||msg.players.length<1||msg.players.length>4)return;
   const ids=new Set();for(const p of msg.players){if(!p||!idOK(p.id)||ids.has(p.id)||!valid(p))return;ids.add(p.id);}if(!ids.has(hostId)||!ids.has(selfId))return;
   lastTick=msg.tick;lastHost=performance.now();const current=new Set();for(const p of msg.players)if(p.id!==selfId){current.add(p.id);buffer.push(p.id,p);}for(const id of seen)if(!current.has(id))buffer.remove(id);seen.clear();for(const id of current)seen.add(id);ok();
  });
  c.on('close',()=>shutdown(Error('PeerJS host disconnected'),true));c.on('error',e=>{report(e);shutdown(e,true);});
 }
 peer.on('connection',accept);peer.on('error',e=>{report(e);if(!settled||e.type==='unavailable-id'||e.type==='peer-unavailable'||e.type==='network'||e.type==='server-error'||e.type==='socket-error')shutdown(e,true);});
 peer.on('close',()=>shutdown(Error('PeerJS closed'),true));
 peer.on('disconnected',()=>{if(!settled)shutdown(Error('PeerJS signaling disconnected'),true);else report(Error('PeerJS signaling disconnected; existing channels may continue'));});
 peer.on('open',id=>{if(closed||selfId)return;if(!idOK(id)){shutdown(Error('Invalid signaling ID'));return;}selfId=id;lastHost=performance.now();
  if(host)ok();else try{attachHost(peer.connect(hostId,{label:'meta-avatar-v1',serialization:'json',reliable:true}));}catch(e){shutdown(e,true);return;}
  timer=setInterval(()=>{if(closed)return;try{const now=performance.now(),p=local();if(host){for(const [id,m] of members)if(now-m.at>5000)remove(id,m.c);if(!p)return;const players=[{id:selfId,...p},...[...members].filter(([,m])=>m.state).map(([id,m])=>({id,...m.state}))];const msg={type:'roster-v1',tick:tick++,players};for(const m of members.values())send(m.c,msg);}else{if(now-lastHost>5000){shutdown(Error('PeerJS host timeout'),true);return;}if(p)send(upstream,p);}}catch(e){report(e);}},1000/15);
 });
 deadline=setTimeout(()=>shutdown(Error('PeerJS join timed out'),true),10000);
 await ready;
 return {room:peer,roomId,provider:'peerjs',ready,getInterpolated:buffer.getInterpolated,async leave(){shutdown();}};
}
