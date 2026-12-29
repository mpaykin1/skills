// Source-derived generic shared viewmodel clearance gate from actual R6.
// Host supplies its existing world-space triangle arrays and ground grid.
// Fail closed on contact, invalid bounds or missing terrain.
export function overlap(a,b,pad=0){return [0,1,2].every(k=>a.lo[k]-pad<=b.hi[k]&&a.hi[k]+pad>=b.lo[k]);}
export function worldClearance(box,instances,groundAt,axis,pad=.015){
 if(!box?.lo?.every(Number.isFinite)||!box?.hi?.every(Number.isFinite)||box.lo.some((x,k)=>x>box.hi[k])||!Array.isArray(axis)||axis.length<2||axis.some((x,i)=>!Number.isFinite(x)||(i&&x<=axis[i-1]))||!Number.isFinite(pad)||pad<0)return{ok:false,reason:'invalid bounds'};
 let tested=0;
 for(const ins of instances){if(!overlap(box,ins,pad))continue;const I=ins.asset.I,P=ins.world;
  for(const chunk of ins.chunks){if(!overlap(box,chunk,pad))continue;
   for(let i=chunk.f;i<chunk.f+chunk.count;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;
    const tri={lo:[0,1,2].map(k=>Math.min(P[a+k],P[b+k],P[c+k])),hi:[0,1,2].map(k=>Math.max(P[a+k],P[b+k],P[c+k]))};
    tested++;if(!tri.lo.every(Number.isFinite)||!tri.hi.every(Number.isFinite)||overlap(box,tri,pad))return{ok:false,reason:'geometry',tested};}}}
 if(box.lo[0]<axis[0]||box.hi[0]>axis.at(-1)||box.lo[2]<axis[0]||box.hi[2]>axis.at(-1))return{ok:false,reason:'terrain bounds',tested};
 let peak=-Infinity;
 for(let i=0;i<axis.length-1;i++)if(axis[i]<=box.hi[0]&&axis[i+1]>=box.lo[0])for(let j=0;j<axis.length-1;j++)if(axis[j]<=box.hi[2]&&axis[j+1]>=box.lo[2])for(let x of [axis[i],axis[i+1]])for(let z of [axis[j],axis[j+1]])peak=Math.max(peak,groundAt(x,z));
 if(!Number.isFinite(peak)||box.lo[1]<peak+pad)return{ok:false,reason:'terrain clearance',tested};
 return{ok:true,tested,groundGap:box.lo[1]-peak};
}
export function advanceHandPhases(phases,dt,bridgeActive,otherActive){
 if(!Array.isArray(phases)||phases.length!==2||!phases.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||!Number.isFinite(dt)||dt<0)throw Error('invalid fixed clock');
 return phases.map((v,i)=>{const tgt=(i===0?bridgeActive:otherActive)?1:0,d=tgt-v;return v+Math.sign(d)*Math.min(Math.abs(d),dt*4.5);});
}
