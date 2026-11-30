import {readFile,realpath,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const upstream=JSON.parse(await readFile(new URL('./upstream.json',import.meta.url),'utf8'));
const assert=(v,m)=>{if(!v)throw new Error(m)};
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function summarize(trace, poolIds, acceptedEndConditions=[]){
  assert(object(trace)&&Array.isArray(trace.steps)&&object(trace.initial?.amounts)&&Array.isArray(trace.invariantViolations),'Invalid upstream trace');
  assert(trace.end&&['steps','endCondition','error'].includes(trace.end.reason),'Incomplete trace');
  const pools={};
  for(const id of poolIds){
    const series=[trace.initial.amounts[id],...trace.steps.map(s=>s.amounts[id])];
    assert(series.every(Number.isFinite),`Missing or invalid pool ${id}`);
    pools[id]={initial:series[0],final:series.at(-1),min:Math.min(...series),max:Math.max(...series),series};
  }
  const end=trace.end;
  const expected=end.reason==='steps'||(end.reason==='endCondition'&&Array.isArray(end.conditions)&&end.conditions.length>0&&end.conditions.every(x=>acceptedEndConditions.includes(x)));
  return {seed:trace.seed,steps:trace.steps.length,end,pools,invariantViolations:trace.invariantViolations,warnings:trace.steps.flatMap(s=>s.warnings??[]),model_ok:expected&&trace.invariantViolations.length===0};
}
async function loadCore(repo){
  const root=await realpath(repo);
  const head=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert(head===upstream.revision,'Mechflow revision mismatch');
  const dirty=execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim();
  assert(!dirty,'Mechflow tracked source modified');
  const pkg=JSON.parse(await readFile(join(root,'packages/core/package.json'),'utf8'));
  assert(pkg.name==='@mechflow/core'&&pkg.version===upstream.version&&pkg.license==='MIT','Upstream identity mismatch');
  const core=await import(pathToFileURL(join(root,upstream.core)).href);
  for(const k of ['parseModelYaml','analyzeModel','simulate'])assert(typeof core[k]==='function',`Missing Mechflow API ${k}`);
  return core;
}
export async function run(repo,file,options){
  assert(object(options),'Options must be an object');
  const allowed=['seed','steps','parameters','strategy','interactive','pools','acceptedEndConditions'];
  assert(Object.keys(options).every(k=>allowed.includes(k)),'Unknown option');
  assert(Number.isSafeInteger(options.seed),'seed required');
  assert(Number.isInteger(options.steps)&&options.steps>=1&&options.steps<=2000,'steps must be 1..2000');
  assert(Array.isArray(options.pools)&&options.pools.length>0&&options.pools.length<=32&&options.pools.every(x=>typeof x==='string'&&x.length>0)&&new Set(options.pools).size===options.pools.length,'Explicit unique pool IDs required');
  assert(options.acceptedEndConditions===undefined||Array.isArray(options.acceptedEndConditions)&&options.acceptedEndConditions.every(x=>typeof x==='string'),'Invalid end conditions');
  assert(options.parameters===undefined||object(options.parameters)&&Object.values(options.parameters).every(Number.isFinite),'Invalid parameters');
  assert(options.strategy===undefined||typeof options.strategy==='string','Strategy must be model ID');
  assert(!(options.strategy!==undefined&&options.interactive!==undefined),'Choose strategy or interactive schedule');
  const path=await realpath(file); assert((await stat(path)).size<=1024*1024,'Model exceeds 1 MiB');
  const text=await readFile(path,'utf8');
  const core=await loadCore(repo); const parsed=core.parseModelYaml(text);
  assert(parsed.ok,JSON.stringify(parsed.errors));
  const model=parsed.model; const report=core.analyzeModel(model);
  assert(object(report.summary)&&Number.isInteger(report.summary.errors),'Invalid analysis output');
  const {pools,acceptedEndConditions,...runOptions}=options;
  const sim=core.simulate(model,runOptions); assert(sim.ok,JSON.stringify(sim.errors));
  const summary=summarize(sim.trace,pools,acceptedEndConditions);
  return {status:'model_completed',revision:upstream.revision,model_sha256:createHash('sha256').update(text).digest('hex'),analysis:report,simulation:summary,model_ok:summary.model_ok&&report.summary.errors===0,gameplay_verified:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [repo,file,raw]=process.argv.slice(2);assert(repo&&file&&raw,'Usage: node runner.mjs REPO MODEL OPTIONS.json');
  const result=await run(repo,file,JSON.parse(await readFile(raw,'utf8')));
  console.log(JSON.stringify(result));
}
