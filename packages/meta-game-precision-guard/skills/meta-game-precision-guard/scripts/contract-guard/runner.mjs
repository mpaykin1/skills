import Ajv from 'ajv';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

export const categories = Object.freeze([
  'physics','animation','environment','rendering','camera','audio','npc','ui',
  'world','diversity','optimization','typography'
]);
const routePolicies=['must-break','break-or-bypass','must-bypass','blocked','not-applicable'];
const id={type:'string',pattern:'^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$'};
const str={type:'string',minLength:1,pattern:'\\S'};
const arr=(items,minItems=1)=>({type:'array',items,minItems});
const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const refList={...arr(id),uniqueItems:true};
const threshold=obj({id,quantity:str,unit:str,value:{type:'number'},comparator:{enum:['<','<=','>','>=','=']},tolerance:{type:'number',minimum:0}});
const sample=obj({threshold:id,relation:{enum:['below','equal','above']}});
const action=obj({id,command:str,parameters:{type:'object',additionalProperties:true}});
const outcome=obj({id,description:str,observations:refList});
const scenario=obj({id,condition:{enum:['normal','denied','boundary','combined','repeat','recovery','reset','low-fps','route']},description:str,routeBranch:{enum:['break','bypass','blocked','not-applicable']},actions:arr(action),expects:refList,samples:arr(sample,0)});
const contract=obj({
  id,category:{enum:categories},source:str,actor:str,object:str,
  classification:{enum:['solid','destructible','trigger','decorative','actor','system','interface','other']},
  allowed:{type:'boolean'},preconditions:arr(str,0),routePolicy:{enum:routePolicies},
  thresholds:arr(threshold,0),observations:refList,outcomes:arr(outcome),scenarios:arr(scenario)
});
export const schema={
  $schema:'http://json-schema.org/draft-07/schema#',
  ...obj({version:{const:'1'},game:str,revision:str,designSource:str,
    scope:arr(obj({category:{enum:categories},applicable:{type:'boolean'},basis:str})),
    observations:arr(obj({id,source:str,unit:str,method:str})),
    contracts:arr(contract)})
};
const ajv=new Ajv({strict:true,allErrors:true,coerceTypes:false,useDefaults:false,removeAdditional:false,ownProperties:true});
const validate=ajv.compile(schema);
function indexed(items,label,errors){
  const out=new Map();
  for(const item of items){
    if(out.has(item.id)) errors.push(label+' duplicate id: '+item.id);
    out.set(item.id,item);
  }
  return out;
}
export function validateContracts(data){
  if(!validate(data)) return {ok:false,stage:'schema',errors:structuredClone(validate.errors??[])};
  const errors=[];
  const observed=indexed(data.observations,'observations',errors);
  indexed(data.contracts,'contracts',errors);
  const scope=new Map();
  for(const item of data.scope){
    if(scope.has(item.category)) errors.push('duplicate scope: '+item.category);
    scope.set(item.category,item);
  }
  for(const category of categories){
    const item=scope.get(category);
    const present=data.contracts.some(c=>c.category===category);
    if(!item) errors.push('missing category: '+category);
    else if(item.applicable!==present) errors.push('scope/contract mismatch: '+category);
  }
  for(const c of data.contracts){
    const prefix=c.id+': ';
    const thresholds=indexed(c.thresholds,prefix+'thresholds',errors);
    const outcomes=indexed(c.outcomes,prefix+'outcomes',errors);
    indexed(c.scenarios,prefix+'scenarios',errors);
    const usedOutcomes=new Set(), covered=new Map();
    const observations=new Set(c.observations);
    for(const o of observations) if(!observed.has(o)) errors.push(prefix+'unknown observation '+o);
    for(const o of c.outcomes)
      for(const ref of o.observations)
        if(!observations.has(ref)) errors.push(prefix+'outcome '+o.id+' uses undeclared observation '+ref);
    for(const s of c.scenarios){
      indexed(s.actions,prefix+s.id+' actions',errors);
      if((s.condition==='route')!==(s.routeBranch!=='not-applicable')) errors.push(prefix+s.id+' route condition/branch mismatch');
      for(const ref of s.expects){
        if(!outcomes.has(ref)) errors.push(prefix+s.id+' unknown outcome '+ref);
        usedOutcomes.add(ref);
      }
      for(const sample of s.samples){
        if(!thresholds.has(sample.threshold)) errors.push(prefix+s.id+' unknown threshold '+sample.threshold);
        if(s.condition!=='boundary') errors.push(prefix+s.id+' threshold sample requires boundary case');
        if(!covered.has(sample.threshold)) covered.set(sample.threshold,new Set());
        covered.get(sample.threshold).add(sample.relation);
      }
    }
    for(const t of c.thresholds)
      for(const relation of ['below','equal','above'])
        if(!covered.get(t.id)?.has(relation)) errors.push(prefix+t.id+' missing boundary '+relation);
    for(const o of c.outcomes) if(!usedOutcomes.has(o.id)) errors.push(prefix+'untested outcome '+o.id);
    const routeRequirements={'must-break':['break'],'break-or-bypass':['break','bypass'],'must-bypass':['bypass'],'blocked':['blocked'],'not-applicable':[]}[c.routePolicy];
    const routeBranches=new Set(c.scenarios.filter(s=>s.condition==='route').map(s=>s.routeBranch));
    for(const branch of routeRequirements) if(!routeBranches.has(branch)) errors.push(prefix+'missing route branch '+branch);
    for(const branch of routeBranches) if(!routeRequirements.includes(branch)) errors.push(prefix+'route branch contradicts policy: '+branch);
    if(!c.scenarios.some(s=>s.condition===(c.allowed?'normal':'denied')))
      errors.push(prefix+'missing primary allowed/denied scenario');
  }
  return {ok:errors.length===0,stage:'semantic',errors};
}
export function makePlan(data){
  const status=validateContracts(data);
  if(!status.ok) throw new Error(JSON.stringify(status));
  // A plan is an independent expectation, not proof of runtime behavior.
  const contractHash=createHash('sha256').update(JSON.stringify(data)).digest('hex');
  const observations=Object.fromEntries(data.observations.map(o=>[o.id,o]));
  const cases=data.contracts.flatMap(c=>c.scenarios.map(s=>({
    contractId:c.id,scenarioId:s.id,category:c.category,actor:c.actor,object:c.object,
    allowed:c.allowed,preconditions:c.preconditions,routePolicy:c.routePolicy,
    condition:s.condition,description:s.description,routeBranch:s.routeBranch,actions:s.actions,
    thresholds:c.thresholds,samples:s.samples,
    expected:s.expects.map(id=>c.outcomes.find(o=>o.id===id)),
    observations:c.observations.map(id=>observations[id])
  })));
  return structuredClone({schemaVersion:'1',contractHash,game:data.game,revision:data.revision,
    status:'CONTRACT_VALID_RUNTIME_UNVERIFIED',cases});
}
export async function main(args){
  if(args.length!==1) throw new Error('Usage: node runner.mjs /absolute/approved-contracts.json');
  const data=JSON.parse(await readFile(resolve(args[0]),'utf8'));
  const status=validateContracts(data);
  if(!status.ok){console.error(JSON.stringify(status));process.exitCode=1;return;}
  console.log(JSON.stringify(makePlan(data),null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
  main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=2;});
