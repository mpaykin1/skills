const assert=require('node:assert/strict'),{appendAnchoredKelp}=require('./merge.cjs');
const d={p:[0,0,0,1000,0,0,0,1000,0],c:[0,30,0,5,40,7,10,50,8],i:[0,1,2],w:[0,100,255],s:[0,0,0]};
const f={p:d.p.map(x=>x+50),c:d.c.slice(),i:d.i.slice(),w:d.w.slice(),s:[33,33,33]};
const x=appendAnchoredKelp(d,f);assert.deepEqual(x.p.slice(0,d.p.length),d.p);assert.deepEqual(x.i,[0,1,2,3,4,5]);assert.deepEqual(x.w,[0,100,255,0,100,255]);assert.equal(d.p.length,9);
for(const k of ['p','w','s','i','c']){const z={...f,[k]:f[k].slice(1)};assert.throws(()=>appendAnchoredKelp(d,z));}
assert.throws(()=>appendAnchoredKelp(d,{...f,i:[0,1,3]}));console.log(JSON.stringify({cases:7,sourceExact:true,invalidRejected:6}));
