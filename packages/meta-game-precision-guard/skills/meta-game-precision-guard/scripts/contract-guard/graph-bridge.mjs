import Ajv from 'ajv';
import {createMachine} from 'xstate';
import {getShortestPaths} from '@xstate/graph';
import {makePlan} from './runner.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const id={type:'string',pattern:'^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'};
const str={type:'string',minLength:1,pattern:'\\S'};
const ref={type:'string',minLength:1,maxLength:128};
const obj=(properties)=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const arr=(items,minItems=1,maxItems=128)=>({type:'array',items,minItems,maxItems});
const state=obj({id,expected:str,observationIds:{...arr(ref),uniqueItems:true},goal:{type:'boolean'},terminal:{type:'boolean'}});
const edge=obj({id,from:id,to:id,contractId:ref,scenarioId:ref,basis:str});
const model=obj({id,source:str,assumptions:str,initial:id,states:arr(state),edges:arr(edge,0,512)});
const schema=obj({version:{const:'1'},contractHash:{type:'string',pattern:'^[a-f0-9]{64}$'},models:arr(model,1,32)});
const validate=new Ajv({strict:true,allErrors:true}).compile(schema);
const unique=(items,label)=>{
  const map=new Map();
  for(const item of items){if(map.has(item.id))throw Error('Duplicate '+label+' '+item.id);map.set(item.id,item);}
  return map;
};
const key=(c,s)=>JSON.stringify([c,s]);
const read=async p=>{const b=await readFile(resolve(p));if(b.length>2_000_000)throw Error('Input exceeds 2 MB');return JSON.parse(b);};
async function main(){
  if(process.argv.length!==4)throw Error('Usage: node graph-bridge.mjs approved-contracts.json approved-graphs.json');
  const contracts=await read(process.argv[2]),input=await read(process.argv[3]);
  const plan=makePlan(contracts);
  if(!validate(input))throw Error(JSON.stringify(validate.errors));
  if(plan.contractHash!==input.contractHash)throw Error('Model/contract hash mismatch');
  const modelHash=createHash('sha256').update(JSON.stringify(input)).digest('hex');
  unique(input.models,'model');
  const scenarios=new Map(plan.cases.map(c=>[key(c.contractId,c.scenarioId),c]));
  const obs=new Map(contracts.observations.map(o=>[o.id,o]));
  const covered=new Set(),results=[];
  let incomplete=false;
  for(const m of input.models){
    const states=unique(m.states,'state'),edges=unique(m.edges,'edge');
    if(!states.has(m.initial))throw Error('Unknown initial state '+m.initial);
    const config=Object.fromEntries(m.states.map(s=>['s_'+s.id,{on:{}}]));
    for(const s of m.states)for(const o of s.observationIds)if(!obs.has(o))throw Error('Unknown state observation '+o);
    for(const e of m.edges){
      if(!states.has(e.from)||!states.has(e.to))throw Error('Invalid edge endpoints '+e.id);
      if(states.get(e.from).terminal)throw Error('Terminal state has outgoing edge '+e.id);
      if(!scenarios.has(key(e.contractId,e.scenarioId)))throw Error('Unknown scenario '+e.id);
      config['s_'+e.from].on['e_'+e.id]={target:'s_'+e.to};
    }
    // Pure finite, flat state model. No runtime actors, actions, guards or side effects.
    const machine=createMachine({id:'precision_'+m.id,initial:'s_'+m.initial,states:config});
    const events=m.edges.map(e=>({type:'e_'+e.id}));
    const paths=getShortestPaths(machine,{events});
    const prefixes=new Map([[m.initial,[]]]);
    for(const path of paths){
      if(typeof path.state.value!=='string'||!path.state.value.startsWith('s_'))throw Error('Unexpected XState snapshot');
      const target=path.state.value.slice(2);
      const sequence=path.steps.filter(step=>step.event.type!=='xstate.init').map(step=>{
        if(!step.event.type.startsWith('e_'))throw Error('Unexpected path event');
        const e=edges.get(step.event.type.slice(2));
        if(!e)throw Error('Unknown path edge');
        return e;
      });
      let at=m.initial;
      for(const e of sequence){if(e.from!==at)throw Error('Noncontiguous graph path');at=e.to;}
      if(at!==target)throw Error('Graph path does not reach target');
      if(!prefixes.has(target)||prefixes.get(target).length>sequence.length)prefixes.set(target,sequence);
    }
    const describe=s=>({id:s.id,expected:s.expected,observations:s.observationIds.map(o=>obs.get(o))});
    const replay=sequence=>sequence.map(e=>{
      const c=scenarios.get(key(e.contractId,e.scenarioId));
      covered.add(key(e.contractId,e.scenarioId));
      return {edgeId:e.id,from:describe(states.get(e.from)),to:describe(states.get(e.to)),scenario:c};
    });
    // One shortest prefix per reachable source plus every outgoing edge,
    // including self-loops and edges back to an already visited state.
    const edgePaths=m.edges.filter(e=>prefixes.has(e.from)).map(e=>({edgeId:e.id,steps:replay([...prefixes.get(e.from),e])}));
    const goalPaths=m.states.filter(s=>s.goal&&prefixes.has(s.id)).map(s=>({goal:s.id,steps:replay(prefixes.get(s.id))}));
    const unreachableStates=m.states.filter(s=>!prefixes.has(s.id)).map(s=>s.id);
    const unreachableEdges=m.edges.filter(e=>!prefixes.has(e.from)).map(e=>e.id);
    const unreachableGoals=m.states.filter(s=>s.goal&&!prefixes.has(s.id)).map(s=>s.id);
    const unexpectedDeadEnds=m.states.filter(s=>prefixes.has(s.id)&&!s.terminal&&!m.edges.some(e=>e.from===s.id)).map(s=>s.id);
    if(unreachableStates.length||unreachableEdges.length||unreachableGoals.length||unexpectedDeadEnds.length)incomplete=true;
    results.push({modelId:m.id,source:m.source,assumptions:m.assumptions,initial:describe(states.get(m.initial)),edgePaths,goalPaths,unreachableStates,unreachableEdges,unreachableGoals,unexpectedDeadEnds});
  }
  const unmodeledScenarios=plan.cases.filter(c=>!covered.has(key(c.contractId,c.scenarioId))).map(c=>({contractId:c.contractId,scenarioId:c.scenarioId}));
  console.log(JSON.stringify({game:plan.game,revision:plan.revision,contractHash:plan.contractHash,modelHash,
    status:incomplete?'GRAPH_GAPS_RUNTIME_UNVERIFIED':'GRAPH_PLANNED_RUNTIME_UNVERIFIED',unmodeledScenarios,results},null,2));
  if(incomplete)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=2;});
