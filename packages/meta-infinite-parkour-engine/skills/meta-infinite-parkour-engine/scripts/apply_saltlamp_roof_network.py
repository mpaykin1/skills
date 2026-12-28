#!/usr/bin/env python3
"""v14 -> v15; add a bidirectional roof network without replacing original course."""
from pathlib import Path
import sys
a,b=map(Path,sys.argv[1:3]);s=a.read_text()
mark='})().catch(e=>'
assert s.count(mark)==1 and 'META PARKOUR swing traversal v14' in s and 'META PARKOUR roof network v15' not in s
src=r"""
// ===== META PARKOUR roof network v15: two longitudinal routes, cross-street bridges =====
const RN={nodes:new Map(),edges:[],surfaces:new Map(),active:false,from:null,goal:null,visits:0,last:null};
const RNGeo=new Geo();
function rnNode(id,p,s=null){const n={id,p,s,links:[]};RN.nodes.set(id,n);if(s)RN.surfaces.set(s,{node:n});return n}
function rnLink(a,b,s=null){const e={a,b,s,cost:dist6(a.p,b.p)};a.links.push({n:b,e});b.links.push({n:a,e});RN.edges.push(e);if(s)RN.surfaces.set(s,{edge:e});return e}
function rnWalk(a,b,kind,w=1.8){
 const A=a.p,B=b.p,dx=B[0]-A[0],dz=B[2]-A[2],D=Math.hypot(dx,dz);if(D<.2)throw Error('short roof connection');
 const fx=dx/D,fz=dz/D,rx=fz,rz=-fx,dy=B[1]-A[1],yaw=Math.atan2(dx,dz),half=D/2+.14;
 const p=(t,u,v=0)=>[mix(A[0],B[0],t)+rx*u,mix(A[1],B[1],t)+v,mix(A[2],B[2],t)+rz*u];
 const s=sup6({x:(A[0]+B[0])/2,z:(A[2]+B[2])/2,hx:w/2,hz:half,top:(A[1]+B[1])/2,ramp:-dy*half/D,y0:Math.min(A[1],B[1])-.19,yaw,noWall:true,tag:'roofNetwork:'+kind});
 registerParkour('roof-network:edge:'+RN.edges.length,'surface',s);rnLink(a,b,s);
 // Continuous collision plane follows the visible weathered plank panels.
 const n=Math.ceil(D/.38);
 for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,c=mul(WOOD,.74+.36*r6(RN.edges.length*17+i,44));
  RNGeo.quad(p(t,-w/2),p(u,-w/2),p(u,w/2),p(t,w/2),c,-1,0);
  RNGeo.quad(p(t,-w/2,-.11),p(t,-w/2),p(t,w/2),p(t,w/2,-.11),mul(c,.63),-1,0);
 }
 for(const side of[-1,1]){
  const x=w/2*side;bamboo(RNGeo,p(0,x,-.12),p(1,x,-.12),.065);
  const steps=Math.ceil(D/1.8);
  // Keep the last metre of each connector open at junctions.
  for(let i=1;i<steps;i++){const t=i/steps;if(t*D<.85||(1-t)*D<.85)continue;
   bamboo(RNGeo,p(t,x,-.2),p(t,x,.93),.044);lash(RNGeo,p(t,x,.81),.06);
   if(i+1<steps&&(1-(i+1)/steps)*D>=.85)bamboo(RNGeo,p(t,x,.8),p((i+1)/steps,x,.8),.036);
   if(kind==='rear'&&i%2===0){const v=side===1?-.65:.65;RNGeo.cyl(p(t,x,-.15),p(t,v,-1.6),.045,[.24,.23,.22],5,5)}
  }
 }
 if(kind==='cross'){for(const side of[-1,1]){const x=side*w/2;
   const h=Math.min(2.2,D*.16);bamboo(RNGeo,p(0,x,.8),p(.5,x,.8-h),.05);bamboo(RNGeo,p(.5,x,.8-h),p(1,x,.8),.05);
   for(let i=1;i<9;i++){const t=i/9;bamboo(RNGeo,p(t,x,-.1),p(t,x,.8-h*(1-Math.abs(t*2-1))),.025)}}}
 return s
}
const RNRows={left:[],right:[]};
function rnExisting(b){
 const r=ROOF6.find(r=>r.b===b&&!r.gap);if(r)return r.sup;
 if(b===SWBLD)return SUPS.find(s=>s.tag==='swingOriginalRoof');
 const s=sup6({x:b.s*(SX+6),z:b.z-b.L/2,hx:6,hz:b.L/2-.15,top:b.H,y0:0,tag:'networkRoof'+b.seg});
 registerParkour('roof-network:roof:'+b.seg,'surface',s);
 if(R(b.seg,3)>.4)sup6({x:b.s*(SX+3+R(b.seg,4)*4),z:b.z-b.L/2,hx:.9,hz:.9,top:b.H+2,y0:b.H,tag:'roofTank'+b.seg});
 return s
}
for(const side of[-1,1]){
 const row=RNRows[side<0?'left':'right'];
 for(const b of BLD.filter(b=>b.s===side&&!b.gap&&b.z<=-148&&b.z>=GR.b.z-.1).sort((a,b)=>b.z-a.z)){
  const s=rnExisting(b),z=b.z-b.L*.5,roof=rnNode('roof:'+b.seg,[side*(SX+9.1),b.H,z],s),rear=rnNode('rear:'+b.seg,[side*(SX+13.8),b.H+1.5,z]);
  // Rear parapet is crossed on a rising platform, not deleted.
  rnWalk(roof,rear,'portal',1.9);const old=row[row.length-1];if(old)rnWalk(old.rear,rear,'rear',1.95);
  row.push({b,roof,rear});
 }
}
function rnCrossCandidate(a,b){const lo=Math.max(a.b.z-a.b.L,b.b.z-b.b.L)+1.6,hi=Math.min(a.b.z,b.b.z)-1.6;if(hi<=lo||Math.abs(a.b.H-b.b.H)>3.2)return null;
 let best=null;for(let z=lo;z<=hi;z+=.35){
  if(ADS.some(p=>Math.abs(p[2]-z)<3.6))continue;
  // Need clearance from existing roof fixtures where ramps touch the roof.
  let blocked=false;for(const t of SUPS){if(t.F||t.fn||t.noWall||t.noStand||t===a.roof.s||t===b.roof.s)continue;
   const w=supW(t);if(w.top<Math.min(a.b.H,b.b.H)+.55||w.y0>Math.max(a.b.H,b.b.H)+3.1)continue;
   if(Math.abs(w.z-z)>t.hz+1.05)continue;
   if(Math.abs(w.x)>SX-.5&&Math.abs(w.x)<SX+5.2&&Math.abs(w.x)+t.hx>SX){blocked=true;break}
  }if(blocked)continue;
  const score=Math.min(z-lo,hi-z)-Math.abs(a.b.H-b.b.H)*.2;if(!best||score>best.score)best={a,b,z,score}
 }return best}
const crossings=[];
for(const a of RNRows.left)for(const b of RNRows.right){const c=rnCrossCandidate(a,b);if(c)crossings.push(c)}
// Evenly spaced crossings, each with independently checked geometry.
const chosen=[];
for(const target of[-153,-220,-280]){
 const c=crossings.filter(c=>chosen.every(d=>Math.abs(d.z-c.z)>23)).sort((a,b)=>Math.abs(a.z-target)-Math.abs(b.z-target))[0];if(!c)continue;chosen.push(c);
 const A=c.a,B=c.b,z=c.z,ends=[];
 for(const q of[A,B]){
  const side=q.b.s,H0=q.b.H,root=rnNode('cross-entry:'+q.b.seg+':'+z,[side*(SX+4.2),H0,z]),end=rnNode('cross-end:'+q.b.seg+':'+z,[side*(SX-.7),H0+1.45,z]);
  rnLink(q.roof,root);rnWalk(root,end,'cross-ramp',1.65);ends.push(end)
 }
 rnWalk(ends[0],ends[1],'cross',1.85)
}
RN.goal=RNRows.right.find(r=>r.b===GR.b)?.roof||RNRows.right[RNRows.right.length-1]?.roof;
const RNB=chunk6(RNGeo);
{const d0=v6Draw;v6Draw=function(mirror){d0(mirror);if(mirror)return;const z=CAM.eye[2];if(z> -70||z< -390)return;
 gl.uniformMatrix4fv(P_W.U.uM,false,I4);gl.uniform4f(P_W.U.uAnim,0,0,0,0);draw6(RNB,z-80,z+80)}}
function rnPath(start,goal){const ds=new Map([[start,0]]),prev=new Map(),q=[start];
 while(q.length){q.sort((a,b)=>ds.get(a)-ds.get(b));const n=q.shift();if(n===goal){const path=[n];while(prev.has(path[0]))path.unshift(prev.get(path[0]));return path}
 for(const k of n.links){const d=ds.get(n)+k.e.cost;if(d<(ds.get(k.n)??Infinity)){ds.set(k.n,d);prev.set(k.n,n);if(!q.includes(k.n))q.push(k.n)}}}return []}
function rnHere(s){const t=RN.surfaces.get(s);if(!t)return null;if(t.node)return t.node;return dist6(H.p,t.edge.a.p)<dist6(H.p,t.edge.b.p)?t.edge.a:t.edge.b}
function rnGuide(){
 const t=RN.surfaces.get(PK.sup);let here=rnHere(PK.sup)||RN.from;if(!here||!RN.goal)return null;
 if(!RN.guide||IN.idle<4.5||PK.rsp>=0){
  // On a bridge, prefer the endpoint with shortest remaining route, not the nearest midpoint.
  if(t?.edge){const cost=n=>{const path=rnPath(n,RN.goal);return path.length?path.slice(1).reduce((v,p,i)=>v+dist6(path[i].p,p.p),dist6(H.p,n.p)):Infinity};here=cost(t.edge.a)<=cost(t.edge.b)?t.edge.a:t.edge.b}
  const path=rnPath(here,RN.goal);if(!path.length)return null;RN.guide=path.slice();
 }
 while(RN.guide.length>1&&Math.hypot(RN.guide[0].p[0]-H.p[0],RN.guide[0].p[2]-H.p[2])<.9)RN.guide.shift();
 const target=RN.guide[0];if(!target)return null;PK.mk=[target.p[0],target.p[1]+1.8,target.p[2]];PK.hintJ=false;
 return {to:[target.p[0],target.p[2]]}
}
{const n0=navTick;navTick=function(){if(RN.active){const a=rnGuide();if(RN.active)return a;}return n0()}}
{const h0=heroTick;heroTick=function(dt){h0(dt);if(!PK.on||PK.mode!=='run')return;
 const s=PK.sup,here=rnHere(s);
 if(here&&PK.stage==='s3'&&(s.tag!=='roof'||!PK.auto&&IN.idle<4.5)){stage6('s4');RN.active=true;RN.guide=null}
 if(here&&PK.stage==='s4'&&(s.tag.startsWith('roofNetwork:')||s.tag.startsWith('networkRoof')||s.tag==='swingOriginalRoof'))RN.active=true;
 if(here){RN.from=here;if(s!==RN.last){RN.last=s;RN.visits++;PK.log.push(['roof-network',s.tag,+PK.t.toFixed(1)])}
  if(RN.active&&here===RN.goal&&s===GR.sup){RN.active=false;PK.node=PKN.findIndex(n=>n.R===TLAD);if(PK.node<0)PK.node=NI.s4;setCP({p:()=>[GR.lane,GR.H,GZ+1.15],node:PK.node,yaw:Math.PI})}
  else if(RN.active&&s===here.s){const point=H.p.slice();setCP({p:()=>point.slice(),node:NI.s4,yaw:H.yaw,after:()=>{RN.active=true;RN.from=here}})}
 }
 if(s===DECK&&PK.stage==='s4'){RN.active=false;TLAD.done=true;stage6('s5');PK.node=NI.s5;setCP({p:()=>[9.4,ST_Y,ST_Z],node:NI.s5,yaw:-Math.PI/2})}
}}
{const c0=pkCam;pkCam=function(dt){c0(dt);if(QA&&window.QAVIEW)return;for(const row of Object.values(RNRows))for(const r of row){const b=r.b,x=CAM.eye[0]*b.s;
 if(x>SX-.3&&x<SX+12.3&&CAM.eye[2]<b.z+.3&&CAM.eye[2]>b.z-b.L-.3&&CAM.eye[1]<b.H+1.25)CAM.eye[1]=b.H+1.35}}}
{const r0=restart;restart=function(sc){RN.active=false;RN.from=RN.last=RN.guide=null;RN.visits=0;return r0(sc)}}
if(QA)window.RoofNetworkRuntime={network:RN,rows:RNRows,crossings:chosen,path:rnPath,here:rnHere};
"""
b.write_text(s.replace(mark,src+'\n'+mark))
