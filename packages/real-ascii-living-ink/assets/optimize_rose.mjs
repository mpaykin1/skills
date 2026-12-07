import {MeshoptEncoder as E,MeshoptDecoder as D} from 'meshoptimizer';
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const dir=process.argv[2]||here;
await Promise.all([E.ready,D.ready]);
const src=JSON.parse(readFileSync(path.join(dir,'rose-window.csg.json'),'utf8'));
const p=Buffer.from(src.positions,'base64'),n=Buffer.from(src.normals,'base64');
if(p.length!==n.length||p.length%36)throw Error('bad source');
const count=p.length/12, map=new Map(),unique=[],ids=new Uint32Array(count);
function key(a,b,i){return a.subarray(i*12,i*12+12).toString('hex')+b.subarray(i*12,i*12+12).toString('hex');}
for(let i=0;i<count;i++){const k=key(p,n,i);let j=map.get(k);if(j===undefined){j=unique.length;map.set(k,j);unique.push(Buffer.concat([p.subarray(i*12,i*12+12),n.subarray(i*12,i*12+12)]));}ids[i]=j;}
const [remap,vc]=E.reorderMesh(ids,true,true);
if(vc>65535)throw Error('16 bit overflow');
const verts=Buffer.alloc(vc*24);
for(let i=0;i<unique.length;i++)unique[i].copy(verts,remap[i]*24);
const idx=Uint16Array.from(ids),ib=Buffer.from(idx.buffer);
const ev=E.encodeVertexBuffer(verts,vc,24),ei=E.encodeIndexSequence(ib,idx.length,2);
const dv=Buffer.alloc(verts.length),di=Buffer.alloc(ib.length);
D.decodeVertexBuffer(dv,vc,24,ev);D.decodeIndexSequence(di,idx.length,2,ei);
if(!dv.equals(verts)||!di.equals(ib))throw Error('codec not exact');
function triangle(a,b,c){return [a+b+c,b+c+a,c+a+b].sort()[0];}
const old=[],now=[];
for(let i=0;i<count;i+=3){old.push(triangle(key(p,n,i),key(p,n,i+1),key(p,n,i+2)));let a=idx[i],b=idx[i+1],c=idx[i+2];const k=j=>dv.subarray(j*24,j*24+24).toString('hex');now.push(triangle(k(a),k(b),k(c)));}
old.sort();now.sort();if(old.some((t,i)=>t!==now[i]))throw Error('triangle or normals changed');
const result={codec:'meshopt-0.22.0',vertexCount:vc,indexCount:idx.length,triangles:src.triangles,apertures:src.apertures,vertices:Buffer.from(ev).toString('base64'),indices:Buffer.from(ei).toString('base64')};
writeFileSync(path.join(dir,'rose-window.meshopt.json'),JSON.stringify(result));
console.log(JSON.stringify({triangles:src.triangles,sourceVertices:count,indexedVertices:vc,sourceBytes:p.length+n.length,decodedBytes:verts.length+ib.length,encodedBytes:ev.length+ei.length,exact:true}));
