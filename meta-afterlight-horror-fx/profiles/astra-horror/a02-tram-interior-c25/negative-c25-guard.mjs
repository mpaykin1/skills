import {build,digest} from './audit-door-baseline.mjs';import {installTramGuideC24} from './tram-guide-c24.mjs';import {installTramInteriorMountC25} from './tram-interior-mounts-c25.mjs';import assert from 'node:assert/strict';
const {T,tram,M}=build(),c24=installTramGuideC24(T,tram,M,{enabled:true});const q=[];tram.traverse(o=>{if(o.name==='overhead rail support bracket')q.push(o)});assert(q.length===8);const r=[];
function reject(label,change,restore){change();tram.updateMatrixWorld(true);const a=digest(tram),p=JSON.stringify(c24.probe());let err=null;try{installTramInteriorMountC25(T,tram,M,{enabled:true})}catch(e){err=e.message}assert(err&&a.sha===digest(tram).sha&&JSON.stringify(c24.probe())===p);r.push({label,rejected:true,sourceAndC24Exact:true,error:err});restore();tram.updateMatrixWorld(true)}
reject('actual missing source bracket',()=>q[0].visible=false,()=>q[0].visible=true);
reject('actual moved source open tube rim',()=>q[0].position.x+=.009,()=>q[0].position.x-=.009);
console.log(JSON.stringify({actualNegatives:r},null,2));
