'use strict';
const T=require('./transit.js'), assert=require('node:assert/strict');
const pathToFileURL=require('node:url').pathToFileURL;
(async()=>{
const THREE=await import(process.env.META_THREE_MODULE?pathToFileURL(process.env.META_THREE_MODULE).href:'three');
assert.equal(THREE.REVISION,'160');
let seed='four-source-world',checks=0,types=new Set(),neighbors=0;
const C=new T.BoundedCache(27,()=>disposed++);let disposed=0, p=T.tile(2n**120n,-(2n**119n),3n), origin=p,rebase=0;
for(let i=0;i<20000;i++){
 const ns=T.neighbors(p,seed);assert.equal(ns.length,6);
 for(const e of ns){const inv=T.edge(e.to,e.axis,-e.sign,seed);for(const f of ['id','type','rise','run','width','length','style'])assert.equal(inv[f],e[f]);assert(T.equal(inv.to,p));neighbors++;types.add(e.type);}
 const e=ns[(i*19+(i>>3)*31)%6]; p=e.to;
 if(['x','y','z'].some(a=>p[a]-origin[a]>8n||p[a]-origin[a]< -8n)){origin=p;rebase++;}
 const xyz=T.localPosition(p,origin);assert(xyz.every(n=>Number.isFinite(n)&&Math.abs(n)<=256));
 C.update(p,u=>({id:T.key(u),kind:T.sceneType(u,seed)}),seed);assert(C.map.size<=27);checks++;
}
assert.deepEqual([...types].sort(),['bridge','escalator','gallery','lift','stairs','vault']);
let fixtures={};for(let n=0;n<100&&Object.keys(fixtures).length<6;n++)for(const e of T.neighbors(T.tile(n,n-4,-n),seed))fixtures[e.type]??=e;
let totalTicks=0,rays=0,minClearance=Infinity,maxStep=0,transitions=0,degenerate=0;
for(const e of Object.values(fixtures)){
 const mesh=T.createMeshes(THREE,e);const ray=new THREE.Raycaster();const decks=mesh.boxes.filter(b=>b.role==='deck').map(b=>b.mesh);
 for(const b of mesh.boxes){const a=b.mesh.geometry.attributes.position.array;assert(a.every(Number.isFinite));assert(b.w>0&&b.h>0&&b.d>0);}
 for(const from of [e.a,e.b]){
  const c=T.createController(e,{from});const dir=T.equal(from,e.a)?1:-1, start=dir===1?0:1,finish=1-start;let tick=0,hasCalled=false;
  while(!c.state.exit&&tick++<5000){
   let input={forward:dir,lateral:0};
   const s=c.state, prev=s.y;
   if(e.type==='lift'){
    const dest=start?e.rise:0;
    if(!s.boarded&&!hasCalled){input.call=start; if(Math.abs(s.platformY-dest)>1e-7)input.forward=dir;}
    if(s.boarded&&!hasCalled){hasCalled=true;}
    if(hasCalled){input.call=finish;if(s.boarded&&Math.abs(s.platformY-(finish?e.rise:0))>1e-7)input.forward=0;}
   }
   c.tick(input,1/60);const s2=c.state;mesh.update(s2);mesh.group.updateMatrixWorld(true);maxStep=Math.max(maxStep,Math.abs(s2.y-prev));totalTicks++;
   const currentDeck=decks.filter(d=>d.visible);
   const z=clampRay(s2.z,e.length), rayOrigin=new THREE.Vector3(s2.x, e.rise+5,z);ray.set(rayOrigin,new THREE.Vector3(0,-1,0));
   const hits=ray.intersectObjects(currentDeck,false);
   assert(hits.length>0,e.type+' no actual triangle support '+JSON.stringify(s2,(_,v)=>typeof v==='bigint'?v.toString():v));
   // Elevator deck can overlap seam at a/b while at other level; select actual support at the correct floor. Closed door prevents boarding.
   const best=hits.reduce((a,b)=>Math.abs(a.point.y-s2.y)<Math.abs(b.point.y-s2.y)?a:b);
   const error=Math.abs(best.point.y-s2.y);
   assert(error<.001, e.type+' actual deck mismatch '+error+' '+s2.z);
   rays++;
   minClearance=Math.min(minClearance,e.width/2-.28-.28-Math.abs(s2.x));
  }
  assert(c.state.exit&&T.equal(c.state.exit,finish?e.b:e.a),e.type+' no reverse travel');transitions++;
  const snap=c.snapshot();let d=T.createController(e,{from});d.restore(snap);assert.equal(d.state.y,snap.y);
 }
 mesh.dispose();
}
let hubRays=0,hubRoutes=0,hubBlocked=0;
const hub=T.createHub(THREE,T.tile(-5n,3n,4n),undefined,seed);hub.group.updateMatrixWorld(true);
for(const port of hub.ports){
 const c=T.createHubController(T.tile(-5n,3n,4n),{seed});let i=0;
 while(!c.state.exit&&i++<600){
  let dx=port.x-c.state.x,dz=port.z-c.state.z;
  if(Math.hypot(dx,dz)<.1){if(port.side==='x')dx=Math.sign(port.x);else dz=Math.sign(port.z);}
  c.tick(dx,dz);const q=c.state,ray=new THREE.Raycaster(new THREE.Vector3(Math.max(-5.999,Math.min(5.999,q.x)),2,Math.max(-5.999,Math.min(5.999,q.z))),new THREE.Vector3(0,-1,0));
  const hit=ray.intersectObjects(hub.boxes.filter(v=>v.role==='deck').map(v=>v.mesh),false);assert(hit.length&&Math.abs(hit[0].point.y)<.001);hubRays++;
 }
 assert(c.state.exit&&c.state.exit.edge.id===port.edge.id,port.axis+':'+port.sign+' hub passage wrong');hubRoutes++;
}
for(const approach of [[1,1],[1,-1],[-1,1],[-1,-1]]){let c=T.createHubController(T.tile(0n),{seed});for(let i=0;i<400;i++)c.tick(...approach);assert(!c.state.exit);assert(Math.abs(c.state.x)<=5.72+1e-9&&Math.abs(c.state.z)<=5.72+1e-9);hubBlocked++;}
hub.dispose();
// Gate closed with cabin remote: route must block at both ends until call aligns, no teleport.
let gateNegatives=0;
for(const from of [fixtures.lift.a,fixtures.lift.b]){
 const e=fixtures.lift,dir=T.equal(from,e.a)?1:-1,c=T.createController(e,{from,initialLiftY:dir===1?e.rise:0});
 for(let i=0;i<200;i++)c.tick({forward:dir});
 assert(c.state.blocked&&!c.state.boarded&&!c.state.exit);
 assert.equal(c.state.z,dir===1?e.landing:e.landing+e.run);
 gateNegatives++;
}
assert.throws(()=>T.localPosition(T.tile(1000n),T.tile(0n)));
assert.throws(()=>T.createController(fixtures.stairs,{stepHeight:.1}));
assert.throws(()=>T.createController(fixtures.lift).restore({x:0,z:3,y:100,time:0,platformY:0,targetY:0}));

function clampRay(z,L){return Math.max(1e-6,Math.min(L-1e-6,z));}
console.log(JSON.stringify({three:THREE.REVISION,seed,steps:checks,canonicalNeighborChecks:neighbors,distinctTypes:[...types],rebase,cacheFinal:C.map.size,cacheDisposals:disposed,physicalRouteTraversals:transitions,actualTriangleRaySupports:rays,totalTicks,maxStep,minRailClearance:minClearance,degenerate,hubRoutes,hubRays,hubBlocked,gateNegatives,geometry:'actual Three BoxGeometry and Raycaster',scope:'CPU actual authored transit local meshes; no browser, no art parity, no seamless source integration claim'},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
