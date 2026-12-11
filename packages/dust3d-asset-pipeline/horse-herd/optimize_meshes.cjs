// Lossless compression of the exact quantized Dust3D meshes used by the herd.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2], pkg=process.argv[3]||path.join(process.env.LOCALAPPDATA,'META-Tools','meshoptimizer-0.25.0','node_modules','meshoptimizer');
const {MeshoptEncoder:E,MeshoptDecoder:D}=require(pkg);
const crypto=require('node:crypto');
const original=JSON.parse(fs.readFileSync(path.join(dir,'meshes.json'),'utf8'));
const from=(s,T)=>{let b=Buffer.from(s,'base64');return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
const b64=b=>Buffer.from(b.buffer,b.byteOffset,b.byteLength).toString('base64');
const bytes=b=>new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function cacheMisses(ix){let cache=[],miss=0;for(let i of ix){let p=cache.indexOf(i);if(p<0)miss++;else cache.splice(p,1);cache.unshift(i);if(cache.length>16)cache.pop()}return miss}
function triangles(v,ix,stride){let a=[];for(let t=0;t<ix.length;t+=3){let p=[0,1,2].map(j=>Array.from(v.subarray(ix[t+j]*stride,ix[t+j]*stride+3)).join(','));a.push([p.join('|'),[p[1],p[2],p[0]].join('|'),[p[2],p[0],p[1]].join('|')].sort()[0])}return a.sort()}
(async()=>{await Promise.all([E.ready,D.ready]);assert(E.supported&&D.supported);let out={},stats={raw:0,packed:0,vertices:0,triangles:0,missBefore:0,missAfter:0};
for(let [key,m] of Object.entries(original)){
 let v=from(m.v,Int16Array),ix=from(m.i,Uint16Array),i32=Uint32Array.from(ix),[remap,n]=E.reorderMesh(i32,true,false);assert(n===v.length/3);
 let reordered=new Int16Array(n*4);for(let j=0;j<remap.length;j++){assert(remap[j]<n);reordered.set(v.subarray(j*3,j*3+3),remap[j]*4)}
 let ri=Uint16Array.from(i32),pv=E.encodeVertexBuffer(bytes(reordered),n,8),pi=E.encodeIndexBuffer(bytes(ri),ri.length,2);
 let dv=new Int16Array(n*4),di=new Uint16Array(ri.length);D.decodeVertexBuffer(bytes(dv),n,8,pv);D.decodeIndexBuffer(bytes(di),ri.length,2,pi);
 assert.deepEqual(dv,reordered);assert.deepEqual(triangles(v,ix,3),triangles(dv,di,4));assert.deepEqual(triangles(reordered,ri,4),triangles(dv,di,4));
 out[key]={v:b64(pv),i:b64(pi),n,count:ri.length,size:m.size,sha:m.sha,decodedVertexHash:sha(bytes(dv)),decodedIndexHash:sha(bytes(di))};
 stats.raw+=v.byteLength+ix.byteLength;stats.packed+=pv.byteLength+pi.byteLength;stats.vertices+=n;stats.triangles+=ri.length/3;stats.missBefore+=cacheMisses(ix);stats.missAfter+=cacheMisses(di);
}
let dest=path.join(dir,'meshes-meshopt.json');fs.writeFileSync(dest,JSON.stringify(out),{flag:'wx'});console.log(JSON.stringify(stats));console.log('meshopt JSON bytes',fs.statSync(dest).size);
})().catch(e=>{console.error(e);process.exitCode=1});
