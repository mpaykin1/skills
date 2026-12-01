// Directory only: never owns membership, simulation, or authorization to join.
const idOk=x=>typeof x==='string'&&/^[-_a-zA-Z0-9]{1,128}$/.test(x);
const TTL=45000, LIMIT=128;
export default class Directory {
 constructor(room){this.room=room;this.pending=Promise.resolve();}
 onRequest(req){const task=this.pending.then(()=>this.handle(req));this.pending=task.catch(()=>{});return task.catch(()=>new Response('Unavailable',{status:503}));}
 async handle(req){
  const origin=req.headers.get('Origin'), allowed=this.room.env.META_GAME_ORIGIN;
  const cors=typeof allowed==='string'&&allowed.startsWith('https://')&&origin===allowed;
  const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(cors?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});
  if(!idOk(this.room.id)||this.room.id.length>80)return respond({error:'game'},400);
  if(req.method==='GET'&&!cors)return respond({error:'origin'},403);
  if(req.method!=='GET'&&req.method!=='POST')return respond({error:'method'},405);
  if(req.method==='POST'){
   const secret=this.room.env.META_DIRECTORY_SECRET;
   if(typeof secret!=='string'||secret.length<32||req.headers.get('Authorization')!==`Bearer ${secret}`)return respond({error:'auth'},401);
  }
  const now=Date.now(), stored=await this.room.storage.get('rooms-v1')||[];
  let rows=stored.filter(r=>r.expires>now);
  if(req.method==='POST'){
   const text=await req.text();if(text.length>2048)return respond({error:'size'},413);
   let p;try{p=JSON.parse(text);}catch{return respond({error:'json'},400);}
   if(!p||!idOk(p.roomId)||!['upsert','remove'].includes(p.op))return respond({error:'payload'},400);
   if(p.op==='upsert'){
    if(!Number.isInteger(p.players)||p.players<1||p.players>4||p.protocol!==1)return respond({error:'payload'},400);
    if(!rows.some(r=>r.roomId===p.roomId)&&rows.length>=LIMIT)return respond({error:'limit'},429);
    rows=rows.filter(r=>r.roomId!==p.roomId);rows.push({roomId:p.roomId,players:p.players,capacity:4,protocol:1,expires:now+TTL});
   }else rows=rows.filter(r=>r.roomId!==p.roomId);
   await this.room.storage.put('rooms-v1',rows);return respond({ok:true});
  }
  return respond({gameId:this.room.id,rooms:rows.filter(r=>r.players<r.capacity).map(({expires,...r})=>r)});
 }
}
