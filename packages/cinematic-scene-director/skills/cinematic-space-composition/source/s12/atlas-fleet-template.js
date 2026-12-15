/* S12 only: reuse the exact approved S03-low attributes (GPU data SHA-256 621ec7dfedd8d30896a72b8ee964c914de585a19df16811d4294162c985b9556).
 The new static index table omits only triangles wholly inside a separate closed opaque loft
 or safely back-facing on a closed, non-thin loft for a validated local camera cone.
 "Beams" are open and never culled by orientation. Preserve original order. No asset replacement.
 Layout: masks are precomputed offline and decompressed once; choices add no per-frame buffers/uploads. */
export function setupS12Fleet(){
 const original=hullLevels[1],N=11808;if(!original||original.n!==N*3)return [];
 const code=atob('MASK_CODE'),mask=new Uint8Array(N);let i=0,j=0;
 while(i<code.length){const v=code.charCodeAt(i++);let n=(v&127)+(v<128?1:3);if(v<128){while(n--)mask[j++]=code.charCodeAt(i++);}else{const d=code.charCodeAt(i++)|(code.charCodeAt(i++)<<8);if(!d||d>j)throw Error('S12 atlas mask offset');while(n--){mask[j]=mask[j-d];j++;}}}
 if(j!==N)throw Error('S12 atlas mask length');
 const dirs=CONE_CENTERS,counts=TRI_COUNT_ARRAY;
 const all=new Uint16Array(counts.reduce((a,b)=>a+b,0)*3);
 let cur=0;const handles=[];gl.bindVertexArray(original.va);
 const old=gl.getVertexAttrib(0,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,old);
 for(const [slot,len,off] of [[0,3,0],[1,3,12],[2,1,24]]){gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,len,gl.FLOAT,false,28,off)}
 for(let b=0;b<counts.length;b++){const at=cur,omit=b?1|(1<<b):1;for(let t=0;t<N;t++){if(mask[t]&omit)continue;all[cur++]=3*t;all[cur++]=3*t+1;all[cur++]=3*t+2}if(cur-at!==3*counts[b])throw Error('S12 atlas count');handles.push({va:v,n:cur-at,s12IndexOffset:2*at});}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,all,gl.STATIC_DRAW);gl.bindVertexArray(vao);
 const ret=Array(6).fill(handles[0]);
 ret.choose=pose=>{if(!pose)return handles[0];const wx=-pose[0],wy=-pose[1],wz=50-pose[2],size=pose[3],dist=Math.hypot(wx,wy,wz);
 if(!(size>0&&dist>0)||dist/size<32)return original;if(dist/size<64)return handles[0];
 const rx=pose[4],ry=pose[5],rz=pose[6],cz=Math.cos(rz),sz=Math.sin(rz),cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx);
 const a=cz*wx+sz*wy,b=-sz*wx+cz*wy,e=sy*a+cy*wz;
 const x=(cy*a-sy*wz)/dist,y=(cx*b+sx*e)/dist,z=(-sx*b+cx*e)/dist;
 let best=.920506,which=0;for(let k=0;k<dirs.length;k++){const c=dirs[k],d=x*c[0]+y*c[1]+z*c[2];if(d>best){best=d;which=k+1}}return handles[which]};
 return ret;
}
