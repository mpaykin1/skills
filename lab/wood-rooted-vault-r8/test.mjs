import assert from 'node:assert/strict';import{decode}from './delta.mjs';
function encode(a,c){const o=[],p=new Int32Array(c);for(let i=0;i<a.length;i++){let x=a[i]-p[i%c];p[i%c]=a[i];let n=(x<<1)^(x>>31);while(n>=128){o.push((n&127)|128);n>>=7}o.push(n)}return btoa(String.fromCharCode(...o))}
let N=0;
for(let i=0;i<100;i++)for(const c of [1,2,3]){const a=Array.from({length:48},(_,j)=>Math.round(32760*Math.sin(i+j*.53)));assert.deepEqual(Array.from(decode(encode(a,c),a.length,c,-32768,32767)),a);N+=a.length}
const s=encode([0,7,-100,8],1);for(const q of [[s,3,1,-32768,32767],[s,4,1,0,32767],['gA==',1,1,-32768,32767],[s,4,0,-32768,32767]])assert.throws(()=>decode(...q));
console.log(JSON.stringify({exactValues:N,fixtures:300,malformedRejects:4}))
