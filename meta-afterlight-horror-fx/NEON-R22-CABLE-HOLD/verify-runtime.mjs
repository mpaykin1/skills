import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const s=fs.readFileSync('runtime-R22-min.js','utf8'),a=s.indexOf('const __r22Geo=(()=>{'),b=s.indexOf('let __r22Enabled=',a);assert(a>0&&b>a);
const actual=vm.runInNewContext(s.slice(a,b)+'\n__r22Geo;',Object.create(null),{timeout:3000});
let proposals=JSON.parse(fs.readFileSync('wire-accepted.json')),spec=JSON.parse(fs.readFileSync('wire-spec-private.json'));
function read(n,T){let d=fs.readFileSync(n);return new T(d.buffer,d.byteOffset,d.byteLength/T.BYTES_PER_ELEMENT)}
const PV=read('wire-V.bin',Float32Array),MI=read('wire-M.bin',Float32Array),CO=read('wire-C.bin',Float32Array),II=read('wire-I.bin',Uint32Array);let n=0,tris=0,samples=0,move=0,positions=[],indices=[],motions=[],colors=[];
for(let i=0;i<spec.length;i++){let p=proposals[i],g=actual.makeWire(spec[i]),off=p.base*3;assert(p.id===spec[i].id);
 for(let k=0;k<g.P.length;k++){assert.equal(g.P[k],PV[off+k]);assert.equal(g.M[k],MI[off+k]);assert.equal(g.C[k],CO[off+k]);samples+=3;move=Math.max(move,Math.abs(g.M[k]));}
 for(let k=0;k<g.I.length;k++)assert.equal(g.I[k],II[p.first+k]-p.base);
 positions.push(...g.P);motions.push(...g.M);colors.push(...g.C);indices.push(...Array.from(g.I,j=>j+n));n+=g.P.length/3;tris+=g.I.length/3;
}
const indexBytes=n<=65535?2:4,stats={sourceGeometryExactComponents:samples,sourceIndexValues:tris*3,sourceTriangles:tris,vertices:n,maxComponentSwayM:move,gpuBytes:n*64+tris*3*indexBytes,indexBytes,closedCables:spec.length};
fs.writeFileSync('runtime-receipt.json',JSON.stringify(stats,null,2));console.log(stats);
