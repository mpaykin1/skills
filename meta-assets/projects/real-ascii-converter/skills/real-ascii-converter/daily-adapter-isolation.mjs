// Real ASCII daily adapter runner. The accepted Island is a separate global gate.
import {readdir, mkdir, stat, lstat, cp, readFile, writeFile, appendFile, mkdtemp, rename, rm} from 'node:fs/promises';
import {resolve, join, dirname, basename} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {fork} from 'node:child_process';

async function inspectTree(root) {
  if (!(await lstat(root)).isDirectory()) throw Error('Candidate is not a directory');
  for (const item of await readdir(root, {withFileTypes:true})) {
    const path = join(root,item.name);
    if (item.isDirectory()) await inspectTree(path);
    else if (!item.isFile()) throw Error('Unsupported candidate entry: '+item.name);
  }
}
async function inspectHtml(candidate) {
  await inspectTree(candidate);
  const html = join(candidate,'index.html');
  const meta = await stat(html);
  if (!meta.isFile() || !meta.size || !/<html[\s>]/i.test(await readFile(html,'utf8'))) throw Error('Missing playable HTML');
}
const safeId = id => /^[a-z0-9][a-z0-9-]*$/.test(id) && id !== 'island';
const message = error => String(error?.message ?? error).replace(/[\r\n\x00-\x1f]/g,' ').slice(0,1000);

async function adapterWorker(runner, context) {
  let phase='import';
  const step = next => { phase=next; process.send?.({phase}); };
  try {
    step('import');
    const {build,verify}=await import(pathToFileURL(runner).href);
    if(typeof build!=='function'||typeof verify!=='function') throw Error('Missing build/verify');
    step('build'); await build(context); await inspectHtml(context.candidate);
    step('verify'); if(await verify(context)!==true) throw Error('Gate did not explicitly pass');
    await inspectHtml(context.candidate);
    await new Promise((ok,fail)=>process.send({ok:true},err=>err?fail(err):ok()));
  } catch(error) {
    await new Promise((ok,fail)=>process.send({ok:false,phase,reason:message(error)},err=>err?fail(err):ok()));
    process.exitCode=1;
  } finally { if(process.connected) process.disconnect(); }
}
function runWorker(runner,context,timeoutMs) {
  return new Promise(resolveResult=>{
    const group=process.platform!=='win32';
    const child=fork(fileURLToPath(import.meta.url),['--worker',runner,JSON.stringify(context)],{detached:group,stdio:['ignore','inherit','inherit','ipc']});
    let phase='import', receipt, timedOut=false, settled=false;
    const finish=result=>{if(settled)return;settled=true;clearTimeout(timer);resolveResult(result);};
    const timer=setTimeout(()=>{
      timedOut=true;
      try { if(group && child.pid) process.kill(-child.pid,'SIGKILL'); else child.kill('SIGKILL'); }
      catch { child.kill('SIGKILL'); }
    },timeoutMs);
    child.on('message',event=>{
      if(!event || typeof event!=='object')return;
      if(['import','build','verify'].includes(event.phase))phase=event.phase;
      if(typeof event.ok==='boolean')receipt=event;
    });
    child.on('error',error=>finish({ok:false,phase,reason:message(error)}));
    child.on('close',(code,signal)=>{
      if(timedOut)finish({ok:false,phase,reason:'Adapter exceeded '+timeoutMs+' ms'});
      else if(code===0 && receipt?.ok===true)finish({ok:true});
      else finish({ok:false,phase,reason:receipt?.ok===false?message(receipt.reason):'Worker exited without successful gate: '+(signal??code)});
    });
  });
}

export async function runDailyAdapters({directory, checks, green, summaryPath=process.env.GITHUB_STEP_SUMMARY, timeoutMs=Number(process.env.REAL_ASCII_ADAPTER_TIMEOUT_MS??300000)}) {
  if (!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>600000) throw Error('Invalid adapter timeout');
  directory=resolve(directory); checks=resolve(checks); green=resolve(green);
  if (checks===green || checks.startsWith(green+'/') || green.startsWith(checks+'/')) throw Error('Checks and green roots must be disjoint');
  await mkdir(checks,{recursive:true}); await mkdir(green,{recursive:true});
  // Never accept stale or partially copied games as a successful publication.
  if ((await readdir(green)).some(name=>name!=='island')) throw Error('Green root is not fresh');
  let entries;
  try { entries=await readdir(directory,{withFileTypes:true}); }
  catch(e) { if(e.code!=='ENOENT') throw e; entries=[]; }
  const inventory=new Map();
  for(const entry of entries) {
    if(!entry.name.endsWith('.mjs')) continue;
    const ci=entry.name.endsWith('.ci.mjs'), id=entry.name.slice(0,ci?-7:-4);
    const pair=inventory.get(id)??{};
    pair[ci?'runner':'adapter']=entry; inventory.set(id,pair);
  }
  const results=[];
  for(const [id,pair] of [...inventory].sort(([a],[b])=>a.localeCompare(b))) {
    let phase='inventory', stage;
    try {
      if(!safeId(id)) throw Error('Invalid or reserved game ID');
      if(!pair.adapter?.isFile() || !pair.runner?.isFile()) throw Error('Missing regular adapter or CI runner');
      const work=await mkdtemp(join(checks,id+'-'));
      const candidate=join(work,'candidate'), diagnostics=join(work,'diagnostics');
      await mkdir(candidate); await mkdir(diagnostics);
      phase='worker';
      const context={adapter:join(directory,pair.adapter.name),candidate,diagnostics};
      const result=await runWorker(join(directory,pair.runner.name),context,timeoutMs);
      if(result.ok!==true){phase=result.phase;throw Error(result.reason);}
      phase='stage'; await inspectHtml(candidate);
      // Stage outside green; only the final atomic rename makes a game publishable.
      stage=await mkdtemp(join(dirname(green),'.'+basename(green)+'-stage-'));
      const payload=join(stage,'payload');
      await cp(candidate,payload,{recursive:true,force:false,errorOnExist:true});
      await inspectHtml(payload);
      phase='publish'; await rename(payload,join(green,id));
      results.push({id,status:'green'});
    } catch(error) {
      results.push({id,status:'red',phase,reason:message(error)});
    } finally { if(stage) await rm(stage,{recursive:true,force:true}); }
  }
  const report={green:results.filter(x=>x.status==='green').length,red:results.filter(x=>x.status==='red').length,results};
  await writeFile(join(checks,'daily-adapters-result.json'),JSON.stringify(report,null,2)+'\n');
  const summary=['## Additional Real ASCII adapters',`Green: ${report.green}; red: ${report.red}`,...results.map(x=>x.status==='green'?`- GREEN: ${x.id}`:`- RED: ${x.id.replace(/[^a-zA-Z0-9_-]/g,'?')} (${x.phase}): ${x.reason.replace(/[<>&`]/g,'?')}`)].join('\n')+'\n';
  if(summaryPath) await appendFile(summaryPath,summary);
  console.log(summary);
  return report;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if(process.argv[2]==='--worker') {
    if(!process.send) throw Error('Worker must have IPC');
    await adapterWorker(process.argv[3],JSON.parse(process.argv[4]));
  } else {
    const [checks,green]=process.argv.slice(2);
    if(!checks||!green) throw Error('Usage: node daily-adapter-isolation.mjs CHECKS GREEN');
    await runDailyAdapters({directory:fileURLToPath(new URL('./adapters/',import.meta.url)),checks,green});
  }
}
