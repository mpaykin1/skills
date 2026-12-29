import {build,digest} from './audit-door-baseline.mjs';
import {installTramGuideC24} from './tram-guide-c24.mjs';
import assert from 'node:assert/strict';
const {T,tram,M}=build();let old=null,fascia=null;
tram.traverse(o=>{if(o.isMesh&&o.name==='door leaf top'&&o.position.x>1)old=o;if(o.isMesh&&o.name==='door upper fascia above opening'&&o.position.x>1)fascia=o});
assert(old&&fascia);
let rows=[];
function reject(label,perturb,restore){perturb();tram.updateMatrixWorld(true);const before=digest(tram);let threw=false,msg='';try{installTramGuideC24(T,tram,M,{enabled:true})}catch(e){threw=true;msg=e.message}const after=digest(tram);assert(threw&&before.sha===after.sha);rows.push({label,rejected:true,sourceExactAfterRejection:true,reason:msg});restore();tram.updateMatrixWorld(true)}
reject('different old source leaf dimensions',()=>old.position.x+=.02,()=>old.position.x-=.02);
reject('missing actual original fascia',()=>fascia.visible=false,()=>fascia.visible=true);
console.log(JSON.stringify({actualNegatives:rows},null,2));
