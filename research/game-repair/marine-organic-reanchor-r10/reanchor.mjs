// Source-neutral component index pruning and rigid relocation of independently approved growth clusters.
export function removeTriangleRuns(index,runs,removedCount){
 if(!(index instanceof Uint16Array||index instanceof Uint32Array)||index.length%3||!Array.isArray(runs)||!Number.isSafeInteger(removedCount)||removedCount<0)throw Error("index schema");
 const n=index.length/3,drop=new Uint8Array(n);let count=0;
 for(const r of runs){if(!Array.isArray(r)||r.length!==2)throw Error("run schema");const [a,k]=r;
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(k)||a<0||k<1||a+k>n)throw Error("run range");
  for(let i=a;i<a+k;i++){if(drop[i])throw Error("duplicate run");drop[i]=1;count++}
 }
 if(count!==removedCount)throw Error("run count");
 const dst=new index.constructor(index.length-count*3);let k=0;
 for(let i=0;i<n;i++)if(!drop[i])for(let j=0;j<3;j++)dst[k++]=index[i*3+j];
 if(k!==dst.length)throw Error("index length");return dst;
}
export function relocateClusters(base,protectedVertices,moves,scale=1e5,maxDelta=15000){
 if(!(base instanceof Float32Array)||base.length%3||!Number.isSafeInteger(protectedVertices)||protectedVertices<0||protectedVertices>base.length/3||!Array.isArray(moves)||!Number.isSafeInteger(scale)||scale<=0||!Number.isFinite(maxDelta)||maxDelta<=0)throw Error("position schema");
 const n=base.length/3-protectedVertices,out=base.slice(),seen=new Uint8Array(n);
 for(const m of moves){
  if(!Array.isArray(m)||m.length!==5||!m.every(Number.isSafeInteger))throw Error("move schema");
  const [a,k,dx,dy,dz]=m;if(a<0||k<1||a+k>n||Math.hypot(dx,dy,dz)>maxDelta)throw Error("move range");
  for(let i=a;i<a+k;i++){if(seen[i])throw Error("overlapping cluster");seen[i]=1;const st=(protectedVertices+i)*3;out[st]=Math.round((base[st]+dx/scale)*scale)/scale;out[st+1]=Math.round((base[st+1]+dy/scale)*scale)/scale;out[st+2]=Math.round((base[st+2]+dz/scale)*scale)/scale}
 }
 return out;
}
