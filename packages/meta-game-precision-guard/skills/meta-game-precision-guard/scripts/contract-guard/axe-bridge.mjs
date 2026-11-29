import axe from 'axe-core';
import {makePlan} from './runner.mjs';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const VERSION='4.14.1';
const TAGS=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];
const read=async p=>{const b=await readFile(resolve(p));if(b.length>8_000_000)throw Error('Input exceeds 8 MB');return JSON.parse(b);};
const key=(c,s)=>JSON.stringify([c,s]);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const compact=r=>({id:r.id,impact:r.impact,description:r.description,help:r.help,
  nodes:r.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary??null,impact:n.impact??null}))});
export async function auditPage(page){
  if(axe.version!==VERSION||typeof axe.source!=='string'||!axe.source)throw Error('Wrong or missing axe-core');
  if(!page||typeof page.evaluate!=='function'||typeof page.addScriptTag!=='function')throw Error('Require real Playwright page');
  // Use only the diagnostic browser context. Do not disable CSP or alter game DOM.
  await page.addScriptTag({content:axe.source});
  const r=await page.evaluate(async ({version,tags})=>{
    if(globalThis.axe?.version!==version)throw Error('axe injection unavailable');
    const result=await globalThis.axe.run(document,{runOnly:{type:'tag',values:tags}});
    const viewport={width:innerWidth,height:innerHeight};
    return {result,viewport,canvasCount:document.querySelectorAll('canvas').length,
      frameCount:document.querySelectorAll('iframe,frame').length};
  },{version:VERSION,tags:TAGS});
  const result=r.result;
  if(result.testEngine?.version!==VERSION||!Array.isArray(result.passes)||!Array.isArray(result.violations)||!Array.isArray(result.incomplete)||!Array.isArray(result.inapplicable))
    throw Error('Invalid axe result');
  if(result.passes.length+result.violations.length+result.incomplete.length===0)throw Error('No applicable axe rules executed');
  return {status:result.violations.length?'DOM_VIOLATIONS_RUNTIME_UNVERIFIED':
    result.incomplete.length?'DOM_MANUAL_REVIEW_REQUIRED':'DOM_SCAN_NO_VIOLATIONS_RUNTIME_UNVERIFIED',
    version:VERSION,tags:TAGS,viewport:r.viewport,canvasCount:r.canvasCount,frameCount:r.frameCount,
    passedRules:result.passes.map(x=>x.id),inapplicableRules:result.inapplicable.map(x=>x.id),
    violations:result.violations.map(compact),incomplete:result.incomplete.map(compact),
    manualRequired:['actual keyboard/touch operation','focus order and restoration','canvas/WebGL contrast and visible text',
      'control overlap and reachable targets','motion and audio cues','unscanned frame content','art direction']};
}
async function main(){
  if(process.argv.length!==8)throw Error('Usage: node axe-bridge.mjs approved-contracts.json graph-result.json trusted-adapter.mjs modelId edge|goal pathId');
  const [contractPath,graphPath,adapterPath,modelId,kind,pathId]=process.argv.slice(2);
  if(!['edge','goal'].includes(kind))throw Error('Choose edge or goal');
  const plan=makePlan(await read(contractPath)),graph=await read(graphPath);
  for(const k of ['game','revision','contractHash'])if(plan[k]!==graph[k])throw Error('Graph/plan identity mismatch '+k);
  if(!['GRAPH_GAPS_RUNTIME_UNVERIFIED','GRAPH_PLANNED_RUNTIME_UNVERIFIED'].includes(graph.status))throw Error('Expected actual graph bridge result');
  const matches=graph.results.filter(x=>x.modelId===modelId);
  if(matches.length!==1)throw Error('Unknown/duplicate graph model');
  const model=matches[0],paths=kind==='edge'?model.edgePaths:model.goalPaths;
  const selected=paths.filter(x=>(kind==='edge'?x.edgeId:x.goal)===pathId);
  if(selected.length!==1||selected[0].steps.length>64)throw Error('Unknown, ambiguous or over-budget path');
  const cases=new Map(plan.cases.map(c=>[key(c.contractId,c.scenarioId),c]));
  const steps=selected[0].steps;
  let at=model.initial.id;
  for(const step of steps){
    const s=step.scenario,c=cases.get(key(s.contractId,s.scenarioId));
    if(!c||!equal(c,s)||step.from.id!==at)throw Error('Stale/noncontiguous scenario path');
    at=step.to.id;
  }
  if(kind==='goal'&&at!==pathId)throw Error('Path does not reach declared goal');
  if(kind==='edge'&&steps.at(-1)?.edgeId!==pathId)throw Error('Path does not exercise declared edge');
  const adapter=(await import(pathToFileURL(resolve(adapterPath)).href)).default;
  if(typeof adapter?.create!=='function')throw Error('Trusted real game adapter required');
  const game=await adapter.create({game:plan.game,revision:plan.revision,contractHash:plan.contractHash,modelId,pathId,kind});
  const scans=[];
  try{
    for(const method of ['act','snapshot','assertState','assertScenario','settle','close'])
      if(typeof game?.[method]!=='function')throw Error('Missing adapter method '+method);
    const capture=async (state,where)=>{
      const before=await game.snapshot();
      if(await game.assertState(state,before)!==true)throw Error('Expected independent state not observed: '+state.id);
      const scan=await auditPage(game.page);
      const after=await game.snapshot();
      if(await game.assertState(state,after)!==true)throw Error('Audit changed or outlived expected state: '+state.id);
      scans.push({stateId:state.id,where,...scan});
    };
    await game.settle(model.initial);
    await capture(model.initial,'initial');
    for(const step of steps){
      const before=await game.snapshot();
      if(await game.assertState(step.from,before)!==true)throw Error('Edge precondition mismatch '+step.edgeId);
      for(const action of step.scenario.actions)await game.act(action);
      await game.settle(step.to);
      const after=await game.snapshot();
      if(await game.assertScenario({scenario:step.scenario,before,after})!==true)throw Error('Observed scenario mismatch '+step.edgeId);
      await capture(step.to,step.edgeId);
    }
  }finally{
    if(typeof game?.close==='function')await game.close();
  }
  const violations=scans.some(s=>s.violations.length);
  console.log(JSON.stringify({game:plan.game,revision:plan.revision,contractHash:plan.contractHash,
    graphModelHash:graph.modelHash,modelId,kind,pathId,status:violations?'DOM_VIOLATIONS_RUNTIME_UNVERIFIED':'DOM_PATH_SCANNED_RUNTIME_UNVERIFIED',scans},null,2));
  if(violations)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
  main().catch(e=>{console.error(e.message);process.exitCode=2;});
