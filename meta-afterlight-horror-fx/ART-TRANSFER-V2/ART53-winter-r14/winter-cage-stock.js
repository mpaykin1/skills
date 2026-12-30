// Exact owner source-derived lamp heads and source tube mounting arms.
// A shared indexed cache; no per-instance duplicate geometry or light changes.
function createWinterCageStock(gl,plan,pack){
 const catalog=new Map(pack.map(p=>[p.id,p])),models=new Map(),buffers=new Map(),batches=new Map();let on=true,mask=false,triangles=0,instances=0;
 function model(id){if(models.has(id))return models.get(id);let p=catalog.get(id);if(!p)throw Error('missing cage stock');let raw=unifiedUnpack(p.blob,p.verticesBytes+p.indicesBytes),vb=raw.slice(0,p.verticesBytes),ib=raw.slice(p.verticesBytes),V=new Float32Array(vb.buffer,vb.byteOffset,vb.byteLength/4),I=new Uint16Array(ib.buffer,ib.byteOffset,ib.byteLength/2);let m={...p,V,I};models.set(id,m);return m;}
 function queue(m,origin,s,yaw,phase){let q=batches.get(m.id);if(!q){q={m,data:[]};batches.set(m.id,q);}q.data.push(...origin,...s,yaw,phase);triangles+=m.I.length/3;instances++;}
 function reset(){batches.clear();triangles=instances=0;}
 function attach(item){let p=item.p;if(!on||!item.fresh||p.proto.kind!=='lamp')return false;
  let sign=Math.sign(p.proto.emitter[0]),id=item.phase<Math.PI?'tower-cage':'abyss-work-cage',h=model(id),a=model(p.proto.name+'-'+id+'-arm'),origin=[p.emitter[0],p.emitter[1],item.z-p.emitter[2]],yaw=p.yaw+(id==='abyss-work-cage'&&sign<0?Math.PI:0);
  item.cage=[{m:h,origin,yaw,part:'head'},{m:a,origin,yaw:p.yaw,part:'arm'}];item.cageType=id;queue(h,origin,p.s,yaw,item.phase);queue(a,origin,p.s,p.yaw,item.phase);return true;
 }
 function pos(item,part,index){let k=part.m.I[index]*7,v=part.m.V,q=plan.rotated([v[k],v[k+1],v[k+2]],part.yaw,item.p.s);return q.map((x,j)=>x+part.origin[j]);}
 function ensure(m,instanceBuffer){if(buffers.has(m.id))return buffers.get(m.id);let va=gl.createVertexArray(),vb=gl.createBuffer(),ei=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,m.V,gl.STATIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,[0,12,24][i]);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ei);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.I,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);for(let i=0;i<3;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,[3,4,1][i],gl.FLOAT,false,32,[0,12,28][i]);gl.vertexAttribDivisor(3+i,1);}let o={va,vb,ei,bytes:m.V.byteLength+m.I.byteLength};buffers.set(m.id,o);return o;}
 function draw(l,instanceBuffer){if(!batches.size)return;gl.uniform3f(l.sourceAnchor,0,0,0);gl.uniform1f(l.treeHeight,0);gl.uniform1i(l.cageMask,mask?1:0);
  const drawPart=(q,glass)=>{let m=q.m,n=glass?m.I.length-m.opaqueIndices:m.opaqueIndices;if(!n)return;let b=ensure(m,instanceBuffer);gl.bindVertexArray(b.va);gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(q.data),gl.DYNAMIC_DRAW);gl.drawElementsInstanced(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,glass?m.opaqueIndices*2:0,q.data.length/8);};
  gl.disable(gl.BLEND);gl.depthMask(true);for(let q of batches.values())drawPart(q,false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let q of batches.values())drawPart(q,true);gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1i(l.cageMask,0);
 }
 function dispose(){for(let b of buffers.values()){gl.deleteVertexArray(b.va);gl.deleteBuffer(b.vb);gl.deleteBuffer(b.ei);}buffers.clear();reset();}
 function stats(){let bytes=[...models.values()].reduce((n,m)=>n+m.V.byteLength+m.I.byteLength,0),gpu=[...buffers.values()].reduce((n,b)=>n+b.bytes,0),draws=[...batches.values()].reduce((n,q)=>n+1+(q.m.I.length>q.m.opaqueIndices?1:0),0);return {cageOn:on,cageMask:mask,cageSharedBytes:bytes,cageGpuBytes:gpu,cagePartInstances:instances,cageDraws:draws,cageTriangles:triangles};}
 return {attach,pos,reset,draw,dispose,stats,set:v=>{on=!!v;},setMask:v=>{mask=!!v;},get mask(){return mask;}};
}
