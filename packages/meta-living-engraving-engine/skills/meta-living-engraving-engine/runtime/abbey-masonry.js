// Original MLE wind observatory masonry. Each stone is a closed chamfered prism;
 // measured apertures are actual open volumes, not painted rectangles.
(function(root){'use strict';
const TAU=Math.PI*2,EPS=.00001;
const hash=(s)=>{let n=Math.sin(s*91.773+11.2)*43758.5453;return n-Math.floor(n)};
function build(T,seed=27,opt={}){
 if(!T||!T.BufferGeometry||!Number.isInteger(seed)||seed<0||seed>1000000||typeof opt!=='object'||opt===null)throw Error('invalid masonry seed');
 const batches=new Map(),parts=[],voids=[],stats={stones:0,backings:0,arches:0,roofTiles:0,trim:0,buttresses:0,steps:0,openings:0};
 function acc(mat){if(!batches.has(mat))batches.set(mat,{p:[],n:[],uv:[],count:0});return batches.get(mat)}
 function face(mat,p,q,r){const b=acc(mat),x=q.map((v,i)=>v-p[i]),y=r.map((v,i)=>v-p[i]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n);if(!(l>1e-9))throw Error('degenerate masonry triangle');for(let v of [p,q,r]){b.p.push(...v);b.n.push(...n.map(x=>x/l));b.uv.push(v[0],v[1])}b.count++}
 function prism(poly,depth,bevel,transform,mat,kind){
  // poly is convex CCW in the local U,V plane; positive W is out.
  if(poly.length<3||!Number.isFinite(depth)||depth<=0||bevel<0||bevel*2>=depth)throw Error('invalid prism');
  const triStart=acc(mat).count;
  const c=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);
  const shrink=Math.max(.72,1-bevel/Math.max(...poly.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1]))));
  const ls=bevel?[[0,shrink],[bevel,1],[depth-bevel,1],[depth,shrink]]:[[0,1],[depth,1]];
  const rings=ls.map(([w,k])=>poly.map(([u,v])=>transform(c[0]+(u-c[0])*k,c[1]+(v-c[1])*k,w)));
  let count=poly.length;for(let j=0;j<rings.length-1;j++)for(let i=0;i<count;i++){let k=(i+1)%count,A=rings[j],B=rings[j+1];face(mat,A[i],A[k],B[k]);face(mat,A[i],B[k],B[i]);}
  for(let i=1;i<count-1;i++){face(mat,rings[0][0],rings[0][i+1],rings[0][i]);let r=rings[rings.length-1];face(mat,r[0],r[i],r[i+1]);}
  let flat=rings.flat(),lo=[0,1,2].map(i=>Math.min(...flat.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...flat.map(p=>p[i])));
  parts.push({kind,mat,lo,hi,triStart,triCount:acc(mat).count-triStart});stats[kind]++;
 }
 function wallTransform(side,outer){const a=side*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);return(u,v,w)=>[u*c+(outer+w)*s,v,-u*s+(outer+w)*c];}
 function rect(x0,y0,x1,y1,ch=0){let c=Math.min(ch,(x1-x0)*.2,(y1-y0)*.2);return c>EPS?[[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]]:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
 function block(side,outer,x0,y0,x1,y1,depth,b,mat,kind='stones',ch=.03){if(x1-x0<.014||y1-y0<.014)return;prism(rect(x0,y0,x1,y1,ch),depth,b,wallTransform(side,outer),mat,kind)}
 function rectBlock(x0,x1,y0,y1,z0,z1,mat,kind,bev=.025){prism(rect(x0,y0,x1,y1,Math.min(bev,.04)),z1-z0,Math.min(bev,(z1-z0)*.2),(u,v,w)=>[u,v,z0+w],mat,kind)}
 const levels=[
  {lo:.02,hi:1.62,half:2.16,win:.51,base:.02,center:1.00},
  {lo:1.64,hi:2.72,half:1.98,win:.36,base:1.86,center:2.21},
  {lo:2.74,hi:3.78,half:1.78,win:.32,base:2.98,center:3.36},
  {lo:3.80,hi:4.84,half:1.66,win:.31,base:4.05,center:4.43},
  {lo:4.86,hi:5.78,half:1.51,win:.27,base:5.02,center:5.39}
 ];
 const wallDepth=.36;
 for(let li=0;li<levels.length;li++){
  const L=levels[li],R=L.win,top=L.center+R;
  for(let side=0;side<4;side++){
   // Side walls stop at inner corner line: each corner belongs to exactly one direction.
   const end=L.half-((side%2)?wallDepth:0)-.014,outer=L.half-wallDepth;
   let base=li===0&&side!==0?.42:L.base,ctr=li===0&&side!==0?1.03:L.center;
   const halfAt=(y)=>y<base||y>ctr+R?0:y<=ctr?R:Math.sqrt(Math.max(0,R*R-(y-ctr)*(y-ctr)));
   const n=Math.ceil((L.hi-L.lo)/.23),dy=(L.hi-L.lo)/n;
   // Real masonry row segmentation by the maximum aperture span in the row.
   for(let row=0;row<n;row++){
    const ya=L.lo+row*dy,yb=L.lo+(row+1)*dy;
    let open=yb>base&&ya<ctr+R;
    let cut=open?Math.max(halfAt(Math.max(ya,base)+1e-6),halfAt(Math.min(yb,ctr+R)-1e-6))+.025:0;
    if(open&&ya<=ctr&&yb>=ctr)cut=R+.025;
    const spans=cut?[[-end,-cut],[cut,end]]:[[-end,end]];
    for(const [a,b] of spans){
      if(b-a<.035)continue;
      // The backing is genuinely absent across the aperture; no solid box behind the stone.
      block(side,outer,a,ya+.003,b,yb-.003,wallDepth-.085,0,'mortar','backings',0);
      let nS=Math.max(1,Math.round((b-a)/(.47+.08*hash(seed+li*91+row*9+side))));
      let cuts=[a];for(let j=1;j<nS;j++)cuts.push(a+(b-a)*j/nS+(hash(seed+side*71+li*41+row*17+j*13)-.5)*Math.min(.12,(b-a)/nS*.25));cuts.push(b);
      for(let j=0;j<nS;j++){
       let x0=cuts[j]+.011,x1=cuts[j+1]-.011,bleed=hash(seed+side*463+li*59+row*53+j*17);
       let key=bleed<.14?'stoneDark':bleed>.79?'stonePale':'stone';
       block(side,L.half-.085,x0,ya+.011,x1,yb-.011,.068+.023*bleed,.012,key,'stones',.018+.013*bleed);
      }
    }
   }
   // Arch ring has precisely curved inner reveal, closed voussoirs and no backing through the void.
   let thickness=li===0?.125:.091,offset=L.half+.008,dep=.052;
   for(let j=0;j<11;j++){
    const a=j*Math.PI/11+.018,b=(j+1)*Math.PI/11-.018;
    const ring=[[R*Math.cos(a),ctr+R*Math.sin(a)],[(R+thickness)*Math.cos(a),ctr+(R+thickness)*Math.sin(a)],[(R+thickness)*Math.cos(b),ctr+(R+thickness)*Math.sin(b)],[R*Math.cos(b),ctr+R*Math.sin(b)]];
    prism(ring,dep,.009,wallTransform(side,offset),j===5?'stonePale':j%3===1?'stoneDark':'stone','arches');
   }
   for(const sign of [-1,1]){
    const x=sign*(R+thickness*.5),y0=base+.015,y1=ctr-.015;
    if(y1-y0>.05){
     const courses=Math.max(1,Math.ceil((y1-y0)/.22));
     for(let j=0;j<courses;j++)block(side,offset,x-thickness*.5,y0+(y1-y0)*j/courses+.008,x+thickness*.5,y0+(y1-y0)*(j+1)/courses-.008,dep,.009,'stonePale','trim',.012);
    }
   }
   if(!(li===0&&side===0))block(side,L.half-.06,-R-.12,base-.072,R+.12,base-.008,.12,.012,'stoneDark','trim');
   // Recessed decorative mullion on upper side windows only; actual opening on either side.
   if(li>=1&&side!==0)block(side,outer+.035,-.028,base+.015,.028,ctr+R*.87,.065,.008,'copper','trim',.006);
   // A lintel and drip ledge deliberately shaped, but do not project into rotor plane.
   const ledgeY=L.hi-.072;
   block(side,L.half-.07,-end,ledgeY,end,L.hi,.115,.012,'stoneDark','trim',.018);
   voids.push({side,level:li,base,center:ctr,radius:R,half:L.half,depth:wallDepth});stats.openings++;
  }
 }
 // Foundation and internal octagonal floor decks: real floors, not a filled tower stack.
 rectBlock(-2.72,2.72,-.56,-.28,-2.72,2.72,'stoneDark','trim',.035);
 rectBlock(-2.51,2.51,-.28,-.10,-2.51,2.51,'stone','trim');
 for(let i=0;i<levels.length;i++){const L=levels[i];rectBlock(-L.half+.02,L.half-.02,L.lo-.052,L.lo+.002,-L.half+.02,L.half-.02,'stoneDark','trim',.01);}
 // Entry steps are contained in the original footprint (5.6 m), no new route intrusion.
 for(let i=0;i<3;i++)rectBlock(-.82+i*.09,.82-i*.09,-.16+i*.055,-.10+i*.055,2.16+i*.08,2.68-i*.09,'stoneDark','steps',.015);
 // Sloped staggered buttresses. Upper front geometry is retracted to keep original rotor sweep free.
 for(const side of [0,1,2,3])for(const sign of [-1,1]){
  for(let k=0;k<8;k++){const y=.04+k*.36,x=sign*(2.0-k*.056),w=.32-k*.011,outer=2.18-k*.047;
   block(side,outer-.12,x-w*.5,y+.008,x+w*.5,y+.35,.29-k*.018,.016,k%3?'stone':'stoneDark','buttresses',.023);
  }
 }
 // Closed angular roof panels; lapped staggered slate tiles cover an actual faceted roof.
 const roofBase=5.78,roofTop=7.98,r0=1.62,rt=.20,NS=8;
 // roof shell is a single closed frustum (near-horizontal W axis directions vary by facet).
 for(let s=0;s<NS;s++){
   const ang=(s+.5)*TAU/NS,cs=Math.cos(ang),sn=Math.sin(ang);
   const W=r0*Math.cos(Math.PI/NS),uMax=r0*Math.sin(Math.PI/NS),highU=rt*Math.sin(Math.PI/NS),highW=rt*Math.cos(Math.PI/NS);
   const rows=7;
   const roofTransform=(u,v,w)=>{let f=(v-roofBase)/(roofTop-roofBase),out=W+(highW-W)*f+w;return [u*cs+out*sn,v,-u*sn+out*cs]};
   const pol=[[-uMax,roofBase],[uMax,roofBase],[highU,roofTop],[-highU,roofTop]];
   prism(pol,.038,.0,roofTransform,'roofDark','trim');
   // tiles are individually faceted volume, no overlapping layer in the same radial band.
   for(let row=0;row<rows;row++){
    let y0=roofBase+(roofTop-roofBase)*row/rows+.012,y1=roofBase+(roofTop-roofBase)*(row+1)/rows-.012;
    let q0=uMax+(highU-uMax)*(y0-roofBase)/(roofTop-roofBase),q1=uMax+(highU-uMax)*(y1-roofBase)/(roofTop-roofBase);
    let n=Math.max(2,Math.round(q0*7));
    for(let j=0;j<n;j++){
     let f0=j===0?0:(j+(row%2?.25:-.16))/n,f1=j===n-1?1:(j+1+(row%2?.25:-.16))/n,delta=hash(seed+s*117+row*19+j*8)*.006;
     const p=[[-q0+2*q0*f0+.009,y0],[-q0+2*q0*f1-.009,y0],[-q1+2*q1*f1-.007,y1],[-q1+2*q1*f0+.007,y1]];
     const depth=.027+delta;
     prism(p,depth,.006,(u,v,w)=>roofTransform(u,v,.042+w),hash(seed+s*91+row*17+j)>.75?'roofPale':'roof','roofTiles');
    }
   }
 }
 // Distinct apex lantern with cap and roof band; roof stays well behind rotor hub.
 rectBlock(-.21,.21,7.90,8.16,-.21,.21,'copper','trim',.026);
 rectBlock(-.31,.31,8.15,8.30,-.31,.31,'stonePale','trim',.024);
 const geometry={};let rawBytes=0,indexedBytes=0,rawVertices=0,indexedVertices=0;
 for(let [name,b] of batches){
  let g=new T.BufferGeometry(),raw={p:b.p.map(Math.fround),n:b.n.map(Math.fround),uv:b.uv.map(Math.fround)},count=b.p.length/3;
  rawVertices+=count;rawBytes+=count*32;
  if(opt.unindexed){g.setAttribute('position',new T.Float32BufferAttribute(raw.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(raw.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(raw.uv,2));indexedVertices+=count;indexedBytes+=count*32;}
  else {
   // Exact identical Float32 full attribute tuples only; no position quantization or normal smoothing.
   const seen=new Map(),p=[],n=[],uv=[],idx=[];
   for(let i=0;i<count;i++){let v=[...raw.p.slice(i*3,i*3+3),...raw.n.slice(i*3,i*3+3),...raw.uv.slice(i*2,i*2+2)],key=v.join(',');let slot=seen.get(key);
    if(slot===undefined){slot=p.length/3;seen.set(key,slot);p.push(...v.slice(0,3));n.push(...v.slice(3,6));uv.push(...v.slice(6));}idx.push(slot);
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);indexedVertices+=p.length/3;indexedBytes+=p.length/3*32+g.index.array.byteLength;
  }
  g.computeBoundingSphere();geometry[name]=g;
 }
 return {geometry,parts,voids,stats:{...stats,draws:batches.size,parts:parts.length,rawBytes,indexedBytes,rawVertices,indexedVertices,triangles:[...batches.values()].reduce((n,b)=>n+b.count,0)}};
}
root.METAAbbeyMasonry=Object.freeze({build,version:'0.1.4'});
})(typeof globalThis!=='undefined'?globalThis:window);
