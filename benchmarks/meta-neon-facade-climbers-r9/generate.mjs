import fs from 'node:fs';
import crypto from 'node:crypto';
import {getPlantData,getPlantMap} from './upstream/src/geometry.js';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),S=JSON.parse(fs.readFileSync('charts2.json')),plants=[],rejected=[],buffers=[];
const sdfRect=(x,y,a,b,c,d)=>{let qx=Math.abs(x-(a+c)/2)-(c-a)/2,qy=Math.abs(y-(b+d)/2)-(d-b)/2;return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)}
function support(q){
 const W=q.nx-1,H=q.ny-1,invalid=[];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(!q.validCells[j*W+i])invalid.push([q.x0+i*q.dx,q.y0+j*q.dy,q.x0+(i+1)*q.dx,q.y0+(j+1)*q.dy]);
 function clearanceAt(x,y){let d=Math.min(x-q.x0,q.x0+W*q.dx-x,y-q.y0,q.y0+H*q.dy-y);for(let r of invalid)d=Math.min(d,sdfRect(x,y,...r));for(let r of q.rects)d=Math.min(d,sdfRect(x,y,...r));return d}
 function depthAt(x,y){
  let a=(x-q.x0)/q.dx,b=(y-q.y0)/q.dy,i=Math.max(0,Math.min(W-1,Math.floor(a))),j=Math.max(0,Math.min(H-1,Math.floor(b))),z=[q.depth[j*q.nx+i],q.depth[j*q.nx+i+1],q.depth[(j+1)*q.nx+i],q.depth[(j+1)*q.nx+i+1]],u=Math.min(1,Math.max(0,a-i)),v=Math.min(1,Math.max(0,b-j));
  let fallback=z.filter(a=>a!==null);if(!fallback.length)return q.root.depth;let avg=fallback.reduce((s,x)=>s+x,0)/fallback.length;z=z.map(x=>x??avg);return (1-v)*((1-u)*z[0]+u*z[1])+v*((1-u)*z[2]+u*z[3]);
 }
 return{clearanceAt,depthAt}
}
function encode(p){
 const a=p.attributes,n=a.position.length/3,c=Buffer.alloc(n*24),I=Buffer.alloc(p.index.length*2);let err=0,normalErr=0,colorErr=0,uvErr=0;
 if(n>65535)throw Error('index limit');
 for(let i=0;i<n;i++){
  for(let k=0;k<3;k++){let v=a.position[3*i+k],j=a.joint[3*i+k],u=Math.round(v*1000),w=Math.round(j*1000);c.writeInt16LE(u,i*24+2*k);c.writeInt16LE(w,i*24+6+2*k);err=Math.max(err,Math.abs(v-u/1000),Math.abs(j-w/1000));let nv=a.normal[3*i+k],nc=Math.round(nv*127);c.writeInt8(nc,i*24+12+k);normalErr=Math.max(normalErr,Math.abs(nv-nc/127));let col=a.color[3*i+k],cc=Math.round(Math.max(0,Math.min(1,col))*255);c.writeUInt8(cc,i*24+15+k);colorErr=Math.max(colorErr,Math.abs(col-cc/255));}
  let org=a.organ[i],t=Math.round(Math.max(0,Math.min(1,a.transmission[i]))*255);c.writeUInt8(org,i*24+18);c.writeUInt8(t,i*24+19);
  for(let k=0;k<2;k++){let v=a.uv[2*i+k],u=Math.round(v*2048);if(u<-32768||u>32767)throw Error('uv overflow');c.writeInt16LE(u,i*24+20+k*2);uvErr=Math.max(uvErr,Math.abs(v-u/2048))}
 }
 for(let i=0;i<p.index.length;i++)I.writeUInt16LE(p.index[i],i*2);
 return{v:c,idx:I,metrics:{vertices:n,triangles:p.index.length/3,err,normalErr,colorErr,uvErr,organs:Object.fromEntries([...new Set(a.organ)].map(k=>[p.material.organs[k],a.organ.filter(q=>q===k).length]))}};
}
for(let i=0;i<S.charts.length;i++){
 const q=S.charts[i],species=['ivy','bostonIvy','virginiaCreeper'][i%3],season=i%3===0?'summer':'autumn',seed=7301+i*317,sp=support(q),maxWidth=.54+(i%4)*.07;
 let path=q.path.filter((v,j,a)=>j===0||j===a.length-1||Math.abs((v[0]-a[j-1][0])*(a[j+1][1]-v[1])-(v[1]-a[j-1][1])*(a[j+1][0]-v[0]))>1e-5);
 try{
  let opts={seed,season,maturity:1,wetness:.65,path,density:1.25,spread:maxWidth,internode:.12,wander:.28,drape:q.root.ledge?.6:.12,...sp};
  let mid=getPlantData(species,{...opts,lod:'mid'}),far=getPlantData(species,{...opts,lod:'far'});let md=encode(mid),fd=encode(far);
  if(md.metrics.triangles<90||!md.metrics.organs.leaf){rejected.push({i,reason:'too little foliage',metrics:md.metrics});continue}
  let row={i,name:q.name,species,season,seed,path,root:q.root,origin:q.origin,normal:q.normal,right:q.right,sourceCamera:q.sourceCamera,sourceDistance:q.sourceDistance,mid:{...md.metrics,bounds:mid.bounds},far:{...fd.metrics,bounds:far.bounds}};
  for(let [key,data] of [['mid',md],['far',fd]]){let off=buffers.reduce((s,b)=>s+b.length,0);row[key].vertexOffset=off;row[key].indexOffset=off+data.v.length;buffers.push(data.v,data.idx)}
  plants.push(row);console.log('plant',i,species,md.metrics.triangles,fd.metrics.triangles,md.metrics.organs.leaf,mid.bounds)
 }catch(e){rejected.push({i,reason:String(e)});console.log('reject',i,e.message)}
}
const map=getPlantMap('climber');const mapOffset=buffers.reduce((s,b)=>s+b.length,0);buffers.push(Buffer.from(map.data));const bin=Buffer.concat(buffers);
const out={source:'maxliebscher/WeedsJS',commit:'67726edff2b001a8e9339b94774af5aaf0f39a2b',licenseBlob:'e6eebede5b2a1543a0f0e35d2566c8d0225101dd',three:'0.185.1',plants,rejected,texture:{offset:mapOffset,width:map.width,height:map.height,channels:map.channels,sha:sha(map.data)},bufferSHA:sha(bin),bytes:bin.length};
fs.writeFileSync('plants.json',JSON.stringify(out,null,1));fs.writeFileSync('plants.bin',bin);console.log('total',plants.length,rejected.length,bin.length);
