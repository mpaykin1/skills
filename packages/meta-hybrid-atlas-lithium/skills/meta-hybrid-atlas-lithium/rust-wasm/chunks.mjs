// Original META opaque voxel greedy meshing; no third-party source. Positions are chunk-local; world-space sampler guarantees seam parity. Transparent materials require a separate renderer.
export function meshChunk(origin,size,sample){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||!Number.isInteger(size)||size<1||size>64||typeof sample!=="function")throw RangeError("chunk");
 const pos=[],norm=[],material=[],indices=[],mask=new Int32Array(size*size);
 const at=(p)=>{const v=sample(p[0]+origin[0],p[1]+origin[1],p[2]+origin[2]);if(!Number.isInteger(v)||v<0||v>2147483647)throw RangeError("opaque material ID");return v;};
 for(let d=0;d<3;d++){
  const u=(d+1)%3,v=(d+2)%3;
  for(let sign of [-1,1]){
   for(let slice=0;slice<size;slice++){
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const p=[0,0,0];p[d]=slice;p[u]=i;p[v]=j;
     const a=at(p);p[d]+=sign;mask[j*size+i]=a&&!at(p)?a:0;
    }
    for(let j=0;j<size;j++)for(let i=0;i<size;){
     const m=mask[j*size+i];if(!m){i++;continue;}
     let w=1,h=1;while(i+w<size&&mask[j*size+i+w]===m)w++;
     outer:while(j+h<size){for(let k=0;k<w;k++)if(mask[(j+h)*size+i+k]!==m)break outer;h++;}
     const p=[0,0,0];p[d]=slice+(sign>0?1:0);p[u]=i;p[v]=j;
     const q=p.slice(),r=p.slice(),s=p.slice();q[u]+=w;r[u]+=w;r[v]+=h;s[v]+=h;
     const k=pos.length/3;for(const a of [p,q,r,s]){pos.push(...a);const n=[0,0,0];n[d]=sign;norm.push(...n);material.push(m);}
     indices.push(...(sign>0?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]));
     for(let y=0;y<h;y++)mask.fill(0,(j+y)*size+i,(j+y)*size+i+w);
     i+=w;
    }
   }
  }
 }
 return {positions:Float32Array.from(pos),normals:Int8Array.from(norm),materials:Uint32Array.from(material),indices:Uint32Array.from(indices),quads:indices.length/6};
}
export function createChunkStreamer({size=16,radius=2,budget=2,sample,dispose=()=>{}}){
 if(!Number.isInteger(size)||size<1||size>64||!Number.isInteger(radius)||radius<0||radius>8||!Number.isInteger(budget)||budget<1||budget>16||typeof sample!=="function")throw RangeError("streamer config");
 const active=new Map();
 const id=(p)=>p.join(",");
 return {
  active,
  update(x,y,z){
   if(![x,y,z].every(Number.isFinite))throw RangeError("position");
   const c=[x,y,z].map(v=>Math.floor(v/size));
   const want=[];
   for(let dz=-radius;dz<=radius;dz++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    const p=[c[0]+dx,c[1]+dy,c[2]+dz];want.push({p,key:id(p),dist:dx*dx+dy*dy+dz*dz});
   }
   const keys=new Set(want.map(w=>w.key));
   for(const [key,chunk] of active)if(!keys.has(key)){dispose(chunk);active.delete(key);}
   want.sort((a,b)=>a.dist-b.dist||a.key.localeCompare(b.key));
   let built=0;
   for(const w of want){if(built>=budget)break;if(active.has(w.key))continue;
    const origin=w.p.map(v=>v*size);active.set(w.key,{origin,mesh:meshChunk(origin,size,sample)});built++;
   }
   return {built,resident:active.size,pending:want.length-active.size};
  },
  clear(){for(const v of active.values())dispose(v);active.clear();}
 };
}
