import fs from'node:fs';import{generateEyes}from'./generate_eyes.mjs';
const arr=b=>new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),proof=[];
for(const name of ['ironback','needlewing','crownback','reedclaw'])for(const mesh of ['Iris','Cornea']){
 const s=JSON.parse(fs.readFileSync('capture/'+name+'-'+mesh+'.json')),a=generateEyes(s),b=arr(fs.readFileSync('capture/'+name+'-'+mesh+'.source.f32')),u=arr(fs.readFileSync('capture/'+name+'-'+mesh+'.uv.f32')),c=arr(fs.readFileSync('capture/'+name+'-'+mesh+'.colors.f32'));let pe=0,ue=0,ce=0,count=0;
 for(let i=0;i<s.sourceVertices;i++)if(a.valid[i]){count++;for(let j=0;j<3;j++){pe=Math.max(pe,Math.abs(a.pos[i*3+j]-b[i*3+j]));ce=Math.max(ce,Math.abs(a.color[i*3+j]-c[i*4+j]))}for(let j=0;j<2;j++)ue=Math.max(ue,Math.abs(a.uv[i*2+j]-u[i*2+j]))}
 if(pe>1e-5||ue>1e-5||ce>1e-5)throw Error(name+' '+mesh+' mismatch '+[pe,ue,ce]);const kinds=Object.fromEntries([...new Set(s.records.map(x=>x.kind))].map(k=>[k,s.records.filter(x=>x.kind===k).length]));proof.push({name,mesh,count,pe,ue,ce,kinds});console.log(proof.at(-1))
}
fs.writeFileSync('capture/source-proof.json',JSON.stringify(proof,null,2));
