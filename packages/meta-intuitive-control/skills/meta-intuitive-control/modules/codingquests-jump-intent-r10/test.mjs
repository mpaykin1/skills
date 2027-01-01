import fs from 'node:fs';import assert from 'node:assert/strict';import {JumpIntent} from './jump_intent.mjs';
let checks=0;function ok(v,msg){assert.ok(v,msg);checks++}
function scenario(name,seq,expected){let s=new JumpIntent(),rows=[];for(let i=0;i<seq.length;i++){const v={tick:i,floor:false,press:false,release:false,blocked:false,external:false,vy:0,...seq[i]};let pre=s.snapshot(),d=s.step(v);ok(d.accepted,name);rows.push({v,d,state:s.snapshot()});if(expected[i]){ok(d.kind===expected[i][0],name+i);if(expected[i].length>1)ok(d.velocityY===expected[i][1],name+i);}}
 return {name,rows};}
const scenarios=[];
scenarios.push(scenario('coyote_boundary',[{floor:true},...Array(5).fill({vy:90}),{press:true,vy:90},{floor:false,press:true,vy:-300}],{6:['jump',-300],7:['none']}));
scenarios.push(scenario('coyote_expired',[{floor:true},...Array(6).fill({vy:90}),{press:true,vy:90}],{7:['none']}));
scenarios.push(scenario('dash_ages_coyote',[{floor:true},...Array(10).fill({blocked:true,vy:0}),{press:true,vy:50}],{11:['none']}));
scenarios.push(scenario('landing_buffer_short',[{vy:180,press:true},{vy:200,release:true},{vy:230},{floor:true,vy:0}],{3:['jump',-135]}));
scenarios.push(scenario('buffer_expired',[{vy:180,press:true},...Array(6).fill({vy:200}),{floor:true,vy:0}],{7:['none']}));
scenarios.push(scenario('external_release',[{external:true,release:true,vy:-250}],{0:['none']}));
scenarios.push(scenario('owned_release_once',[{floor:true,press:true},{vy:-220,release:true},{vy:-180,release:true},{vy:0},{floor:true,vy:0,press:true}],{0:['jump',-300],1:['cut',-99],2:['none'],4:['jump',-300]}));
scenarios.push(scenario('stale_floor',[{floor:true,press:true},{floor:true,press:true,vy:-300},{vy:-250},{floor:true,vy:0,press:true}],{0:['jump',-300],1:['none'],3:['jump',-300]}));
scenarios.push(scenario('blocked_buffer',[{floor:true,blocked:true,press:true},{floor:true,blocked:true},{floor:true}],{0:['none'],2:['jump',-300]}));
scenarios.push(scenario('ownership_invalidated',[{floor:true,press:true},{vy:-190,external:true},{vy:-160,release:true}],{2:['none']}));
let s=new JumpIntent();const initial=s.snapshot();for(const v of [null,{}, {tick:1,floor:true,press:true,release:false,blocked:false,external:false,vy:0},{tick:0,floor:true,press:1,release:false,blocked:false,external:false,vy:0},{tick:0,floor:true,press:true,release:false,blocked:false,external:false,vy:NaN},{tick:0,floor:true,press:true,release:false,blocked:false,external:false,vy:Infinity}]){ok(!s.step(v).accepted);ok(JSON.stringify(s.snapshot())===JSON.stringify(initial))}
let seed=2176480;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};let rows=[];s=new JumpIntent();for(let i=0;i<10000;i++){
 let v={tick:i,floor:rng()<.28,press:rng()<.16,release:rng()<.16,blocked:rng()<.14,external:rng()<.075,vy:Math.round((rng()-.5)*800)};let prev=s.snapshot(),d=s.step(v),a=s.snapshot();ok(d.accepted);ok(a.nextTick===i+1);if(d.kind==='jump'){ok(!v.blocked&&!v.external);ok(a.launchTick===i&&a.bufferTick===-1&&a.lastGround===-1);ok(d.velocityY===-300||d.velocityY===-135)}if(d.kind==='cut'){ok(!v.blocked&&!v.external&&v.release&&v.vy<0);ok(prev.cutDone===false&&a.cutDone===true);ok(d.velocityY===v.vy*.45)}
 if(v.blocked||v.external)ok(d.kind==='none');if((i%23)===0){let snap=s.snapshot(),q=s.step(v);ok(!q.accepted);ok(JSON.stringify(s.snapshot())===JSON.stringify(snap))}
 rows.push({v,d,state:a});
}
fs.writeFileSync('js-vectors.json',JSON.stringify({scenarios,rows,checks}));console.log('JS PASS',checks,rows.length);
