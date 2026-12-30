import fs from 'node:fs';import * as T from 'three';import {createMaterials,build,animate,sourceInfo,initialize} from './models.mjs';
await initialize();
const materials=createMaterials(null),palette=materials.wires;
for(let c of [4,6]){
 let m=build(c,materials),p=animate(m,process.env.ACTION||'walk',Number(process.env.TIME||.28));let vs=[],uv=[],tint=[],ix=[],mats=[];
 m.group.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,pa=g.attributes.position,u=g.attributes.uv,i=g.index,offset=vs.length/3,v=new T.Vector3(),wi=palette.indexOf(o.material);for(let k=0;k<pa.count;k++){if(o.isSkinnedMesh)o.getVertexPosition(k,v);else v.fromBufferAttribute(pa,k);v.applyMatrix4(o.matrixWorld);vs.push(...v);if(wi>=0)uv.push((wi*4+2)/512,510/512);else if(!o.material.map&&o.material!==materials.base&&o.material!==materials.core)uv.push((o.material.color.g>o.material.color.r?22:26)/512,510/512);else uv.push(u.getX(k),u.getY(k));let color=o.material===materials.core?[.65,.61,.63]:[1,1,1];tint.push(...color)}for(let k=0;k<i.count;k++)ix.push(i.getX(k)+offset)});
 let h=Buffer.alloc(8);h.writeUInt32LE(vs.length/3);h.writeUInt32LE(ix.length/3,4);
 fs.writeFileSync((process.env.OUT||'preview')+c+'.bin',Buffer.concat([h,Buffer.from(new Float32Array(vs).buffer),Buffer.from(new Float32Array(uv).buffer),Buffer.from(new Float32Array(tint).buffer),Buffer.from(new Uint32Array(ix).buffer)]));
 console.log(c,vs.length/3,ix.length/3,JSON.stringify(p.legs.map(x=>[x.side,x.row,x.stance,x.sole])));
}
