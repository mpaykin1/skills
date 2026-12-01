import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync,statSync,writeFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,extname,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const sha=s=>createHash('sha256').update(s).digest('hex');
const inside=(root,p)=>{const x=relative(root,p);return !!x&&!isAbsolute(x)&&x!=='..'&&!x.startsWith('..'+sep)};
const allowedFix=new Set(['no-extra-boolean-cast','no-useless-escape']);
const blocked=new Set(['.git','.github','node_modules','dist','build','vendor','tests','test','__tests__','meta-bot','guards','reference']);
const runtimeNames={browser:'window document navigator location history screen performance console requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval fetch URL URLSearchParams Blob File FileReader Image Audio AudioContext WebGLRenderingContext WebGL2RenderingContext HTMLCanvasElement HTMLElement Event CustomEvent KeyboardEvent PointerEvent TouchEvent ResizeObserver IntersectionObserver MutationObserver localStorage sessionStorage indexedDB crypto atob btoa structuredClone WebSocket Worker self globalThis AbortController TextEncoder TextDecoder devicePixelRatio innerWidth innerHeight matchMedia addEventListener removeEventListener',worker:'self postMessage onmessage close importScripts fetch console performance setTimeout clearTimeout setInterval clearInterval URL Blob crypto structuredClone TextEncoder TextDecoder WebSocket OffscreenCanvas AbortController',node:'process Buffer global console setImmediate clearImmediate setTimeout clearTimeout setInterval clearInterval URL URLSearchParams fetch TextEncoder TextDecoder AbortController'};
export function prepare(rootPath,plan){
 const root=realpathSync(rootPath);assert(statSync(root).isDirectory());
 assert(Array.isArray(plan.files)&&plan.files.length>0&&plan.files.length<=100,'Explicit file list (1–100) required');
 const seen=new Set();const entries=plan.files.map(f=>{
  assert(typeof f.file==='string'&&!isAbsolute(f.file));const abs=realpathSync(resolve(root,f.file));const rel=relative(root,abs);
  assert(inside(root,abs)&&statSync(abs).isFile(),'Source outside authorized project');
  assert(!rel.split(sep).some(x=>blocked.has(x)),'Protected/generated path');
  assert(!seen.has(abs),'Duplicate source');seen.add(abs);
  assert(['.js','.mjs','.cjs'].includes(extname(abs)),'JS only; use the existing project parser for TS/JSX/HTML');
  assert(statSync(abs).size<=2*1024*1024,'Source exceeds 2 MiB');
  assert(['script','module','commonjs'].includes(f.sourceType),'Explicit sourceType required');
  assert(['browser','worker','node','none'].includes(f.runtime),'Explicit runtime required');
  const source=readFileSync(abs,'utf8');assert.equal(sha(source),f.sha256,'Source changed');
  const globals=Object.fromEntries((runtimeNames[f.runtime]??'').split(' ').filter(Boolean).map(k=>[k,'readonly']));
  if(f.sourceType==='commonjs')for(const k of ['require','module','exports','__dirname','__filename'])globals[k]='readonly';
  const extra=f.globals??{};assert(extra&&typeof extra==='object'&&!Array.isArray(extra));
  for(const [k,v] of Object.entries(extra)){assert(/^[A-Za-z_$][\w$]*$/.test(k)&&!['__proto__','constructor','prototype'].includes(k));assert(['readonly','writable'].includes(v));globals[k]=v;}
  return {rel,source,globals,sourceType:f.sourceType,sha256:f.sha256};
 });return {root,entries};
}
export async function run(rootPath,plan,outputPath){
 const {root,entries}=prepare(rootPath,plan);const fixes=plan.fixRules??[];
 assert(Array.isArray(fixes)&&fixes.every(x=>allowedFix.has(x)),'Only explicitly allowed fixes');
 if(fixes.length)assert(entries.length===1&&outputPath,'Fix candidate requires one file and external output');
 else assert(!outputPath,'No output path in read-only mode');
 const versions=['eslint','@eslint/js'].map(n=>require(n+'/package.json').version);assert(versions.every(v=>v==='9.39.1'),'Unexpected ESLint version');
 const {ESLint}=await import('eslint');const {default:js}=await import('@eslint/js');
 const results=[];
 for(const e of entries){
  const config={files:['**/*.{js,mjs,cjs}'],languageOptions:{ecmaVersion:'latest',sourceType:e.sourceType,globals:e.globals},rules:{...js.configs.recommended.rules,'no-unused-vars':'warn','no-extra-boolean-cast':'error','no-useless-escape':'error'}};
  const opts={cwd:root,overrideConfigFile:true,overrideConfig:[config],ignore:false,allowInlineConfig:false};
  const base=new ESLint(opts);const [before]=await base.lintText(e.source,{filePath:resolve(root,e.rel)});
  assert(before&&Array.isArray(before.messages),'Missing ESLint output');
  const summarize=r=>({errors:r.errorCount,warnings:r.warningCount,fatal:r.fatalErrorCount,messages:r.messages.map(m=>({ruleId:m.ruleId,severity:m.severity,fatal:!!m.fatal,line:m.line,column:m.column,endLine:m.endLine,endColumn:m.endColumn,message:m.message,fixable:!!m.fix}))});
  const result={file:e.rel,sha256:e.sha256,...summarize(before)};
  if(fixes.length&&!before.fatalErrorCount){
   const engine=new ESLint({...opts,fix:m=>fixes.includes(m.ruleId)});const [candidate]=await engine.lintText(e.source,{filePath:resolve(root,e.rel)});
   if(candidate.output&&candidate.output!==e.source){
    const [after]=await base.lintText(candidate.output,{filePath:resolve(root,e.rel)});
    assert(after.fatalErrorCount===0&&after.errorCount<=before.errorCount&&after.warningCount<=before.warningCount,'Candidate worsened lint results');
    const out=resolve(outputPath);const parent=realpathSync(dirname(out));assert(parent!==root&&!inside(root,parent),'Candidate outside project only');
    writeFileSync(out,candidate.output,{encoding:'utf8',flag:'wx'});
    result.candidate={path:out,sha256:sha(candidate.output),...summarize(after)};
   }
  }
  results.push(result);
 }
 return {tool:'eslint',version:versions[0],mode:fixes.length?'candidate':'read-only',results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const [root,plan,out]=process.argv.slice(2);assert(root&&plan,'Usage: node runner.mjs /project /plan.json [/outside/candidate.js]');const result=await run(root,JSON.parse(readFileSync(plan,'utf8')),out);console.log(JSON.stringify(result));if(result.results.some(r=>r.fatal||r.errors))process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
