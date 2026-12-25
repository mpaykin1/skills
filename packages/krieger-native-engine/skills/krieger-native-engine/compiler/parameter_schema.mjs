// Original read-only editor schema extractor. Editor limits are not runtime safety guarantees.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
function assessCompatibility(rows){const details=[];for(const o of rows){if(!o.beta)continue;for(const e of o.editors){const delta=(o.beta.convention^e.convention)>>>0,wireMatches=o.beta.packing===e.layout?.packing,flexOnly=delta===0x80000000,handlerMatches=e.init===o.beta.initHandler&&e.exec===o.beta.execHandler;
e.betaCompatibility={wireMatches,conventionXor:delta,flexInputFlagOnly:flexOnly,handlerMatches,mutationAllowed:false,reason:e.exactBetaDeclaration?"matching declaration; runtime/conditional defaults not verified":wireMatches&&flexOnly?"flexible input convention differs; verify graph arity and handler":"serialized layout or handler differs; validate against loader and converter"};
if(!e.exactBetaDeclaration)details.push({id:o.id,hex:o.hex,betaPacking:o.beta.packing,betaConvention:o.beta.convention,editorPacking:e.layout?.packing??null,editorConvention:e.convention,...e.betaCompatibility});}}
return details}

// Pinned editor initialization overrides; not runtime mutation permission.
function classifyDefaultWrites(controls,src){
 const guards={Edit_Bitmap_Light:[524,525,525,false],Edit_Bitmap_Bump:[543,544,544,false],Edit_Bitmap_Bricks:[606,615,618,true],Edit_Mesh_Bend:[1187,1189,1190,false],Edit_Material_Material:[[1500,1501,1501,false],[1583,1585,1588,false]],Edit_Material_Material20:[1668,1670,1683,false],Edit_IPP_Layer2D:[2323,2336,2343,true],Edit_IPP_Viewport:[2242,2244,2245,false]};
 const lines=src.split("\n"),g=guards[controls.function],ranges=g?(Array.isArray(g[0])?g:[g]):[];
 return controls.directWrites.map(w=>{
  if(/==/.test(w.expression)&&lines.slice(w.sourceLine-2,w.sourceLine+1).some(l=>l.includes("EditSetGray")&&l.includes(w.expression)))return {...w,kind:"ui_read_only"};
  const m=w.expression.match(/^\*op->Op\.GetEditPtr([FSU])\((\d+)\)\s*=(?!=)\s*([^;]+);$/);
  const range=ranges.find(([,a,b])=>w.sourceLine>=a&&w.sourceLine<=b);
  if(!m||!range)return {...w,kind:"unresolved"};
  const [guard,start,,neg]=range;
  if(lines[guard-1].trim()!==(neg?"if(!op->SetDefaults)":"if(op->SetDefaults)")||(neg&&!lines.slice(guard,start-1).some(l=>l.trim()==="else")))return {...w,kind:"unresolved"};
  const [,type,offset,raw]=m,token=raw.trim(),isNum=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:f)?$/i.test(token);
  const value=isNum?Number(token.replace(/f$/i,"")):null;
  return {...w,kind:"initialization_override",condition:"SetDefaults",offset:Number(offset),type:type==="F"?"float32":type==="S"?"int32":"uint32",value,symbol:value===null?token:null};
 })
}
export function editorDefaultVector(control,writes,{symbols={}}={}){
 if(!control.literalNumeric)return {ok:false,reason:"not literal numeric"};
 const values=Array(control.zones).fill(control.default);
 for(const w of writes){if(w.kind!=="initialization_override"||w.offset<control.offset||w.offset>=control.offset+control.zones)continue;
 const v=w.value??(Object.hasOwn(symbols,w.symbol)?symbols[w.symbol]:null);
 if(v===null||!Number.isFinite(v)||((control.type==="float32")!==(w.type==="float32"))||(control.type==="int32"&&!Number.isInteger(v)))return {ok:false,reason:"unresolved or incompatible initialization override"};
 values[w.offset-control.offset]=v;
 }
 return {ok:true,values,outsideEditorRange:values.some(v=>v<control.min||v>control.max),scope:"editor initialization only; no runtime write permission"}
}


