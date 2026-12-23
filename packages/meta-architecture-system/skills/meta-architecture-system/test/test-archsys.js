#!/usr/bin/env node
// Self-test of META ARCHITECTURE SYSTEM. Free, Node only: node test/test-archsys.js
// Checks: approved elements unchanged, Z-GUARD leaves 0 flickering faces (independent detector),
// running corridor is clear, builds are deterministic, neighbours differ, the deer block is untouched.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..');
global.ArchSys=require(path.join(root,'engine/archsys.js'));
global.CrystalElements=require(path.join(root,'elements/crystal-elements.js'));
const G=require(path.join(root,'examples/crystal-deer/geo-glue.js')),A=ArchSys,E=CrystalElements;
let fail=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)fail++};
const sha=b=>crypto.createHash('sha256').update(Buffer.from(b.buffer||b,b.byteOffset||0,b.byteLength||undefined)).digest('hex');

// the same parameter rules as the route in scene.template.html
const Sp=2.6,Sb=2.4,D=4.34*Sb,PAL_HALF=5.25*Sp;
const srand=s=>()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
function palaceParams(k){if(k===1)return {seed:17412,sx:1.32,Sp,D,tH:1,tH2:1,sK:1,lan:0,pet:12,nw:4,gal:3,arcA:1,arcN:9};const r=srand(k*7919+13);r();return {seed:(k*104729)%90001+11,sx:1.22+.2*r(),Sp,D,tH:.95+.4*r(),tH2:.9+.35*r(),sK:.8+.75*r(),lan:Math.floor(r()*3),pet:[12,14,16,18][Math.floor(r()*4)],nw:4+Math.floor(r()*2),gal:3+Math.floor(r()*2),arcA:.6+.6*r(),arcN:9+2*Math.floor(r()*3)}}
function bridgeParams(k){if(k===0)return {seed:3,Sb,hw:.6,m:3,kS:1,arcE:.62,post:.35,ridgeE:1.4,tK:1,sK:1,lampN:1,crown:0};const r=srand(k*6151+7);r();const q=r();return {seed:(k*15485863)%70001+5,Sb,hw:.6,m:q<.4?3:q<.8?5:7,kS:.92+.22*r(),arcE:.52+.2*r(),post:.29+.08*r(),ridgeE:1.1+.6*r(),tK:.95+.35*r(),sK:.85+.5*r(),lampN:1+Math.floor(r()*2),crown:r()<.5?1:0}}

// 1. approved elements: raw output must stay byte-identical to the approved scene (hash of Int16 pack)
const REF=JSON.parse(fs.readFileSync(path.join(__dirname,'reference.json'),'utf8'));
for(const [name,fn,p] of [['palace',E.buildPalace,palaceParams(1)],['bridge',E.buildBridge,bridgeParams(0)]]){
  const kit=A.createKit();fn(Object.assign({},p),kit);const r=A.pack(kit);
  ok(r.tris===REF[name].tris&&sha(r.buf)===REF[name].sha256,`${name}: approved element unchanged (${r.tris} tris)`)}

