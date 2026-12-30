import {sweep,section} from './blood-sweep.mjs';
import {thin} from './thin.mjs';
import repairTable from './repair-table.json' with {type:'json'};
export function applyRepair(world,seed,table=repairTable){
 const plan=table[seed];if(!plan)return {supported:false,branches:0,leavesMoved:0};let branches=0,leavesMoved=0,leafOrdinal=0;
 for(let tree of world.grove){let batch=tree.wood,t=plan[tree.id]||{};for(let [index,s] of batch.spans.entries()){
  if(s.kind!=='branch'||s.order!==3)continue;
  let start=leafOrdinal;leafOrdinal+=8;
  let r=t[index];if(!r)continue;
  const count=(s.steps+1)*s.sides,p=batch.position.slice(s.first*3,(s.first+count)*3),centers=s.rings.map(x=>x.toArray());
  if(r.mode==='radial'){for(let i=0;i<count;i++){let j=Math.floor(i/s.sides),c=centers[j],f=r.f[j];for(let k=0;k<3;k++)batch.position[(s.first+i)*3+k]=c[k]+(p[i*3+k]-c[k])*f}branches++;continue}
  let radius=centers.map((c,j)=>{let n=0;for(let k=0;k<s.sides;k++)n+=Math.hypot(p[(j*s.sides+k)*3]-c[0],p[(j*s.sides+k)*3+1]-c[1],p[(j*s.sides+k)*3+2]-c[2]);return n/s.sides}),nodes={nodes:centers.map(p=>({p}))},anchors=thin(nodes,[nodes],Math.max(.005,radius[0]*.75),4);
  let simple=centers.map((v,i)=>{let end=anchors.findIndex(z=>z>=i);if(end<=0)return v.slice();let a=anchors[end-1],b=anchors[end],t=(i-a)/(b-a);return centers[a].map((x,k)=>x+(centers[b][k]-x)*t)});
  let C=centers.map((v,i)=>{if(i===0||i===centers.length-1)return v.slice();let t=i/(centers.length-1),line=centers[0].map((x,k)=>x+(centers.at(-1)[k]-x)*t),target=r.mode==='simple'?simple[i]:line;return v.map((x,k)=>x+(target[k]-x)*r.blend)});
  let wide=centers[0].map((v,i)=>p[i]-v),frames=sweep(C.map((c,i)=>section(c,Math.max(.00001,radius[i]),Math.max(.00001,radius[i]))),wide,s.sides,1).frames;
  for(let i=1;i<C.length;i++){let c=C[i],a=frames[i];for(let k=0;k<s.sides;k++){let j=(i*s.sides+k)*3,rho=Math.hypot(p[j]-centers[i][0],p[j+1]-centers[i][1],p[j+2]-centers[i][2])*r.f[i],theta=2*Math.PI*k/s.sides;for(let z=0;z<3;z++)batch.position[(s.first+i*s.sides+k)*3+z]=c[z]+rho*(a.across[z]*Math.cos(theta)+a.depth[z]*Math.sin(theta))}
   let move=c.map((x,k)=>x-centers[i][k]);if(move.some(x=>x!==0)){if(s.steps!==8)throw Error('source leaf attachment topology changed');for(let l=0;l<11;l++)for(let k=0;k<3;k++)world.leaves.position[((start+i-1)*11+l)*3+k]+=move[k];leavesMoved++}s.rings[i].fromArray(c)
  }
  branches++;
 }}
 if(leafOrdinal*11!==world.leaves.position.length/3)throw Error('source leaf ordering changed');
 return {supported:true,branches,leavesMoved};
}
