#!/usr/bin/env node
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const file=process.argv[2];if(!file)throw Error('usage: node verify_district.js built-v18.html');
const html=fs.readFileSync(file,'utf8'),pick=(n)=>{let at=html.indexOf('function '+n+'(');assert(at>=0,n);
 let i=html.indexOf('{',at),level=1;const start=i;
 while(++i<html.length&&level){if(html[i]==='{')level++;if(html[i]==='}')level--}assert(!level,n);return html.slice(at,i)};
const diag={};const scope={assert,console,diag};const ctx=vm.createContext(scope);
let sim=`
const SC={size:64,z0:34,active:true,tiles:new Map(),lastSafe:null,built:0,freed:0};
const SUPS=[],FR=[],ROPES=[],HANGS=[],LIGHTS=[],NEAR=[],LL=[0,0],STEP=.62,HR=.27;
const ParkourIds=new WeakMap(),ParkourRegistry=new Map();
const WOOD=[.3,.4,.5],WOOD2=WOOD,BAMB=WOOD,TIN=WOOD,LANT=WOOD,ROPE=WOOD;
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,w)=>a+(b-a)*w,damp=(a,b,k,d)=>a+(b-a)*(1-Math.exp(-k*d));
const angD=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),mul=(v,k)=>v.map(a=>a*k);
const dist6=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k])),sub=(p,q)=>p.map((v,k)=>v-q[k]),dot=(p,q)=>p.reduce((s,v,k)=>s+v*q[k],0);
const LAY={},bamboo=()=>{},lash=()=>{},windQuad=()=>{},sound=()=>{},SND={jump:sound,land:sound,whoosh:sound},gl={deleteVertexArray:sound,deleteBuffer:sound};
const Geo=class{box(){}quad(){}cyl(){}cylc(){}ell(){}ring(){}};
function scUpload(){return {va:0,b:0,n:0,ib:null}} 
let H,PK,IN,GAME;const CAM={yaw:0},go=(s,t)=>{H.st=s;H.t=0},STAGE_TICK=[],MODES={};
const respawnTick=()=>{},deathCheck=()=>{},navTick=()=>null,grabCheck=()=>{},assistTick=()=>{};
const floorY=()=>0,localStorage={d:{},getItem(k){return this.d[k]},setItem(k,v){this.d[k]=v}},QA=false;
function init(p){H={p:p.slice(),air:false,st:'loc',t:0,yaw:0,inv:0,sp:0,lean:0,vx:0,vz:0,vy:0};
PK={mode:'run',sup:null,stN:-1,node:0,ropeCool:0,inh:[0,0,0],t:0,stT:0,lands:0,jumps:0,log:[],rsp:-1}; IN={x:0,y:0,roll:0,jump:0,keys(){},idle:0};GAME={};}
`;
const names=['scCell','scAllowed','scKey','scRand','registerParkour','scSup','scLight','scRope','scWalk','scLadder','scBuilding','scBuild','scDrop','scEnsure','scSync','frame6','frSave','frVel','sup6','supW','sLoc','inFoot','topOf','nearTick','supAt','walls','ceil6','supVel','rope6','ropeW','ropeAt','ropeNear','grabRope','climbMove','carry','pkJump','land','runMove','airMove','pkTick','packDistrictVertices','createDistrictRoutes'];
sim+=names.map(pick).join('\n')+'\n';
const adapter=html.slice(html.indexOf('const DRT=createDistrictRoutes'),html.indexOf('{const before=v6Draw;v6Draw=function(mirror){before(mirror);if(!SC.active)return;'));
assert(adapter.includes('dpObserve'));const mechBottom=html.slice(html.indexOf('{const c0=climbMove;climbMove=function(dt,up,J){const R=PK.rope;c0(dt,up,J);'),html.indexOf('{const r0=restart;restart=function(sc){SC.active=false;SC.origin=null;'));
assert(mechBottom.includes('R.streamBottom'));
const mount=html.slice(html.indexOf("if(PK.mode==='run'&&IN.roll>0&&PK.ropeCool<=0){for(const R of ROPES){if(!R.streamTop)"),html.indexOf('\n }\n h0(dt);',html.indexOf("if(PK.mode==='run'&&IN.roll>0&&PK.ropeCool<=0){for(const R of ROPES){if(!R.streamTop)")));
const climb=html.slice(html.indexOf('// Directed roof loops reuse'),html.indexOf('})().catch(e=>',html.indexOf('// Directed roof loops reuse')));
sim+='function worldTick6(dt){frSave();frVel(dt)}\nfunction heroTick(dt){'+mount+';worldTick6(dt);pkTick(dt)}\n'+mechBottom+'\n'+adapter+'\n'+climb;
sim+=`
function seed(i,j){return scRand(i,j,1)}
let dt=1/60;const nom=(l,side)=>side?l.b:l.a;
function tick(target,button=false){let vx=0,vz=0;if(target){const ox=target[0]-H.p[0],oz=target[2]-H.p[2],dist=Math.hypot(ox,oz);
 if(dist>.022){const q=Math.min(1,Math.sqrt(dist/.98));vx=q*ox/dist;vz=q*oz/dist}}
 IN.x=vx;IN.y=vz;if(button)IN.jump=.2;scSync();const p=H.p.slice();heroTick(dt);return dist6(p,H.p)}
function getvl(i,j,ax){scEnsure(i,j);return DP.lines.get(scKey(i,j)+':'+ax)}
function riding(i,j,ax,side){
 const vl=getvl(i,j,ax),l=vl.l;
 const dock=side=>{const a=nom(l,side);return[a[0]+(ax==='E'?0:-2.38),a[1],a[2]+(ax==='E'?2.20:0)]};
 // Fixture starts on the actual dock collider. After this line only player input controls H.p.
 init(dock(side));DP.run=null;DP.lastDock=null;DP.ped=null;DP.cell='';DP.clock=side*(l.travel+l.dwell)-l.shift+l.cycle+.08;
 for(const {l:L,F} of DP.lines.values()){F.p=DRT.pose(L,DP.clock);F.pp=F.p.slice()}
 let maxStep=0,contacts=0,prior=DRT.memory.success;
 const step=(t,b)=>{maxStep=Math.max(maxStep,tick(t,b));if(PK.sup===vl.s)contacts++};
 for(let n=0;n<9;n++)step(null);
 assert.equal(PK.sup.dock.id,l.id);assert.equal(PK.sup.dock.side,side);
 for(let n=0;n<Math.ceil(1.17/dt);n++)step(nom(l,side),n===0);
 assert.equal(PK.sup,vl.s,'real boarding contact');
 const dest=nom(l,1-side);let n=0;
 while(n++<Math.ceil(35/dt)){const phase=DRT.phase(l,DP.clock);if(phase.rest&&phase.side!==side)break;step(null)}
 assert(n<Math.ceil(35/dt));
 for(let n=0;n<Math.ceil(1.2/dt);n++)step(dock(1-side),n===0);
 assert.equal(PK.sup?.dock?.id,l.id,'actual landing');assert.equal(PK.sup?.dock?.side,1-side);
 assert.equal(DRT.memory.success,prior+1);assert(DP.events.some(e=>e.kind==='completed'&&e.id===l.id));
 assert(maxStep<Math.max(.27,dt*11));assert(contacts*dt>7.5);
 return {id:l.id,side,contacts,seconds:+(n*dt).toFixed(2),peakStep:+maxStep.toFixed(4),jumps:PK.jumps};
}
// Natural ladder capture and a complete roof circuit from the ground. No root writes after spawn.
function roofLoop(i,j){
 init([64*i,0,34+64*j+25]);const C=scEnsure(i,j),A=C.buildings[0],B=C.buildings[1],ra=C.ropes[0],rb=C.ropes[1];
 H.p=ra.streamBottom.slice();H.p[0]+=.2;DP.clock+=1;DP.run=null;DP.lastDock=null;DCL.loop=null;DCL.blend=null;DCL.lastMode='';
 let mx=0,bridgeTicks=0;
 function step(x,z,roll=false){IN.x=x;IN.y=z;if(roll)IN.roll=.2;const p=H.p.slice();scSync();heroTick(dt);mx=Math.max(mx,dist6(p,H.p));if(PK.sup?.tag==='streamWalk')bridgeTicks++}
 function toward(p){let dx=p[0]-H.p[0],dz=p[2]-H.p[2],d=Math.hypot(dx,dz),q=Math.min(1,Math.sqrt(d/.85));step(d>0?dx/d*q:0,d>0?dz/d*q:0)}
 function walk(p,r=.28){let z=0;while(z++<900&&Math.hypot(H.p[0]-p[0],H.p[2]-p[2])>r)toward(p);assert(z<900,'walk stalled '+JSON.stringify({p:H.p,t:p,mode:PK.mode,s:PK.sup?.tag}))}
 for(let f=0;f<600&&PK.sup!==A.roof;f++)step(0,PK.mode==='climb'?-1:0);assert.equal(PK.sup,A.roof);
 walk([A.x,A.h,A.z]);walk([A.x,A.h,A.z+A.d/2-.50]);walk([B.x,B.h,B.z-B.d/2+.50]);walk([B.x,B.h,B.z]);walk(rb.streamTop,.18);
 // v17 roll on a top mount is the gameplay control. Its dispatch is retained in the harness below.
 step(0,0,true);for(let z=0;z<600&&(PK.mode!=='run'||H.p[1]>.15);z++)step(0,PK.mode==='climb'?1:0);
 assert(H.p[1]<.15&&PK.mode==='run','ladder descent');assert(bridgeTicks>12);assert(mx<.25);assert(DP.events.some(e=>e.kind==='roof-loop'));
 return {i,j,bridgeTicks,maxStep:+mx.toFixed(5),heightA:A.h,heightB:B.h};
}
diag.roofs=[roofLoop(4,3),roofLoop(-5,2),roofLoop(6,-3)];


diag.rides=[];for(const [i,j] of [[0,1],[-4,-1],[5,-8]])for(const axis of ['E','N'])for(const side of [0,1])diag.rides.push(riding(i,j,axis,side));
diag.refreshRates=[];for(const hz of [30,45,90,120]){dt=1/hz;const r=riding(5,2,hz===45||hz===120?'E':'N',hz>=90?1:0);diag.refreshRates.push({hz,...r})}dt=1/60;
// Losing the carrier prematurely must NOT add a success. Reboard at the source terminal.
const vl=getvl(1,2,'E'),L=vl.l,a=L.a;init([a[0],a[1],a[2]+2.20]);DP.clock=L.cycle-L.shift+.05;DP.lastDock=null;DP.run=null;
for(const v of DP.lines.values()){v.F.p=DRT.pose(v.l,DP.clock);v.F.pp=v.F.p.slice()}for(let n=0;n<9;n++)tick(null);
for(let n=0;n<70;n++)tick(a,n===0);assert.equal(PK.sup,vl.s);
const good=DRT.memory.success,bad=DRT.memory.fail;
for(let n=0;n<70;n++)tick([a[0],a[1],a[2]+2.2],n===0);assert.equal(DRT.memory.success,good);assert.equal(DRT.memory.fail,bad+1);
assert(DP.events.some(e=>e.kind==='failed'));diag.earlyExitRejected=true;
let n=0,rejected=0,waiters=0,allDirections=new Set();for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){if(!scAllowed(i,j))continue;
 for(let d=0;d<4;d++){const e=DRT.option(i,j,d,i*31+j*.17);if(!e){rejected++;continue}n++;allDirections.add(e.act);assert(e.flight.margin>0);
 if(!e.boardNow){assert(e.wait>0);waiters++;assert(DRT.wait(e.line,e.side,i*31+j*.17+e.wait+.01,e.flight.seconds+.24)===0)}}
 const plans=DRT.plans(i,j,30,3);assert(plans.length&&plans.every(p=>p.steps.length===3));for(const p of plans){let seen=new Set([scKey(i,j)]);for(const e of p.steps){assert(!seen.has(scKey(...e.to)));seen.add(scKey(...e.to))}}
}
assert(allDirections.size===4&&waiters>0&&rejected>0);assert.equal(DRT.flight(28,0),null);assert.equal(DRT.flight(1,4),null);
const fileStore=localStorage,clone=createDistrictRoutes(scAllowed,scRand,fileStore);assert.equal(clone.memory.success,DRT.memory.success);assert.equal(clone.memory.fail,DRT.memory.fail);
const proofCell=clone.cellState(4,3);assert(proofCell.roofs>=1&&proofCell.ladders.includes('ladder:0'));assert(clone.cellState(0,1).rides.length>=4);
const did=scEnsure(4,3);scDrop(did);const again=scEnsure(4,3);assert(again.ropes[0].done&&again.roofHistory.roofs>=1);diag.restoredDistrict={ladders:proofCell.ladders,roofLoops:proofCell.roofs,visitedRides:clone.cellState(0,1).rides};
const untouched=createDistrictRoutes(scAllowed,scRand);const p0=untouched.plans(3,2,19,2);
for(let z=0;z<20;z++)untouched.note(p0[0].steps[0].act,false,3);
const p1=untouched.plans(3,2,19,2);assert.notEqual(p0[0].steps[0].act,p1[0].steps[0].act);
const transferLine=DRT.line(2,2,'E'),off=DRT.dock(transferLine,1),next=DRT.option(3,2,2,39,off);assert(next.prep>3&&next.boardAt>=39+next.prep);assert.equal(DRT.wait(next.line,next.side,next.boardAt+.001,next.flight.seconds+.24),0);diag.graph={differentStopApproachSec:next.prep,directedCandidates:n,unavailableAtProbe:waiters,excludedBoundaries:rejected,impossibleJumpRejected:true,learningBefore:p0[0].steps[0].act,learningAfter:p1[0].steps[0].act,rehydrated:clone.memory.success};
diag.stream={};init([64*8,0,34+64*3+15]);for(let k=0;k<200;k++){const i=8+Math.round(5*Math.sin(k*.11)),j=3+Math.round(4*Math.sin(k*.081));H.p=[64*i+2,0,34+64*j+25];PK.sup=null;PK.rope=null;for(let b=0;b<9;b++)scSync();assert(SC.tiles.size<=9);assert.equal(FR.length,DP.lines.size);assert(DP.lines.size<=18)}
diag.stream={peakLiveLines:DP.peakLines,linesCreated:DP.everBuilt,linesFreed:DP.everFreed,active:DP.lines.size,frames:FR.length,registrySize:ParkourRegistry.size};
// Sweep the complete travel interval against actual neighbouring v17 district colliders.
// Test the ferry hull plus a conservative passenger envelope; exclude intended rail/platform assembly,
// not the pre-existing ramps or buildings. This does not certify microdecor lacking v17 colliders.
let tested=0,poses=0,minOverhead=Infinity,worst=null;
function intersectsRect(cx,cz,hx,hz,angle,X,Z,HX,HZ){let c=Math.cos(angle),s=Math.sin(angle),dx=X-cx,dz=Z-cz;
 return Math.abs(dx)<HX+Math.abs(c)*hx+Math.abs(s)*hz&&Math.abs(dz)<HZ+Math.abs(s)*hx+Math.abs(c)*hz&&Math.abs(c*dx-s*dz)<hx+Math.abs(c)*HX+Math.abs(s)*HZ&&Math.abs(s*dx+c*dz)<hz+Math.abs(s)*HX+Math.abs(c)*HZ}
for(let i=-4;i<=4;i++)for(let j=1;j<=5;j++){init([64*i,0,34+64*j+30]);for(let v=0;v<9;v++)scSync();
 const originals=[...SC.tiles.values()].flatMap(c=>c.sups.filter(q=>q.tag.startsWith('stream')));for(const axis of ['E','N']){
  const l=DRT.line(i,j,axis);if(!l)continue;const lo=l.h-.25,hi=l.h+1.86,ax=axis==='E'?1.70:.80,az=axis==='E'?.80:1.70;
  for(let u=0;u<=128;u++){const t=u/128,X=mix(l.a[0],l.b[0],t),Z=mix(l.a[2],l.b[2],t);poses++;
   for(const s of originals){const w=supW(s);if(!intersectsRect(w.x,w.z,s.hx,s.hz,s.yaw,X,Z,ax+.03,az+.03))continue;
    // For source sloped walks, y0 is the lowest underside across the full support.
    const bottom=w.y0,top=Math.max(w.top+Math.abs(s.ramp||0),w.top);if(bottom>=hi){const gap=bottom-hi;if(gap<minOverhead){minOverhead=gap;worst={i,j,axis,id:s.tag}}}else assert(top<=lo,'route hull intersects '+JSON.stringify({i,j,axis,t,other:s.tag,lo,hi,bottom,top}))}
  }tested++
 }}
assert(Number.isFinite(minOverhead)&&minOverhead>0);
diag.clearance={directedLines:tested*2,poses,overheadMargin:+minOverhead.toFixed(3),limiting:worst};


// Exactly preserve the original float words and order, including signed zero and non-integer UVs.
const stride=13,words=new Uint32Array(60*stride);for(let i=0;i<60;i++)for(let k=0;k<stride;k++)words[i*stride+k]=k===0?0x80000000:Math.imul(1554403,(i%7)*17+k+1)>>>0;
const pack=packDistrictVertices(new Float32Array(words.buffer),stride),pw=new Uint32Array(pack.vertices.buffer,0,pack.vertices.length);assert(pack);
for(let i=0;i<60;i++)for(let k=0;k<stride;k++)assert.equal(words[i*stride+k],pw[pack.indices[i]*stride+k]);
diag.indexExact={words:words.length,before:pack.prior,after:pack.after};
`;
vm.runInContext(sim,ctx,{filename:'district-source-physics.js',timeout:240000});console.log(JSON.stringify(diag,null,2));