// independent coplanar-overlap detector on packed data (not the Z-GUARD code)
function zCount(buf){const T=[],n=buf.length/12;for(let i=0;i<n;i++){const o=i*12;T.push([0,4,8].map(j=>[buf[o+j]/512,buf[o+j+1]/512,buf[o+j+2]/512]))}
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const B=new Map();T.forEach((t,i)=>{let nn=cr(sub(t[1],t[0]),sub(t[2],t[0]));const l=Math.hypot(...nn);if(l<1e-9)return;nn=nn.map(x=>x/l);
    const k=[0,1,2].reduce((a,b)=>Math.abs(nn[b])>Math.abs(nn[a])?b:a,0);if(nn[k]<0)nn=nn.map(x=>-x);t.n=nn;
    const key=nn.map(x=>Math.round(x*200)).join(',')+'|'+Math.round(dt(nn,t[0])/.004);(B.get(key)||B.set(key,[]).get(key)).push(t)});
  const ov=(P,Q)=>{const nn=P.n;let u=cr(nn,Math.abs(nn[0])<.9?[1,0,0]:[0,1,0]);const ul=Math.hypot(...u);u=u.map(x=>x/ul);const v=cr(nn,u);
    const pr=t=>t.map(p=>[dt(p,u),dt(p,v)]),a=pr(P),b=pr(Q),ar=p=>(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
    for(const [p,q] of [[a,b],[b,a]]){const s=Math.sign(ar(p));for(let i=0;i<3;i++){const e0=p[i],e1=p[(i+1)%3],nx=-(e1[1]-e0[1])*s,ny=(e1[0]-e0[0])*s,L=Math.hypot(nx,ny);
      let m=Infinity;for(const r of q)m=Math.min(m,-(nx*(r[0]-e0[0])+ny*(r[1]-e0[1]))/L);if(m>=-1e-3)return false}}return true};
  let c=0;for(const L of B.values())for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(ov(L[i],L[j]))c++;return c}

// 2–4. a sample of the route: flat, ramp, two-tier viaduct, palaces on every level, a side palace
const cases=[{type:'bridge',p:bridgeParams(0),Lin:0,Lout:0},{type:'bridge',p:bridgeParams(2),Lin:0,Lout:1},{type:'bridge',p:bridgeParams(4),Lin:2,Lout:1,tier:.42},
  {type:'bridge',p:bridgeParams(6),Lin:1,Lout:1,tier:.42},{type:'palace',p:palaceParams(1),Lin:0,half:PAL_HALF},{type:'palace',p:palaceParams(3),Lin:1,half:PAL_HALF},
  {type:'palace',p:palaceParams(5),Lin:2,half:PAL_HALF},{type:'sidepalace',p:palaceParams(70007),Lin:1,half:PAL_HALF,yaw:Math.PI/2},
  {type:'palace',p:palaceParams(11*3+1009+5),Lin:0,half:PAL_HALF}];// an alternative variant that once kept 1 face after 5 passes
const pal=(x,L)=>{const z=Math.abs(x)/Sp;let h=z>5.045?0:z>3.6?(5.045-z)/1.445*1.05:z>3.45?1.05+(3.6-z)/.15*.12:1.17;if(z<4.36)h=Math.max(h,.75);if(z<3.81)h=1.17;return D+L*G.LV+h*.94*Sp};
const reset=()=>{G.RECENT.bridge.length=0;G.RECENT.palace.length=0};
cases.forEach((c,i)=>{const d={...c,D,id:i+1};reset();const r=G.buildSegment(d);
  ok(r.z.after===0&&zCount(r.buf)===0,`${c.type} L${c.Lin}→${c.Lout??c.Lin}${c.tier?' tier':''}: flickering faces ${r.z.before} → 0 (independent check)`);
  reset();ok(sha(r.buf)===sha(G.buildSegment(d).buf),`${c.type} #${i+1}: deterministic`);
  ok(r.panels>0,`${c.type} #${i+1}: ${r.panels} faces of thick parts get the marble panel material, geometry untouched`);
  ok(r.bad===0&&r.gn>40,`${c.type} #${i+1}: fits Int16, ${r.gn} glow points`);
  if(c.yaw)return;reset();const {kit,deck,half,isBridge}=G.segmentKit(d);A.zguard(kit,{eps:.012,snap:512});
  const floor=isBridge?(x=>Math.abs(x)<half?deck(x):null):(x=>pal(x,c.Lin));
  const h=A.corridorHits(kit,floor,{halfW:.72,H:4.75,lift:isBridge?.06:.3});ok(h.length===0,`${c.type} #${i+1}: running corridor clear`)});

// 5. variety: every piece differs from the last 3 of its family (META INFINITE ARCHITECTURE: Jaccard >= .13)
reset();for(let k=1;k<=16;k++){const pal=k%2===1,d=pal?{type:'palace',p:palaceParams(k),D,Lin:0,half:PAL_HALF,alt:[1,2,3].map(i=>palaceParams(k*3+1009*i+5))}:{type:'bridge',p:bridgeParams(k),D,Lin:0,Lout:0};
  const {variant,dist}=G.segmentKit(d);ok(dist>=.13,`${d.type} ${k}: differs from the last 3 (Jaccard ${dist.toFixed(2)}${variant?', variant '+variant:''})`)}

// 6. the deer is never touched: hash of its block in the template
const html=fs.readFileSync(path.join(root,'examples/crystal-deer/scene.template.html'),'utf8');
const a=html.indexOf('const DEER=(function(gl,fallback){'),b=html.indexOf('})(gl,FAIL);',a);
ok(a>0&&b>a&&crypto.createHash('sha256').update(html.slice(a,b+12)).digest('hex')===REF.deer.sha256,'deer block byte-identical');

// 7. the world (engine/world.js + elements/world-elements.js): every node reachable, level steps <= 1,
//    the walk has no jumps or snapping turns, terraces have 0 flickering faces and a clear run across the plaza
const W=require(path.join(root,'engine/world.js'));global.WorldElements=require(path.join(root,'elements/world-elements.js'));global.buildSegment=G.buildSegment;
const GW=require(path.join(root,'examples/crystal-world/geo-glue-world.js'));
const edgeType=e=>e.la===e.lb&&e.h<.4?{type:'palace',half:PAL_HALF}:{type:'bridge',half:20};
for(const seed of [1,3,7,11]){const w=W.createWorld({G:70,levels:3,seed,spine:4,north:.45,hub:.16,edgeType}),a=W.audit(w,12);
  ok(a.reached===a.nodes&&a.maxStep<=1,`world seed ${seed}: ${a.reached}/${a.nodes} terraces reachable, level step ${a.maxStep}`)}
{const w=W.createWorld({G:70,levels:3,seed:3,spine:4,north:.45,hub:.16,edgeType}),P=W.createPath(w,[0,0],11,5.2);let mx=0,mh=0,q=P.at(0);
  for(let s=.5;s<1500;s+=.5){const n=P.at(s);mx=Math.max(mx,Math.hypot(n.x-q.x,n.z-q.z));mh=Math.max(mh,Math.acos(Math.min(1,n.hx*q.hx+n.hz*q.hz)));q=n}
  let turns=0;for(const p of P.pieces)if(p.kind===1)turns++;ok(turns>=6,`walk of 1.5 km: ${turns} turns, not one long straight line`);
  ok(mx<=.5001&&mh<.11,`walk of 1.5 km: step ${mx.toFixed(3)} per 0.5, turn ${mh.toFixed(3)} rad per 0.5 (smooth arcs, no snapping)`)}
for(const [i,arms] of [[1,[{d:0,len:12},{d:2,len:10}]],[2,[{d:0,len:12},{d:1,len:10},{d:2,len:11},{d:3,len:9}]]]){
  const t={seed:i*31,R:9,h:D+3*i,arms,gargoyle:i===2,falls:2,plants:7},r=GW.buildPiece({kind:'node',key:'n'+i,num:i*31,t});
  ok(r.z.after===0&&zCount(r.buf)===0,`terrace ${i}: flickering faces ${r.z.before} → 0 (independent check), ${r.tris} faces, ${r.props.length/8} props`);
  ok(sha(r.buf)===sha(GW.buildPiece({kind:'node',key:'n'+i,num:i*31,t}).buf),`terrace ${i}: deterministic`);
  const kit=A.createKit();WorldElements.buildTerrace(t,kit);A.zguard(kit,{eps:.012,snap:512});
  const h=A.corridorHits(kit,x=>x>(i===1?-19:-7.4)&&x<9+12?t.h:null,{halfW:.72,H:4.75,lift:.3});ok(h.length===0,`terrace ${i}: run across the plaza and onto the arm is clear`)}
// sketch details (step 12): hanging vines, hanging lanterns and blooms exist, never over the walk; fall mist quads; spire-tip flares
{const t={seed:62,R:9,h:D+6,arms:[{d:0,len:12},{d:2,len:11}],gargoyle:true,falls:2,plants:7},r=GW.buildPiece({kind:'node',key:'n9',num:62,t}),n=[0,0,0,0,0];let bad=0;
  for(let i=0;i<r.props.length;i+=8){const x=r.props[i],y=r.props[i+1],z=r.props[i+2],k=r.props[i+6];n[k]++;if((k===2||k===3)&&Math.abs(z)<1.02&&y>t.h-.1&&y<t.h+4.75&&x>-20&&x<21)bad++}
  ok(n[2]>0&&n[3]>0&&n[4]>0&&bad===0,`terrace: ${n[2]} vines, ${n[3]} hanging lanterns, ${n[4]} blooms, none over the walk`);
  let mist=0;for(let i=5;i<r.falls.length;i+=6)if(r.falls[i]<0)mist++;ok(mist>0&&mist%6===0,`terrace: ${mist/6} mist quads at the foot of the falls`)}
{reset();const {kit}=G.segmentKit({...cases[1],D,id:1}),t=A.tipPoints(kit,{kinds:[1,2]});let same=0;
  for(let i=0;i<t.length;i+=4)for(let j=i+4;j<t.length;j+=4)if(Math.hypot(t[i]-t[j],t[i+2]-t[j+2])<.6)same++;
  ok(t.length/4>=8&&t.length/4<=48&&same===0&&t[3]<0,`bridge: ${t.length/4} spire-tip flares, one per column, flagged by a negative seed`)}
const html2=fs.readFileSync(path.join(root,'examples/crystal-world/scene.template.html'),'utf8');
{const a=html2.indexOf('const DEER=(function(gl,fallback){'),b=html2.indexOf('})(gl,FAIL);',a);
ok(a>0&&b>a&&crypto.createHash('sha256').update(html2.slice(a,b+12)).digest('hex')===REF.deer.sha256,'world scene: deer block byte-identical')}

console.log(fail?`${fail} FAILED`:'ALL OK');process.exit(fail?1:0);
