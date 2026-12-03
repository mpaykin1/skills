// Real ASCII daily adapter runner. The accepted Island is a separate global gate.
import {readdir, mkdir, stat, lstat, cp, readFile, writeFile, appendFile, mkdtemp, rename, rm} from 'node:fs/promises';
import {resolve, join, dirname, basename} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';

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

export async function runDailyAdapters({directory, checks, green, summaryPath=process.env.GITHUB_STEP_SUMMARY}) {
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
      phase='import';
      const {build,verify}=await import(pathToFileURL(join(directory,pair.runner.name)).href);
      if(typeof build!=='function'||typeof verify!=='function') throw Error('Missing build/verify');
      const context={adapter:join(directory,pair.adapter.name),candidate,diagnostics};
      phase='build'; await build(context); await inspectHtml(candidate);
      phase='verify'; if(await verify(context)!==true) throw Error('Gate did not explicitly pass');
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
  const [checks,green]=process.argv.slice(2);
  if(!checks||!green) throw Error('Usage: node daily-adapter-isolation.mjs CHECKS GREEN');
  await runDailyAdapters({directory:fileURLToPath(new URL('./adapters/',import.meta.url)),checks,green});
}
