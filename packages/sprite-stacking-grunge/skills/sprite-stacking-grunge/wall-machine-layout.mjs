// Deterministic wall-bay planner; no renderer or private artwork.
const families=[
 {id:"pump",nodes:["motor","gear","crank","piston","checkValve","tank"],edges:[[0,1],[1,2],[2,3],[3,4],[4,5]],frame:"stepped",cols:[2,3]},
 {id:"boiler",nodes:["firebox","drum","valve","flywheel","crank","exhaust"],edges:[[0,1],[1,2],[2,3],[3,4],[2,5]],frame:"arched",cols:[2,4]},
 {id:"filter",nodes:["pump","manifold","tankA","tankB","tankC","gauge"],edges:[[0,1],[1,2],[1,3],[1,4],[4,5]],frame:"tiered",cols:[3,4]},
 {id:"calender",nodes:["motor","pulley","rollerA","rollerB","cloth","tensioner"],edges:[[0,1],[1,2],[2,3],[2,4],[4,5]],frame:"open",cols:[2,3]},
 {id:"rotor",nodes:["motor","shaft","rotorA","rotorB","rotorC","fan"],edges:[[0,1],[1,2],[1,3],[1,4],[4,5]],frame:"ribbed",cols:[3,4]},
 {id:"doll",nodes:["motor","gear","flywheel","cam","hands","mask","tank"],edges:[[0,1],[1,2],[2,3],[3,4],[3,5],[3,6]],frame:"asymmetric",cols:[2,4]}
];
const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;};
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const overlap=(a,b)=>a.u0<b.u1&&a.u1>b.u0&&a.y0<b.y1&&a.y1>b.y0;
const inside=(a,b)=>a.u0>=b.u0&&a.u1<=b.u1&&a.y0>=b.y0&&a.y1<=b.y1;
// Input coordinates in metres, local U along wall and Y upwards. bays are
// measured solid rectangles below the actual roof profile; blocked rectangles
// cover doors/windows/beam envelopes. freeDepth is measured against route.
export function planWallMachines({roomId,wallId,bays,blocked=[],freeDepth,seed=0,preferred=[]}){
 if(!Array.isArray(bays)||!Array.isArray(blocked)||!finite(freeDepth)||freeDepth<.35)return [];
 const valid=r=>r&&[r.u0,r.u1,r.y0,r.y1].every(finite)&&r.u1>r.u0&&r.y1>r.y0;
 if(!blocked.every(valid))return [];
 const out=[];let prev="";
 const candidates=families.filter(f=>preferred.includes(f.id));
 const pool=candidates.length>=2?candidates:families;
 for(let i=0;i<bays.length;i++){
  const b=bays[i];if(!valid(b))continue;
  const w=b.u1-b.u0,h=b.y1-b.y0;if(w<1.5||h<2.2)continue;
  const key=hash(roomId+"|"+wallId+"|"+i+"|"+seed);
  const choices=pool.filter(f=>f.id!==prev);
  const f=choices[key%choices.length];const marginU=w*.04,marginY=h*.035;
  const bounds={u0:b.u0+marginU,u1:b.u1-marginU,y0:b.y0+marginY,y1:b.y1-marginY};
  if(!inside(bounds,b)||blocked.some(x=>overlap(bounds,x))||out.some(x=>overlap(bounds,x.bounds)))continue;
  const variant=(key>>>8)%3,cols=f.cols[variant%f.cols.length];
  const nodes=f.nodes.slice(),edges=f.edges.map(e=>e.slice());
  // Add a driven secondary branch to change actual topology, not just color.
  if(variant===1){nodes.push("auxiliaryGauge");edges.push([Math.min(2,nodes.length-2),nodes.length-1]);}
  if(variant===2){nodes.push("secondaryLoad","returnValve");edges.push([1,nodes.length-2],[nodes.length-2,nodes.length-1]);}
  out.push({id:roomId+"/"+wallId+"/"+i,family:f.id,variant,frame:f.frame,cols,bounds,
    origin:[(bounds.u0+bounds.u1)/2,bounds.y0,0],width:bounds.u1-bounds.u0,height:bounds.y1-bounds.y0,
    maxDepth:Math.min(freeDepth*.88,.95),nodes,edges,phase:(key%6283)/1000,seed:key,
    // Host maps local U,Y,N to world and must verify swept volume/colliders.
    mount:"flush",requiresHostClearance:true});
  prev=f.id;
 }
 return out;
}
// Continuous ideal slider-crank: theta radians, crank radius r, fixed rod L.
export function sliderCrank(theta,r,L){
 if(![theta,r,L].every(finite)||r<=0||L<=r)throw new RangeError("invalid crank");
 const x=r*Math.cos(theta),y=r*Math.sin(theta);
 return {crank:[x,y],slider:[x+Math.sqrt(L*L-y*y),0],rodLength:L};
}
