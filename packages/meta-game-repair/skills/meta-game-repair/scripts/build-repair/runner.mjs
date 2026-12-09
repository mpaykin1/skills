import assert from 'node:assert/strict';
import { realpath, readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { resolve, relative, isAbsolute, dirname, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
const VERSION='0.25.12';
const inside=(root,path)=>{const r=relative(root,path);return r===''||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function validateOptions(o){
 assert(o&&typeof o==='object'&&!Array.isArray(o),'options object required');
 for(const k of Object.keys(o))assert(['root','entry','out','target','format'].includes(k),'unsupported option: '+k);
 for(const k of ['root','entry','out'])assert(typeof o[k]==='string'&&o[k].length>0,'missing '+k);
 assert(isAbsolute(o.root)&&isAbsolute(o.out),'absolute root and output required');
 assert(!isAbsolute(o.entry)&&/\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/.test(o.entry),'relative JS/TS entry required');
 assert(inside(resolve(o.root),resolve(o.root,o.entry)),'entry escapes root');
 const target=o.target??'es2020';assert(/^(es201[5-9]|es202[0-5]|esnext)$/.test(target),'explicit supported target required');
 const format=o.format??'esm';assert(['esm','iife'].includes(format),'unsupported format');
 return {...o,target,format};
}
export async function run(options){
 const o=validateOptions(options),root=await realpath(o.root),entry=await realpath(resolve(root,o.entry));
 assert(inside(root,entry)&&(await stat(entry)).isFile(),'entry outside authorized source');
 const parent=await realpath(dirname(o.out)),out=resolve(parent,relative(dirname(o.out),o.out));
 assert(!inside(root,out)&&!inside(out,root),'output must be separate from source');
 const esbuild=await import('esbuild');assert.equal(esbuild.version,VERSION,'unexpected esbuild version');
 // Resolve through esbuild, then validate the resolved location before it can load.
 const restrict={name:'authorized-source-only',setup(build){
  build.onResolve({filter:/.*/},async args=>{
   if(args.pluginData?.authorizedResolve)return;
   const r=await build.resolve(args.path,{importer:args.importer,namespace:args.namespace,resolveDir:args.resolveDir,kind:args.kind,pluginData:{authorizedResolve:true}});
   if(r.errors.length)return {errors:r.errors,warnings:r.warnings};
   if(r.external||!r.path||r.namespace!=='file')return {errors:[{text:'Non-local dependency requires original project build: '+args.path}]};
   const p=await realpath(r.path);
   if(!inside(root,p))return {errors:[{text:'Dependency outside authorized source: '+args.path}]};
   return {path:p,namespace:'file',warnings:r.warnings,sideEffects:r.sideEffects,suffix:r.suffix};
  });
 }};
 const common={absWorkingDir:root,entryPoints:[entry],bundle:true,platform:'browser',format:o.format,target:o.target,write:false,metafile:true,outfile:join(root,'__mgr_candidate__.js'),logLevel:'silent',legalComments:'inline',plugins:[restrict],splitting:false};
 const base=await esbuild.build({...common,minify:false,treeShaking:false});
 const candidate=await esbuild.build({...common,minify:true,treeShaking:true});
 for(const r of [base,candidate])assert(r.outputFiles.length===1&&r.outputFiles[0].path.endsWith('.js'),'multiple outputs: retain native build pipeline');
 const collect=async result=>{const inputs=[];for(const [name,info] of Object.entries(result.metafile.inputs)){
  const path=await realpath(resolve(root,name));assert(inside(root,path),'unexpected input outside source');
  const b=await readFile(path);inputs.push({path:relative(root,path),bytes:b.length,sha256:sha(b),imports:info.imports});
 }return inputs;};
 const a=await collect(base),b=await collect(candidate),bb=base.outputFiles[0].contents,cb=candidate.outputFiles[0].contents;
 const byPath=new Map(a.map(x=>[x.path,x.sha256]));for(const x of b)if(byPath.has(x.path))assert.equal(byPath.get(x.path),x.sha256,'source changed between builds');
 const metrics=x=>({bytes:x.length,gzipBytes:gzipSync(x).length,sha256:sha(x)});
 await mkdir(out);await writeFile(join(out,'candidate.js'),cb,{flag:'wx'});
 return {version:VERSION,status:'candidate-only',target:o.target,format:o.format,baseline:metrics(bb),candidate:metrics(cb),inputs:b,output:'candidate.js',warnings:[...base.warnings,...candidate.warnings].map(w=>w.text),metafile:candidate.metafile,requiresBrowserValidation:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{const r=await run(JSON.parse(process.argv[2]??'{}'));console.log(JSON.stringify(r));}catch(e){console.error(e.message);process.exitCode=1;}
}
