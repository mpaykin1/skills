import assert from "node:assert/strict";import fs from "node:fs";import {DashIntent} from "./dash_intent.mjs";
let checks=0;
const ck=(v)=>{assert(v);checks++};
const E=(tick,extra={})=>({tick,mx:0,my:0,ax:0,ay:0,down:false,allow:true,override:false,...extra});
function run(events,blocks=[]){
 const d=new DashIntent(),rows=[];
 for(let i=0;i<events.length;i++){const e=E(i,events[i]);const before=d.snapshot(),a=d.begin(e);ck(a!==null);ck(JSON.stringify(before)===JSON.stringify(d.snapshot()));ck(d.begin(e)===null);
  const rr=d.commit(i,!!blocks[i]);ck(rr!==null);ck(rr.protectedTick===!!(a.dash&&!blocks[i]));ck(d.commit(i,false)===null);ck(d.snapshot().left>=0&&d.snapshot().left<=8);rows.push({event:e,blocked:!!blocks[i],intent:a,receipt:rr,state:d.snapshot()})}
 return rows
}
const scenarios=[];
let rows=run(Array.from({length:42},(_,i)=>({mx:i?0:1,my:i?1:0,down:i<=36||i===38})));ck(rows[0].intent.started);ck(rows.slice(0,9).every(x=>x.receipt.protectedTick&&x.intent.vx===520));ck(rows[8].receipt.reason==="expired"&&!rows[8].receipt.activeNext);ck(!rows[36].intent.started&&rows[38].intent.started);scenarios.push({name:"hold_and_direction_lock",rows});
rows=run([{mx:1,down:true},{mx:1},{mx:1},{mx:1}],[false,true]);ck(rows[1].receipt.reason==="wall"&&!rows[1].receipt.protectedTick&&!rows[1].receipt.activeNext&&rows[2].intent.vx===180);scenarios.push({name:"wall",rows});
rows=run([{mx:0,my:0,ax:0,ay:-4,down:true},{override:true,down:true},{mx:1,down:false}]);ck(rows[0].intent.vy===-520);ck(!rows[1].intent.ownsVelocity&&!rows[1].receipt.activeNext&&!rows[1].receipt.protectedTick);scenarios.push({name:"aim_override",rows});
rows=run([{mx:1,my:1},{mx:1,my:1,down:true},{allow:false},{mx:-.2,my:.4,down:true,allow:false}]);ck(Math.abs(Math.hypot(rows[0].intent.vx,rows[0].intent.vy)-180)<1e-10);ck(rows[2].receipt.reason==="disabled"&&!rows[2].receipt.activeNext);scenarios.push({name:"disable",rows});
const d=new DashIntent();for(const e of [E(-1),E(1),E(0,{down:1}),E(0,{mx:2}),E(0,{ax:Infinity}),E(0,{override:null}),null]){ck(d.begin(e)===null);ck(d.snapshot().tick===-1)}
ck(d.commit(0,false)===null);ck(d.begin(E(0,{down:true}))!==null);ck(d.commit(0,1)===null);ck(d.commit(1,false)===null);ck(d.abort(1)===false);ck(d.abort(false)===false);ck(d.abort(0)===true&&d.snapshot().tick===-1);ck(d.begin(E(0,{down:true}))!==null);ck(d.commit(0,false).started);
let seed=123456789;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let e=[],b=[];for(let i=0;i<10000;i++){e.push({mx:Math.round((rnd()*2-1)*10)/10,my:Math.round((rnd()*2-1)*10)/10,ax:Math.round((rnd()*2-1)*20),ay:Math.round((rnd()*2-1)*20),down:rnd()<.22,allow:rnd()>.06,override:rnd()<.07});b.push(rnd()<.12)}
rows=run(e,b);
let last=-1000;for(const x of rows){if(x.intent.started){ck(x.intent.tick-last>=36);last=x.intent.tick}if(!x.intent.ownsVelocity)ck(!x.receipt.protectedTick&&!x.receipt.activeNext);if(x.receipt.protectedTick)ck(x.intent.dash&&!x.blocked);}
fs.writeFileSync("js-vectors.json",JSON.stringify({checks,scenarios,rows}));console.log(JSON.stringify({checks,rows:rows.length,scenarios:scenarios.length}));
