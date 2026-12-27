import fs from 'node:fs';import{generateHide}from'./generate_hide.mjs';
const arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));let out=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const low=name.toLowerCase(),spec=JSON.parse(fs.readFileSync('capture/'+low+'.json')),g=generateHide(spec),p=arr(fs.readFileSync('capture/'+low+'.source.f32'),Float32Array),u=arr(fs.readFileSync('capture/'+low+'.uv.f32'),Float32Array),c=arr(fs.readFileSync('capture/'+low+'.color.f32'),Float32Array);
 let m=[0,0,0],roles={};for(const r of spec.records){let count=(r.m+1)*(r.closed?r.n:r.n+1),err=[0,0,0];for(let i=r.start;i<r.start+count;i++){for(let j=0;j<3;j++){err[0]=Math.max(err[0],Math.abs(g.pos[i*3+j]-p[i*3+j]));err[2]=Math.max(err[2],Math.abs(g.color[i*3+j]-c[i*4+j]))}for(let j=0;j<2;j++)err[1]=Math.max(err[1],Math.abs(g.uv[i*2+j]-u[i*2+j]));}roles[r.kind]={count,maxPosition:err[0],maxUV:err[1],maxColor:err[2]};for(let j=0;j<3;j++)m[j]=Math.max(m[j],err[j])}
 console.log(name,m,roles);if(m[0]>.0001||m[1]>.00005||m[2]>.00002)throw Error('source parity');out.push({name,errors:m,roles})
}
fs.writeFileSync('capture/source-proof.json',JSON.stringify(out,null,2));
