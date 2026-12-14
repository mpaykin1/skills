// MONUMENTAL_WALL_MACHINE_GENERATOR — one physical wall, one connected assembly.
const families=[
 {id:"pump",nodes:["motor","gear","crank","piston","checkValve","tank"],edges:[[0,1],[1,2],[2,3],[3,4],[4,5]],frame:"stepped",cols:[2,3]},
 {id:"boiler",nodes:["firebox","drum","valve","flywheel","crank","exhaust"],edges:[[0,1],[1,2],[2,3],[3,4],[2,5]],frame:"arched",cols:[2,4]},
 {id:"filter",nodes:["pump","manifold","tankA","tankB","tankC","gauge"],edges:[[0,1],[1,2],[1,3],[1,4],[4,5]],frame:"tiered",cols:[3,4]},
 {id:"calender",nodes:["motor","pulley","rollerA","rollerB","cloth","tensioner"],edges:[[0,1],[1,2],[2,3],[2,4],[4,5]],frame:"open",cols:[2,3]},
 {id:"rotor",nodes:["motor","shaft","rotorA","rotorB","rotorC","fan"],edges:[[0,1],[1,2],[1,3],[1,4],[4,5]],frame:"ribbed",cols:[3,4]},
 {id:"doll",nodes:["motor","gear","flywheel","cam","hands","mask","tank"],edges:[[0,1],[1,2],[2,3],[3,4],[3,5],[3,6]],frame:"asymmetric",cols:[2,4]},
 {id:"furnace",nodes:["motor","blower","firebox","heatExchanger","damper","flue","ashGate"],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6]],frame:"buttressed",cols:[3,4]},
 {id:"organ",nodes:["motor","bellows","windChest","reedBank","cam","mask","pendulum"],edges:[[0,1],[1,2],[2,3],[0,4],[4,5],[4,6]],frame:"radial",cols:[2,3]}
];

