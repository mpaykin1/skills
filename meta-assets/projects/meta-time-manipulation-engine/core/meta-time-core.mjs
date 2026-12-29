
// META Time Manipulation Engine: original dependency-free deterministic history.
// Scope membership is stable; host snapshots include existence and event state.
// All restoration uses the host's validators. Nothing teleports through an obstacle.
const HEADER_BYTES=32, Q=65536;
function bytes(v,label="bytes"){
  if(v===undefined||v===null){if(label==="snapshot")throw TypeError("snapshot required");return new Uint8Array()}
  if(v instanceof ArrayBuffer)return new Uint8Array(v.slice(0));
  if(ArrayBuffer.isView(v))return new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();
  throw new TypeError(label+" must be ArrayBuffer or typed view");
}
function same(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i])}
function integer(v,min,max,name){if(!Number.isSafeInteger(v)||v<min||v>max)throw new RangeError(name);return v}
function rateQ(v){if(!Number.isFinite(v)||Math.abs(v)>16)throw new RangeError("rate must be within [-16,16]");return Math.round(v*Q);}
function putVar(out,v){while(v>=128){out.push((v&127)|128);v=Math.floor(v/128)}out.push(v)}
function getVar(buf,pos){let v=0,s=0;for(let k=0;k<5;k++){if(pos.i>=buf.length)throw Error("delta truncated");const a=buf[pos.i++];v+=(a&127)*2**s;if(a<128)return v;s+=7;}throw Error("delta integer overflow")}
export function encodeXorDelta(before,after){
  if(before.length!==after.length)throw Error("delta size mismatch");
  let out=[],cursor=0;
  while(cursor<after.length){
    let begin=cursor;while(begin<after.length&&before[begin]===after[begin])begin++;
    if(begin===after.length)break;
    let end=begin;while(end<after.length&&before[end]!==after[end])end++;
    putVar(out,begin-cursor);putVar(out,end-begin);for(let i=begin;i<end;i++)out.push(before[i]^after[i]);cursor=end;
  }
  return Uint8Array.from(out)
}
export function decodeXorDelta(before,delta){
  let out=before.slice(),p={i:0},cursor=0;
  while(p.i<delta.length){const skip=getVar(delta,p),len=getVar(delta,p);cursor+=skip;if(len<1||cursor+len>out.length||p.i+len>delta.length)throw Error("invalid delta bounds");for(let i=0;i<len;i++)out[cursor+i]^=delta[p.i+i];p.i+=len;cursor+=len}
  return out;
}
function cost(f){return HEADER_BYTES+f.data.byteLength+f.input.byteLength}
function frameBytes(frames){return frames.reduce((a,f)=>a+cost(f),0)}
function read(frames,index){
  if(index<0||index>=frames.length)throw RangeError("snapshot absent");
  let k=index;while(k>=0&&!frames[k].key)k--;if(k<0)throw Error("keyframe absent");
  let b=frames[k].data.slice();for(let i=k+1;i<=index;i++)b=decodeXorDelta(b,frames[i].data);return b;
}
function pushFrame(frames,tick,b,input,keyInterval,previous){
  let key=!frames.length||tick%keyInterval===0||previous.length!==b.length, data=b;
  if(!key){const d=encodeXorDelta(previous,b);if(d.length<b.length)data=d;else key=true}
  frames.push({tick,key,data,rawLength:b.byteLength,input:input.slice()});
}
function trim(frames,maxFrames,budget){
  while(frames.length>maxFrames||frameBytes(frames)>budget){
    if(frames.length<=1)return false;
    if(!frames[1].key){const first=frames[1];frames[1]={...first,key:true,data:decodeXorDelta(frames[0].data,first.data)}}
    frames.shift();
  }return true;
}
export class TemporalEngine {
  #zones=new Map();#owners=new Map();#busy=false;#poisoned=false;
  constructor({capture,restore,validate,simulate,limitBytes=16*1024*1024,capacity=600,stepHz=60,keyInterval=30,strictIsolation=true}={}){
    for(const [k,v] of Object.entries({capture,restore,validate,simulate}))if(typeof v!=="function")throw TypeError(k+" callback required");
    this.capture=capture;this.restore=restore;this.validate=validate;this.simulate=simulate;this.capacity=integer(capacity,2,1000000,"capacity");this.limitBytes=integer(limitBytes,HEADER_BYTES,2**31-1,"limitBytes");this.stepHz=integer(stepHz,1,1000,"stepHz");this.keyInterval=integer(keyInterval,1,10000,"keyInterval");this.strictIsolation=!!strictIsolation;
    this.wallTick=0;
  }
  #safe(){if(this.#poisoned)throw Error("temporal engine halted after rollback failure");if(this.#busy)throw Error("reentrant temporal operation")}
  #zone(id){const z=this.#zones.get(id);if(!z)throw Error("unknown zone: "+id);return z}
  get bytes(){let n=0;for(const z of this.#zones.values())n+=z.bytes;return n}
  #capture(z){const s=bytes(this.capture(z.id,z.objects),"snapshot");if(s.byteLength+HEADER_BYTES>this.limitBytes)throw RangeError("snapshot exceeds memory budget");return s;}
  #valid(z){if(this.validate(z.id,z.objects)!==true)throw Error("host validation rejected")}
  #rollback(checkpoints){
    try{
      for(const [z,b] of checkpoints)this.restore(z.id,z.objects,b.slice());
      for(const [z,b] of checkpoints){this.#valid(z);if(!same(this.#capture(z),b))throw Error("rollback mismatch")}
    }catch(e){this.#poisoned=true;throw Error("fatal temporal rollback: "+e.message,{cause:e})}
  }
  // The callback may modify only its own zone. Snapshot other scopes if enabled.
  // A thrown host error or collision rejection is an ordinary contained blocking result.
  #transaction(z,operation,prepare){
    this.#safe();this.#busy=true;let checkpoints=[];
    try{
      checkpoints=[[z,this.#capture(z)]];
      if(this.strictIsolation)for(const o of this.#zones.values())if(o!==z)checkpoints.push([o,this.#capture(o)]);
      try{
        operation(checkpoints[0][1]);this.#valid(z);
        for(let i=1;i<checkpoints.length;i++)if(!same(this.#capture(checkpoints[i][0]),checkpoints[i][1]))throw Error("out-of-zone mutation");
        const after=this.#capture(z);const commit=prepare(after,checkpoints[0][1]);commit();z.error=null;return true;
      }catch(e){this.#rollback(checkpoints);z.error=String(e?.message||e);return false}
    }finally{this.#busy=false}
  }
  registerZone(id,{objects,rate=1,capacity=this.capacity,limitBytes=this.limitBytes}={}){
    this.#safe();if(typeof id!=="string"||!id||this.#zones.has(id))throw Error("invalid or duplicate zone");
    if(!Array.isArray(objects)||!objects.length||new Set(objects).size!==objects.length||objects.some(x=>typeof x!=="string"||!x||this.#owners.has(x)))throw Error("invalid or overlapping object IDs");
    const z={id,objects:Object.freeze([...objects]),rate:rateQ(rate),phase:0,capacity:integer(capacity,2,this.capacity,"zone capacity"),limit:integer(limitBytes,HEADER_BYTES,this.limitBytes,"zone limit"),frames:[],cursor:0,bytes:0,branch:0,error:null};
    this.#valid(z);const b=this.#capture(z);pushFrame(z.frames,0,b,new Uint8Array(),this.keyInterval,b);z.bytes=frameBytes(z.frames);
    if(z.bytes>z.limit||this.bytes+z.bytes>this.limitBytes)throw RangeError("initial snapshot exceeds zone/global budget");
    this.#zones.set(id,z);for(const ob of z.objects)this.#owners.set(ob,id);return this.history(id)
  }
  setRate(id,rate){this.#safe();const z=this.#zone(id),r=rateQ(rate);if(z.rate!==r){z.rate=r;z.phase=0}return z.rate/Q}
  resume(id,rate=1){if(rate<=0)throw RangeError("resume requires positive rate");return this.setRate(id,rate)}
  seek(id,tick){
    this.#safe();const z=this.#zone(id);integer(tick,0,Number.MAX_SAFE_INTEGER,"tick");const index=z.frames.findIndex(f=>f.tick===tick);
    if(index<0){z.error="tick outside retained history";return false}
    const desired=read(z.frames,index);
    return this.#transaction(z,()=>this.restore(z.id,z.objects,desired.slice()),after=>{
      if(!same(after,desired))throw Error("host restore not exact");
      return ()=>{z.cursor=index;z.phase=0}
    });
  }
  #forward(z,input){
    let oldTick=z.frames[z.cursor].tick;
    return this.#transaction(z,()=>this.simulate(z.id,z.objects,1/this.stepHz,input.slice(),oldTick+1),(after,before)=>{
      const prev=read(z.frames,z.cursor);
      if(!same(prev,before))throw Error("unrecorded out-of-band state change");
      const branched=z.cursor<z.frames.length-1;let frames=z.frames.slice(0,z.cursor+1);
      pushFrame(frames,oldTick+1,after,input,this.keyInterval,prev);
      const budget=Math.min(z.limit,this.limitBytes-(this.bytes-z.bytes));
      if(!trim(frames,z.capacity,budget))throw RangeError("snapshot cannot fit history budget");
      const n=frameBytes(frames);
      return ()=>{z.frames=frames;z.cursor=frames.length-1;z.bytes=n;if(branched)z.branch++}
    });
  }
  step(input){
    this.#safe();const inp=bytes(input,"input"),results=[];this.wallTick++;
    for(const z of this.#zones.values()){
      let ok=true,moved=0;z.phase+=Math.abs(z.rate);
      while(z.phase>=Q){
        z.phase-=Q;
        if(z.rate>0){if(!(ok=this.#forward(z,inp))){z.phase=0;break}moved++}
        else if(z.rate<0){
          if(z.cursor===0){z.phase=0;break}
          const phase=z.phase,tick=z.frames[z.cursor-1].tick;
          if(!(ok=this.seek(z.id,tick))){z.phase=0;break}z.phase=phase;moved--;
        }else{z.phase=0;break}
      }
      results.push({id:z.id,ok,moved,...this.history(z.id)});
    }return results;
  }
  history(id){
    const z=this.#zone(id);return {oldestTick:z.frames[0].tick,tick:z.frames[z.cursor].tick,newestTick:z.frames.at(-1).tick,frames:z.frames.length,bytes:z.bytes,rawBytes:z.frames.reduce((n,f)=>n+f.rawLength+f.input.byteLength+HEADER_BYTES,0),branch:z.branch,rate:z.rate/Q,error:z.error};
  }
  snapshot(id,tick=this.history(id).tick){
    const z=this.#zone(id),i=z.frames.findIndex(f=>f.tick===tick);if(i<0)throw RangeError("tick outside retained history");return read(z.frames,i);
  }
  echo(id,fromTick,toTick){
    const z=this.#zone(id);integer(fromTick,0,Number.MAX_SAFE_INTEGER,"fromTick");integer(toTick,fromTick,Number.MAX_SAFE_INTEGER,"toTick");
    if(fromTick<z.frames[0].tick||toTick>z.frames.at(-1).tick)throw RangeError("echo outside retained history");
    return z.frames.filter(f=>f.tick>fromTick&&f.tick<=toTick).map(f=>({tick:f.tick,input:f.input.slice()}));
  }
}

