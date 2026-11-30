import {directoryURL} from '../directory-client.mjs';
// Non-blocking best-effort registry. No gameplay waits on directory IO.
export function createPublisher({origin,secret,gameId,roomId,count,request=fetch}){
 const url=directoryURL(origin,gameId);if(typeof secret!=='string'||secret.length<32)throw Error('Directory secret required');
 let closed=false,busy=false,dirty=false,last=-1;
 async function update(force=false){
  if(closed)return;if(busy){dirty=true;return;}const players=count();if(!force&&players===last)return;busy=true;
  try{const body=players===0?{op:'remove',roomId}:{op:'upsert',roomId,players,protocol:1};
   const r=await request(url,{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(4000)});if(r.ok)last=players;
  }catch{}finally{busy=false;if(dirty&&!closed){dirty=false;void update(true);}}
 }
 const timer=setInterval(()=>void update(true),15000);timer.unref?.();
 return {changed(){void update();},close(){closed=true;clearInterval(timer);/* last lease expires automatically; avoid late writes racing a delete */}};
}
