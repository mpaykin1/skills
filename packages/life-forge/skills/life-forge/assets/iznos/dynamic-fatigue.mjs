import {solveWrenches} from './spatial-wrench.mjs';
// Approximate scalar fatigue model. Fixed time steps; acceleration in m/s².
export function fatigueSolver(nodes,links,{endurance=.25,exponent=4,referenceCycles=10000,onBreak=()=>{},onRelease=()=>{}}={}){
 if(!(endurance>=0&&endurance<1&&exponent>0&&referenceCycles>0))throw Error('Invalid fatigue parameters');
 const state=new Map(links.map(e=>[e.id,{damage:0,last:null,slope:0,turn:null}]));
 let active=links.map(e=>({...e})); const released=new Set();
 const release=n=>{if(!released.has(n.id)){released.add(n.id);onRelease(n);}};
 const fail=(id,reason)=>{active=active.filter(e=>e.id!==id);onBreak({id,reason});};
 return {step(dt,{acceleration=[0,0,0],gravity=[0,-9.81,0],forces=new Map()}={}){
 if(!Number.isFinite(dt)||dt<=0)throw Error('Invalid timestep');
 const input=nodes.map(n=>({...n,force:(n.force??[0,0,0]).map((v,i)=>v+(forces.get(n.id)?.[i]??0)-n.mass*acceleration[i])}));
 const solve=()=>solveWrenches(input,active.map(e=>{const k=Math.max(.05,1-state.get(e.id).damage);return {...e,axial:e.axial*k,shear:e.shear*k,bending:e.bending*k,torsion:e.torsion*k};}),{gravity,onBreak:r=>fail(r.id,'overload'),onRelease:release});
 let result=solve(); const failed=[];
 for(const r of result.results){const s=state.get(r.id);const k=Math.max(.05,1-s.damage);const x=r.utilization*k; if(s.last!==null){const dir=Math.sign(x-s.last);if(dir&&s.slope&&dir!==s.slope){if(s.turn!==null){const amplitude=Math.abs(s.last-s.turn)/2; s.damage+=.5*Math.pow(Math.max(0,(amplitude-endurance)/(1-endurance)),exponent)/referenceCycles;}s.turn=s.last;}if(dir)s.slope=dir;}else{s.turn=x;}s.last=x;if(s.damage>=1)failed.push(r.id);}
 for(const id of failed)fail(id,'fatigue'); if(failed.length)result=solve();return result;
 },snapshot(){return {active:active.map(e=>e.id),fatigue:[...state].map(([id,s])=>({id,...s})),released:[...released]};}};
}
