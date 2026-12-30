import {splitNonmanifold} from './fan-split.mjs';
export function separatedFans(P,I,mask,amp=.0005,mode=0){
 let q=splitNonmanifold(P,I,mask);if(q.bad)throw Error('fan split invalid');
 let out=new Float32Array(q.source.length*3),sum=new Float64Array(out.length),normal=new Float64Array(out.length),cnt=new Uint32Array(q.source.length),minlen=new Float64Array(q.source.length).fill(Infinity);
 for(let i=0;i<q.source.length;i++)out.set(P.subarray(q.source[i]*3,q.source[i]*3+3),i*3);
 for(let k=0;k<I.length;k+=3)for(let j=0;j<3;j++){
  let u=q.indices[k+j],p=q.source[u],a=q.source[q.indices[k+(j+1)%3]],b=q.source[q.indices[k+(j+2)%3]];
  let ua=[0,1,2].map(c=>P[3*a+c]-P[3*p+c]),ub=[0,1,2].map(c=>P[3*b+c]-P[3*p+c]),cross=[ua[1]*ub[2]-ua[2]*ub[1],ua[2]*ub[0]-ua[0]*ub[2],ua[0]*ub[1]-ua[1]*ub[0]],cl=Math.hypot(...cross);for(let c=0;c<3;c++)normal[3*u+c]+=cross[c]/Math.max(cl,1e-12);
  for(let v of [a,b]){let l=Math.hypot(P[3*v]-P[3*p],P[3*v+1]-P[3*p+1],P[3*v+2]-P[3*p+2]);minlen[u]=Math.min(minlen[u],l)}
  for(let c=0;c<3;c++)sum[3*u+c]+=(P[3*a+c]+P[3*b+c])/2-P[3*p+c];cnt[u]++;
 }
 let max=0;
 for(let {i,f} of q.splitVertices){
  let v=f.map(id=>{let x=[0,1,2].map(c=>sum[3*id+c]/cnt[id]),l=Math.hypot(...x);let u=l>1e-12?x.map(v=>v/l):[0,0,0],n=[0,1,2].map(c=>normal[3*id+c]),nl=Math.hypot(...n);n=nl>1e-12?n.map(x=>x/nl):[0,0,0];return mode===0?u:mode===1?u.map(x=>-x):mode===2?n:mode===3?n.map(x=>-x):mode===4?u.map((x,c)=>x+n[c]):u.map((x,c)=>x-n[c])});
  const mean=[0,1,2].map(c=>v.reduce((a,b)=>a+b[c],0)/v.length);let d=v.map(a=>a.map((x,k)=>x-mean[k]));
  let scale=Math.min(amp,...f.map(id=>minlen[id]*.025)),len=Math.max(...d.map(x=>Math.hypot(...x)));
  if(len<1e-6)throw Error('fan separation ambiguous');
  for(let j=0;j<f.length;j++){let t=f[j];for(let c=0;c<3;c++)out[t*3+c]+=d[j][c]/len*scale;max=Math.max(max,Math.hypot(out[3*t]-P[3*i],out[3*t+1]-P[3*i+1],out[3*t+2]-P[3*i+2]));}
 }
 let eps=1e-7,key=new Map();
 for(let i=0;i<out.length;i+=3){let k=[0,1,2].map(c=>Math.round(out[i+c]/eps)).join(',');if(key.has(k)&&q.source[key.get(k)]===q.source[i/3])throw Error('fan still coincident');key.set(k,i/3)}
 return{...q,positions:out,maxShift:max}
}
