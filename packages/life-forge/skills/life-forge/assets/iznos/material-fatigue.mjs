import {solveWrenches} from './spatial-wrench.mjs';
// Dimensionless illustrative game presets, not engineering material data.
export const profiles=Object.freeze({concrete:{limit:.12,p:3,cycles:4000,creep:.00003,wet:.25},steel:{limit:.35,p:5,cycles:20000,creep:0,wet:.12},stone:{limit:.18,p:4,cycles:9000,creep:.000005,wet:.18},wood:{limit:.20,p:3,cycles:7000,creep:.00005,wet:.40}});
export function materialFatigue(nodes,links,{onBreak=()=>{},onRelease=()=>{}}={}){
 const states=new Map(), released=new Set();let active=links.map(e=>({...e}));
 for(const e of active){if(states.has(e.id)||!profiles[e.material])throw Error('Invalid material or duplicate link');states.set(e.id,{damage:0,last:null,turn:null,dir:0});}
 const fail=(id,reason)=>{active=active.filter(e=>e.id!==id);onBreak({id,reason});};
 return {step(dt,{gravity=[0,-9.81,0],moisture=0,forces=new Map()}={}){
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(moisture))throw Error('Invalid input');const wet=Math.max(0,Math.min(1,moisture));
 const input=nodes.map(n=>({...n,force:(n.force??[0,0,0]).map((v,i)=>v+(forces.get(n.id)?.[i]??0))}));
 const factor=e=>Math.max(.05,(1-states.get(e.id).damage)*(1-profiles[e.material].wet*wet));
 const solve=()=>solveWrenches(input,active.map(e=>{const k=factor(e);return {...e,axial:e.axial*k,shear:e.shear*k,bending:e.bending*k,torsion:e.torsion*k};}),{gravity,onBreak:r=>fail(r.id,'overload'),onRelease:n=>{if(!released.has(n.id)){released.add(n.id);onRelease(n);}}});
 let result=solve();const failed=[];
 for(const r of result.results){const e=active.find(e=>e.id===r.id),s=states.get(r.id),p=profiles[e.material];const x=r.utilization*factor(e);if(s.last!==null){const d=Math.sign(x-s.last);if(d&&s.dir&&d!==s.dir){const a=Math.abs(s.last-s.turn)/2;s.damage+=.5*Math.pow(Math.max(0,(a-p.limit)/(1-p.limit)),p.p)/p.cycles;s.turn=s.last;}if(d)s.dir=d;}else s.turn=x;s.last=x;s.damage=Math.min(1,s.damage+dt*p.creep*Math.pow(x,3)*(1+wet));if(s.damage>=1)failed.push(r.id);}
 for(const id of failed)fail(id,'fatigue');if(failed.length)result=solve();return result;
 },snapshot(){return {active:active.map(e=>e.id),states:[...states].map(([id,s])=>({id,...s})),released:[...released]};}};
}
