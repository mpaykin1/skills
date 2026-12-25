// Read-only registry union; does not enable or execute unregistered operators.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
function buildFullCatalog(beta,sources){
 const rows=new Map(),counts={},line=(src,pos)=>src.slice(0,pos).split("\n").length;
 function entry(id){if(!rows.has(id))rows.set(id,{id,hex:"0x"+id.toString(16).padStart(2,"0"),betaInstances:0,registrations:[],editor:[]});return rows.get(id)}
 // Preserve strings (including escaped quotes) and line offsets while masking comments.
 function mask(s){return s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,m=>m.startsWith("/")?m.replace(/[^\r\n]/g," "):m)}
 for(const c of beta.classes){let r=entry(c.id);r.betaInstances=c.instances;r.betaPacking=c.packing;r.betaConvention=c.convention;}
 for(const [file,src] of Object.entries(sources)){
 const editor=file==="werkops.cpp",marker=editor?"WerkClass WerkClasses[]":"KHandler KHandlers[]";const start=src.indexOf(marker);if(start<0)throw Error("missing registration table "+file);const tail=src.slice(start);const end=tail.indexOf("\n};");if(end<0)throw Error("unterminated table "+file);const raw=tail.slice(0,end),clean=mask(raw);
 if(editor){
 const re=/"([^"\r\n]+)"\s*,\s*(0x[\da-f]+)\s*,\s*(KC_\w+)\s*,\s*([^,\r\n]+),\s*([^,\r\n]+),\s*(0x[\da-f]+)\s*,\s*(COL_\w+)/gi;
 const heads=[...raw.matchAll(re)];for(let i=0;i<heads.length;i++){const m=heads[i],id=parseInt(m[2],16),active=clean.slice(m.index,m.index+m[0].length)===m[0],limit=heads[i+1]?.index??raw.length;const body=(active?clean:raw).slice(m.index+m[0].length,limit);const handlers=body.match(/\b(Edit_\w+)\s*,\s*(\w+)\s*,\s*(\w+)\s*,/);entry(id).editor.push({name:m[1],outputType:m[3],minInputs:m[4].trim(),maxInputs:m[5].trim(),convention:parseInt(m[6],16),visibility:m[7],active,edit:handlers?.[1]??null,init:handlers?.[2]??null,exec:handlers?.[3]??null,line:line(src,start+m.index)});}
 counts[file]={entries:heads.length,active:heads.filter(m=>clean.slice(m.index,m.index+m[0].length)===m[0]).length};
 }else{
 const re=/^\s*(?:\/\/\s*)?(0x[\da-f]+)\s*,\s*(\w+)\s*,\s*(\w+)\s*,/gmi;let found=0,activeCount=0;
 for(const m of raw.matchAll(re)){const off=m.index+m[0].indexOf(m[1]),active=clean.slice(off,off+m[1].length)===m[1],id=parseInt(m[1],16);let conditions=[];for(const d of clean.slice(0,off).matchAll(/^\s*#\s*(if|ifdef|ifndef|elif|else|endif)\b([^\r\n]*)/gm)){if(d[1]==="endif")conditions.pop();else if(["elif","else"].includes(d[1]))conditions[conditions.length-1]=d[1]+" "+d[2].trim();else conditions.push(d[1]+" "+d[2].trim())}entry(id).registrations.push({file,line:line(src,start+off),active,conditions,init:m[2].replace(/^kopw_/,""),exec:m[3].replace(/^kopw_/,"")});found++;if(active)activeCount++}
 counts[file]={entries:found,active:activeCount};
 }}
 const all=[...rows.values()].sort((a,b)=>a.id-b.id);for(const r of all){const wasm=r.registrations.filter(x=>x.file==="wasm/kop_thunks.cpp"&&x.active);const native=r.registrations.filter(x=>x.file!=="wasm/kop_thunks.cpp"&&x.active);r.availability=wasm.length?(r.betaInstances?"wasm_beta":"wasm_unused_beta"):native.length?"other_native_registration":r.editor.some(x=>x.active)?"editor_only":"disabled_registration_only";r.wasmRegistered=!!wasm.length;r.runtimeVerified=false;r.conditionalNative=native.some(x=>x.conditions.length>0);if(r.betaInstances&&!r.wasmRegistered)throw Error("beta class missing WASM "+r.hex);const unique=new Set(wasm.map(x=>x.init+"|"+x.exec));if(unique.size>1)throw Error("WASM conflict "+r.hex);}
 const summary={total:all.length,beta:all.filter(r=>r.betaInstances).length,wasm:all.filter(r=>r.wasmRegistered).length,instances:all.reduce((n,r)=>n+r.betaInstances,0),byAvailability:all.reduce((a,r)=>(a[r.availability]=(a[r.availability]||0)+1,a),{})};
 if(summary.beta!==beta.classes.length||summary.instances!==beta.nops||summary.wasm!==beta.registered)throw Error("K001 parity failure");
 return {summary,tableCounts:counts,operators:all};
}
export {buildFullCatalog};
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const root=join(process.argv[2]||'.','werkkzeug3_kkrieger');const files=["wasm/kop_thunks.cpp","player_kkrieger/kkrieger_oplist.cpp","base/base_oplist.cpp","player_intro/intro_oplist.cpp","player_demo/demo_oplist.cpp","werkops.cpp"];const beta=JSON.parse(readFileSync(new URL('./BETA_OPERATOR_CATALOG.json',import.meta.url),'utf8'));const sources=Object.fromEntries(files.map(f=>[f,readFileSync(join(root,f),'utf8')]));console.log(JSON.stringify(buildFullCatalog(beta,sources),null,2));}
