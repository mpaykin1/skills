import {Api, GrammyError} from 'grammy';
import {z} from 'zod';
const id=z.union([z.number().int().safe(),z.string().min(1)]);
const fields={sendMessage:{chat_id:id,text:z.string().min(1)},sendAnimation:{chat_id:id,animation:z.string().min(1)},sendPhoto:{chat_id:id,photo:z.string().min(1)},answerCallbackQuery:{callback_query_id:z.string().min(1)}};
const schemas=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,z.object(v).passthrough()]));
const envelope=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
// Optional bridge at existing handler's fetcher injection point. No polling,
// webhook registration, retries, new sessions, or mutation of game state.
export function createTelegramTransport(token, upstream=globalThis.fetch, diagnostics=null){
 if(!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token))throw Error('Invalid Telegram configuration');
 const api=new Api(token,{fetch:upstream,timeoutSeconds:8,sensitiveLogs:false});
 const send=async(input,init={})=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(url.origin!=='https://api.telegram.org')return upstream(input,init);
  const prefix='/bot'+token+'/';
  if(!url.pathname.startsWith(prefix)||url.search||url.hash||init.method!=='POST')throw Error('Unexpected Telegram transport request');
  const method=url.pathname.slice(prefix.length);
  if(!Object.hasOwn(schemas,method))throw Error('Telegram method not permitted by gameplay adapter');
  let payload;try{payload=schemas[method].parse(JSON.parse(init.body));}catch{throw Error('Invalid Telegram gameplay payload')}
  try{return envelope({ok:true,result:await api.raw[method](payload,init.signal)});}
  catch(e){if(e instanceof GrammyError){const status=e.error_code>=400&&e.error_code<=599?e.error_code:400;return envelope({ok:false,error_code:status,description:'Telegram rejected request',parameters:e.parameters||{}},status);}throw Error('Telegram transport unavailable');}
 };
 return (input,init={})=>diagnostics?diagnostics.measure('telegram.send',()=>send(input,init),r=>r.status===429?'rate_limited':r.ok?'ok':'rejected'):send(input,init);
}
// The original handler still owns signature verification, routing and D1 CAS.
export function bindExistingWebhook(handler,upstream=globalThis.fetch){
 return (request,env)=>handler(request,env,createTelegramTransport(String(env.TELEGRAM_BOT_TOKEN||'').trim(),upstream));
}
