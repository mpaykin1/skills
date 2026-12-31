import {assertSameSettled,stableCacheSnapshot} from './settled-snapshot.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const paths=process.argv.slice(2);let rows=0,pairs=0;
for(const path of paths){
 const list=JSON.parse(fs.readFileSync(path,'utf8'));for(const {snapshot:s} of list){stableCacheSnapshot(s);rows++;}
 for(const item of list.filter(x=>x.label.endsWith('-candidate-OFF'))){
 const key=item.label.replace(/-candidate-OFF$/,'');const a=list.find(x=>x.label===key+'-source'||x.label===key.replace(/-road$/,'')+'-source-entry');assert(a);assertSameSettled(a.snapshot,item.snapshot);pairs++;
 for(const z of list.filter(x=>x.label.startsWith(key+'-')&&/-(mask|ON|OFF-return|ON-return)$/.test(x.label)))assertSameSettled(item.snapshot,z.snapshot);
 }
}
let s={broker:{queue:0,inFlight:0,active:null},plans:[{key:'a',bytes:[['D',16]],arrays:{D:'a'.repeat(64)}}],pins:[['a',1]],profileBytes:16,dynamicBytes:12,combinedTerrainBytes:28};assertSameSettled(s,structuredClone(s));let negatives=0;
for(const mutate of [x=>x.broker.inFlight=1,x=>x.broker.queue=1,x=>x.broker.active='job',x=>x.profileBytes=15,x=>x.plans[0].arrays.D='b'.repeat(64),x=>x.plans[0].key='b',x=>x.pins[0][1]=2]){let v=structuredClone(s);mutate(v);assert.throws(()=>assertSameSettled(s,v));negatives++}
console.log(JSON.stringify({actualSettledRows:rows,actualNativePairs:pairs,syntheticNegativeCases:negatives,sourceOnly:true}));
