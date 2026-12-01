import {createInterface} from 'node:readline';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const stdout=process.stdout.write.bind(process.stdout);
console.log=(...args)=>console.error(...args);
const send=x=>stdout(JSON.stringify(x)+'\n');
const args=process.argv.slice(2);
let game, model, before, view, seq=[];
async function bounded(fn){let timer;try{return await Promise.race([Promise.resolve().then(fn),new Promise((_,rej)=>{timer=setTimeout(()=>rej(new Error('adapter operation timeout')),10000)})]);}finally{clearTimeout(timer)}}
async function close(){if(game){await bounded(()=>game.close());game=null;}}
try{
  assert(args.length===1,'absolute authorized adapter required');
  const adapter=(await import(pathToFileURL(resolve(args[0])).href)).default;
  for(const k of ['create','initialModel','stepModel','check','explore'])assert.equal(typeof adapter[k],'function',k);
  game=await bounded(()=>adapter.create());
  model=await bounded(()=>adapter.initialModel());
  before=await bounded(()=>game.snapshot());
  await bounded(()=>adapter.check({model,before:null,after:before,action:null}));
  async function observe(){
    const v=await bounded(()=>adapter.explore({snapshot:before,model}));
    assert(typeof v.stateKey==='string'&&v.stateKey.length>0&&v.stateKey.length<=512);
    assert(typeof v.goal==='boolean'&&typeof v.oracle==='boolean');
    assert(Array.isArray(v.actions)&&v.actions.length<=64);
    const ids=new Set();
    for(const a of v.actions){assert(typeof a.id==='string'&&a.id.length>0&&a.id.length<=128&&!ids.has(a.id));ids.add(a.id);assert(a.action!==undefined);JSON.stringify(a.action);assert(Number.isFinite(a.priority));}
    view=v;
    send({type:'observation',stateKey:v.stateKey,goal:v.goal,oracle:v.oracle,actions:v.actions.map(({id,priority})=>({id,priority}))});
  }
  await observe();
  const rl=createInterface({input:process.stdin,crlfDelay:Infinity});
  for await(const line of rl){
    const request=JSON.parse(line);
    if(request.op==='finish'){await close();send({type:'result',status:request.status,sequence:seq});rl.close();break;}
    assert.equal(request.op,'act');assert(!view.goal,'cannot act after reached goal');
    const a=view.actions.find(x=>x.id===request.id);assert(a,'unknown action');
    seq.push(a.action);
    model=await bounded(()=>adapter.stepModel(model,a.action));
    await bounded(()=>game.act(a.action));
    const after=await bounded(()=>game.snapshot());
    await bounded(()=>adapter.check({model,before,after,action:a.action}));
    before=after;await observe();
  }
}catch(e){send({type:'error',status:'adapter_or_invariant_failure',message:String(e.message??e),sequence:seq});process.exitCode=1;}
finally{try{await close();}catch(e){console.error('cleanup failed',e);process.exitCode=1;}}
