import * as T from 'three';
import {makePath,studies} from './upstream/src/paths.js';
import {makeGarden} from './upstream/src/garden.js';
import {makeShell} from './upstream/src/shell.js';
import crypto from 'node:crypto';
const sh=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
let result={sourceStudy:studies[3],threeRevision:T.REVISION,quality:{}};
for(let low of [false,true]){
 const path=makePath(3),trees=makeGarden(3,{},low),shell=makeShell(3,{},low),rows=[];
 for(let [g,label] of [[shell,'SHELL'],[trees,'GARDEN']])g.traverse(o=>{if(!o.isMesh)return;let geo=o.geometry,count=geo.attributes.root?.count??1,attrs={},bytes=0;for(let [name,a] of Object.entries(geo.attributes)){attrs[name]={itemSize:a.itemSize,count:a.count,bytes:a.array.byteLength,sha256:sh(a.array),finite:Array.from(a.array).every(Number.isFinite)};bytes+=a.array.byteLength}
 let idx=geo.index?{type:geo.index.array.constructor.name,count:geo.index.count,bytes:geo.index.array.byteLength,sha256:sh(geo.index.array)}:null;
 rows.push({family:label==='SHELL'?'SHELL':Object.keys(o.material.defines).find(k=>k!=='STUDY'),instances:count,vertices:geo.attributes.position.count,triangles:(geo.index?.count??geo.attributes.position.count)/3,totalTriangles:(geo.index?.count??geo.attributes.position.count)*count/3,attributes:attrs,index:idx,bufferBytes:bytes+(idx?.bytes??0),vertexShaderSha256:crypto.createHash('sha256').update(o.material.vertexShader).digest('hex'),fragmentShaderSha256:crypto.createHash('sha256').update(o.material.fragmentShader).digest('hex')})});
 result.quality[low?'sourceLow':'sourceHigh']={rows,meshCount:rows.length,totalTriangles:rows.reduce((a,b)=>a+b.totalTriangles,0),geometryBufferBytes:rows.reduce((a,b)=>a+b.bufferBytes,0),pathTextureBytes:path.tex.image.data.byteLength,pathTextureSha256:sh(path.tex.image.data)}
}
console.log(JSON.stringify(result,null,2));
