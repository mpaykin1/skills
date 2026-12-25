/* Original finite-thickness bark delamination anchored to actual tube triangles.
 * UV is a local triangle coordinate, not an image. Every plate is a closed solid;
 * low/high preserve identical top and bottom boundary and sides. */
const PEE=(()=> {
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.sqrt(dot(a,a)),norm=a=>mul(a,1/Math.max(1e-12,len(a))),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
 function hash(a,b,c){let x=(Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,2246822519))>>>0;x=Math.imul(x^(x>>>13),1274126177)>>>0;return ((x^(x>>>16))>>>0)/4294967295}
 function make(p,bark,ind,fi,seed,group,scale){
  const ids=[ind[fi*3],ind[fi*3+1],ind[fi*3+2]],vv=ids.map(k=>[p[k*3],p[k*3+1],p[k*3+2]]),bc=ids.map(k=>[bark[k*3],bark[k*3+1],bark[k*3+2]]);if(vv.some(v=>v.some(x=>!Number.isFinite(x))))return null;
  const [a,b,c]=vv,ab=sub(b,a),ac=sub(c,a),normal=norm(cross(ab,ac)),area=len(cross(ab,ac)),minEdge=Math.min(len(ab),len(ac),len(sub(c,b)))*scale;
  if(area*scale*scale<.015||minEdge<.10)return null;
  const r=k=>hash(fi+k*17,seed+group*131,group*7+k),type=fi%2;
  const center=type?[.29+.09*r(0),.69+.07*r(1)]:[.69+.07*r(0),.29+.09*r(1)];
  let w=.16+.17*r(2),h=.27+.25*r(3); if(r(4)<.27){w*=.63;h*=1.25}
  let N=7+Math.floor(r(5)*4),uv=[];let phase=r(6)*.7;
  for(let i=0;i<N;i++){let t=i*Math.PI*2/N+phase,j=.80+.34*r(10+i),x=Math.cos(t)*w*j,y=Math.sin(t)*h*(.79+.38*r(30+i));uv.push([center[0]+x,center[1]+y]);}
  const bary=(v)=>type?[1-v[1],v[0],v[1]-v[0]]:[1-v[0],v[0]-v[1],v[1]];
  // Keep plate wholly on one real support triangle, plus margin on all three edges.
  for(let iter=0;iter<18&&uv.some(v=>Math.min(...bary(v))<.075);iter++)uv=uv.map(v=>mix(center,v,.86));
  if(uv.some(v=>Math.min(...bary(v))<.075))return null;
  const evalUV=v=>{let q=bary(v),x=[0,0,0],k=[0,0,0];for(let j=0;j<3;j++){x=add(x,mul(vv[j],q[j]));k=add(k,mul(bc[j],q[j]));}return [x,k]};
  let width=len(sub(evalUV(uv.reduce((a,b)=>a[0]<b[0]?a:b))[0],evalUV(uv.reduce((a,b)=>a[0]>b[0]?a:b))[0]))*scale;
  let height=len(sub(evalUV(uv.reduce((a,b)=>a[1]<b[1]?a:b))[0],evalUV(uv.reduce((a,b)=>a[1]>b[1]?a:b))[0]))*scale;
  if(width<.065||height<.10)return null;
  const z0=Math.min(...uv.map(v=>v[1])),z1=Math.max(...uv.map(v=>v[1])),flip=r(61)<.48;
  // Actual peeled edge curls outward; base anchor is within 1.6mm of the real source face.
  // Lift is bounded in metric world coordinates relative to plate's actual size.
  const lift=Math.min(.145,Math.max(.035,Math.min(width,height)*.43))*(.48+.52*r(62))/scale;
  const thick=Math.min(.055,Math.max(.013,Math.min(width,height)*.17))*(.75+.45*r(63))/scale;
  const startGap=.0015/scale;
  const bottomH=v=>{let t=(v[1]-z0)/(z1-z0);if(flip)t=1-t;let curl=Math.pow(Math.max(0,(t-.34)/.66),1.65);return startGap+lift*curl*(.83+.17*Math.sin(v[0]*19+seed));};
  const topH=(v,i)=>bottomH(v)+thick*(.73+.27*r(80+i));
  const inner=uv.map((v,i)=>mix(center,v,.46+.09*r(100+i)));
  function mesh(high){
   let pos=[],attrs=[],edge=[],idx=[];function point(v,z,e){let [x,k]=evalUV(v);x=add(x,mul(normal,z));pos.push(...x);attrs.push(...k);edge.push(e);return pos.length/3-1}
   let top=uv.map((v,i)=>point(v,topH(v,i),.14+.22*r(120+i))),bottom=uv.map(v=>point(v,bottomH(v),.95));let cen=point(center,bottomH(center)+thick*1.23+(high?thick*.55:thick*.24),0),bcen=point(center,bottomH(center),.98);
   if(high){let ir=inner.map((v,i)=>point(v,bottomH(v)+thick*(1.18+.36*r(150+i)),.03));for(let i=0;i<N;i++){let j=(i+1)%N;idx.push(top[i],top[j],ir[j],top[i],ir[j],ir[i],ir[i],ir[j],cen);}}
   else for(let i=0;i<N;i++)idx.push(top[i],top[(i+1)%N],cen);
   for(let i=0;i<N;i++){let j=(i+1)%N;idx.push(bottom[i],bcen,bottom[j],top[i],bottom[i],bottom[j],top[i],bottom[j],top[j]);}
   return {p:pos,bark:attrs,edge,ind:idx};
  }
  const hi=mesh(true),lo=mesh(false);hi.lowP=lo.p.slice();hi.lowMap=[];
  for(let i=0;i<2*N+2;i++)hi.lowMap.push([i,i,0]);
  for(let i=0;i<N;i++){let t=.46+.09*r(100+i),a=lo.p.slice((2*N)*3,(2*N)*3+3),b=lo.p.slice(i*3,i*3+3);hi.lowP.push(...mix(a,b,t));hi.lowMap.push([2*N,i,t]);}

  // Anchoring witness: closest point of actual bottom perimeter and underlying support surface.
  let ai=0;for(let i=1;i<N;i++)if(bottomH(uv[i])<bottomH(uv[ai]))ai=i;
  return {fi,hi,lo,anchor:evalUV(uv[ai])[0],anchorBottom:hi.p.slice((N+ai)*3,(N+ai)*3+3),normal,thickness:thick*scale,lift:lift*scale,width,height,N};
 }
 function combine(items,which){let p=[],bark=[],edge=[],ind=[],lowP=[],lowMap=[],lbase=0;for(let plate of items){let d=plate[which],n=p.length/3;p.push(...d.p);bark.push(...d.bark);edge.push(...d.edge);for(let i of d.ind)ind.push(n+i);if(which==='hi'){lowP.push(...d.lowP);for(let [a,b,t] of d.lowMap)lowMap.push([a+lbase,b+lbase,t]);lbase+=plate.lo.p.length/3}}return {p,bark,edge,ind,lowP,lowMap}}
 return {make,combine,hash}
})();
if(typeof module!=='undefined')module.exports=PEE;
