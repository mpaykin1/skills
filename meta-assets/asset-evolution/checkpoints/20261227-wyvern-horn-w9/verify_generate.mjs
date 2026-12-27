import fs from'node:fs';import{generateHorn}from'./generate_horn.mjs';
for(const name of ['ironback','needlewing','crownback','reedclaw']){
 const s=JSON.parse(fs.readFileSync('capture-paths/'+name+'.json'));for(const mode of [true,false]){
 const a=generateHorn(s,{useCapturedRings:mode});const ref=fs.readFileSync('capture-paths/'+name+'.source.f32');const b=new Float32Array(ref.buffer.slice(ref.byteOffset,ref.byteOffset+ref.byteLength));let mx=0,mse=0,worst=0;for(let i=0;i<b.length;i++){const d=Math.abs(a.pos[i]-b[i]);if(d>mx){mx=d;worst=i}mse+=d*d};console.log(name,mode?'captured':'parametric',mx,Math.sqrt(mse/b.length),worst);
 if(!mode){fs.writeFileSync('capture-paths/'+name+'.jspos.f32',Buffer.from(a.pos.buffer));fs.writeFileSync('capture-paths/'+name+'.jsuv.f32',Buffer.from(a.uv.buffer));fs.writeFileSync('capture-paths/'+name+'.jscolor.f32',Buffer.from(a.colors.buffer))}
 }}
