import graphlib from '@dagrejs/graphlib';
import {createActor,createMachine} from 'xstate';
import {z} from 'zod';
const {Graph,alg}=graphlib;
const ids=Array.from({length:34},(_,i)=>`TG${String(i+1).padStart(2,'0')}`);
const expectedGroups={A:4,B:6,C:6,D:6,E:4,F:4,G:4};
const taskSchema=z.object({id:z.enum(ids),title:z.string().min(1),accept:z.string().min(1)});
const planSchema=z.object({schema:z.literal('telegram-meta-games-plan-v1'),groups:z.array(z.object({id:z.enum(['A','B','C','D','E','F','G']),weight:z.number().positive(),tasks:z.array(taskSchema)})).length(7),rules:z.object({dependencies:z.string()})});
// Engineering prerequisites, not acceptance rules. Keep independent local work available.
// Canonical group-level acceptance ordering is represented separately and is never overridden.
const spec=[
 [1,'release',[]],[2,'release',[1]],[3,'mixed',[]],[4,'device',[2,3]],
 [5,'frontend',[]],[6,'frontend',[5]],[7,'frontend',[5,6]],[8,'frontend',[6,7]],[9,'frontend',[5]],[10,'mixed',[6,12]],
 [11,'backend',[]],[12,'mixed',[11]],[13,'mixed',[5,11,12]],[14,'mixed',[13]],[15,'mixed',[13,14]],[16,'mixed',[14,15]],
 [17,'backend',[]],[18,'backend',[]],[19,'backend',[17,18]],[20,'backend',[17,18,12]],[21,'backend',[19,23]],[22,'mixed',[19,20,21,6]],
 [23,'frontend',[]],[24,'frontend',[23]],[25,'frontend',[]],[26,'frontend',[6,23,24,25]],
 [27,'mixed',[18,20]],[28,'mixed',[27]],[29,'backend',[19,27]],[30,'mixed',[13,15,28,29]],
 [31,'backend',[11]],[32,'mixed',[7,10,31]],[33,'frontend',[5,6,9,26]],[34,'device',[4,8,10,16,22,26,28,29,30,31,32,33]]
];
const id=n=>ids[n-1];
export function buildGraphs(raw){
 const plan=planSchema.parse(raw),groups=new Map(plan.groups.map(g=>[g.id,g]));
 if(groups.size!==7||plan.groups.reduce((n,g)=>n+g.weight,0)!==100||Object.entries(expectedGroups).some(([k,n])=>groups.get(k)?.tasks.length!==n))throw Error('PLAN_GROUP_MISMATCH');
 const tasks=plan.groups.flatMap(g=>g.tasks.map(t=>({...t,group:g.id}))),map=new Map(tasks.map(t=>[t.id,t]));
 if(tasks.length!==34||map.size!==34||ids.some(k=>!map.has(k)))throw Error('PLAN_TASK_MISMATCH');
 // Stop on a changed canonical dependency contract instead of silently inventing a new one.
 if(!['A→B/C','D→E/F','B/C→G'].every(s=>plan.rules.dependencies.includes(s)))throw Error('CANONICAL_DEPENDENCIES_CHANGED');
 const acceptance=new Graph({directed:true});for(const g of plan.groups)acceptance.setNode(g.id);
 for(const [a,b] of [['A','B'],['A','C'],['D','E'],['D','F'],['B','G'],['C','G']])acceptance.setEdge(a,b);
 const engineering=new Graph({directed:true});for(const [n,lane] of spec)engineering.setNode(id(n),{...map.get(id(n)),lane});
 for(const [n,,deps] of spec)for(const d of deps){if(!engineering.hasNode(id(d)))throw Error('UNKNOWN_DEPENDENCY');engineering.setEdge(id(d),id(n));}
 for(const g of [acceptance,engineering])if(!alg.isAcyclic(g))throw Error('DEPENDENCY_CYCLE');
 return {engineering,acceptance};
}
const factsSchema=z.object({verifiedLocal:z.array(z.enum(ids)).default([]),unavailableLanes:z.array(z.enum(['frontend','backend','mixed','device','release'])).default([]),serverReleaseBlocked:z.boolean().default(false)}).strict();
function chooseCore(raw,facts={}){
 const {engineering:g,acceptance}=buildGraphs(raw),f=factsSchema.parse(facts),done=new Set(f.verifiedLocal),unavailable=new Set(f.unavailableLanes);
 if(f.serverReleaseBlocked)unavailable.add('release'); // no impact on backend local verification or frontend implementation
 const topological=alg.topsort(g),ready=[],blocked=[];
 for(const k of topological){if(done.has(k))continue;const t=g.node(k),missing=(g.predecessors(k)||[]).filter(x=>!done.has(x));const reason=unavailable.has(t.lane)?'lane_unavailable':missing.length?'prerequisites':null;(reason?blocked:ready).push({...t,missing,reason});}
 const rank={frontend:0,mixed:1,backend:2,release:3,device:4};
 ready.sort((a,b)=>rank[a.lane]-rank[b.lane]||a.id.localeCompare(b.id));
 // XState only routes engineering actions; release acceptance belongs to Telegram Progress.
 const outcome=done.size===34?'local_complete':ready.length?'work':'blocked';
 const machine=createMachine({id:'builder-dag',initial:'select',states:{select:{always:['work','blocked','local_complete'].map(s=>({target:s,guard:()=>outcome===s}))},work:{type:'final'},blocked:{type:'final'},local_complete:{type:'final'}}});
 const actor=createActor(machine).start(),state=actor.getSnapshot().value;actor.stop();
 return {state,next:ready[0]?.id??null,ready,blocked,taskCount:g.nodeCount(),dependencyCount:g.edgeCount(),acceptanceGroupOrder:alg.topsort(acceptance),releaseAccepted:false};
}

export function choose(raw,facts={},diagnostics=null){return diagnostics?diagnostics.measureSync('plan.route',()=>chooseCore(raw,facts),r=>r.state):chooseCore(raw,facts);}