// Read the flag from the pinned native material header, not a guessed enum.
export function resolveMaterialSymbols(header){
 const matches=[...header.matchAll(/^[ \t]*#define[ \t]+sMTF_MIPMAPS[ \t]+(0x[0-9a-fA-F]+)[ \t]*(?:\/\/[^\r\n]*)?\r?$/gm)];
 if(matches.length!==1||Number(matches[0][1])!==2)throw Error("Unexpected native mipmap definition");
 return {sMTF_MIPMAPS:{value:Number(matches[0][1]),type:"uint32",source:"materials/material11.hpp",line:header.slice(0,matches[0].index).split("\n").length,upstream:"3bf0ff017372e640e966c2785a4d95a998cec242"}};
}
export function resolveInitializationWrites(writes,symbols){
 return writes.map(w=>{
  if(w.kind!=="initialization_override"||!w.symbol)return w;
  const s=Object.hasOwn(symbols,w.symbol)?symbols[w.symbol]:null;
  if(!s||s.type!==w.type||!Number.isInteger(s.value)||s.value<0||s.value>0xffffffff)return {...w,resolved:false};
  return {...w,value:s.value,resolved:true,definition:s};
 });
}

function buildSchema(full,beta,src,header,implementation,materialHeader){
 const symbols=resolveMaterialSymbols(materialHeader);
 const mask=s=>s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,m=>m.startsWith("/")?m.replace(/[^\r\n]/g," "):m);
 const clean=mask(src),line=p=>src.slice(0,p).split("\n").length;
 function end(s,start,open,close){let depth=0;for(let i=start;i<s.length;i++){if(s[i]==='"'||s[i]==="'"){const q=s[i];for(i++;i<s.length;i++){if(s[i]==="\\")i++;else if(s[i]===q)break;}continue}if(s[i]===open)depth++;else if(s[i]===close&&!--depth)return i;}throw Error("unbalanced "+open+" at "+start)}
 function args(s){let out=[],start=0,d=0;for(let i=0;i<s.length;i++){let c=s[i];if(c==="\""||c==="'"){for(i++;i<s.length;i++){if(s[i]==="\\")i++;else if(s[i]===c)break;}continue}if("([{".includes(c))d++;if(")]}".includes(c))d--;if(c===","&&!d){out.push(s.slice(start,i).trim());start=i+1}}if(s.slice(start).trim())out.push(s.slice(start).trim());return out}
 function literal(s){if(s==null)return null;s=s.trim();if(s==="TEXTSIZE")return 9;const sum=s.match(/^(\d+)\s*\+\s*(\d+)$/);if(sum)return Number(sum[1])+Number(sum[2]);if(/^[+-]?0x[\da-f]+[uUlL]*$/i.test(s))return Number(s.replace(/[uUlL]+$/,""));if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?[fFlLuU]*$/i.test(s))return Number(s.replace(/[fFlLuU]+$/,""));return null}
 function str(s){if(typeof s!=="string"||!/^"(?:\\.|[^"\\])*"(?:\s*"(?:\\.|[^"\\])*")*$/.test(s))return null;try{return [...s.matchAll(/"(?:\\.|[^"\\])*"/g)].map(m=>JSON.parse(m[0])).join("")}catch{return null}}
 const numeric=new Set(["EditInt","EditFloat"]),choices=new Set(["EditFlags","EditCycle","EditMask","EditBool","EditRGBA"]),refs=new Set(["EditLink","EditLinkI","EditSpline","EditString","EditText","EditFileName"]),methods=new Set([...numeric,...choices,...refs,"EditBlobSpline","EditBlobPipe"]);
 const functions={};for(const m of clean.matchAll(/\bvoid\s+(Edit_\w+)\s*\([^;{}]*\)\s*\{/g)){let start=m.index+m[0].lastIndexOf("{"),stop=end(clean,start,"{","}");functions[m[1]]={start,stop}}
 const methodContracts={};for(const name of methods){const declaration=header.split("\n").find(x=>new RegExp("\\b"+name+"\\(").test(x));const index=implementation.indexOf("WinPara::"+name+"(");methodContracts[name]={declaration:declaration?.trim()??null,implementationLine:index>=0?implementation.slice(0,index).split("\n").length:null};}
 const cache=new Map();
 function controls(name){if(cache.has(name))return cache.get(name);const fn=functions[name];if(!fn)return null;let body=clean.slice(fn.start+1,fn.stop),fields=[],other=[];
 for(const m of body.matchAll(/\bParaWin\s*->\s*(Edit\w+)\s*\(/g)){const method=m[1];if(!methods.has(method))continue;const at=m.index+m[0].lastIndexOf("("),stop=end(body,at,"(",")"),a=args(body.slice(at+1,stop)),offset=literal(a[1]),zones=numeric.has(method)?literal(a[2]):1,field={method,label:str(a[0]),labelExpression:a[0]??null,offset,offsetExpression:a[1]??null,zones,sourceLine:line(fn.start+1+m.index),args:a,scope:"editor control; conditional/loop context retained in source, not evaluated"};
 if(numeric.has(method)){Object.assign(field,{type:method==="EditInt"?"int32":"float32",default:literal(a[3]),min:literal(a[4]),max:literal(a[5]),step:literal(a[6])??(a[6]==null?(method==="EditInt"?.25:.01):null)})}
 else if(choices.has(method)){Object.assign(field,{type:method==="EditRGBA"?"rgba32":method==="EditBool"?"bool":"uint32",default:literal(a[2]),options:method==="EditBool"?"off|on":str(a[method==="EditMask"?4:3]),min:method==="EditBool"?0:null,max:method==="EditBool"?1:null})}
 else field.type=refs.has(method)?method.slice(4).toLowerCase():"blob";
 field.literalNumeric=numeric.has(method)&&[field.offset,field.zones,field.default,field.min,field.max,field.step].every(Number.isFinite)&&field.zones>0;
 fields.push(field);
 }
 for(const m of body.matchAll(/(?:\*\s*)?(?:op->Op\.)?GetEditPtr[FSU]\s*\([^;\n]*?\)\s*=\s*[^;\n]+;/g))other.push({sourceLine:line(fn.start+1+m.index),expression:m[0].trim()});
 const value={function:name,line:line(fn.start),fields,directWrites:other};value.defaultWrites=resolveInitializationWrites(classifyDefaultWrites(value,src),symbols);for(const field of fields)if(field.literalNumeric)field.initialization=editorDefaultVector(field,value.defaultWrites);cache.set(name,value);return value}
 const lines=src.split("\n"),offsets=[0];for(const s of lines)offsets.push(offsets.at(-1)+s.length+1);
 function editorLayout(e){const pos=offsets[e.line-1];let at=clean.lastIndexOf("{",pos+Math.max(0,lines[e.line-1].indexOf('"')));if(at<0)return null;let stop=end(clean,at,"{","}"),body=clean.slice(at+1,stop),a=args(body);if(a.length<13)return null;const pack=str(a[8]);const types=x=>x?.match(/\bKC_\w+\b/g)??[];return {packing:pack,inputTypes:types(a[12]),linkTypes:types(a[13]),rawInputTypes:a[12],rawLinkTypes:a[13]??null,linkTypesImplicitZero:a[13]==null}}
 const bmap=new Map(beta.classes.map(x=>[x.id,x]));let rows=[];for(const r of full.operators){const b=bmap.get(r.id),editors=r.editor.filter(e=>e.active).map(e=>{const c=controls(e.edit),layout=editorLayout(e);const same=!!b&&!!layout&&layout.packing===b.packing&&e.convention===b.convention&&e.init===b.init&&e.exec===b.exec;return {...e,layout,controls:c,exactBetaDeclaration:same,authoringStatus:!c||!layout?"unresolved":same?"editor_matches_beta_declaration_not_runtime_verified":"editor_layout_only"}});rows.push({id:r.id,hex:r.hex,availability:r.availability,beta:b?{packing:b.packing,convention:b.convention,fields:b.fields,inputs:b.inputs,links:b.links,strings:b.strings,splines:b.splines,blob:b.blob,initDefinition:b.initDefinition,execDefinition:b.execDefinition,initHandler:b.init,execHandler:b.exec}:null,editors})}
 const unique=Object.fromEntries([...cache].filter(([k,v])=>v));const allFields=Object.values(unique).flatMap(x=>x.fields);const summary={operators:rows.length,activeEditorOperators:rows.filter(x=>x.editors.length).length,editorFunctions:Object.keys(unique).length,controls:allFields.length,numericControls:allFields.filter(x=>numeric.has(x.method)).length,literalNumericControls:allFields.filter(x=>x.literalNumeric).length,unresolvedNumericControls:allFields.filter(x=>numeric.has(x.method)&&!x.literalNumeric).length,exactBetaDeclarations:rows.filter(x=>x.editors.some(e=>e.exactBetaDeclaration)).length,betaDeclarationsDiffer:rows.filter(x=>x.beta&&!x.editors.some(e=>e.exactBetaDeclaration)).length,missingLayouts:rows.flatMap(x=>x.editors.filter(e=>!e.layout).map(e=>x.hex)),missingFunctions:rows.flatMap(x=>x.editors.filter(e=>!e.controls).map(e=>x.hex)),directWrites:Object.values(unique).reduce((n,x)=>n+x.directWrites.length,0)};
 const betaCompatibility=assessCompatibility(rows);const invalidEditorDefaults=allFields.filter(f=>f.literalNumeric&&(f.min>f.max||f.default<f.min||f.default>f.max)).map(f=>({label:f.label,sourceLine:f.sourceLine,default:f.default,min:f.min,max:f.max}));const writes=Object.values(unique).flatMap(c=>c.defaultWrites);summary.defaultWriteKinds=Object.fromEntries(['initialization_override','ui_read_only','unresolved'].map(k=>[k,writes.filter(w=>w.kind===k).length]));summary.symbolicDefaultWrites=writes.filter(w=>w.kind==='initialization_override'&&w.symbol).length;summary.unresolvedSymbolicDefaultWrites=writes.filter(w=>w.symbol&&!w.resolved).length;summary.resolvedSymbolicDefaultWrites=writes.filter(w=>w.symbol&&w.resolved).length;return {summary,materialSymbols:symbols,methodContracts,operators:rows,betaCompatibility,invalidEditorDefaults}
}
export {buildSchema};
export function validateEditorNumber(control,values){if(!control.literalNumeric||!Number.isFinite(control.min)||!Number.isFinite(control.max)||control.min>control.max)return {ok:false,reason:'dynamic or nonnumeric control'};if(!Array.isArray(values)||values.length!==control.zones)return {ok:false,reason:'wrong vector length'};return {ok:values.every(v=>Number.isFinite(v)&&v>=control.min&&v<=control.max&&(control.type!=='int32'||Number.isInteger(v))),scope:'editor range only; not authorization to mutate beta'};}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const base=join(process.argv[2]||'.','werkkzeug3_kkrieger');const json=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));console.log(JSON.stringify(buildSchema(json('./FULL_OPERATOR_CATALOG.json'),json('./BETA_OPERATOR_CATALOG.json'),...['werkops.cpp','winpara.hpp','winpara.cpp','materials/material11.hpp'].map(f=>readFileSync(join(base,f),'utf8'))),null,2));}
