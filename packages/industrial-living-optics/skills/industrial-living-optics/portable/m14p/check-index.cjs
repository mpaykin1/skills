const {m14pPackArrays}=require('./exact-index.js'),assert=require('assert'),fs=require('fs');
let tests=0,checked=0,triangles=0,saved=0,maxUnique=0,invalid=0;
function mk(n,repeat,seed){const p=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2);
 for(let i=0;i<n;i++){let j=i%repeat;let q=(Math.imul(j+seed,374761393)>>>0)/4294967296;p.set([j*.013,q,((j%5)-2)*.1],i*3);normal.set([j%2?1:-1,j%2?-0:0,q],i*3);uv.set([q,j%3*.25],i*2);}
 return {position:p,normal,uv};}
for(let seed=1;seed<=320;seed++){let n=3*(80+seed%71),rep=7+seed%29,a=mk(n,rep,seed),q=m14pPackArrays(a);assert(q.unique===rep&&q.count===n&&q.before-q.after===q.saved&&q.saved>0);assert(q.ix instanceof Uint16Array&&q.ix.length===n);
 for(let [k,v] of Object.entries(a)){let z=new Uint32Array(v.buffer),b=new Uint32Array(q.arrays[k].buffer),size=k==='uv'?2:3;for(let i=0;i<n;i++)for(let j=0;j<size;j++){assert(z[i*size+j]===b[q.ix[i]*size+j]);checked++;}}
 assert(Array.from(q.ix).every((v,i)=>v===i%rep));tests++;triangles+=n/3;saved+=q.saved;maxUnique=Math.max(maxUnique,q.unique);}
let a={position:new Float32Array([0,0,0,-0,0,0,0,0,0,0,0,0,-0,0,0,0,0,0,0,0,0,-0,0,0,0,0,0]),normal:new Float32Array(27),uv:new Float32Array(18)};let q=m14pPackArrays(a);assert(q.unique===2 && q.ix[0]!==q.ix[1]);assert(Object.is(q.arrays.position[q.ix[1]*3],-0));
let b=mk(90,6,7);b.uv[2]=.123;let r=m14pPackArrays(b);assert(r.ix[1]!==r.ix[7]);let c=mk(90,6,8);c.normal[12]=.123;let t=m14pPackArrays(c);assert(t.ix[4]!==t.ix[10]);
for(let z of [null,{position:new Float32Array(3)},{...mk(90,6,7),color:new Float32Array(90)},mk(91,6,7),mk(90,90,7),{...mk(90,6,7),uv:new Float64Array(180)},(()=>{let a=mk(90,6,7);a.position[3]=NaN;return a;})(),(()=>{let a=mk(90,6,7);a.normal[0]=Infinity;return a;})()]){assert.throws(()=>m14pPackArrays(z));invalid++;}
let result={tests,checkedBits:checked,triangles,savedBytesFixtures:saved,maxUnique,invalid,signedZeroPreserved:true,normalAndUvSeamsPreserved:true};fs.writeFileSync('math.json',JSON.stringify(result,null,2));console.log(result)