const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;};
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const valid=r=>r&&[r.u0,r.u1,r.y0,r.y1].every(finite)&&r.u1>r.u0&&r.y1>r.y0;
const area=r=>(r.u1-r.u0)*(r.y1-r.y0);
const overlap=(a,b)=>a.u0<b.u1&&a.u1>b.u0&&a.y0<b.y1&&a.y1>b.y0;
const inside=(a,b)=>a.u0>=b.u0&&a.u1<=b.u1&&a.y0>=b.y0&&a.y1<=b.y1;
const idOK=x=>typeof x==="string"&&x.trim().length>0;
const keyOf=(room,wall)=>JSON.stringify([room,wall]);
const fail=(reason)=>{throw new Error("WALL_MACHINE_BLOCKED: "+reason);};
const roles=["porcelainMask","hangingHands","mannequinTorso","glassEyes","crackedFace","skullEmblem","clothGrippers","webbedBellows"];
const graphSig=edges=>edges.map(([a,b])=>[Math.min(a,b),Math.max(a,b)].join(":")).sort().join("|");
// Full measured wall rectangle is mandatory. Individual bays never spawn
// assemblies. solidRects may describe contiguous clear areas; the host must
// provide a rectangle spanning the intended full wall, not individual tiles.
function fit(wall){
 const {wallBounds:w,solidRects,blocked=[],freeDepth,recessDepth}=wall;
 if(!valid(w)||!Array.isArray(solidRects)||!solidRects.every(valid)||
    !Array.isArray(blocked)||!blocked.every(valid)||!finite(freeDepth)||
    !finite(recessDepth)||freeDepth<0||recessDepth<=0)return null;
 const W=w.u1-w.u0,H=w.y1-w.y0;if(W<1.5||H<2.2)return null;
 const margin=.025;
 const bounds={u0:w.u0+W*margin,u1:w.u1-W*margin,y0:w.y0+H*margin,y1:w.y1-H*margin};
 if(!solidRects.some(s=>inside(bounds,s))||blocked.some(x=>overlap(bounds,x)))return null;
 // Depth along inward normal; no reduction of baseline route clearance.
 return {bounds,width:W*.95,height:H*.95,coverage:area(bounds)/area(w),
  maxDepth:Math.min(freeDepth,.95),recessDepth:Math.min(recessDepth,.95)};
}
function recipe(f,roomId,wallId,seed,n){
 const k=hash(JSON.stringify([roomId,wallId,seed,n,f.id]));
 const nodes=f.nodes.slice(),edges=f.edges.map(e=>e.slice());
 // Distinct structural graph, not color, mirror, or scale. A different
 // number/position of driven branches changes connectivity and dominant load.
 const branches=1+n;for(let j=0;j<branches;j++){
  const from=1+((k+j*7)%(f.nodes.length-1));const at=nodes.length;
  nodes.push("secondaryShaft","secondaryLoad");edges.push([from,at],[at,at+1]);
 }
 const dominant=1+(k% (f.nodes.length-1));
 const silhouette=f.frame+"/"+(n+1)+"/"+dominant;
 const layout=f.id+"/"+dominant+"/"+(k%3)+"/"+branches;
 return {family:f.id,variant:n,frame:f.frame,dominant,cols:f.cols[k%f.cols.length],
  nodes,edges,topology:graphSig(edges),silhouette,layout,phase:(k%6283)/1000,seed:k,
  horrorMotif:roles[families.indexOf(f)],pipeRouting:["verticalReturn","crossManifold","perimeterLoop"][k%3]};
}
// Whole-world transaction. Stable room/wall IDs; explicit selection is optional.
// One default main wall per room; additional selected walls may each have ONE
// assembly. The same family is reserved for a single room. >8 rooms require
// authoring further genuinely distinct families; fail instead of cloning.
export function planMonumentalWorld({rooms,seed=0}){
 if(!Array.isArray(rooms)||!rooms.length)fail("missing room inventory");
 const seenRooms=new Set(),seenWalls=new Set(),familyOwner=new Map();
 const signatures={topology:new Set(),silhouette:new Set(),layout:new Set()};
 const plans=[];
 const ordered=rooms.slice().sort((a,b)=>String(a?.id).localeCompare(String(b?.id)));
 for(const room of ordered){
  if(!idOK(room?.id)||seenRooms.has(room.id)||!Array.isArray(room.walls))fail("invalid/duplicate room");
  seenRooms.add(room.id);const all=[];
  for(const wall of room.walls){
   if(!idOK(wall?.id))fail("missing physical wall ID");
   const key=keyOf(room.id,wall.id);if(seenWalls.has(key))fail("duplicate physical wall "+key);
   seenWalls.add(key);all.push({wall,fit:fit(wall)});
  }
  const selected=all.filter(x=>x.wall.selected===true);
  const eligible=all.filter(x=>x.fit).sort((a,b)=>area(b.fit.bounds)-area(a.fit.bounds)||a.wall.id.localeCompare(b.wall.id));
  const chosen=selected.length?selected:eligible.slice(0,1);
  if(!chosen.length||chosen.some(x=>!x.fit))fail("no full-wall recess/route clearance in "+room.id);
  const available=families.filter(f=>!familyOwner.has(f.id));
  const preferred=Array.isArray(room.preferred)?room.preferred:[];
  const f=available.find(x=>preferred.includes(x.id))??available[hash(room.id+"|"+seed)%available.length];
  if(!f)fail("new distinct family required for "+room.id);
  familyOwner.set(f.id,room.id);
  for(const {wall,fit:g} of chosen.sort((a,b)=>a.wall.id.localeCompare(b.wall.id))){
   let r=null;for(let n=0;n<64;n++){
    const x=recipe(f,room.id,wall.id,seed,n);
    if(Object.keys(signatures).every(k=>!signatures[k].has(x[k]))){r=x;break;}
   }
   if(!r)fail("unique assembly topology exhausted");
   for(const k of Object.keys(signatures))signatures[k].add(r[k]);
   plans.push({id:keyOf(room.id,wall.id),roomId:room.id,wallId:wall.id,...g,...r,
    origin:[(g.bounds.u0+g.bounds.u1)/2,g.bounds.y0,0],mount:"recessed",
    assemblyRoots:1,requiresHostClearance:true,requiresNicheAndColliderUpdate:true});
  }
 }
 return plans;
}
// Legacy bay-level callers must migrate. Do not silently reconstruct a wall
// from disjoint bays or allow separate invocations to bypass world uniqueness.
export function planWallMachines(){fail("legacy bay API disabled; call planMonumentalWorld with complete room inventory");}
// Route preservation is a host integration gate, not a claim of verified gameplay.
// adapter must retain the original renderer, loop, input, player, camera and
// controller; prove ordinary movement/doors in the actual build, not synthetic
// transforms. Host owns renderable meshes, recess geometry and colliders.
export async function integrateMonumentalWorld(adapter,plans){
 const required=["captureBaseline","stageAssembly","checkSweptClearance","commit","verifyNavigation","rollback","snapshot"];
 if(!adapter||required.some(k=>typeof adapter[k]!=="function"))fail("host route adapter missing");
 if(!Array.isArray(plans)||!plans.length||new Set(plans.map(p=>p.id)).size!==plans.length||
  plans.some(p=>p.assemblyRoots!==1||p.mount!=="recessed"))fail("invalid assembly inventory");
 const baseline=await adapter.captureBaseline();
 const identity=["renderer","loop","input","player","camera","controller"];
 if(!baseline||identity.some(k=>baseline[k]==null)||baseline.navigationPassed!==true||
    !Array.isArray(baseline.routes)||!baseline.routes.length)fail("original walkable baseline not established");
 const staged=[];
 try{
  for(const p of plans){
   const s=await adapter.stageAssembly(p);
   if(!s)fail("missing staged assembly");
   staged.push(s);
   if(s.assemblyRoots!==1||s.roomId!==p.roomId||s.wallId!==p.wallId||s.nicheAndColliders!==true||
      await adapter.checkSweptClearance(s,baseline)!==true)fail("assembly or swept clearance invalid");
  }
  await adapter.commit(staged);
  const now=await adapter.snapshot();
  if(!now||identity.some(k=>now[k]!==baseline[k]))fail("original movement/render identity changed");
  if(await adapter.verifyNavigation(baseline.routes)!==true)fail("ordinary walking or transition regressed");
  return staged;
 }catch(error){await adapter.rollback(staged,baseline);throw error;}
}
// Continuous ideal slider-crank: theta radians, crank radius r, fixed rod L.
export function sliderCrank(theta,r,L){
 if(![theta,r,L].every(finite)||r<=0||L<=r)throw new RangeError("invalid crank");
 const x=r*Math.cos(theta),y=r*Math.sin(theta);
 return {crank:[x,y],slider:[x+Math.sqrt(L*L-y*y),0],rodLength:L};
}
