const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2],'utf8'),sha=crypto.createHash('sha256').update(src).digest('hex');assert.equal(sha,'640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a');
const prefix=src.slice(src.indexOf('const V3=Float32Array'),src.indexOf('function height('));
const init=src.slice(src.indexOf('let particles=[];'),src.indexOf('let pvbo='));
const p=new Function(prefix+init+';return new Float32Array(particles)')();assert.equal(p.length,420);
console.log(JSON.stringify(Array.from(p)));

