
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {TemporalEngine,encodeXorDelta,decodeXorDelta} from "./meta-time-core.mjs";
const sha=x=>crypto.createHash("sha256").update(x instanceof ArrayBuffer?new Uint8Array(x):x).digest("hex");
const results=[];function check(name,fn){const r=fn();results.push({name,result:"PASS",...r});}
const R=10, HEAD=7;
const row=(id,p,x,y,z,vx,vy,vz,r)=>[id,p,x,y,z,vx,vy,vz,r,0];
function world(){
  const data=new Map(),zoneMeta=new Map(),obstacle={on:false,x:0,y:0,z:0,r:.2};
  // Three independent physical regions with stable entity IDs. Slots include a live flag.
  for(const [id,base,n] of [["A",0,10],["B",30,20],["C",60,30]]){
    let ids=[];for(let i=0;i<4;i++){const key=id+i;ids.push(key);data.set(key,row(n+i,i<3?1:0,base+i*1.45,2+i*.33,i%2*.15,i===0?1.25:-.4,0,.01*i,.32));}
    zoneMeta.set(id,new Float64Array([0,0x12345678+n,0,0,0,0,0]));
  }
  let impulses=0,pairs=0,floors=0,contactChecks=0;
  const capture=(z,ids)=>{const a=new Float64Array(HEAD+ids.length*R);a.set(zoneMeta.get(z),0);ids.forEach((id,i)=>a.set(data.get(id),HEAD+i*R));return a;};
  const restore=(z,ids,b)=>{const f=new Float64Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));if(f.length!==HEAD+ids.length*R)throw Error("shape");
    zoneMeta.set(z,f.slice(0,HEAD));ids.forEach((id,i)=>data.set(id,Array.from(f.slice(HEAD+i*R,HEAD+(i+1)*R))));};
  const distance=(a,b)=>Math.hypot(a[2]-b[2],a[3]-b[3],a[4]-b[4]);
  const valid=(z,ids)=>{
    const a=[...data.values()].filter(x=>x[1]);const seen=new Set();
    // IDs are unique within a zone, and global fixture IDs use disjoint ownership.
    for(const key of ids){const x=data.get(key);if(!x.every(Number.isFinite)||x[1]!==0&&x[1]!==1)return false;
      if(seen.has(x[0]))return false;seen.add(x[0]);}
    const live=ids.map(x=>data.get(x)).filter(x=>x[1]);if(new Set(a.map(x=>x[0])).size!==a.length)return false;
    for(let i=0;i<live.length;i++){const k=live[i];contactChecks++;if(k[3]<k[8]-1e-8)return false;
      if(obstacle.on&&Math.hypot(k[2]-obstacle.x,k[3]-obstacle.y,k[4]-obstacle.z)<k[8]+obstacle.r-1e-8)return false;
      for(let j=i+1;j<live.length;j++)if(distance(k,live[j])<k[8]+live[j][8]-1e-8)return false;}
    return true;};
  const simulate=(z,ids,dt,input,tick)=>{
    const meta=zoneMeta.get(z);if(meta[0]!==tick-1)throw Error("host local clock violated");meta[0]=tick;
    // Integer PRNG state and event counters are part of the rewind snapshot.
    meta[1]=(Math.imul(meta[1],1664525)+1013904223)>>>0;
    const thrust=(input[0]||0)*.05;const spawned=data.get(ids[3]);
    if(tick===8){assert.equal(meta[5],0);meta[5]=spawned[0]*1000+8;const base=data.get(ids[0])[2];Object.assign(spawned,row(spawned[0],1,base+8,2.4,-2,0,-.1,0,.28));meta[2]++;}
    if(tick===31){assert.equal(meta[6],0);meta[6]=spawned[0]*1000+31;spawned[1]=0;meta[3]++;}
    const live=ids.map(id=>data.get(id)).filter(x=>x[1]);
    // Semi-implicit integration at a fixed step, plus small collision substeps.
    const slices=6,h=dt/slices;
    for(let k=0;k<slices;k++){
      for(let i=0;i<live.length;i++){
        const a=live[i];a[5]+=((meta[1]/2**32)-.5)*.025*h+((i===0)?thrust:0)*h;a[6]-=9.81*h;
        a[2]+=a[5]*h;a[3]+=a[6]*h;a[4]+=a[7]*h;
        if(a[3]<a[8]){a[3]=a[8];if(a[6]<0)a[6]=-a[6]*.37;floors++;meta[4]++}
      }
      for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
        const a=live[i],b=live[j],dx=b[2]-a[2],dz=b[4]-a[4],dy=b[3]-a[3],l=Math.hypot(dx,dy,dz),rr=a[8]+b[8];
        if(l<rr&&l>1e-10){pairs++;const nx=dx/l,ny=dy/l,nz=dz/l,g=(rr-l+1e-10)*.5;
          // Fixture contact resolution: avoid floor crossing using a horizontal separation if necessary.
          if(a[3]-g*ny>=a[8]&&b[3]+g*ny>=b[8]){a[2]-=g*nx;a[3]-=g*ny;a[4]-=g*nz;b[2]+=g*nx;b[3]+=g*ny;b[4]+=g*nz}
          else{a[2]-=g+Math.abs(dy);b[2]+=g+Math.abs(dy)}
          const rel=(b[5]-a[5])*nx+(b[6]-a[6])*ny+(b[7]-a[7])*nz;if(rel<0){const d=rel*.68;a[5]+=d*nx;a[6]+=d*ny;a[7]+=d*nz;b[5]-=d*nx;b[6]-=d*ny;b[7]-=d*nz;impulses++}
        }
      }
    }
  };
  const status=()=>({floorContacts:floors,pairContacts:pairs,impulses,contactChecks});
  return {data,zoneMeta,obstacle,capture,restore,valid,simulate,status};
}
const options=w=>({capture:w.capture,restore:w.restore,validate:w.valid,simulate:w.simulate,stepHz:60,capacity:180,limitBytes:200000,keyInterval:12});
function make(w=world(),o={}){const e=new TemporalEngine({...options(w),...o});return {e,w}}
const ob=id=>[id+"0",id+"1",id+"2",id+"3"];
const inp=i=>new Uint8Array([i%17,i%5,0,255]);
const add=(e,id,opts={})=>e.registerZone(id,{objects:ob(id),...opts});
const hash=(e,id,tick)=>sha(e.snapshot(id,tick));
check("lossless XOR typed data, 100 deterministic trials, malformed packets reject",()=>{
 let state=123;const rand=()=>state=(Math.imul(state,1664525)+1013904223)>>>0;
 let raw=0,encoded=0;
 for(let t=0;t<100;t++){const a=new Uint8Array(4096),b=new Uint8Array(4096);for(let i=0;i<a.length;i++)a[i]=rand()>>>24;b.set(a);for(let j=0;j<t;j++)b[rand()%b.length]^=rand()&255;
   const d=encodeXorDelta(a,b);assert.deepEqual(decodeXorDelta(a,d),b);raw+=b.length;encoded+=d.length;}
 for(const d of [[128],[0,2,1],[255,255,255,255,255],[0,0]])assert.throws(()=>decodeXorDelta(new Uint8Array(1),Uint8Array.from(d)));
 return {raw,encoded};
});
check("actual 3D physics, rewind/branch replay, identity lifetimes and exact SHA256",()=>{
 const {e,w}=make();add(e,"A");const snapshots=[hash(e,"A")];
 for(let i=1;i<=100;i++){assert.equal(e.step(inp(i))[0].ok,true);snapshots.push(hash(e,"A"));if(i===7||i===30){assert.equal(w.data.get("A3")[1],i===30?1:0)}if(i===8||i===31)assert.equal(w.data.get("A3")[1],i===8?1:0)}
 const end=e.history("A");assert.equal(w.zoneMeta.get("A")[2],1);assert.equal(w.zoneMeta.get("A")[3],1);assert.equal(w.zoneMeta.get("A")[5],13008);assert.equal(w.zoneMeta.get("A")[6],13031);
 const replay=e.echo("A",5,100);assert.equal(replay.length,95);
 e.setRate("A",-1);for(let i=99;i>=5;i--){assert.equal(e.step()[0].ok,true);assert.equal(hash(e,"A"),snapshots[i]);assert.equal(sha(w.capture("A",ob("A")).buffer),snapshots[i]);}
 assert.equal(w.data.get("A3")[1],0);assert.equal(w.zoneMeta.get("A")[2],0);assert.equal(w.zoneMeta.get("A")[5],0);assert.equal(w.zoneMeta.get("A")[6],0);
 e.resume("A");for(const x of replay){assert.equal(e.step(x.input)[0].ok,true);assert.equal(hash(e,"A"),snapshots[x.tick]);assert.equal(sha(w.capture("A",ob("A")).buffer),snapshots[x.tick])}
 assert.equal(e.history("A").branch,1);assert.equal(w.zoneMeta.get("A")[2],1);assert.equal(w.zoneMeta.get("A")[3],1);
 assert.equal(w.zoneMeta.get("A")[5],13008);assert.equal(w.zoneMeta.get("A")[6],13031);assert(w.status().pairContacts>0);assert(w.status().impulses>0);const final=e.history("A");return {comparedHashes:190,end,final,...w.status()};
});
check("independent local clocks: slow, accelerate, freeze, reverse plus deterministic rates",()=>{
 const {e,w}=make();add(e,"A",{rate:.5});add(e,"B",{rate:2});add(e,"C",{rate:0});
 const initialC=hash(e,"C");
 for(let i=0;i<20;i++)for(const r of e.step(inp(i)))assert(r.ok);
 assert.deepEqual(["A","B","C"].map(id=>e.history(id).tick),[10,40,0]);assert.equal(hash(e,"C"),initialC);
 const initialA=hash(e,"A");e.setRate("A",0);e.setRate("B",-2);e.setRate("C",1);
 for(let i=0;i<10;i++)for(const r of e.step(inp(i)))assert(r.ok);
 assert.deepEqual(["A","B","C"].map(id=>e.history(id).tick),[10,20,10]);
 assert.equal(hash(e,"A"),initialA);assert.equal(w.zoneMeta.get("B")[0],20);
 return {wallTicks:e.wallTick,localTicks:["A","B","C"].map(id=>e.history(id).tick),...w.status()}
});
check("collision-safe transactional restore: outside obstacle blocks historical transform",()=>{
 const {e,w}=make();add(e,"A");const initial=w.data.get("A0").slice();for(let i=1;i<=24;i++)assert(e.step(inp(i))[0].ok);
 const present=hash(e,"A"),tick=e.history("A").tick;
 Object.assign(w.obstacle,{on:true,x:initial[2],y:initial[3],z:initial[4],r:.1});
 assert.equal(w.valid("A",ob("A")),true);assert.equal(e.seek("A",0),false);assert.equal(hash(e,"A"),present);assert.equal(sha(w.capture("A",ob("A")).buffer),present);assert.equal(e.history("A").tick,tick);assert.equal(e.history("A").error,"host validation rejected");
 w.obstacle.on=false;assert.equal(e.seek("A",0),true);assert.equal(w.data.get("A0")[2],initial[2]);return {...w.status(),restoredTick:e.history("A").tick};
});
check("scope isolation detects and rolls back illegal host mutation",()=>{
 const w=world(),{e}=make(w,{simulate:(z,ids,dt,input,tick)=>{w.simulate(z,ids,dt,input,tick);if(z==="A")w.data.get("B0")[2]+=.5}});
 add(e,"A");add(e,"B",{rate:0});const a=hash(e,"A"),b=hash(e,"B");assert.equal(e.step(inp(1))[0].ok,false);assert.equal(hash(e,"A"),a);assert.equal(hash(e,"B"),b);
 assert.equal(sha(w.capture("A",ob("A")).buffer),a);return {error:e.history("A").error}
});
check("ring eviction rebases keyframes; global budget prevents oversized history",()=>{
 const {e}=make(world(),{limitBytes:4500,capacity:45,keyInterval:30});add(e,"A");add(e,"B",{rate:.5});const a=new Map(),b=new Map();let peak=0;
 for(let t=1;t<=150;t++){const rs=e.step(inp(t));assert(rs.every(r=>r.ok));for(const [id,map] of [["A",a],["B",b]])map.set(e.history(id).tick,hash(e,id));assert(e.bytes<=4500);peak=Math.max(peak,e.bytes)}
 let checked=0;for(const [id,map] of [["A",a],["B",b]]){const h=e.history(id);assert(h.frames<=45);assert(h.oldestTick>0);for(let t=h.oldestTick;t<=h.newestTick;t++){assert.equal(hash(e,id,t),map.get(t));checked++}}
 assert.equal(e.seek("A",0),false);return {peak,checked,historyA:e.history("A"),historyB:e.history("B")}
});
check("incoming input and returned echo copies; branch truncates future only upon actual advance",()=>{
 const {e}=make();add(e,"A");const i=new Uint8Array([1,2,3]);e.step(i);i[0]=88;for(let t=2;t<=10;t++)e.step(inp(t));
 let en=e.echo("A",0,2);assert.equal(en[0].input[0],1);en[0].input[0]=99;assert.equal(e.echo("A",0,2)[0].input[0],1);
 assert(e.seek("A",4));assert.equal(e.history("A").newestTick,10);e.setRate("A",0);e.step();assert.equal(e.history("A").newestTick,10);
 e.resume("A");e.step(new Uint8Array([254,12]));assert.equal(e.history("A").newestTick,5);assert.equal(e.history("A").branch,1);assert.throws(()=>e.echo("A",0,10));return {branch:e.history("A").branch};
});
check("overlapping IDs, oversized input, exact restore mismatch, poisoned rollback",()=>{
 const {e}=make(world(),{limitBytes:2200});add(e,"A");assert.throws(()=>e.registerZone("bad",{objects:["A0"]}));
 assert.equal(e.step(new Uint8Array(9000))[0].ok,false);assert.equal(e.history("A").tick,0);
 const w=world();let bad=false;const eng=new TemporalEngine({...options(w),restore(z,ids,b){w.restore(z,ids,b);if(bad)w.data.get(ids[0])[2]+=.001}});add(eng,"A");eng.step(inp(1));bad=true;
 assert.throws(()=>eng.seek("A",0),/fatal temporal rollback/);assert.throws(()=>eng.step(),/halted/);
 return {oversizedRejected:true,fatalFailsClosed:true};
});
check("variable snapshot lengths and retained history roundtrip",()=>{
 let a=Uint8Array.from([1]);let n=0;
 const e=new TemporalEngine({capture:()=>a,restore:(z,o,b)=>{a=b},validate:()=>true,simulate:(z,o,d,input,t)=>{n++;a=Uint8Array.from({length:1+(t%9)},(_,i)=>(i+t)&255);},capacity:20,limitBytes:1000,keyInterval:8});
 e.registerZone("z",{objects:["dynamic"]});const h=[hash(e,"z")];for(let t=1;t<=19;t++){assert(e.step()[0].ok);h.push(hash(e,"z"))}
 for(let t=18;t>=0;t--){assert(e.seek("z",t));assert.equal(hash(e,"z"),h[t])}assert.equal(n,19);return {checks:19}
});
check("restore corrupts exactly once: transaction catches hash mismatch and restores host",()=>{
 const w=world();let bad=false;const e=new TemporalEngine({...options(w),restore(z,ids,b){w.restore(z,ids,b);if(bad){bad=false;w.data.get(ids[0])[2]+=.001}}});add(e,"A");e.step(inp(1));e.step(inp(2));const prior=hash(e,"A"),h=e.history("A");
 bad=true;assert.equal(e.seek("A",0),false);assert.equal(e.history("A").error,"host restore not exact");assert.equal(e.history("A").tick,h.tick);assert.equal(sha(w.capture("A",ob("A")).buffer),prior);
 assert(e.seek("A",0));assert.equal(sha(w.capture("A",ob("A")).buffer),hash(e,"A",0));return {contained:true}
});
console.log(JSON.stringify({runtime:process.version,tests:results.length,results},null,2));

