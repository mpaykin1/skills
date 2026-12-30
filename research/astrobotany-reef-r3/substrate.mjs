// Exact owner GLB reader for position, indices, original image buffers; translation-only owner model.
export function parseGLB(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.length)throw Error('invalid GLB');
 const jl=dv.getUint32(12,true);if(dv.getUint32(16,true)!==0x4e4f534a)throw Error('missing JSON');
 let j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jl))),at=20+jl;const bl=dv.getUint32(at,true);if(dv.getUint32(at+4,true)!==0x004e4942)throw Error('missing BIN');
 const bin=bytes.subarray(at+8,at+8+bl);let data=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 function read(i){let a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[a.type],sz={5126:4,5125:4,5123:2,5121:1}[a.componentType];
  if(!n||!sz||a.sparse)throw Error('unsupported source accessor');let off=(v.byteOffset??0)+(a.byteOffset??0),step=v.byteStride??n*sz;if(off+(a.count-1)*step+n*sz>bin.length)throw Error('source range');let out=[];
  for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){let z=off+k*step+c*sz;out.push(a.componentType===5126?data.getFloat32(z,true):a.componentType===5125?data.getUint32(z,true):a.componentType===5123?data.getUint16(z,true):data.getUint8(z));}return out;}
 const meshes=[];
 function walk(i,t){let o=j.nodes[i];if(o.matrix||o.rotation||o.scale)throw Error('not original translation-only substrate');let off=t.map((x,k)=>x+(o.translation?.[k]??0)); if(o.mesh!==undefined)for(let p of j.meshes[o.mesh].primitives){if((p.mode??4)!==4)throw Error('non-triangle primitive');let raw=read(p.attributes.POSITION),P=raw.map((x,k)=>x+off[k%3]),U=read(p.attributes.TEXCOORD_0),I=read(p.indices);if(I.some(x=>x>=P.length/3))throw Error('source index');meshes.push({name:o.name,material:p.material,position:P,uv:U,index:I});}for(let c of o.children??[])walk(c,off);}
 for(let i of j.scenes[j.scene??0].nodes)walk(i,[0,0,0]);
 const images=j.images.map(a=>{let v=j.bufferViews[a.bufferView];return bin.slice(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)});
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let m of meshes)for(let k=0;k<m.position.length;k++) {let c=k%3;lo[c]=Math.min(lo[c],m.position[k]);hi[c]=Math.max(hi[c],m.position[k]);}
 return {meshes,metadata:j,images,lo,hi,triangles:meshes.reduce((s,m)=>s+m.index.length/3,0)};
}
export function topFaces(s){let out=[];for(let m of s.meshes)for(let i=0;i<m.index.length;i+=3){let [a,b,c]=m.index.slice(i,i+3).map(k=>m.position.slice(3*k,3*k+3));if(Math.max(Math.abs(a[1]-b[1]),Math.abs(a[1]-c[1]))>1e-8)continue;
 const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]),ny=u[2]*v[0]-u[0]*v[2];if(ny<=1e-10)continue;
 out.push({a,b,c,y:a[1],lo:[Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2])],hi:[Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2])],tri:i/3,material:m.material});
 }return out;}
export function topAt(f,x,z){let best=null;for(let t of f){if(x<t.lo[0]-1e-8||x>t.hi[0]+1e-8||z<t.lo[1]-1e-8||z>t.hi[1]+1e-8)continue;let [a,b,c]=[t.a,t.b,t.c],ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],d=ux*vz-uz*vx,k=((x-a[0])*vz-(z-a[2])*vx)/d,l=(ux*(z-a[2])-uz*(x-a[0]))/d;if(k>=-1e-8&&l>=-1e-8&&k+l<=1+1e-8&&(!best||t.y>best.y))best=t;}return best;}
export function seat(s,r=.12){let f=topFaces(s),h=f.filter(t=>Math.abs(t.y-s.hi[1])<1e-8),candidates=[];for(let t of h){let p=[(t.a[0]+t.b[0]+t.c[0])/3,t.y,(t.a[2]+t.b[2]+t.c[2])/3];candidates.push(p,[(t.lo[0]+t.hi[0])/2,t.y,(t.lo[1]+t.hi[1])/2])}
 // Pick a physical flat top area broad enough for all root-contact samples, not artificial ground.
 const samples=[];for(let ring=0;ring<=4;ring++)for(let i=0;i<(ring===0?1:24);i++){let a=i/24*2*Math.PI;samples.push([Math.cos(a)*r*ring/4,Math.sin(a)*r*ring/4]);}
 let scores=[];for(let p of candidates){let n=0;for(let [x,z]of samples){let q=topAt(h,p[0]+x,p[2]+z);if(q&&Math.abs(q.y-p[1])<1e-8)n++;}scores.push({p,n});}
 scores.sort((a,b)=>b.n-a.n||Math.abs(a.p[0])-Math.abs(b.p[0]));let fit=scores[0];if(!fit||fit.n!==samples.length)throw Error('no full source plateau seat '+JSON.stringify(fit));return {point:fit.p,radius:r,samples:samples.length,topFaces:h.length,sourceMaxY:s.hi[1]};}
