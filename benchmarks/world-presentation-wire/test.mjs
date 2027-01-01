import assert from 'node:assert/strict';
import {wireSafe} from './wire-safe.mjs';
let n=0;function check(v,exp){assert.equal(wireSafe(v),exp);n++}
const pose={position:[0,1,2],route:21,yaw:.1,pitch:.2,inspection:null,time:10};
check(pose,true);check(structuredClone(pose),true);
let cyc={...pose};cyc.extra=cyc;
let shared={x:1};let deep={};for(let i=0;i<9;i++)deep={x:deep};
for(const extra of [1n,NaN,Infinity,new Map(),new Set(),new Date(),undefined,Array(65).fill(0),deep,'x'.repeat(1025),[shared,shared],new Uint8Array(2)])check({...pose,extra},false);
check(cyc,false);check({...pose,extra:Array(64).fill(1)},true);check({...pose,extra:'x'.repeat(1024)},true);
check({...pose,extra:Array(64).fill('x'.repeat(1024))},false);
for(let i=0;i<10000;i++)check({...pose,route:i%256,time:i*.1},true);
console.log(JSON.stringify({checks:n,scope:'exact wire helper; synthetic typed input cases, separately native host lifecycle receipts'}))
