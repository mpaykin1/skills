// Read-only TypeScript AST inventory of direct, top-level const/let string initializers.
const fs=require('node:fs');
const ts=require(process.env.PG_TYPESCRIPT || 'typescript');
if(ts.version!=='5.8.3') throw Error('expected pinned TypeScript 5.8.3');
const source=fs.readFileSync(process.argv[2],'utf8');
const names=new Set(JSON.parse(process.argv[3]));
const ast=ts.createSourceFile('inline.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
if(ast.parseDiagnostics.length) throw Error('JavaScript parse diagnostics: '+ast.parseDiagnostics.length);
const rows=[];
for(const stmt of ast.statements){
 if(!ts.isVariableStatement(stmt)||!(stmt.declarationList.flags&(ts.NodeFlags.Const|ts.NodeFlags.Let)))continue;
 for(const d of stmt.declarationList.declarations){
  if(!ts.isIdentifier(d.name)||!names.has(d.name.text)||!d.initializer||!ts.isStringLiteral(d.initializer))continue;
  const a=d.initializer.getStart(ast),b=d.initializer.end,lit=source.slice(a,b),q=lit[0];
  if(!['"',"'"].includes(q)||lit.at(-1)!==q||!/^[A-Za-z0-9+/]+={0,2}$/.test(lit.slice(1,-1))||(b-a-2)%4!==0)continue;
  rows.push({name:d.name.text,start:Buffer.byteLength(source.slice(0,a+1)),end:Buffer.byteLength(source.slice(0,b-1))});
 }
}
console.log(JSON.stringify(rows));
