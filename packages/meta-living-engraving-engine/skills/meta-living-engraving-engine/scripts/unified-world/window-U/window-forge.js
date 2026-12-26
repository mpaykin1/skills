/* Original layered architectural glazing: geometry rather than facade decals. */
(function(root){
'use strict';
const hash=x=>{let a=Math.sin(x*12.9898+78.233)*43758.5453;return a-Math.floor(a)},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
function frame(a,m){if(a.A){let ux=(a.B[0]-a.A[0])/a.length,uz=(a.B[1]-a.A[1])/a.length;return {U:[ux,0,uz],N:a.normal,X:(u,v,z)=>[a.A[0]+u*ux+z*a.normal[0],v,a.A[1]+u*uz+z*a.normal[2]]}}let q=a.s*Math.PI/2,c=Math.cos(q),s=Math.sin(q),o=a.s%2?m.plan.w:m.plan.d;return {U:[c,0,-s],N:[s,0,c],X:(u,v,z)=>[u*c+(o+z)*s,v,-u*s+(o+z)*c]}}
function build(T,m,seed,high=false,raw=false){
 if(!m?.geometry||!m?.openings?.length||!m.contract)throw Error('window source invalid');let batches={},records=[],parts=[],source=m.openings.filter(a=>a.type==='window');
 if(!source.length)throw Error('window opening required');
 function add(k,P,U,C,NN=null){let g=batches[k]??(batches[k]={p:[],n:[],u:[],c:[]});const a=new T.Vector3(...P[0]),b=new T.Vector3(...P[1]),c=new T.Vector3(...P[2]),n=b.sub(a).cross(c.sub(a));if(n.lengthSq()<1e-16)throw Error('window degenerate triangle');n.normalize();for(let i=0;i<3;i++){g.p.push(...P[i]);g.n.push(...(NN?NN[i]:n));g.u.push(...U[i]);g.c.push(...C[i])}}
 function part(k,id,shape,fn){let start=(batches[k]?.p.length??0)/9;fn();const arr=batches[k].p.slice(start*9),lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);for(let i=0;i<arr.length;i++)lo[i%3]=Math.min(lo[i%3],arr[i]),hi[i%3]=Math.max(hi[i%3],arr[i]);parts.push({k,id,shape,start,count:arr.length/9,lo,hi})}
 for(let [id,a] of source.entries()){
  if(!(a.rad>.07&&a.y1>a.base&&Number.isFinite(a.u)))throw Error('bad aperture');let F=frame(a,m),R=a.rad*.90,base=a.base+.024,cap=a.arch?a.center+R:a.y1-.024;
  const horizontal=[F.X(a.u-R,0,-.37),F.X(a.u+R,0,-.17),F.X(a.u-R,0,-.17),F.X(a.u+R,0,-.37)],hlo=[0,2].map(i=>Math.min(...horizontal.map(p=>p[i]))),hhi=[0,2].map(i=>Math.max(...horizontal.map(p=>p[i]))),deckBands=[];
  for(let d of m.parts.filter(p=>p.kind==='decks')){if([0,2].every((k,i)=>hlo[i]<d.hi[k]&&hhi[i]>d.lo[k])&&base<d.hi[1]+.012&&cap>d.lo[1]-.012){deckBands.push([d.lo[1]-.014,d.hi[1]+.014]);let below=Math.min(cap,d.lo[1]-.014)-base,above=cap-Math.max(base,d.hi[1]+.014);if(below>=above)cap=Math.min(cap,d.lo[1]-.014);else base=Math.max(base,d.hi[1]+.014)}}
  if(cap<=base+.04)throw Error('tiny clear aperture');
  let n=high?12:7,radAt=y=>a.arch&&y>a.center?Math.sqrt(Math.max(0,R*R-(y-a.center)**2)):R;
  let ys=[base];if(a.arch&&cap>a.center){if(a.center>base+.0001)ys.push(a.center);let start=Math.asin(clamp((Math.max(base,a.center)-a.center)/R,0,1)),end=Math.asin(clamp((cap-a.center)/R,0,1));for(let j=1;j<=n;j++){let y=a.center+R*Math.sin(mix(start,end,j/n));if(y>ys.at(-1)+.00001)ys.push(y)}}else ys.push(cap);
  let right=ys.map(v=>[a.u+radAt(v),v]),left=ys.slice().reverse().map(v=>[a.u-radAt(v),v]);let poly=[left.at(-1),...right,...left.slice(radAt(ys.at(-1))<1e-5?1:0,-1)];
  // Cloth must remain inside the actual piecewise-linear pane/reveal ring, not the larger analytic arch.
  const ringRadius=y=>{for(let i=0;i<ys.length-1;i++)if(y<=ys[i+1]+1e-9){let t=clamp((y-ys[i])/(ys[i+1]-ys[i]),0,1);return mix(right[i][0]-a.u,right[i+1][0]-a.u,t)}return Math.max(0,right.at(-1)[0]-a.u)};
  let q=j=>hash(seed*19.17+id*71.3+j*8.91),glassZ=-.182,clothZ=-.236,backZ=-.36,th=.006;
  let warm=q(1)>.24,amber=q(2),tint=warm?[.76+.10*amber,.38+.22*amber,.15+.15*amber]:[.13,.12,.24],fabric=[ [ .54,.19,.11],[.28,.30,.17],[.59,.42,.20],[.36,.17,.29] ][Math.floor(q(6)*4)];
  const uv=(u,v)=>[(u-a.u)/(2*R)+.5,(v-base)/(cap-base)],quad=(k,A,B,C,D,ca,cb=ca,cc=ca,cd=ca)=>{let P=[A,B,C,D].map(p=>F.X(...p)),U=[A,B,C,D].map(p=>uv(p[0],p[1]));add(k,[P[0],P[1],P[2]],[U[0],U[1],U[2]],[ca,cb,cc]);add(k,[P[0],P[2],P[3]],[U[0],U[2],U[3]],[ca,cc,cd])};
  function prism(k,ring,z0,z1,color){let pp=ring.map(([u,v])=>[u,v]);let C=pp.reduce((r,p)=>[r[0]+p[0]/pp.length,r[1]+p[1]/pp.length],[0,0]);for(let i=0;i<pp.length;i++){let tri=[C,pp[i],pp[(i+1)%pp.length]];for(let [z,arr] of [[z1,tri],[z0,[tri[0],tri[2],tri[1]]]])add(k,arr.map(p=>F.X(...p,z)),arr.map(p=>uv(...p)),arr.map(()=>color))}for(let i=0;i<pp.length;i++){let j=(i+1)%pp.length;quad(k,[...pp[i],z0],[...pp[j],z0],[...pp[j],z1],[...pp[i],z1],color)}}
  part('windowGlass',id,'closed pane',()=>prism('windowGlass',poly,glassZ-th,glassZ,[.73+.13*q(3),.80+.08*q(4),.89]));
  // Real angled side reveals plus deeper back wall. The center is unobstructed until the actual rear.
  part('windowReveal',id,'deep reveal',()=>{for(let i=0;i<poly.length;i++){let j=(i+1)%poly.length;quad('windowReveal',[...poly[i],backZ+.01],[...poly[j],backZ+.01],[...poly[j],glassZ-.012],[...poly[i],glassZ-.012],[.15,.10,.065],[.15,.10,.065],[.32,.21,.13],[.32,.21,.13])}});
  part('windowInterior',id,'rear wall',()=>{let cen=[a.u,base+(cap-base)*.46];const cc=tint.map(x=>x*.48);for(let i=0;i<poly.length;i++){let j=(i+1)%poly.length;add('windowInterior',[cen,poly[i],poly[j]].map(p=>F.X(...p,backZ)),[cen,poly[i],poly[j]].map(p=>uv(...p)),[cc,tint.map(x=>x*.10),tint.map(x=>x*.10)])}});
  // Independent cloth strips, each with actual sinusoid pleats at several heights.
  // Curved drape edge and top follow the aperture, not a rect pasted over arch.
  for(let sign of [-1,1])part('windowCurtain',id,'folded curtain '+sign,()=>{let cols=high?12:8,rows=high?8:5,grid=[];for(let j=0;j<=rows;j++){let t=j/rows,top=base+(cap-base)*t,row=[];for(let i=0;i<=cols;i++){let u=i/cols,y=top;if(j===0)y+=.008+.006*(.5+.5*Math.sin(u*19.2+id));if(j===rows)y-=.012;let outer=ringRadius(y)*.88,inner=outer*(.46+.15*Math.sin(Math.PI*t)+.08*(q(8+sign)-.5)),s=sign*mix(inner,outer,u),z=clothZ+(.010+R*.022)*Math.sin(u*Math.PI*6+.38*t+sign*.45)+.009*Math.sin(t*7+u*3);if(!(outer>1e-5))throw Error('cloth aperture ring vanished');row.push([a.u+s,y,z])}grid.push(row)}
      const normal=(i,j)=>{let du=new T.Vector3(...F.X(...grid[j][Math.min(cols,i+1)])).sub(new T.Vector3(...F.X(...grid[j][Math.max(0,i-1)]))),dv=new T.Vector3(...F.X(...grid[Math.min(rows,j+1)][i])).sub(new T.Vector3(...F.X(...grid[Math.max(0,j-1)][i])));return du.cross(dv).normalize().toArray()};let normals=grid.map((row,j)=>row.map((_,i)=>normal(i,j)));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let c=(i,j)=>fabric.map(x=>x*(.78+.18*Math.cos(i/cols*6*Math.PI)+.10*j/rows));for(let ij of [[[i,j],[i+1,j],[i+1,j+1]],[[i,j],[i+1,j+1],[i,j+1]]]){let points=ij.map(([x,y])=>grid[y][x]);add('windowCurtain',points.map(p=>F.X(...p)),points.map(p=>uv(p[0],p[1])),ij.map(([x,y])=>c(x,y)),ij.map(([x,y])=>normals[y][x]))}}});
  // Two local gleaming surfaces are inside the chamber, no new global lights.
  if(warm)part('windowLamp',id,'sheltered tapered lantern',()=>{let h=Math.min(.033,(cap-base)*.085),w=Math.min(.019,R*.10),u=a.u+(q(9)-.5)*R*.3,v=base+(cap-base)*(.21+.10*q(10)),ring=[[u-w*.46,v-h],[u+w*.46,v-h],[u+w,v-h*.1],[u+w*.72,v+h*.58],[u,v+h],[u-w*.72,v+h*.58],[u-w,v-h*.1]];prism('windowLamp',ring,backZ+.024,backZ+.039,[1,.44+.13*amber,.13])});
  records.push({id,normal:F.N,focus:F.X(a.u,(base+cap)/2,glassZ),center:F.X(a.u,(base+cap)/2,0),width:2*R,height:cap-base,warm,glassZ,clothZ,backZ,paneThickness:th,deckBands,clearBase:base,clearCap:cap});
 }
 let geometry={},rawBytes=0,packedBytes=0,triangles=0;
 for(let [k,g] of Object.entries(batches)){let geo=new T.BufferGeometry(),arr=[],p=[],n=[],uv=[],c=[],map=new Map();for(let i=0;i<g.p.length/3;i++){let a=[...g.p.slice(i*3,i*3+3),...g.n.slice(i*3,i*3+3),...g.u.slice(i*2,i*2+2),...g.c.slice(i*3,i*3+3)].map(Math.fround),key=a.join(',');let j=raw?undefined:map.get(key);if(j===undefined){j=p.length/3;p.push(...a.slice(0,3));n.push(...a.slice(3,6));uv.push(...a.slice(6,8));c.push(...a.slice(8,11));map.set(key,j)}arr.push(j)}geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));if(!raw)geo.setIndex(arr);geo.computeBoundingBox();geometry[k]=geo;rawBytes+=arr.length*44;packedBytes+=p.length/3*44+(raw?0:geo.index.array.byteLength);triangles+=arr.length/3}
 if(records.length!==source.length||parts.filter(p=>p.shape==='closed pane').length!==source.length)throw Error('missing window layer');
 return {geometry,parts,records,rawBytes,packedBytes,triangles,windows:records.length}
}
root.UWINDOW=Object.freeze({build,frame});if(typeof module!=='undefined')module.exports=root.UWINDOW;
})(globalThis);
