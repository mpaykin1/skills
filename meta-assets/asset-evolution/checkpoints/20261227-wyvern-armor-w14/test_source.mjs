import fs from'node:fs';import{generateScuteExtras}from'./generate_extras.mjs';
const arr=b=>new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),proof=[];
for(const name of ['ironback','needlewing','crownback','reedclaw']){
 const s=JSON.parse(fs.readFileSync('capture/'+name+'.json')),spec={sourceVertices:s.sourceVertices,profile:s.profile,scale:s.scale,records:s.extras},a=generateScuteExtras(spec),b=arr(fs.readFileSync('capture/'+name+'.source.f32')),u=arr(fs.readFileSync('capture/'+name+'.uv.f32')),c=arr(fs.readFileSync('capture/'+name+'.color.f32'));let pe=0,ue=0,ce=0,count=0;
 for(let i=0;i<spec.sourceVertices;i++)if(a.valid[i]){count++;for(let j=0;j<3;j++){pe=Math.max(pe,Math.abs(a.pos[i*3+j]-b[i*3+j]));ce=Math.max(ce,Math.abs(a.color[i*3+j]-c[i*4+j]))}for(let j=0;j<2;j++)ue=Math.max(ue,Math.abs(a.uv[i*2+j]-u[i*2+j]))}
 if(pe>1e-5||ue>1e-5||ce>1e-5)throw Error(name+' mismatch '+[pe,ue,ce]);proof.push({name,count,pe,ue,ce,lamella:spec.records.filter(r=>r.kind==='lamella').length,sweeps:spec.records.filter(r=>r.kind==='sweep').length});console.log(proof.at(-1))
}
fs.writeFileSync('capture/source-proof.json',JSON.stringify(proof,null,2));
