import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep, dirname, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const hash=s=>createHash('sha256').update(s).digest('hex');
const parsers={'.js':'babel','.mjs':'babel','.cjs':'babel','.jsx':'babel','.ts':'ts','.tsx':'tsx','.mts':'ts','.cts':'ts'};
function inside(root,p){const rel=relative(root,p);return !!rel&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep);}
export function propose(source,plan,jscodeshift){
 assert.equal(hash(source),plan.sha256,'Source hash changed');
 assert(typeof plan.from==='string'&&plan.from.length&&typeof plan.to==='string'&&plan.to.length&&plan.to!==plan.from,'Distinct exact specifiers required');
 assert(Number.isSafeInteger(plan.expected)&&plan.expected>0&&plan.expected<=10,'Expected match count required');
 assert(['babel','ts','tsx'].includes(plan.parser),'Explicit parser required');
 const j=jscodeshift.withParser(plan.parser), root=j(source);
 const matches=[];
 for(const type of [j.ImportDeclaration,j.ExportNamedDeclaration,j.ExportAllDeclaration]){
  root.find(type).forEach(p=>{if(p.node.source?.value===plan.from)matches.push(p.node.source);});
 }
 assert.equal(matches.length,plan.expected,'Unexpected AST match count: refuse mutation');
 for(const lit of matches){lit.value=plan.to;if(lit.extra){delete lit.extra.raw;delete lit.extra.rawValue;}if('raw' in lit)delete lit.raw;}
 const candidate=root.toSource();
 const parsed=j(candidate);let oldCount=0,newCount=0;
 for(const type of [j.ImportDeclaration,j.ExportNamedDeclaration,j.ExportAllDeclaration]){
  parsed.find(type).forEach(p=>{if(p.node.source?.value===plan.from)oldCount++;if(p.node.source?.value===plan.to)newCount++;});
 }
 assert.equal(oldCount,0,'Old import remains');assert(newCount>=plan.expected,'New import absent');assert.notEqual(candidate,source);
 return {candidate,originalSHA256:hash(source),candidateSHA256:hash(candidate),changed:matches.length};
}
export function run(rootPath,planPath,outputPath){
 const root=realpathSync(rootPath); assert(statSync(root).isDirectory());
 const plan=JSON.parse(readFileSync(planPath,'utf8')); assert(typeof plan.file==='string'&&!isAbsolute(plan.file));
 const file=realpathSync(resolve(root,plan.file));assert(inside(root,file)&&statSync(file).isFile(),'File must be in authorized project');
 assert(!relative(root,file).split(sep).some(s=>['.git','node_modules','dist','build','vendor'].includes(s)),'Protected or generated path');
 assert(parsers[extname(file)],'Only JS/TS source accepted');assert.equal(plan.parser,parsers[extname(file)]);
 const output=resolve(outputPath),parent=realpathSync(dirname(output));
 assert(parent!==root&&!inside(root,parent),'Output must be outside project');
 const pkg=require('jscodeshift/package.json');assert.equal(pkg.version,'17.3.0','Unexpected upstream version');
 const result=propose(readFileSync(file,'utf8'),plan,require('jscodeshift'));
 writeFileSync(output,result.candidate,{encoding:'utf8',flag:'wx'});
 return {file,output,originalSHA256:result.originalSHA256,candidateSHA256:result.candidateSHA256,changed:result.changed,toolVersion:pkg.version};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{const [root,plan,out]=process.argv.slice(2);assert(root&&plan&&out,'Usage: node runner.mjs /project /plan.json /outside/candidate.js');console.log(JSON.stringify(run(root,plan,out)));}catch(e){console.error(e.message);process.exitCode=2;}}
