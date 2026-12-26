const fs=require('fs'),zlib=require('zlib'),crypto=require('crypto'),path=require('path'),{MeshoptSimplifier}=require('../lantern-gpu-assets/deps/node_modules/meshoptimizer');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'), enc=a=>zlib.gzipSync(Buffer.from(a.buffer,a.byteOffset,a.byteLength),{level:9}).toString('base64');
(async()=>{await MeshoptSimplifier.ready;const pack=[],audit=[];for(const name of ['vesper-19','briar-83','foundry-109']){
 const f=path.join(__dirname,'../lantern-gpu-assets/masters',name+'-high-head.glb'),b=fs.readFileSync(f),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),bin=b.subarray(28+b.readUInt32LE(12)),rec=JSON.parse(fs.readFileSync(f.replace('.glb','-receipt.json')));if(sha(b)!==rec.sha256)throw Error('wrong source');
 function acc(i){let a=doc.accessors[i],v=doc.bufferViews[a.bufferView],o=(a.byteOffset||0)+(v.byteOffset||0),size=a.count*({VEC3:3,VEC2:2,SCALAR:1}[a.type]),x=bin.subarray(o,o+size*4);return a.componentType===5126?new Float32Array(x.buffer.slice(x.byteOffset,x.byteOffset+x.length)):new Uint32Array(x.buffer.slice(x.byteOffset,x.byteOffset+x.length))}
 let data={id:name,source:rec.sha256,bounds:rec.bounds_m,socket:rec.light_socket_m,primitives:[]},metrics=[];
 for(let p of doc.meshes[0].primitives){let pos=acc(p.attributes.POSITION),normal=acc(p.attributes.NORMAL),uv=acc(p.attributes.TEXCOORD_0),ix=acc(p.indices);let low=ix,error=0,mat=p.material;
  if(mat===0){const attr=new Float32Array(pos.length/3*5);for(let k=0;k<pos.length/3;k++)for(let j=0;j<5;j++)attr[k*5+j]=j<3?normal[k*3+j]:uv[k*2+j-3];
   [low,error]=MeshoptSimplifier.simplifyWithAttributes(ix,pos,3,attr,5,[1,1,1,.5,.5],null,Math.floor(ix.length*.35/3)*3,.012,[]);if(!low.length||error>.0121)throw Error('LOD error');
  }
  if(pos.length%3||normal.length!==pos.length||uv.length!==pos.length/3*2||ix.length%3||low.length%3||Math.max(...ix)>pos.length/3-1)throw Error('invalid source geometry');
  let minarea=Infinity;for(let a of [ix,low])for(let i=0;i<a.length;i+=3){let [x,y,z]=a.slice(i,i+3).map(v=>v*3);let p1=[pos[y]-pos[x],pos[y+1]-pos[x+1],pos[y+2]-pos[x+2]],p2=[pos[z]-pos[x],pos[z+1]-pos[x+1],pos[z+2]-pos[x+2]],A=Math.hypot(p1[1]*p2[2]-p1[2]*p2[1],p1[2]*p2[0]-p1[0]*p2[2],p1[0]*p2[1]-p1[1]*p2[0]);if(A<=1e-13)throw Error('degenerate');minarea=Math.min(minarea,A*.5)}
  const srcidx=Uint16Array.from(ix),lowidx=Uint16Array.from(low);data.primitives.push({material:mat,count:pos.length/3,position:enc(pos),normal:enc(normal),uv:enc(uv),index:enc(srcidx),...(mat===0?{low:enc(lowidx)}:{})});
  metrics.push({mat,highTriangles:ix.length/3,lowTriangles:low.length/3,originalVertexArraysExact:true,relativeError:error,minarea});
 }
 pack.push(data);audit.push({id:name,source:rec.sha256,metrics});
}
fs.writeFileSync(path.join(__dirname,'head-templates.json'),JSON.stringify(pack));fs.writeFileSync(path.join(__dirname,'head-template-proof.json'),JSON.stringify(audit,null,2));console.log(JSON.stringify(audit))})().catch(e=>{console.error(e);process.exit(1)})
