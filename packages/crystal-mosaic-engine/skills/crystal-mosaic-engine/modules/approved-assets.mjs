import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import vm from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const fail=s=>{throw Error('APPROVED ASSET LOCK: '+s)};
const hash=b=>createHash('sha256').update(b).digest('hex');
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const manifest=JSON.parse(readFileSync(resolve(root,'approved/manifest.json'),'utf8'));
function slice(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)fail('missing source anchor '+a);return s.slice(i,j)}
function shader(s,name){const m=s.match(new RegExp('\\b'+name+'=`([\\s\\S]*?)`;'));if(!m)fail('missing shader '+name);return m[1]}
function run(s){return vm.runInNewContext(s,Object.create(null),{timeout:5000});}
function read(id){const m=manifest[id],b=readFileSync(resolve(root,m.file));if(hash(b)!==m.sha256)fail(id+' source SHA mismatch');const s=b.toString('utf8').match(/<script>([\s\S]*?)<\/script>/);if(!s)fail(id+' script');return s[1]}
function rows(coords,kinds,groups){return Array.from(kinds,(k,i)=>({id:i+1,kind:k,group:groups?.[i]||'fixed',p:Array.from(coords.slice(i*9,i*9+9))}));}
export function snapshot(){
 const out={schema:1,assets:{}};
 for(const id of ['deer','bridge','palace']){
  const s=read(id),material={vertex:shader(s,'vs'),fragment:shader(s,'fs')};
  if(id==='deer'){
   const geometry=slice(s,'const TAU=','function shader(');
   const motion=slice(s,'const bones=','// camera:');
   const vertices=run(geometry+'\n;Array.from(data)');
   out.assets[id]={sha256:manifest[id].sha256,material,geometry,motion,vertices};
  }else if(id==='bridge'){
   let geometry=slice(s,'const TAU=','const canvas=');
   // original execution with non-mutating face-range markers; preserve the exact original order and filtering.
   const tags=[['// floor deck','deck'],['// lower crystal body','body'],['// arches and piers','supports'],['// walkway railings and posts','rail'],['// upper ridge line','ridge'],['// towers','tower'],['// connections from small towers to ridge','connections'],['// crystal underhangs','underhangs'],['// lamps','lamp'],['// base reflections anchors','base']];
   geometry='const marks=[];\n'+geometry;
   for(const [anchor,group] of tags){if(!geometry.includes(anchor))fail('missing bridge group '+group);geometry=geometry.replace(anchor,`marks.push([tris.length,'${group}']);\n`+anchor)}
   const extra='for(const x of [-5.45,-4.25,-1.45,1.45,4.25,5.45])';
   geometry=geometry.replace(extra,"marks.push([tris.length,'crossbars']);\n"+extra);
   // capture original group before tris is cleared by the original filter.
   geometry=geometry.replace('const coords=[],kinds=[];','const groups=[];let ix=0;const coords=[],kinds=[];').replace('kinds.push(Math.min(q[9],3));','kinds.push(Math.min(q[9],3));groups.push(marks.filter(m=>m[0]<=ix).at(-1)?.[1]||"fixed");').replace('}}tris.length=0;','}ix++;}tris.length=0;');
   const [p,k,g]=run(geometry+'\n;[Array.from(new Float32Array(coords)),kinds,groups]');
   if(k.length!==g.length)fail('bridge grouping');
   out.assets[id]={sha256:manifest[id].sha256,material,faces:rows(p,k,g)};
  }else{
   const geometry=slice(s,'const TAU=','const canvas=');
   const [p,k]=run(geometry+'\n;[Array.from(new Float32Array(coords)),kinds]');
   out.assets[id]={sha256:manifest[id].sha256,material,faces:rows(p,k)};
  }
 }
 if(out.assets.deer.vertices.length!==1798*3*11||out.assets.bridge.faces.length!==6904||out.assets.palace.faces.length!==31904)fail('baseline face counts drift');
 return out;
}
const eps=1e-5,near=(a,b)=>Math.abs(a-b)<=eps;
function valid(p){return Array.isArray(p)&&p.length===9&&p.every(Number.isFinite)}
function bounds(p){return [0,1,2].map(j=>[Math.min(p[j],p[j+3],p[j+6]),Math.max(p[j],p[j+3],p[j+6])]);}
const passage=[[-1.65,1.65],[1.02,4.30],[-4.85,4.85]];
const deckPatch=[[-6.11,6.11],[4.14,4.36],[-4,4]];
function inside(p,b){return bounds(p).every(([lo,hi],i)=>lo>=b[i][0]-eps&&hi<=b[i][1]+eps)}
function intersects(p,b){return bounds(p).every(([lo,hi],i)=>hi>=b[i][0]-eps&&lo<=b[i][1]+eps)}
// Source faces touched by an actual portal cut may be split; only fragments of the original triangle outside the portal may remain. The independent visual and collision gates are still mandatory.
export function verify(candidate){
 const baseline=snapshot();if(candidate?.schema!==1||!exact(Object.keys(candidate.assets||{}).sort(),['bridge','deer','palace']))fail('all three approved assets required');
 for(const id of ['deer','bridge','palace']){
  const a=baseline.assets[id],b=candidate.assets[id];
  if(b.sha256!==a.sha256||!exact(b.material,a.material))fail(id+' source/material changed');
  if(id==='deer'){for(const k of ['geometry','motion','vertices'])if(!exact(b[k],a[k]))fail('immutable deer '+k+' changed');continue;}
  if(!Array.isArray(b.faces))fail(id+' missing mesh');
  const byId=new Map(),extras=[];
  for(const f of b.faces){if(!valid(f.p)||!Number.isInteger(f.kind)||f.kind<0||f.kind>3||!Number.isInteger(f.id)||f.id<=0||byId.has(f.id))fail(id+' invalid or duplicate face');byId.set(f.id,f);if(f.id>a.faces.length)extras.push(f)}
  const moved=new Map();
  for(const f of a.faces){
   const c=byId.get(f.id);if(c&&c.kind===f.kind&&exact(c.p,f.p))continue;
   if(c&&c.kind!==f.kind)fail(id+' material changed at '+f.id);
   if(id==='palace'){
    if(!intersects(f.p,passage))fail('palace exterior changed '+f.id);
    if(c&&!inside(c.p,passage))fail('palace replacement outside passage '+f.id);
   }else{
    if(!c)fail('bridge source face removed '+f.id);
    if(f.group==='deck'){
     if(!inside(c.p,deckPatch)||c.p.some((v,j)=>j%3!==2&&!near(v,f.p[j])))fail('bridge deck edit outside width');
    }else if(['rail','ridge','tower','connections','lamp'].includes(f.group)){
     const dz=c.p[2]-f.p[2];if(Math.abs(dz)>4||c.p.some((v,j)=>!near(v,f.p[j]+(j%3===2?dz:0))))fail('bridge decoration is not rigidly translated '+f.id);
     const side=f.group==='rail'?Math.sign(f.p[2]+f.p[5]+f.p[8]):0,key=f.group+':'+side;if(moved.has(key)&&!near(moved.get(key),dz))fail('inconsistent bridge group move '+key);moved.set(key,dz);
    }else fail('bridge protected support/body changed '+f.id);
   }
  }
  if(id==='bridge')for(const f of a.faces){const side=f.group==='rail'?Math.sign(f.p[2]+f.p[5]+f.p[8]):0,k=f.group+':'+side;if(moved.has(k)&&!near(byId.get(f.id).p[2]-f.p[2],moved.get(k)))fail('partial bridge group move '+k)}
  for(const f of extras)if(!inside(f.p,id==='bridge'?deckPatch:passage))fail(id+' new geometry outside local patch');
  if(extras.length>Math.ceil(a.faces.length*.15))fail(id+' excessive local replacement');
 }
 return true;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [cmd,file]=process.argv.slice(2);if(!file)fail('snapshot|verify <file>');
 if(cmd==='snapshot'){writeFileSync(file,JSON.stringify(snapshot()));console.log('Approved source snapshot saved');}
 else if(cmd==='verify'){verify(JSON.parse(readFileSync(file,'utf8')));console.log('Approved asset lock passed (geometry/source only)');}
 else fail('unknown command');
}
