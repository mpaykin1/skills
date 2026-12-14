// META LIVING MECHANISMS v0.1.0 — pure deterministic kinematics, no rendering.
const TAU = 2*Math.PI;
const finite = (v,n) => { if (!Number.isFinite(v)) throw new TypeError(n+" must be finite"); return v; };
const positive = (v,n) => { finite(v,n); if(v<=0) throw new RangeError(n+" must be > 0"); return v; };
const teeth = (v,n) => { positive(v,n); if(!Number.isInteger(v)) throw new RangeError(n+" must be integer"); return v; };
const phase = (v,n) => finite(v??0,n);
export function compileMachine(spec) {
  if(!Array.isArray(spec.shafts)||!spec.shafts.length) throw new TypeError("shafts required");
  const nodes=new Map(), order=[], marks=new Map(), allIds=new Set();
  function id(n){if(typeof n.id!=="string"||!n.id||allIds.has(n.id)) throw new Error("duplicate or missing id: "+n.id);allIds.add(n.id);}
  for(const source of spec.shafts){const n={...source}; id(n); nodes.set(n.id,n);}
  function visit(n){
    if(marks.get(n.id)===2)return;
    if(marks.get(n.id)===1)throw new Error("kinematic cycle: "+n.id);
    marks.set(n.id,1); n.phase=phase(n.phase,n.id+".phase");
    switch(n.type){
      case "motor": n.omega=finite(n.rpm,n.id+".rpm")*TAU/60; break;
      case "shaft": n.ratio=1; break;
      case "gear": n.ratio=(n.internal?1:-1)*teeth(n.driverTeeth,n.id+".driverTeeth")/teeth(n.drivenTeeth,n.id+".drivenTeeth"); break;
      case "belt": n.ratio=(n.crossed?-1:1)*positive(n.driverRadius,n.id+".driverRadius")/positive(n.drivenRadius,n.id+".drivenRadius"); break;
      default: throw new Error("unsupported shaft type: "+n.type);
    }
    if(n.type!=="motor"){const parent=nodes.get(n.driver);if(!parent)throw new Error("missing driver: "+n.driver);visit(parent);n.omega=parent.omega*n.ratio;}
    finite(n.omega,n.id+".omega"); marks.set(n.id,2);order.push(n);
  }
  for(const n of nodes.values())visit(n);
  const sliders=(spec.sliders??[]).map(s=>{
    const n={...s};id(n);if(!nodes.has(n.driver))throw new Error("missing slider driver: "+n.driver);
    positive(n.radius,n.id+".radius");positive(n.rod,n.id+".rod");n.offset=phase(n.offset,n.id+".offset");n.phase=phase(n.phase,n.id+".phase");
    if(n.rod<=n.radius+Math.abs(n.offset))throw new RangeError("slider cannot complete full turn: "+n.id);
    return n;
  });
  const events=(spec.events??[]).map(s=>{const n={...s};id(n);if(!nodes.has(n.driver))throw new Error("missing event driver: "+n.driver);n.phase=phase(n.phase,n.id+".phase");return n;});
  function sample(t){
    finite(t,"time");const shafts=Object.create(null),positions=Object.create(null);
    for(const n of order){const angle=n.type==="motor"?n.phase+n.omega*t:n.phase+shafts[n.driver].angle*n.ratio;shafts[n.id]={angle:finite(angle,n.id+".angle"),omega:n.omega};}
    for(const n of sliders){
      const a=shafts[n.driver].angle+n.phase, cx=n.radius*Math.cos(a),cy=n.radius*Math.sin(a),dy=n.offset-cy;
      const px=cx+Math.sqrt(Math.max(0,n.rod*n.rod-dy*dy));
      positions[n.id]={crank:[cx,cy],piston:[px,n.offset],rodAngle:Math.atan2(dy,px-cx),stroke: px,rodLength:n.rod};
    }
    return {time:t,shafts,sliders:positions};
  }
  // Crossing interval (from,to], handles forward, reverse and multiple turns.
  function crossings(from,to){
    if(to<from)throw new RangeError("time must advance");
    const a=sample(from),b=sample(to),out=[];
    for(const n of events){
      const x=a.shafts[n.driver].angle, y=b.shafts[n.driver].angle, w=b.shafts[n.driver].omega;
      if(w===0)continue;
      const lo=(Math.min(x,y)-n.phase)/TAU,hi=(Math.max(x,y)-n.phase)/TAU;
      if(hi-lo>10000)throw new RangeError("event interval too large");
      const first=w>0?Math.floor(lo)+1:Math.ceil(lo),last=w>0?Math.floor(hi):Math.ceil(hi)-1;
      for(let k=first;k<=last;k++){const t=from+(n.phase+k*TAU-x)/w;if(t>from&&t<=to)out.push({id:n.id,driver:n.driver,time:t,direction:Math.sign(w)});}
    }
    return out.sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
  }
  return Object.freeze({sample,crossings});
}
export const exampleSpec={
  shafts:[{id:"engine",type:"motor",rpm:30},{id:"gear",type:"gear",driver:"engine",driverTeeth:24,drivenTeeth:48},{id:"flywheel",type:"belt",driver:"gear",driverRadius:0.4,drivenRadius:0.2}],
  sliders:[{id:"piston",driver:"flywheel",radius:0.15,rod:0.45,offset:0.03}],
  events:[{id:"steam",driver:"flywheel",phase:Math.PI/2}]
};
