// One authoritative room journal. Both transports use identical sequence numbers.
export function createRoomJournal(limit=128){
 let seq=0;const events=[],members=new Set();
 return {record(type,id){
  if(typeof id!=='string'||!id||id.length>128)throw Error('Invalid actor');
  if(type==='member-join'){if(members.has(id))return null;members.add(id);}
  else if(type==='member-leave'){if(!members.delete(id))return null;}
  else throw Error('Unsupported room event');
  const event={seq:++seq,type,id};events.push(event);if(events.length>limit)events.shift();return event;
 },sync(after){
  if(!Number.isSafeInteger(after)||after<0||after>seq)return {latest:seq,reset:true,events:[],members:[...members]};
  const reset=after<seq-events.length;
  return {latest:seq,reset,events:reset?[]:events.filter(e=>e.seq>after),members:[...members]};
 }};
}
export function createReliableReceiver({onEvent=()=>{},onState=()=>{}}={}){
 let cursor=-1;
 const idOk=id=>typeof id==='string'&&id.length>0&&id.length<=128;
 return {cursor:()=>cursor,accept(msg){
  if(!msg||!Number.isSafeInteger(msg.latest)||msg.latest<0||msg.latest<=cursor||typeof msg.reset!=='boolean'||!Array.isArray(msg.members)||msg.members.length>4||!msg.members.every(idOk)||new Set(msg.members).size!==msg.members.length||!Array.isArray(msg.events)||msg.events.length>128)return false;
  const events=msg.events;if(!events.every(e=>e&&Number.isSafeInteger(e.seq)&&e.seq>0&&e.seq<=msg.latest&&idOk(e.id)&&['member-join','member-leave'].includes(e.type)))return false;
  const initial=cursor<0,reset=initial||msg.reset;
  const newer=events.filter(e=>e.seq>cursor);
  if(!reset&&(newer.length!==msg.latest-cursor||newer.some((e,i)=>e.seq!==cursor+1+i)))return false;
  cursor=msg.latest;onState({latest:cursor,members:[...msg.members],reset});
  if(!reset)for(const e of newer)onEvent({...e});return true;
 }};
}
