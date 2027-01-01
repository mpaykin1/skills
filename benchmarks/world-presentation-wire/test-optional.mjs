import assert from 'node:assert/strict';
import {normalizeOptionalNull as n} from './optional-field.mjs';
import {wireSafe} from './wire-safe.mjs';
let checks=0;
const test=(v,w)=>{assert.deepEqual(v,w);checks++};
const pose={pos:[0,1,2],yaw:.34,pitch:-.3,time:1,inspect:undefined};
const apply=(p=pose,id='source-b')=>n(p,id,'source-b','inspect');
test(apply(),{...pose,inspect:null});
test(pose.inspect,undefined);
test(wireSafe(apply()),true);
test(wireSafe(pose),false);
test(apply(pose,'source-a'),pose);
test(wireSafe(apply(pose,'source-a')),false);
for(const v of [null,false,0,'view',{mode:'view'},[]]){const q={...pose,inspect:v};test(apply(q),q)}
const absent={time:1};test(apply(absent),absent);test(Object.hasOwn(apply(absent),'inspect'),false);
for(const v of [Infinity,NaN,undefined,{nested:undefined}])test(wireSafe(apply({...pose,unknown:v})),false);
const nonenum={...pose};Object.defineProperty(nonenum,'inspect',{enumerable:false,value:undefined});test(apply(nonenum)===nonenum,true);
const accessor={...pose};Object.defineProperty(accessor,'inspect',{enumerable:true,get(){throw Error('not read')}});test(apply(accessor)===accessor,true);
const nested={...pose,extra:{inspect:undefined}};test(wireSafe(apply(nested)),false);
for(let i=0;i<1000;i++){const q={...pose,time:i*.01,inspect:undefined};test(apply(q),{...q,inspect:null});test(q.inspect,undefined)}
console.log(JSON.stringify({checks,scope:'generic portable source-boundary tests; strict existing wire validator unchanged',passed:true}));
