import {randomBytes} from 'node:crypto';
import {createServer} from 'node:http';
// Optional output-only channel, bound to current Colyseus membership, not a second authority.
export async function createEventLane({Server,origin,port=9209}){
 const o=new URL(origin);if(o.protocol!=='https:'||o.origin!==origin||!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid event lane configuration');
 const http=createServer();const members=new Map(),tokens=new Map();
 const key=(room,id)=>JSON.stringify([room,id]);
 const io=new Server(http,{cors:{origin,methods:['GET','POST']},allowRequest:(req,done)=>done(null,req.headers.origin===origin),maxHttpBufferSize:8192,serveClient:false});
 const disconnect=m=>{try{m.socket?.disconnect(true);}catch{}m.socket=null;};
 io.use((socket,next)=>{
  const token=socket.handshake.auth?.ticket,m=typeof token==='string'&&tokens.get(token);
  if(!m||m.token!==token||(!m.used&&Date.now()>m.expires)||members.get(m.key)!==m)return next(Error('Invalid event ticket'));
  m.used=true;socket.data.key=m.key;socket.data.token=token;next();
 });
 io.on('connection',socket=>{
  const m=members.get(socket.data.key);if(!m||m.token!==socket.data.token){socket.disconnect(true);return;}
  disconnect(m);m.socket=socket;
  socket.on('reliable-sync-v1',(after,ack)=>{
   if(typeof ack!=='function'||m.socket!==socket||members.get(m.key)!==m)return;
   const now=Date.now();if(now-m.lastSync<200)return ack(null);m.lastSync=now;
   ack(m.sync(after));
  });
  socket.on('disconnect',()=>{if(m.socket===socket)m.socket=null;});
 });
 await new Promise((resolve,reject)=>{http.once('error',reject);http.listen(port,()=>{http.removeListener('error',reject);resolve();});});
 return {
  admit(room,id,sync){const k=key(room,id);if(members.has(k))throw Error('Duplicate event member');members.set(k,{key:k,room,sync,token:null,used:false,expires:0,lastIssue:0,lastSync:0,socket:null});},
  issue(room,id){const m=members.get(key(room,id)),now=Date.now();if(!m||now-m.lastIssue<5000)return null;m.lastIssue=now;
   if(m.token)tokens.delete(m.token);disconnect(m);m.token=randomBytes(32).toString('hex');m.used=false;m.expires=now+15000;tokens.set(m.token,m);return m.token;},
  changed(room,seq){for(const m of members.values())if(m.room===room&&m.socket?.connected)m.socket.emit('reliable-changed-v1',seq);},
  revoke(room,id){const k=key(room,id),m=members.get(k);if(!m)return;members.delete(k);if(m.token)tokens.delete(m.token);disconnect(m);},
  close(){for(const m of members.values())disconnect(m);members.clear();tokens.clear();io.close();}
 };
}
