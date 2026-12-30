import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const restore=Function(fs.readFileSync('restore-hand-planes.js','utf8')+';return restoreHandPlanes')();
const recipes=JSON.parse(fs.readFileSync('recipes.json','utf8')),old=fs.readFileSync('source-restored.raw'),encoded=fs.readFileSync('encoded.raw'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');let data=new Uint8Array(encoded),t=performance.now();restore(data,recipes);assert.deepEqual(Buffer.from(data),old);let duration=performance.now()-t;
let negative=0;
for(let r of [[[-1,8,1,1]],[[0,4,1,1],[0,4,1,1]],[[0,5,1,1]],[[0,4,0,1]],[[0,4,1,5]],[[0,4,1,1],[8,100,1,1]],[[0,4,1,1],[8,4,1,NaN]]]){
 let x=new Uint8Array(32);x.fill(123);let before=x.slice();assert.throws(()=>restore(x,r));assert.deepEqual(x,before);negative++}
let receipt={exact:true,restoredSHA:sha(data),original:sha(old),encodedSHA:sha(encoded),recipes:recipes.length,negative,durationMs:duration};fs.writeFileSync('node-receipt.json',JSON.stringify(receipt,null,2));console.log(receipt)
