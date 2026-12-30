// Original META source-aware, analytic arc-length preserving finger transport.
// No new mesh, skin weights, textures, or source asset data are bundled.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),add=(a,b)=>a.map((x,i)=>x+b[i]),norm=a=>{const n=Math.hypot(...a);if(n<1e-12)throw Error('degenerate source axis');return mul(a,1/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const smooth=t=>t*t*(3-2*t);
export function createArcHinge({rest,weld,labels,indices,centers,scale,digit=0,targetTip=.0155,radialCap=.095}){
 if(!(rest instanceof Float32Array)||!(weld instanceof Uint32Array)||!(labels instanceof Uint8Array)||!(indices instanceof Uint32Array)||rest.length!==weld.length*3||labels.length!==weld.length||indices.length%3||!Number.isFinite(scale)||scale<=0||!Number.isInteger(digit)||digit<0||digit>4||targetTip!==.0155||radialCap!==.095)throw Error('bounded authorized source streams required');
 const n=weld.length;let nw=0;for(const k of weld)nw=Math.max(nw,k+1);if(nw>n)throw Error('weld range');
 const first=new Int32Array(nw);first.fill(-1);
 for(let i=0;i<n;i++){const k=weld[i];if(first[k]<0)first[k]=i;else for(let a=0;a<3;a++)if(rest[3*i+a]!==rest[3*first[k]+a])throw Error('source weld is not exact')}
 if(first.some(x=>x<0))throw Error('weld hole');
 const p=k=>Array.from(rest.subarray(3*first[k],3*first[k]+3)),selected=new Uint8Array(nw),low=1+3*digit,high=low+2;
 for(let k=0;k<nw;k++){let l=labels[first[k]];selected[k]=+(l>=low&&l<=high)}
 for(let i=0;i<n;i++)if(labels[i]!==labels[first[weld[i]]])selected[weld[i]]=0;
 const seam=new Set();
 for(let i=0;i<indices.length;i+=3){
  const q=[weld[indices[i]],weld[indices[i+1]],weld[indices[i+2]]];
  if(q.some(x=>x===undefined))throw Error('source index range');
  for(let j=0;j<3;j++){const a=q[j],b=q[(j+1)%3];if(selected[a]!==selected[b])seam.add(selected[a]?a:b)}
 }
 if(!seam.size)throw Error('source geodesic interface missing');
 const d=centers.map(v=>mul(v,scale)),origin=d[1],long=norm(sub(d[3],d[1])),X=[-1,0,0],axis=norm(sub(X,mul(long,dot(X,long)))),bend=norm(cross(axis,long));
 const axial=new Float64Array(nw),radial=new Float64Array(nw),transverse=new Float64Array(nw);let maxSeam=-Infinity;
 for(let k=0;k<nw;k++){const v=sub(p(k),origin);axial[k]=dot(v,long);radial[k]=dot(v,bend);transverse[k]=dot(v,axis);if(seam.has(k))maxSeam=Math.max(maxSeam,axial[k])}
 const start=Math.max(0,maxSeam+.002*scale),hinge=add(origin,mul(long,start)),allowed=[],tipCandidates=[];let R=0,length=0;
 for(let k=0;k<nw;k++)if(selected[k]&&axial[k]>start){allowed.push(k);R=Math.max(R,Math.abs(radial[k]));length=Math.max(length,axial[k]-start);if(labels[first[k]]===high)tipCandidates.push(k)}
 if(!(R>0&&length>0&&tipCandidates.length>30)||allowed.some(k=>seam.has(k)))throw Error('protected seam/target region invalid');
 const ordered=tipCandidates.map(k=>axial[k]-start).sort((a,b)=>a-b),u=(ordered.length-1)*.75,i=Math.floor(u),threshold=ordered[i]+(ordered[Math.min(i+1,ordered.length-1)]-ordered[i])*(u-i);
 const tip=tipCandidates.filter(k=>axial[k]-start>=threshold);
 const displacement=(id,k)=>{
  const s=axial[id]-start,rr=radial[id],tt=transverse[id],angle=k*s,sn=Math.sin(angle),cs=Math.cos(angle);
  const C=add(hinge,add(mul(long,sn/k),mul(bend,(1-cs)/k))),B=sub(mul(bend,cs),mul(long,sn));
  return sub(add(C,add(mul(B,rr),mul(axis,tt))),p(id))
 };
 const tipMove=k=>{let sum=[0,0,0];for(const id of tip){const d=displacement(id,k);for(let a=0;a<3;a++)sum[a]+=d[a]}return Math.hypot(...sum)/(tip.length*scale)};
 let lo=1e-4,hi=Math.min(radialCap/R,32*Math.PI/180/length);if(!(tipMove(hi)>=targetTip&&tipMove(lo)<targetTip))throw Error('source amplitude infeasible');
 for(let t=0;t<64;t++){const m=(lo+hi)/2;if(tipMove(m)<targetTip)lo=m;else hi=m}
 const curvature=(lo+hi)/2;
 const mask=new Uint8Array(nw);for(const k of allowed)mask[k]=1;
 const meta={allowed:allowed.length,seam:seam.size,tip:tip.length,curvature,radialBound:curvature*R,maxAngle:curvature*length*180/Math.PI};
 function apply(wristOnly,wristColumnMajor,phase){
  if(!(wristOnly instanceof Float32Array)||wristOnly.length!==rest.length||wristColumnMajor.length!==16||!Number.isFinite(phase)||phase<0||phase>1)throw Error('invalid source frame');
  if(phase===0)return wristOnly.slice();
  for(let i=0;i<n;i++)for(let a=0;a<3;a++)if(wristOnly[3*i+a]!==wristOnly[3*first[weld[i]]+a])throw Error('posed source weld is not exact');
  const k=curvature*smooth(phase),delta=new Float64Array(nw*3);
  for(const id of allowed){const v=displacement(id,k);for(let a=0;a<3;a++)delta[id*3+a]=wristColumnMajor[a]*v[0]+wristColumnMajor[4+a]*v[1]+wristColumnMajor[8+a]*v[2]}
  const out=wristOnly.slice();for(let i=0;i<n;i++)if(mask[weld[i]])for(let a=0;a<3;a++)out[3*i+a]+=delta[3*weld[i]+a];
  return out
 }
 return {apply,meta,mask,first}
}
