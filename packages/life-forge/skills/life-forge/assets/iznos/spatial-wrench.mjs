// Quasi-static 3D wrench transfer over a downward support DAG; SI units.
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a), zero=()=>[0,0,0];
export function solveWrenches(nodes,links,{gravity=[0,-9.81,0],onBreak=()=>{},onRelease=()=>{}}={}){
 const map=new Map(nodes.map(n=>[n.id,n]));
 const order=[...nodes].sort((a,b)=>b.position[1]-a.position[1]);
 if(map.size!==nodes.length)throw Error('Duplicate node');
 let active=links.map(e=>({...e}));const broken=[],released=new Set();
 for(const e of active){if(!map.has(e.upper)||!map.has(e.lower)||map.get(e.upper).position[1]<=map.get(e.lower).position[1]||![e.axial,e.shear,e.bending,e.torsion,e.stiffness].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid support');}
 for(let pass=0;pass<=links.length;pass++){
 const grounded=new Set();for(const n of [...order].reverse())if(n.fixed||active.some(e=>e.upper===n.id&&grounded.has(e.lower)))grounded.add(n.id);
 for(const n of order)if(!grounded.has(n.id)&&!released.has(n.id)){released.add(n.id);onRelease(n);}
 const loads=new Map(order.map(n=>[n.id,{force:add(mul(gravity,n.mass),n.force??zero()),moment:n.moment??zero()}]));const results=[];
 for(const n of order){if(n.fixed||!grounded.has(n.id))continue;const edges=active.filter(e=>e.upper===n.id&&grounded.has(e.lower));const sum=edges.reduce((s,e)=>s+e.stiffness,0);const w=loads.get(n.id);
 for(const e of edges){const lower=map.get(e.lower),p=e.anchor??lower.position,k=e.stiffness/sum,f=mul(w.force,k),m=mul(add(w.moment,cross(sub(n.position,p),w.force)),k);const axis=sub(n.position,lower.position),u=mul(axis,1/norm(axis));const axial=dot(f,u),torsion=dot(m,u),shear=norm(sub(f,mul(u,axial))),bend=sub(m,mul(u,torsion));const utilization=Math.hypot(axial/e.axial,shear/e.shear,norm(bend)/e.bending,torsion/e.torsion);const deflection=mul(sub(f,mul(u,axial)),1/e.stiffness);results.push({id:e.id,force:f,moment:m,axial,shear,bending:norm(bend),torsion,utilization,deflection});const l=loads.get(e.lower);l.force=add(l.force,f);l.moment=add(l.moment,add(m,cross(sub(p,lower.position),f)));}}
 const worst=results.filter(r=>r.utilization>1).sort((a,b)=>b.utilization-a.utilization)[0];if(!worst)return {results,broken,released:[...released],loads};active=active.filter(e=>e.id!==worst.id);broken.push(worst.id);onBreak(worst);
 }throw Error('Nonconvergence');
}
