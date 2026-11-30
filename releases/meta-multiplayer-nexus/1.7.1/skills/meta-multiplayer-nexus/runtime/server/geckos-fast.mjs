import {randomBytes} from 'node:crypto';
// Same-process side channel. A ticket is issued only on an already admitted Colyseus connection.
export function createFastLane({geckos,origin,port=9208,min=10000,max=10100,iceServers=[]}){
 if(typeof geckos!=='function'||!origin||new URL(origin).protocol!=='https:'||!Number.isInteger(port)||port<1||port>65535||!Number.isInteger(min)||!Number.isInteger(max)||min<1025||max>65535||min>max)throw Error('Invalid fast lane configuration');
 const tickets=new Map(),members=new Map();
 const key=(roomId,sessionId)=>JSON.stringify([roomId,sessionId]);
 const close=channel=>{try{channel?.close();}catch{}};
 const io=geckos({cors:{origin,allowAuthorization:true},iceServers,portRange:{min,max},autoManageBuffering:true,
  authorization:async auth=>{
   if(typeof auth!=='string'||!/^Bearer [a-f0-9]{64}$/.test(auth))return false;
   const token=auth.slice(7),t=tickets.get(token);tickets.delete(token);
   if(!t||t.expires<Date.now())return false;
   const m=members.get(t.key);if(!m||m.generation!==t.generation||m.ticket!==token)return false;
   m.ticket=null;return {key:t.key,generation:t.generation};
  }});
 io.onConnection(channel=>{
  const data=channel.userData,m=members.get(data?.key);
  if(!m||m.generation!==data.generation){close(channel);return;}
  close(m.channel);m.channel=channel;
  channel.onDisconnect(()=>{if(m.channel===channel)m.channel=null;});
 });
 io.listen(port);
 return {
  admit(roomId,sessionId){const k=key(roomId,sessionId);if(members.has(k))throw Error('Duplicate fast member');members.set(k,{generation:0,lastIssue:0,channel:null,ticket:null});},
  issue(roomId,sessionId){const k=key(roomId,sessionId),m=members.get(k),now=Date.now();if(!m||now-m.lastIssue<5000)return null;
   m.lastIssue=now;if(m.ticket)tickets.delete(m.ticket);m.generation++;close(m.channel);m.channel=null;
   const token=randomBytes(32).toString('hex');m.ticket=token;tickets.set(token,{key:k,generation:m.generation,expires:now+15000});return token;
  },
  publish(roomId,sessionId,snapshot){const m=members.get(key(roomId,sessionId));if(!m?.channel)return;try{m.channel.emit('snapshot-v1',snapshot);}catch{close(m.channel);m.channel=null;}},
  revoke(roomId,sessionId){const k=key(roomId,sessionId),m=members.get(k);if(!m)return;members.delete(k);if(m.ticket)tickets.delete(m.ticket);close(m.channel);}
 };
}
