// Original, source-field-preserving host extractor: Freudenthal marching tetrahedra.
// The pinned limbField and exact spicule write callback are unchanged; substitute only tessellation
// after actual source surface nets gave ambiguous nonmanifold edges.
import {clamp} from './src/core/math.js';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function implicitClosed(mesh,{near,min,max,cell,write,limit=9e6}){
 let pad=2*cell,size=max.map((v,i)=>v-min[i]+pad*2),want=size[0]*size[1]*size[2]/cell**3;
 if(want>limit)cell*=Math.cbrt(want/limit);
 let o=min.map(v=>v-pad),[nx,ny,nz]=size.map(s=>Math.ceil(s/cell)+1),sy=nx,sz=nx*ny,D=new Float32Array(nx*ny*nz).fill(1e3),B=8,half=B*cell*.5,R=half*1.733+cell*1.5,live=[],eps=cell*.02;
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){
  const f=near(o[0]+i*cell+half,o[1]+j*cell+half,o[2]+k*cell+half,R);if(!f)continue;live.push([i,j,k]);
  for(let c=k;c<Math.min(nz,k+B);c++)for(let b=j;b<Math.min(ny,j+B);b++)for(let a=i;a<Math.min(nx,i+B);a++){let q=f(o[0]+a*cell,o[1]+b*cell,o[2]+c*cell);D[a+b*sy+c*sz]=Math.abs(q)<eps?(q<0?-eps:eps):q}
 }
 const pos=[],F=[],key=new Map(),offs=[0,1,sy,1+sy,sz,sz+1,sz+sy,sz+sy+1],tets=[[0,1,3,7],[0,1,5,7],[0,2,3,7],[0,2,6,7],[0,4,5,7],[0,4,6,7]];
 function grid(q){let k=Math.floor(q/sz),j=Math.floor((q-k*sz)/sy),i=q-k*sz-j*sy;return [o[0]+i*cell,o[1]+j*cell,o[2]+k*cell]}
 function vert(a,b){if(a>b)[a,b]=[b,a];let key0=a+','+b,vi=key.get(key0);if(vi!==undefined)return vi;let A=grid(a),B=grid(b),t=D[a]/(D[a]-D[b]);let p=A.map((v,i)=>v+(B[i]-v)*t);if(Math.abs(p[1])<eps*1.6)p[1]=0;vi=pos.length;key.set(key0,vi);pos.push(p);return vi;}
 function tri(a,b,c,dir){if(dot(cross(sub(pos[b],pos[a]),sub(pos[c],pos[a])),dir)<0)[b,c]=[c,b];F.push(a,b,c);}
 for(let [i,j,k]of live)for(let z=k;z<Math.min(nz-1,k+B);z++)for(let y=j;y<Math.min(ny-1,j+B);y++)for(let x=i;x<Math.min(nx-1,i+B);x++){
  let q=x+y*sy+z*sz,ids=offs.map(v=>v+q),cnt=ids.reduce((s,v)=>s+(D[v]<0),0);if(cnt===0||cnt===8)continue;
  for(let tet of tets){let ins=[],out=[];for(let v of tet)(D[ids[v]]<0?ins:out).push(ids[v]);if(!ins.length||!out.length)continue;
   const mean=arr=>arr.reduce((s,v)=>{let p=grid(v);return s.map((a,i)=>a+p[i]/arr.length)},[0,0,0]);let dir=sub(mean(out),mean(ins));
   if(ins.length===1){let [a,b,c]=out.map(v=>vert(ins[0],v));tri(a,b,c,dir)}
   else if(out.length===1){let [a,b,c]=ins.map(v=>vert(v,out[0]));tri(a,b,c,dir)}
   else {let a=vert(ins[0],out[0]),b=vert(ins[0],out[1]),c=vert(ins[1],out[1]),d=vert(ins[1],out[0]);tri(a,b,c,dir);tri(a,c,d,dir)}
  }
 }
 function at(x,y,z){x=clamp((x-o[0])/cell,0,nx-1.001);y=clamp((y-o[1])/cell,0,ny-1.001);z=clamp((z-o[2])/cell,0,nz-1.001);let i=x|0,j=y|0,k=z|0,u=x-i,v=y-j,w=z-k,q=i+j*sy+k*sz,m=(a,b,t)=>a+(b-a)*t;return m(m(m(D[q],D[q+1],u),m(D[q+sy],D[q+sy+1],u),v),m(m(D[q+sz],D[q+sz+1],u),m(D[q+sz+sy],D[q+sz+sy+1],u),v),w);}
 // Isolated numerical skin flecks/cavities can appear even in the source field. Retain the grounded
 // connected component only, and gate loss by true signed component volumes before any write.
 const parent=Int32Array.from(pos,(_,i)=>i);const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};const unite=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[a]=b};
 for(let i=0;i<F.length;i+=3){unite(F[i],F[i+1]);unite(F[i+1],F[i+2]);}
 const comps=new Map();for(let i=0;i<pos.length;i++){let k=find(i),c=comps.get(k);if(!c){c={id:k,n:0,vol:0,ground:0};comps.set(k,c)}c.n++;if(pos[i][1]===0)c.ground++;}
 for(let i=0;i<F.length;i+=3){let a=F[i],b=F[i+1],c=F[i+2];comps.get(find(a)).vol+=dot(pos[a],cross(pos[b],pos[c]))/6;}
 let all=[...comps.values()].sort((a,b)=>b.n-a.n),ground=all.find(x=>x.ground&&x.vol>0);
 if(!ground||ground!==all[0])throw Error('source body has no dominant grounded component');
 let lost=all.filter(c=>c!==ground),lostV=lost.reduce((n,c)=>n+Math.abs(c.vol),0);
 if(lostV/Math.abs(ground.vol)>.02||lost.some(c=>c.ground))throw Error('nontrivial disconnected body component');
 mesh.extractReport={supportField:near.supportReport??null,sourceVertices:pos.length,sourceTriangles:F.length/3,componentCount:all.length,removedComponents:lost.map(c=>({vertices:c.n,signedVolume:c.vol})),lostVolumeFraction:lostV/Math.abs(ground.vol),keptVertices:ground.n,cell,snapEps:eps};
 const keep=Int32Array.from(pos,()=>-1);let K=[];for(let i=0;i<pos.length;i++)if(find(i)===ground.id){keep[i]=K.length;K.push(pos[i]);}
 let Q=[];for(let i=0;i<F.length;i+=3)if(keep[F[i]]>=0){Q.push(keep[F[i]],keep[F[i+1]],keep[F[i+2]]);}
 pos.length=0;for(let p of K)pos.push(p);F.length=0;for(let k of Q)F.push(k);
 let base=mesh.n;
 for(let p of pos){let [x,y,z]=p,h=cell,g=[at(x+h,y,z)-at(x-h,y,z),at(x,y+h,z)-at(x,y-h,z),at(x,y,z+h)-at(x,y,z-h)],l=Math.hypot(...g)||1;g=g.map(v=>v/l);write?.(x,y,z,...g);mesh.v(x,y,z,...g);}
 for(let i=0;i<F.length;i+=3)mesh.tri(base+F[i],base+F[i+1],base+F[i+2]);
 return {cell,vertices:pos.length};
}
