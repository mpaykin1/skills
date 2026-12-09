import {readFileSync,realpathSync,statSync} from 'node:fs';
import {resolve,dirname,isAbsolute,relative,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url));
export function summarize(graph){
 if(!Array.isArray(graph?.modules)||graph.modules.length===0||!Array.isArray(graph?.summary?.violations)) throw Error('Incomplete dependency-cruiser result');
 const reverse=new Map(), findings=[];
 for(const m of graph.modules){
  if(typeof m.source!=='string'||!Array.isArray(m.dependencies)) throw Error('Invalid module record');
  for(const d of m.dependencies){
   if(typeof d.resolved==='string'&&!d.couldNotResolve){const a=reverse.get(d.resolved)||new Set();a.add(m.source);reverse.set(d.resolved,a);}
   if(d.couldNotResolve||d.circular) findings.push({kind:d.couldNotResolve?'unresolved':'cycle',from:m.source,to:d.module,resolved:d.resolved??null,cycle:d.cycle??null});
  }
 }
 for(const f of findings){const seen=new Set([f.from]), queue=[[f.from,0]];while(queue.length&&seen.size<200){const [x,n]=queue.shift();if(n>=3)continue;for(const p of reverse.get(x)||[]){if(seen.size>=200)break;if(!seen.has(p)){seen.add(p);queue.push([p,n+1]);}}} f.affectedImporters=[...seen].sort();}
 return {status:'analyzed',modules:graph.modules.length,findings,violations:graph.summary.violations,limitations:['static graph only','aliases, dynamic imports and external assets require runtime corroboration','affected importers are bounded hints, not proof']};
}
export function scan(root,entries){
 const cwd=realpathSync(root); if(!statSync(cwd).isDirectory()||!entries.length)throw Error('Explicit project directory and entry paths required');
 const targets=entries.map(x=>{const p=realpathSync(resolve(cwd,x)),r=relative(cwd,p);if(!r||r==='..'||r.startsWith('..'+sep)||isAbsolute(r))throw Error('Entry must be inside project');return p;});
 const base=resolve(here,'node_modules/dependency-cruiser');const pkg=JSON.parse(readFileSync(resolve(base,'package.json'),'utf8'));if(pkg.version!=='16.10.4')throw Error('Unexpected dependency-cruiser version');
 const bin=typeof pkg.bin==='string'?pkg.bin:pkg.bin?.depcruise??pkg.bin?.['dependency-cruiser'];if(!bin)throw Error('Missing upstream executable');
 const run=spawnSync(process.execPath,[resolve(base,bin),'--config',resolve(here,'rules.json'),'--output-type','json',...targets],{cwd,encoding:'utf8',timeout:120000,maxBuffer:32*1024*1024,shell:false});
 if(run.error||run.signal||![0,1].includes(run.status))throw Error('Cruise failed: '+(run.error?.message||run.stderr||run.signal||run.status));
 const result=summarize(JSON.parse(run.stdout));if(run.status===1&&!result.violations.length)throw Error('Nonzero exit without findings');return {...result,toolVersion:pkg.version,exitCode:run.status};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const [root,...entries]=process.argv.slice(2);if(!root)throw Error('Usage: node runner.mjs /project src/index.js');const result=scan(root,entries);console.log(JSON.stringify(result));if(result.findings.some(f=>f.kind==='unresolved'))process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
