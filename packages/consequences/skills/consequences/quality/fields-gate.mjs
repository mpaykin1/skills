import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const I=JSON.parse(readFileSync(new URL('fields-inventory.json',import.meta.url),'utf8'));
const motions=I.motions.map(x=>x.key), worlds=I.worlds.map(x=>x.key);
const text=x=>typeof x==='string'&&x.trim().length>0;
const count=(a,k)=>Array.isArray(a)?new Set(a.filter(x=>k.includes(x))).size:0;
export function fieldsGate(r){
 const errors=[],a=r?.before??{},b=r?.after??{},refs=r?.proofs??{};
 for(const [type,keys] of [['motions',motions],['worlds',worlds]]){
  for(const x of [a[type],b[type]])if(!Array.isArray(x)||new Set(x).size!==x.length||x.some(k=>!keys.includes(k)))errors.push('inventory:'+type);
  for(const k of (Array.isArray(a[type])?a[type]:[]))if(!b[type]?.includes?.(k))errors.push('regression:'+k);
  for(const k of (Array.isArray(b[type])?b[type]:[]))if(!a[type]?.includes?.(k)){
   const p=refs[type+':'+k];
   for(const col of ['donor','implementation','earned','negative','runtime'])if(!text(p?.[col]))errors.push('missing-'+col+':'+type+':'+k);
  }
 }
 const m0=count(a.motions,motions),m1=count(b.motions,motions),w0=count(a.worlds,worlds),w1=count(b.worlds,worlds);
 if(m0<motions.length&&m1<=m0)errors.push('no-motion-gain');
 if(m0===motions.length&&w0<worlds.length&&w1<=w0)errors.push('no-world-gain');
 if(m0===motions.length&&w0===worlds.length&&!text(r?.playQuality))errors.push('no-further-quality-evidence');
 return {ok:errors.length===0,motions:{before:m0,after:m1,total:motions.length,percent:m1*100/motions.length},worlds:{before:w0,after:w1,total:worlds.length},errors};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const v=fieldsGate(JSON.parse(readFileSync(process.argv[2],'utf8')));console.log(JSON.stringify(v,null,2));if(!v.ok)process.exitCode=1}
 catch(e){console.error(e.message);process.exitCode=2}
}
