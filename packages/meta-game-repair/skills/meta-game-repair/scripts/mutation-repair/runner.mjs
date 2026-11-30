import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,realpathSync,statSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
function inside(root,p){const r=relative(root,p);return !!r&&r!=='..'&&!r.startsWith('..'+sep)&&!isAbsolute(r)}
function file(root,p){const f=realpathSync(resolve(root,p));if(!inside(root,f)||!statSync(f).isFile())throw Error('Expected file within disposable root');return f;}
const rel=(root,p)=>relative(root,p).split(sep).join('/');
function source(root,p){const f=file(root,p);const r=rel(root,f);if(!/^(src|lib|game|modules)\/[a-zA-Z0-9_./-]+\.(js|mjs|cjs|ts|mts|cts|tsx|jsx)$/.test(r)||/(^|\/)(tests?|__tests__|guards?|node_modules|dist|build|vendor|reference|references|shared|bot)(\/|$)|\.(test|spec|config)\./i.test(r))throw Error('Refusing non-production or protected target: '+r);return f;}
export function summarize(report,targets){
 if(!report?.files||typeof report.files!=='object'||Array.isArray(report.files))throw Error('Invalid mutation report');
 const counts={Killed:0,Survived:0,NoCoverage:0,Timeout:0,CompileError:0,RuntimeError:0,Ignored:0,Pending:0};const gaps=[];const seen=new Set();
 for(const [name,entry] of Object.entries(report.files)){
  const normalized=name.replaceAll('\\','/').replace(/^\.\//,'');if(!targets.includes(normalized)||!Array.isArray(entry.mutants))throw Error('Unexpected mutation file: '+name);seen.add(normalized);
  for(const m of entry.mutants){if(!Object.hasOwn(counts,m.status)||!m.location?.start||typeof m.id!=='string')throw Error('Invalid mutant');counts[m.status]++;if(['Survived','NoCoverage'].includes(m.status))gaps.push({file:normalized,id:m.id,location:m.location,mutator:m.mutatorName,replacement:m.replacement,status:m.status});}
 }
 const total=Object.values(counts).reduce((a,b)=>a+b,0);const missing=targets.filter(t=>!seen.has(t));
 const effective=counts.Killed+counts.Survived+counts.NoCoverage;
 return {status:missing.length||!effective||counts.Timeout||counts.CompileError||counts.RuntimeError||counts.Pending||counts.Ignored?'incomplete':gaps.length?'gaps':'covered',counts,total,missing,gaps};
}
export function run(root,config,paths){
 root=realpathSync(root);if(!statSync(root).isDirectory()||existsSync(resolve(root,'.git'))||!paths.length||paths.length>5)throw Error('Use a reviewed disposable non-git copy and 1–5 exact source files');
 const cfg=file(root,config);const targets=[...new Set(paths.map(p=>source(root,p)))];const names=targets.map(p=>rel(root,p));const initial=new Map([...targets,cfg].map(p=>[p,sha(p)]));
 const core=resolve(root,'node_modules/@stryker-mutator/core');
 for(const [pkg,version] of [['@stryker-mutator/core','10.0.0'],['@stryker-mutator/vitest-runner','10.0.0'],['vitest','4.1.12']]){if(JSON.parse(readFileSync(resolve(root,'node_modules',pkg,'package.json'),'utf8')).version!==version)throw Error('Wrong installed version: '+pkg);}
 const manifest=JSON.parse(readFileSync(resolve(core,'package.json'),'utf8'));const bin=resolve(core,manifest.bin.stryker);
 const temp=mkdtempSync(resolve(root,'.meta-mutation-'));const report=resolve(temp,'result.json');const configPath=resolve(temp,'stryker.json');
 try{
  writeFileSync(configPath,JSON.stringify({testRunner:'vitest',plugins:['@stryker-mutator/vitest-runner'],vitest:{configFile:rel(root,cfg),related:false},mutate:names,inPlace:false,incremental:false,concurrency:1,coverageAnalysis:'perTest',reporters:['json'],jsonReporter:{fileName:rel(root,report)},tempDirName:rel(root,resolve(temp,'sandbox')),thresholds:{high:80,low:60,break:null},disableTypeChecks:false,timeoutMS:5000,timeoutFactor:1.5}));
  const env={};for(const k of ['PATH','HOME','TMPDIR','TEMP','TMP','LANG','LC_ALL','SystemRoot','USERPROFILE'])if(process.env[k])env[k]=process.env[k];env.CI='true';
  const child=spawnSync(process.execPath,[bin,'run',configPath],{cwd:root,env,encoding:'utf8',timeout:300000,maxBuffer:8*1024*1024,shell:false});
  if(child.error||child.signal||child.status!==0)throw Error('Stryker failed or timed out: '+(child.error?.message||child.signal||child.status));
  return {...summarize(JSON.parse(readFileSync(report,'utf8')),names),toolVersion:manifest.version};
 }finally{rmSync(temp,{recursive:true,force:true});for(const [p,h] of initial)if(sha(p)!==h)throw Error('Unexpected source/config modification: '+p);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const [flag,root,config,...paths]=process.argv.slice(2);if(flag!=='--disposable')throw Error('Explicit --disposable required');const result=run(root,config,paths);console.log(JSON.stringify(result));if(result.status!=='covered')process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
