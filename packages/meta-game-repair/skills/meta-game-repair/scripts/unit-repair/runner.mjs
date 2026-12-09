import {spawnSync} from 'node:child_process';
import {readFileSync,realpathSync,statSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
const here=dirname(fileURLToPath(import.meta.url));
function inside(root,p){const r=relative(root,p);return !!r&&r!=='..'&&!r.startsWith('..'+sep)&&!isAbsolute(r)}
function file(root,p){const f=realpathSync(resolve(root,p));if(!inside(root,f)||!statSync(f).isFile())throw Error('Expected authorized file inside root');return f;}
export function summarize(report,targets,root){
 if(!Array.isArray(report?.testResults)||!Number.isInteger(report.numTotalTests)||report.numTotalTests<1||!Number.isInteger(report.numPassedTests)||!Number.isInteger(report.numFailedTests))throw Error('Incomplete or empty Vitest result');
 const suites=report.testResults.map(s=>{if(typeof s.name!=='string'||!Array.isArray(s.assertionResults))throw Error('Malformed suite');return {file:realpathSync(resolve(root,s.name)),status:s.status,passed:s.assertionResults.filter(x=>x.status==='passed').length,failed:s.assertionResults.filter(x=>x.status==='failed').length};});
 const missing=targets.filter(t=>!suites.some(s=>s.file===t&&s.passed+s.failed>0));
 const unexpected=suites.filter(s=>!targets.includes(s.file)).map(s=>s.file);
 return {status:missing.length||unexpected.length?'incomplete':report.success===true&&report.numFailedTests===0&&report.numPassedTests>0?'passed':'failed',total:report.numTotalTests,passed:report.numPassedTests,failed:report.numFailedTests,missing,unexpected,suites};
}
export function run(root,config,paths){
 root=realpathSync(root);if(!statSync(root).isDirectory()||!paths.length||paths.length>50)throw Error('Specify an authorized root, config and 1–50 suites');
 config=file(root,config);const targets=[...new Set(paths.map(p=>file(root,p)))];
 const base=resolve(here,'node_modules/vitest');const pkg=JSON.parse(readFileSync(resolve(base,'package.json'),'utf8'));if(pkg.version!=='4.1.12')throw Error('Unexpected Vitest version');
 const bin=typeof pkg.bin==='string'?pkg.bin:pkg.bin?.vitest;if(!bin)throw Error('Vitest binary missing');
 const temp=mkdtempSync(resolve(tmpdir(),'meta-repair-vitest-'));const output=resolve(temp,'result.json');
 try{
 const child=spawnSync(process.execPath,[resolve(base,bin),'run','--root',root,'--config',config,'--reporter=json','--outputFile',output,'--api=false','--ui=false','--passWithNoTests=false','--maxWorkers=2',...targets.map(t=>relative(root,t).split(sep).join('/'))],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024,shell:false});
 if(child.error||child.signal||![0,1].includes(child.status))throw Error('Vitest execution failed: '+(child.error?.message||child.signal||child.status));
 const result=summarize(JSON.parse(readFileSync(output,'utf8')),targets,root);if(child.status!==0&&result.status==='passed')result.status='incomplete';return {...result,exitCode:child.status,toolVersion:pkg.version};
 }finally{rmSync(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const [root,config,...paths]=process.argv.slice(2);const result=run(root,config,paths);console.log(JSON.stringify(result));if(result.status!=='passed')process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
