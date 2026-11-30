import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep,extname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const sha=x=>createHash('sha256').update(x).digest('hex');
const inside=(root,p)=>{const r=relative(root,p);return r!==''&&!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep)};
const blocked=new Set(['.git','.github','node_modules','dist','build','vendor','reference','guards','meta-bot']);
function sourcePath(root,p){assert(typeof p==='string'&&!isAbsolute(p));const abs=realpathSync(resolve(root,p));assert(inside(root,abs)&&statSync(abs).isFile());assert(!relative(root,abs).split(sep).some(x=>blocked.has(x)),'Protected/generated path');return abs;}
export function prepare(rootPath,plan){
 const root=realpathSync(rootPath);assert(statSync(root).isDirectory());
 assert(Array.isArray(plan.files)&&plan.files.length>0&&plan.files.length<=100,'Explicit source list required');
 const seen=new Set();const files=plan.files.map(f=>{const abs=sourcePath(root,f.file);assert(!seen.has(abs));seen.add(abs);assert(['.ts','.tsx','.mts','.cts','.js','.jsx','.mjs','.cjs'].includes(extname(abs)));assert(statSync(abs).size<=2*1024*1024);const bytes=readFileSync(abs);assert.equal(sha(bytes),f.sha256,'Stale source');return {abs,file:relative(root,abs),sha256:f.sha256};});
 const config=sourcePath(root,plan.tsconfig);assert(extname(config)==='.json');assert.equal(sha(readFileSync(config)),plan.tsconfigSha256,'Stale tsconfig');
 const symbols=plan.symbols??[];assert(Array.isArray(symbols)&&symbols.length<=30);for(const q of symbols){assert(files.some(f=>f.file===q.file));assert(Number.isSafeInteger(q.offset)&&q.offset>=0);assert(typeof q.name==='string'&&q.name.length<=256);}
 return {root,config,files,symbols};
}
export async function run(rootPath,plan){
 const {root,config,files,symbols}=prepare(rootPath,plan);assert.equal(require('ts-morph/package.json').version,'27.0.0');
 const {Project,Node,ts}=await import('ts-morph');
 // Never call save/emit or execute project code. Run in an isolated authorized copy.
 const project=new Project({tsConfigFilePath:config,skipAddingFilesFromTsConfig:true});
 const byFile=new Map(files.map(f=>[f.file,project.addSourceFileAtPath(f.abs)]));
 project.resolveSourceFileDependencies();
 const loc=(sf,start,end)=>{const abs=sf.getFilePath();let actual;try{actual=realpathSync(abs)}catch{return {external:true}};if(!inside(root,actual)||relative(root,actual).split(sep).some(x=>blocked.has(x)))return {external:true};const rel=relative(root,actual);return {file:rel,sha256:sha(readFileSync(actual)),start,end,line:sf.getLineAndColumnAtPos(start).line,column:sf.getLineAndColumnAtPos(start).column};};
 const diagnostics=project.getPreEmitDiagnostics().map(d=>{const sf=d.getSourceFile(),start=d.getStart(),length=d.getLength();return {code:d.getCode(),category:ts.DiagnosticCategory[d.getCategory()],message:ts.flattenDiagnosticMessageText(d.compilerObject.messageText,'\n'),location:sf&&start!==undefined?loc(sf,start,start+(length??0)):null};});
 const references=symbols.map(q=>{const sf=byFile.get(q.file);const node=sf.getDescendantAtPos(q.offset);assert(node&&Node.isIdentifier(node)&&node.getText()===q.name&&node.getStart()===q.offset,'Symbol position mismatch');const defs=node.getDefinitionNodes();const refs=node.findReferencesAsNodes();const places=nodes=>nodes.slice(0,300).map(n=>loc(n.getSourceFile(),n.getStart(),n.getEnd()));return {symbol:q.name,location:loc(sf,node.getStart(),node.getEnd()),type:node.getType().getText(node).slice(0,2000),definitions:places(defs),references:places(refs),referenceCount:refs.length,truncated:refs.length>300||defs.length>300};});
 // Detect changed selected inputs; this is diagnostic only, not a project-wide pass.
 for(const f of files)assert.equal(sha(readFileSync(f.abs)),f.sha256,'Source changed during analysis');assert.equal(sha(readFileSync(config)),plan.tsconfigSha256,'Config changed during analysis');
 return {tool:'ts-morph',version:'27.0.0',compiler:ts.version,scope:'selected roots and resolved dependencies',files:files.map(({file,sha256})=>({file,sha256})),diagnostics:diagnostics.slice(0,1000),diagnosticCount:diagnostics.length,truncated:diagnostics.length>1000,references};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const [root,plan]=process.argv.slice(2);assert(root&&plan,'Usage: node runner.mjs /authorized-copy /plan.json');const result=await run(root,JSON.parse(readFileSync(plan,'utf8')));console.log(JSON.stringify(result));if(result.truncated||result.diagnostics.some(d=>d.category==='Error'))process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
