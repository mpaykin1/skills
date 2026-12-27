import fs from 'node:fs';import crypto from 'node:crypto';import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const mode of ['exact','q']){
 let parts=JSON.parse(fs.readFileSync(mode+'/parts.json'));let list=[];
 for(let i=0;i<parts.length;i++){const p=parts[i],vb=fs.readFileSync(mode+'/'+i+'.v'),ib=fs.readFileSync(mode+'/'+i+'.i');
 const v=MeshoptEncoder.encodeVertexBuffer(vb,p.vertices,36);const a=MeshoptEncoder.encodeIndexBuffer(ib,p.triangles*3,4);
 let vd=new Uint8Array(vb.length),id=new Uint8Array(ib.length);MeshoptDecoder.decodeVertexBuffer(vd,p.vertices,36,v);MeshoptDecoder.decodeIndexBuffer(id,p.triangles*3,4,a);
 // Meshopt index codec may cyclically rotate a triangle; preserve exact index order with sequence codec if so.
 const ix=MeshoptEncoder.encodeIndexSequence(ib,p.triangles*3,4);
 MeshoptDecoder.decodeIndexSequence(id,p.triangles*3,4,ix);
 if(sha(id)!==sha(ib)||sha(vd)!==sha(vb))throw Error('not exact '+i)
 p.vertexPacked=v.length;p.indexPacked=ix.length;
 fs.writeFileSync(mode+'/'+i+'.vm',v);fs.writeFileSync(mode+'/'+i+'.im',ix);
 list.push(v,ix);
 }
 fs.writeFileSync(mode+'/stream.bin',Buffer.concat(list));fs.writeFileSync(mode+'/parts.json',JSON.stringify(parts,null,2));
 console.log(mode,fs.statSync(mode+'/stream.bin').size)
}
