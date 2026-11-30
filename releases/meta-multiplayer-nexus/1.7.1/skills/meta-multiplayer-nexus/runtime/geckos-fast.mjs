// Optional acceleration only: all admission, inputs and fallback snapshots stay on Colyseus.
export function attachFastLane({room,geckos,url,accept,onStatus=()=>{}}){
 if(typeof geckos!=='function'||typeof accept!=='function')throw Error('Invalid fast lane adapter');
 const endpoint=new URL(url);if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw Error('Trusted HTTPS fast endpoint required');
 let channel=null,closed=false,requested=false,lastPacket=0,status='websocket';
 const report=s=>{if(status===s)return;status=s;try{onStatus(s);}catch{}};
 const reset=()=>{const old=channel;channel=null;lastPacket=0;try{old?.close();}catch{}report('websocket');};
 room.onMessage('fast-ticket-v1',data=>{
  if(closed||!requested||channel||typeof data?.ticket!=='string'||! /^[a-f0-9]{64}$/.test(data.ticket))return;
  try{
   const c=geckos({url:endpoint.href.replace(/\/$/,''),port:null,authorization:`Bearer ${data.ticket}`});channel=c;
   c.onConnect(error=>{if(closed||channel!==c)return;if(error){reset();return;}
    c.onDisconnect(()=>{if(channel===c)reset();});
    c.on('snapshot-v1',msg=>{if(closed||channel!==c)return;if(accept(msg)){lastPacket=performance.now();report('geckos');}});
   });
  }catch{reset();}
 });
 // The fallback is always active. Timeout applies to the optional lane only.
 const started=performance.now();const timer=setInterval(()=>{if(channel&&performance.now()-(lastPacket||started)>5000)reset();},500);
 try{requested=true;room.send('fast-ticket-request-v1',{});}catch{report('websocket');}
 return {close(){if(closed)return;closed=true;clearInterval(timer);reset();}};
}
