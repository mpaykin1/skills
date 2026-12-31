import fs from 'node:fs';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';import {parse,event,actual,mutant} from './oracle.mjs';
const source=fs.readFileSync('actual-private.bir'),b=Buffer.concat([source.subarray(0,16),source.subarray(16,16+32*1044)]);b.writeUInt32LE(32,4);
function run(){let rows=parse(b);let v=actual(rows);assert.equal(v.code,0);assert.equal(v.highestSerial,9);let count=0;for(const e of rows)for(let k=0;k<4;k++){assert.equal(event(mutant(e,k)),[4,3,1,2][k]);count++}assert.equal(count,128)}
for(let i=0;i<20;i++)run();let times=[];for(let i=0;i<5;i++){let t=performance.now();for(let j=0;j<50;j++)run();times.push((performance.now()-t)/50)}
console.log(JSON.stringify({sameActualEvents:32,genericMutantsPerRun:128,meanPerRunMs:times,scope:'actual JS parser/oracle, warmed, excludes process startup and compression; NOT directly comparable to Blood harness'},null,2));
