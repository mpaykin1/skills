import Ajv from 'ajv';
import {init} from 'z3-solver';
import {makePlan} from './runner.mjs';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const id={type:'string',pattern:'^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$'};
const str={type:'string',minLength:1,pattern:'\\S'};
const decimal={type:'string',pattern:'^-?(0|[1-9][0-9]*)(\\.[0-9]+)?$',maxLength:80};
const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const arr=(items,minItems=1,maxItems=256)=>({type:'array',items,minItems,maxItems});
const ref={$ref:'#/definitions/expression'};
const variable=obj({id,sort:{enum:['bool','int','real']},unit:str});
const expression={oneOf:[
  obj({var:id}),obj({value:decimal,unit:str}),obj({bool:{type:'boolean'}}),
  obj({threshold:id}),
  obj({op:{enum:['not']},args:arr(ref,1,1)}),
  obj({op:{enum:['and','or']},args:arr(ref,2,64)}),
  obj({op:{enum:['=','!=','<','<=','>','>=','+','-']},args:arr(ref,2,2)})
]};
const query=obj({id,scenarioId:id,formula:ref,expected:{enum:['sat','unsat']},basis:str});
const model=obj({contractId:id,source:str,assumptions:str,bound:str,
  variables:arr(variable),constraints:arr(ref,0),queries:arr(query)});
const schema={$schema:'http://json-schema.org/draft-07/schema#',
  ...obj({version:{const:'1'},contractHash:{type:'string',pattern:'^[a-f0-9]{64}$'},models:arr(model)}),
  definitions:{expression}};
const validate=new Ajv({strict:true,allErrors:true}).compile(schema);

