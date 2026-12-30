const fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),assert=require('node:assert/strict'),T=require('/tmp/a02-r19-boot/runtime/node_modules/three/build/three.cjs');assert.equal(T.REVISION,'160');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const owner=fs.readFileSync('/workspace/scratch/c1b46f14ca9b/afterlight-four/a4/main.js','utf8');
const f0=owner.indexOf('function ug('),f1=owner.indexOf('var se=Math.fround',f0),f=owner.slice(f0,f1);
assert(f.includes('w.position.set(T*Math.cos(U),T*Math.sin(U),.409)')&&f.includes('w.position.z=.373'));
const x0=f.indexOf('let v=new s.CylinderGeometry'),x1=f.indexOf('let y=48',x0),source=f.slice(x0,x1);
const [bolt,washer]=new Function('s',source+'return [v,x];')(T);
const sourceMeta=JSON.parse(fs.readFileSync('/tmp/infinite-winter/owner-cage-receipt.json')),pack=JSON.parse(fs.readFileSync('source-pack.json'));
const vec=a=>new T.Vector3(...a),unitZ=vec([0,0,1]);
const family={
 'tower-cage':{part:1,normal:[0,1,0],scale:.12,seat:[[0,.1378,.041],[0,.1378,-.041]],rotation:[.13,.47]},
 'abyss-work-cage':{part:0,normal:[1,0,0],scale:.09,seat:[[-.28125,.103,.052],[-.28125,.103,-.052],[-.28125,-.103,.052],[-.28125,-.103,-.052]],rotation:[.17,.44,.72,.96]}
};
function unpack(p){const r=zlib.inflateSync(Buffer.from(p.blob,'base64'));assert.equal(r.length,p.verticesBytes+p.indicesBytes);const V=new Float32Array(r.buffer,r.byteOffset,p.verticesBytes/4),I=new Uint16Array(r.buffer,r.byteOffset+p.verticesBytes,p.indicesBytes/2);return {V,I,rawSha:sha(r)};}
const triFrom=(V,I)=>{const out=[];for(let k=0;k<I.length;k+=3)out.push([0,1,2].map(j=>vec([...V.slice(I[k+j]*7,I[k+j]*7+3)])));return out;};
function geometry(g,seat,N,scale,angle,centerZ,role){
 const q=new T.Quaternion().setFromUnitVectors(unitZ,N),spin=new T.Quaternion().setFromAxisAngle(unitZ,angle);
 q.multiply(spin);const verts=[],idx=[],p=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<p.count;i++){const a=new T.Vector3().fromBufferAttribute(p,i);a.z+=centerZ-.3645;a.multiplyScalar(scale).applyQuaternion(q).add(seat);
 const b=new T.Vector3().fromBufferAttribute(n,i).applyQuaternion(q).normalize();verts.push(...a.toArray(),...b.toArray(),role);}
 return {V:Float32Array.from(verts),I:Uint16Array.from(g.index.array),role};
}
function closed(V,I){const tri=triFrom(V,I),keys=new Map(),edges=new Map();let deg=0,volume=0;
 const key=v=>v.toArray().map(x=>Math.round(x*1e7)).join(',');
 for(const ps of tri){let [a,b,c]=ps;volume+=a.dot(b.clone().cross(c))/6;if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-18)deg++;
  const ks=ps.map(key);for(let k=0;k<3;k++){let p=ks[k],q=ks[(k+1)%3],edge=[p,q].sort().join('|'),e=edges.get(edge)||[0,0];e[0]++;e[1]+=p<q?1:-1;edges.set(edge,e);}}
 const bad=[...edges.values()].filter(e=>e[0]!==2||e[1]!==0).length;return{triangles:tri.length,degenerate:deg,badEdges:bad,volume};
}
function support(original,meta,p,seat,N,scale,part){
 const r=new T.Ray(),pt=new T.Vector3(),R=.078*scale,x=vec([1,0,0]);if(Math.abs(x.dot(N))>.9)x.set(0,1,0);x.cross(N).normalize();const y=N.clone().cross(x).normalize();
 const tris=triFrom(original.V,original.I),parts=new Array(tris.length);
 for(const a of meta.ranges){const b=(a.begin+(a.stream==='glass'?p.opaqueIndices:0))/3;for(let i=b;i<b+a.count/3;i++)parts[i]=a.part}
 let errors=[],got=[];
 for(let j=0;j<9;j++){const a=j===0?seat.clone():seat.clone().addScaledVector(x,R*.82*Math.cos((j-1)*Math.PI/4)).addScaledVector(y,R*.82*Math.sin((j-1)*Math.PI/4));
  r.origin.copy(a).addScaledVector(N,.0005);r.direction.copy(N).negate();let best=Infinity,hitPart=-1;
  for(let i=0;i<tris.length;i++){const h=r.intersectTriangle(...tris[i],false,pt);if(h){let d=h.distanceTo(r.origin);if(d<best){best=d;hitPart=parts[i];}}}
  errors.push(Math.abs(best-.0005));got.push(hitPart);
 }return{ok:errors.every(v=>v<=2e-5)&&got.every(v=>v===part),errors,got,maxGap:Math.max(...errors)};
}
const out=[],report={donorSourceSha:sha(owner),functionSha:sha(f),actualConstructorSha:sha(source),constructor:source,revision:T.REVISION,sourcePlateZ:.3645,sourceHeadCenter:.409,sourceWasherCenter:.373,families:[]};
for(const [id,c] of Object.entries(family)){
 const p=pack.find(x=>x.id===id),orig=unpack(p),m=sourceMeta.models.find(x=>x.id===id),N=vec(c.normal),parts=[],v=[],i=[],seats=[];
 for(let k=0;k<c.seat.length;k++){const seat=vec(c.seat[k]),fit=support(orig,m,p,seat,N,c.scale,c.part);
  const float=support(orig,m,p,seat.clone().addScaledVector(N,.003),N,c.scale,c.part),wrong=support(orig,m,p,seat.clone().addScaledVector(N,-.004),N,c.scale,c.part),bad=support(orig,m,p,seat.clone().add(vec([.15,.22,.18])),N,c.scale,c.part);
  const ss={seat:c.seat[k],normal:c.normal,fit,negative:{float:float.ok,wrong:wrong.ok,misplaced:bad.ok},parts:[]};
  for(const [name,g,z,role] of [['bolt',bolt,.409,285],['washer',washer,.373,286]]){const model=geometry(g,seat,N,c.scale,c.rotation[k],z,role),audit=closed(model.V,model.I),begin=i.length,offset=v.length/7;v.push(...model.V);i.push(...[...model.I].map(x=>x+offset));
   const box=new T.Box3().setFromPoints(triFrom(model.V,model.I).flat());
   ss.parts.push({name,role,begin,count:model.I.length,audit,bounds:{min:box.min.toArray(),max:box.max.toArray()}});
   parts.push({seat:k,name,model,box});}
  seats.push(ss);
 }
 const V=Float32Array.from(v),I=Uint16Array.from(i),raw=Buffer.concat([Buffer.from(V.buffer),Buffer.from(I.buffer)]),blob=zlib.deflateSync(raw,{level:9});
 out.push({id,blob:blob.toString('base64'),verticesBytes:V.byteLength,indicesBytes:I.byteLength,opaqueIndices:I.length});
 report.families.push({id,sourceRawSha:orig.rawSha,sourceVertices:orig.V.length/7,sourceTris:orig.I.length/3,appendSha:sha(raw),appendTriangles:I.length/3,appendVertices:V.length/7,scale:c.scale,seats});
}
fs.writeFileSync('fastener-pack.json',JSON.stringify(out));fs.writeFileSync('fastener-receipt-initial.json',JSON.stringify(report,null,2));
for(const m of report.families)console.log(m.id,m.appendTriangles,m.seats.map(x=>({fit:x.fit.ok,max:x.fit.maxGap,neg:x.negative,parts:x.parts.map(p=>p.audit)})));
