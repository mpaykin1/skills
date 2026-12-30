// Independent new pass, same established sign material and physical scene depth.
let __r22Enabled=true,__r22Reflect=true,__r22Debug=0;
function __r22WireCreate(plans){
 const P=[],C=[],K=[],W=[],M=[],I=[],groups=[],parts=[],stats=[];
 for(let p of plans){
  const g=__r22Geo.makeWire(p),base=P.length/3,first=I.length,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let k=0;k<g.P.length;k+=3){let x=g.P.slice(k,k+3);P.push(...x);C.push(...g.C.slice(k,k+3));K.push(0,p.id,0);W.push(...Y0(x[0],x[1],x[2],.25,p.id*2.37));M.push(...g.M.slice(k,k+3));for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],x[j]-Math.abs(g.M[k+j]));hi[j]=Math.max(hi[j],x[j]+Math.abs(g.M[k+j]));}}
  for(let k of g.I)I.push(k+base);let count=I.length-first;
  parts.push({id:p.id,word:p.word,source:p.hit.instance,lo,hi,first,count});stats.push({id:p.id,district:p.district,recipe:p.recipe,triangles:count/3});
  let q=groups.at(-1);if(!q||q.district!==p.district){q={district:p.district,lo:lo.slice(),hi:hi.slice(),first,count:0};groups.push(q)}q.count+=count;for(let j=0;j<3;j++){q.lo[j]=Math.min(q.lo[j],lo[j]);q.hi[j]=Math.max(q.hi[j],hi[j]);}
 }
 const program=m1(__R22_SHADER_ARGS__),vao=a.createVertexArray();a.bindVertexArray(vao);
 const PP=new Float32Array(P),MM=new Float32Array(M),II=P.length/3<=65535?new Uint16Array(I):new Uint32Array(I),bytes=PP.byteLength+MM.byteLength+II.byteLength+(C.length+K.length+W.length)*4;
 for(const [idx,arr]of[[0,PP],[1,new Float32Array(C)],[2,new Float32Array(K)],[3,new Float32Array(W)],[4,MM]]){S1(a.ARRAY_BUFFER,arr);a.enableVertexAttribArray(idx);a.vertexAttribPointer(idx,idx===3?4:3,a.FLOAT,false,0,0)}
 S1(a.ELEMENT_ARRAY_BUFFER,II);const U=Object.fromEntries(["vp","time","eye","reflectionPass","weatherTrim","weatherEnabled","realSparks","bloomMode","zoneDebug"].map(n=>[n,Q1(program,n)]));
 function draw(cam,t,ref,cull){
  a.useProgram(program);a.bindVertexArray(vao);a.uniformMatrix4fv(U.vp,false,cam.vp);a.uniform1f(U.time,t);a.uniform3fv(U.eye,cam.e);a.uniform1f(U.reflectionPass,ref?1:0);a.activeTexture(a.TEXTURE5);a.bindTexture(a.TEXTURE_2D,Z0);a.uniform1i(U.weatherTrim,5);a.uniform1f(U.weatherEnabled,L0?1:0);a.uniform1f(U.bloomMode,t2&&F1.supported?1:0);a.uniform1f(U.realSparks,U1?.supported&&a2&&!c2?1:0);a.uniform1f(U.zoneDebug,__r22Debug);a.enable(a.DEPTH_TEST);a.depthMask(true);
  let draws=0,tris=0;for(const q of groups){if(C2&&cull&&!cull(q,cam.vp))continue;a.drawElements(a.TRIANGLES,q.count,II instanceof Uint16Array?a.UNSIGNED_SHORT:a.UNSIGNED_INT,q.first*II.BYTES_PER_ELEMENT);draws++;tris+=q.count/3;}return {draws,tris};
 }
 function pick(o,d,limit,t){if(!__r22Enabled||!E||!l2)return null;let best=limit,hit=null;
  for(let q of parts){if(!e2(o,d,q.lo,q.hi,best))continue;let wave=Math.sin(t*.9+q.id*.73),v=k=>{let i=II[k]*3;return [PP[i]+MM[i]*wave,PP[i+1]+MM[i+1]*wave,PP[i+2]+MM[i+2]*wave];};
  for(let i=q.first;i<q.first+q.count;i+=3){let z=y2(o,d,v(i),v(i+1),v(i+2));if(z<best){best=z;hit={instance:"Neon "+q.word+" • cable",zoneSign:q.id,wire:true,source:q.source,triangle:(i-q.first)/3,distance:z,position:o.map((x,j)=>x+d[j]*z)}}}}return hit;}
 const triangles=II.length/3,vertices=PP.length/3;P.length=C.length=K.length=W.length=M.length=I.length=0;return {draw,pick,stats,triangles,vertices,gpuBytes:bytes,indexBytes:II.BYTES_PER_ELEMENT};
}
