// Oriented face-fan splitting for a closed indexed triangle mesh with
// even nonmanifold edge incidences. A visual repair is not accepted unless
// actual spatial separation and contact tests pass independently.
export function splitNonmanifold(P,I,mask=null){
 if(P.length%3||I.length%3)throw Error('shape');const nv=P.length/3,n=I.length,E=new Map(),parent=Uint32Array.from({length:n},(_,i)=>i);
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a};
 const N=[],vec=i=>[P[3*i],P[3*i+1],P[3*i+2]],sub=(a,b)=>a.map((x,k)=>x-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((z,x,k)=>z+x*b[k],0);
 for(let i=0;i<n;i+=3){const t=[I[i],I[i+1],I[i+2]],v=cross(sub(vec(t[1]),vec(t[0])),sub(vec(t[2]),vec(t[0]))),l=Math.hypot(...v);if(!l)throw Error('degenerate');N.push(v.map(x=>x/l));
  for(let j=0;j<3;j++){let a=i+j,b=i+(j+1)%3,u=I[a],v=I[b],k=Math.min(u,v)+','+Math.max(u,v),q=E.get(k)||[];q.push({face:i/3,a,b,forward:u<v});E.set(k,q)}
 }
 function glue(a,b){if(a.forward===b.forward)throw Error('orientation');join(a.a,b.b);join(a.b,b.a)}
 let edgesBefore=0,normalScore=0;
 for(let q of E.values()){
  if(q.length===2)glue(q[0],q[1]);
  else if(q.length===4){let idx=edgesBefore++;let a=q.filter(x=>x.forward),b=q.filter(x=>!x.forward);if(a.length!==2||b.length!==2)throw Error('bad orientation');let s=dot(N[a[0].face],N[b[0].face])+dot(N[a[1].face],N[b[1].face]),t=dot(N[a[0].face],N[b[1].face])+dot(N[a[1].face],N[b[0].face]);const swap=mask===null?t>s:!!(mask&(1<<idx));if(swap)b.reverse();normalScore+=swap?t:s;glue(a[0],b[0]);glue(a[1],b[1]);}
  else throw Error('unsupported edge incidence');
 }
 let map=new Map(),source=[],corners=new Uint32Array(n),fans=new Map();for(let i=0;i<n;i++){let r=find(i),id=map.get(r);if(id===undefined){id=source.length;source.push(I[i]);map.set(r,id);let q=fans.get(I[i])||[];q.push(id);fans.set(I[i],q)}corners[i]=id}
 let edge2=new Map();for(let i=0;i<n;i+=3)for(let k=0;k<3;k++){let a=corners[i+k],b=corners[i+(k+1)%3],x=Math.min(a,b)+','+Math.max(a,b),v=edge2.get(x)||[0,0];v[0]++;v[1]+=a<b?1:-1;edge2.set(x,v)}
 let bad=[...edge2.values()].filter(([n,o])=>n!==2||o!==0).length;return{source:Uint32Array.from(source),indices:corners,edgesBefore,bad,normalScore,splitVertices:[...fans].filter(([i,f])=>f.length>1).map(([i,f])=>({i,f}))}
}
