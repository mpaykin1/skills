// Remove degenerate pole triangles, weld exact Float32-identical vertices within each source primitive,
// and close source open ring ends with local planar caps. The source body is already closed and unchanged.
const norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function cleanMesh(m){
 let positions=[],normals=[],colors=[],glow=[],motion=[],indices=[],parts=[],stats={sourceVertices:m.n,sourceTriangles:m.J.length/3,welded:0,degenerateRemoved:0,caps:0,capTriangles:0,badEdges:0,closedParts:0,flips:0};
 for(let j=0;j<m.parts.length;j++){
  let q=m.parts[j];if(!q.faces||!q.count)throw Error('empty source primitive');
  let P=[],N=[],C=[],G=[],A=[],F=[],map=new Map(),id=[];
  for(let k=0;k<q.count;k++){let old=q.first+k,p=m.P[old].map(Math.fround),key=j===0?k:p.join(','),i=map.get(key);
   if(i===undefined){i=P.length;map.set(key,i);P.push(p);N.push(m.N[old].slice());C.push(m.C[old]);G.push(m.G[old]);A.push(m.A[old]);}
   else{stats.welded++;N[i]=N[i].map((v,a)=>v+m.N[old][a]);}id[k]=i;
  }
  let edge=new Map(),vol=0;
  function addTri(a,b,c){if(a===b||b===c||a===c||Math.hypot(...cross(sub(P[b],P[a]),sub(P[c],P[a])))<1e-14){stats.degenerateRemoved++;return false;}F.push(a,b,c);return true;}
  for(let k=q.triStart;k<q.triEnd;k+=3)addTri(...m.J.slice(k,k+3).map(i=>id[i-q.first]));
  const edges=()=>{edge.clear();for(let k=0;k<F.length;k+=3){let [a,b,c]=F.slice(k,k+3);for(let [u,v]of [[a,b],[b,c],[c,a]]){let key=u<v?u+','+v:v+','+u,e=edge.get(key);if(e){e.n++;e.s+=u<v?1:-1}else edge.set(key,{n:1,s:u<v?1:-1,u,v});}}}
  edges();let boundary=[...edge.values()].filter(e=>e.n===1);if([...edge.values()].some(e=>e.n>2))throw Error('source primitive nonmanifold '+j);
  if(j===0&&boundary.length)throw Error('body boundary');
  if(boundary.length){let out=new Map();for(let e of boundary){if(out.has(e.u))throw Error('source boundary fan '+j);out.set(e.u,e.v);}
   while(out.size){let start=out.keys().next().value,loop=[start],next=out.get(start);out.delete(start);while(next!==start){if(!out.has(next))throw Error('open chain '+j);loop.push(next);let n=out.get(next);out.delete(next);next=n;}if(loop.length<3)throw Error('short cap');
    const center=loop.reduce((a,k)=>a.map((v,i)=>v+P[k][i]/loop.length),[0,0,0]).map(Math.fround),avg=arr=>loop.reduce((a,k)=>a.map((v,i)=>v+arr[k][i]/loop.length),Array(arr[0].length).fill(0)),z=P.length;
    let nn=[0,0,0];for(let i=0;i<loop.length;i++){let a=loop[i],b=loop[(i+1)%loop.length];let n=cross(sub(P[a],center),sub(P[b],center));nn=nn.map((v,k)=>v-n[k]);}P.push(center);N.push(norm(nn));C.push(avg(C));G.push(avg(G));A.push(A[loop[0]]);
    for(let i=0;i<loop.length;i++)if(addTri(loop[(i+1)%loop.length],loop[i],z))stats.capTriangles++;stats.caps++;
   }
  }
  edges();if([...edge.values()].some(e=>e.n!==2||e.s!==0))throw Error('unclosed source primitive '+j);
  for(let k=0;k<F.length;k+=3){let [a,b,c]=F.slice(k,k+3);vol+=dot(P[a],cross(P[b],P[c]))/6;}
  if(vol<0){for(let k=0;k<F.length;k+=3)[F[k+1],F[k+2]]=[F[k+2],F[k+1]];N=N.map(n=>n.map(v=>-v));vol=-vol;stats.flips++;}
  if(!(vol>1e-16))throw Error('zero source volume '+j+' '+vol);
  let base=positions.length/3,firstI=indices.length;for(let i=0;i<P.length;i++){positions.push(...P[i]);normals.push(...norm(N[i]));colors.push(...C[i]);glow.push(...G[i]);let a=A[i];motion.push(...(q.tip>=0?q.pivot:[0,0,0]),q.tip>=0?1:0,a.bound[1]??0)}
  for(let i of F)indices.push(i+base);
  parts.push({base,count:P.length,indexStart:firstI,indexCount:F.length,tip:q.tip,pivot:q.pivot,volume:vol});stats.closedParts++;
 }
 stats.vertices=positions.length/3;stats.triangles=indices.length/3;return {position:Float32Array.from(positions),normal:Float32Array.from(normals),color:Float32Array.from(colors),glow:Float32Array.from(glow),motion:Float32Array.from(motion),index:Uint32Array.from(indices),parts,stats};
}