function unique(items,key,label){
  const map=new Map();
  for(const item of items){if(map.has(item[key]))throw Error('Duplicate '+label+': '+item[key]);map.set(item[key],item);}
  return map;
}
function budget(value,depth=0,counter={n:0}){
  if(depth>64||++counter.n>50000)throw Error('Model structural budget exceeded');
  if(value&&typeof value==='object')for(const item of Object.values(value))budget(item,depth+1,counter);
}
function plainDecimal(n){
  if(!Number.isFinite(n))throw Error('Nonfinite threshold');
  const s=String(n);
  if(!/[eE]/.test(s))return s;
  const [a,e]=s.toLowerCase().split('e'),neg=a.startsWith('-'),p=a.replace('-','').split('.');
  const digits=p.join(''),i=p[0].length+Number(e);
  return (neg?'-':'')+(i<=0?'0.'+'0'.repeat(-i)+digits:i>=digits.length?digits+'0'.repeat(i-digits.length):digits.slice(0,i)+'.'+digits.slice(i));
}
async function main(){
  if(process.argv.length!==4)throw Error('Usage: node z3-bridge.mjs approved-contracts.json approved-models.json');
  const read=async p=>{const b=await readFile(resolve(p));if(b.length>2_000_000)throw Error('Input exceeds 2 MB');return JSON.parse(b);};
  const contract=await read(process.argv[2]),input=await read(process.argv[3]);
  budget(input);
  const plan=makePlan(contract);
  if(!validate(input))throw Error(JSON.stringify(validate.errors));
  if(input.contractHash!==plan.contractHash)throw Error('Model/contract hash mismatch');
  const contracts=unique(contract.contracts,'id','contract');
  unique(input.models,'contractId','model');
  const {Context}=await init();
  const ctx=new Context('precision');
  const {Solver,Int,Real,Bool,And,Or,Not,ToReal}=ctx;
  const results=[];
  let mismatch=false,unknown=false;
  for(const m of input.models){
    const c=contracts.get(m.contractId);
    if(!c)throw Error('Unknown contract: '+m.contractId);
    const cases=plan.cases.filter(x=>x.contractId===m.contractId);
    const scenarios=new Map(cases.map(x=>[x.scenarioId,x]));
    const thresholds=unique(c.thresholds,'id','threshold');
    unique(m.variables,'id','variable');
    unique(m.queries,'id','query');
    const vars=new Map(m.variables.map((v,i)=>{
      if((v.sort==='bool')!==(v.unit==='bool'))throw Error('Boolean unit must be bool, numeric unit cannot be bool');
      return [v.id,{sort:v.sort,unit:v.unit,x:(v.sort==='int'?Int:v.sort==='real'?Real:Bool).const('v_'+i)}];
    }));
    const isNum=v=>v.sort!=='bool';
    const toReal=v=>v.sort==='int'?{...v,sort:'real',x:ToReal(v.x)}:v;
    const pair=(a,b)=>{
      if(a.unit!==b.unit||isNum(a)!==isNum(b))throw Error('Sort or unit mismatch');
      if(isNum(a)&&a.sort!==b.sort)return [toReal(a),toReal(b)];
      return [a,b];
    };
    const bool=x=>({sort:'bool',unit:'bool',x});
    const compile=e=>{
      if('var'in e){const v=vars.get(e.var);if(!v)throw Error('Unknown variable '+e.var);return v;}
      if('bool'in e)return bool(Bool.val(e.bool));
      if('threshold'in e){
        const t=thresholds.get(e.threshold);if(!t)throw Error('Unknown threshold '+e.threshold);
        if(t.unit==='bool')throw Error('Numeric threshold cannot have bool unit');
        const n=plainDecimal(t.value);
        return {sort:'real',unit:t.unit,x:Real.val(n)};
      }
      if('value'in e){if(e.unit==='bool')throw Error('Numeric unit cannot be bool');
        return {sort:e.value.includes('.')?'real':'int',unit:e.unit,x:e.value.includes('.')?Real.val(e.value):Int.val(e.value)};}
      const args=e.args.map(compile);
      if(['not','and','or'].includes(e.op)){
        if(args.some(isNum))throw Error('Boolean operator requires bool');
        return bool(e.op==='not'?Not(args[0].x):e.op==='and'?And(...args.map(a=>a.x)):Or(...args.map(a=>a.x)));
      }
      const [a,b]=pair(...args);
      if(e.op==='=')return bool(a.x.eq(b.x));
      if(e.op==='!=')return bool(Not(a.x.eq(b.x)));
      if(!isNum(a))throw Error('Numeric operator requires numbers');
      if(e.op==='+')return {...a,x:a.x.add(b.x)};
      if(e.op==='-')return {...a,x:a.x.sub(b.x)};
      return bool(e.op==='<'?a.x.lt(b.x):e.op==='<='?a.x.le(b.x):e.op==='>'?a.x.gt(b.x):a.x.ge(b.x));
    };
    const predicate=e=>{const v=compile(e);if(v.sort!=='bool')throw Error('Predicate must be bool');return v.x;};
    const solver=new Solver();
    solver.set('timeout',3000);
    solver.add(...m.constraints.map(predicate));
    const base=await solver.check();
    if(base!=='sat'){
      results.push({contractId:m.contractId,base,status:base==='unsat'?'MODEL_CONTRADICTION':'MODEL_UNKNOWN',assumptions:m.assumptions,bound:m.bound});
      if(base==='unsat')mismatch=true;else unknown=true;
      continue;
    }
    for(const q of m.queries){
      const scenario=scenarios.get(q.scenarioId);
      if(!scenario)throw Error('Unknown scenario '+q.scenarioId);
      solver.push();
      try{
        solver.add(predicate(q.formula));
        const actual=await solver.check();
        let witness=null;
        if(actual==='sat'){
          const answer=solver.model();
          witness=Object.fromEntries([...vars].map(([id,v])=>[id,{value:answer.eval(v.x,true).toString(),unit:v.unit,sort:v.sort}]));
        }
        const status=actual==='unknown'?'MODEL_UNKNOWN':actual===q.expected?'MODEL_EXPECTATION_MET':'MODEL_MISMATCH';
        if(status==='MODEL_UNKNOWN')unknown=true;
        if(status==='MODEL_MISMATCH')mismatch=true;
        results.push({contractId:m.contractId,scenarioId:q.scenarioId,queryId:q.id,expected:q.expected,actual,status,witness,
          basis:q.basis,assumptions:m.assumptions,bound:m.bound,scenario});
      }finally{solver.pop();}
    }
  }
  const modeled=new Set(input.models.map(m=>m.contractId));
  const missing=contract.contracts.filter(c=>!modeled.has(c.id)).map(c=>c.id);
  const modeledCases=new Set(input.models.flatMap(m=>m.queries.map(q=>m.contractId+'\u0000'+q.scenarioId)));
  const uncovered=plan.cases.filter(c=>!modeledCases.has(c.contractId+'\u0000'+c.scenarioId)).map(c=>({contractId:c.contractId,scenarioId:c.scenarioId}));
  console.log(JSON.stringify({contractHash:plan.contractHash,game:plan.game,revision:plan.revision,
    status:mismatch?'MODEL_MISMATCH_RUNTIME_UNVERIFIED':unknown?'MODEL_UNKNOWN_RUNTIME_UNVERIFIED':'MODEL_CHECKED_RUNTIME_UNVERIFIED',
    unmodeledContracts:missing,unmodeledScenarios:uncovered,results},null,2));
  if(mismatch)process.exitCode=1;else if(unknown)process.exitCode=2;
}
main().catch(e=>{console.error(e.message);process.exitCode=2;});
