// Original deterministic branching tree mesh, no external models/textures.
// True branch connections and tapered solid leaves, two merged material groups per tree.
(function(g){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function build(T,seed,h,detail=false){
 if(!Number.isFinite(seed)||!Number.isFinite(h)||h<1.5||h>6)throw Error('invalid tree seed or height');
 let k=0;const rnd=()=>{let x=Math.sin((++k+seed*101.93)*91.711)*45387.11;return x-Math.floor(x);};
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
 const branch={p:[],i:[]},foliage={p:[],i:[],uv:[]},stats={twigCount:0,limbs:0,leafCount:0,connections:0,types:['crooked oak','wind cedar','slender willow'][Math.abs(Math.floor(seed))%3],maxJointError:0};
 const add=(out,v)=>{const j=out.p.length/3;out.p.push(v.x,v.y,v.z);return j};
 function tube(points,r0,r1,sides=7){
  const n=points.length,base=branch.p.length/3;
  let prevAxis=null;
  for(let j=0;j<n;j++){
   let t=j/(n-1),axis=points[Math.min(n-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize();
   let a=prevAxis?prevAxis.clone().addScaledVector(axis,-prevAxis.dot(axis)):V(1,0,0).addScaledVector(axis,-axis.x);
   if(a.lengthSq()<1e-6)a=V(0,0,1).addScaledVector(axis,-axis.z);a.normalize();
   let b=axis.clone().cross(a).normalize();prevAxis=a;
   const radius=r0*Math.pow(1-t,1.15)+r1*t;
   for(let m=0;m<sides;m++){let ang=m*Math.PI*2/sides,rr=radius*(.86+.17*Math.sin(m*1.97+j*.8+seed));add(branch,points[j].clone().addScaledVector(a,Math.cos(ang)*rr).addScaledVector(b,Math.sin(ang)*rr))}
  }
  for(let j=0;j<n-1;j++)for(let m=0;m<sides;m++){
   const a=base+j*sides+m,b=base+j*sides+(m+1)%sides,c=a+sides,d=b+sides;branch.i.push(a,b,d,a,d,c);
  }
  let lo=add(branch,points[0]),hi=add(branch,points[n-1]);for(let m=0;m<sides;m++){branch.i.push(lo,base+(m+1)%sides,base+m,hi,base+(n-1)*sides+m,base+(n-1)*sides+(m+1)%sides);}
 }
 function leaf(center,axis,len,width,roll){
  let u=axis.clone().normalize(),v=u.clone().cross(Y);if(v.lengthSq()<.001)v=u.clone().cross(V(1,0,0));v.normalize().applyAxisAngle(u,roll);let n=u.clone().cross(v).normalize();
  let outline;
  if(detail){
   // Real 12-point asymmetric serrated leaf contour. A central ridge raises each face.
   outline=[[0,-.52],[-.23,-.40],[-.47,-.23],[-.40,-.06],[-.50,.11],[-.25,.31],[0,.48],[.24,.33],[.49,.10],[.39,-.06],[.48,-.23],[.22,-.40]];
  }else outline=[[0,-.52],[.5,-.12],[0,.48],[-.5,-.06]];
  let base=foliage.p.length/3;
  for(let side=0;side<2;side++){
   for(let j=0;j<outline.length;j++){let [x,y]=outline[j],variation=detail?1+.055*Math.sin(seed*3.21+stats.leafCount*2.31+j*2.8):1;
    let pt=center.clone().addScaledVector(u,y*len).addScaledVector(v,x*width*variation).addScaledVector(n,len*(.10*y*y+.03*Math.sin(j*2.7)));
    add(foliage,pt);foliage.uv.push(.5+x,.52+y);
   }
   if(detail){add(foliage,center.clone().addScaledVector(n,len*.09));foliage.uv.push(.5,.52);}
  }
  let N=outline.length,stride=N+(detail?1:0);
  if(detail){
   for(let j=0;j<N;j++){let b=(j+1)%N;foliage.i.push(base+j,base+b,base+N,base+stride+b,base+stride+j,base+stride+N)}
  }else foliage.i.push(base,base+1,base+2,base,base+2,base+3,base+stride+2,base+stride+1,base+stride,base+stride+3,base+stride+2,base+stride);
  stats.leafCount++;
 }
 function limit(v){const r=Math.hypot(v.x,v.z);if(r>1.92){v.x*=1.92/r;v.z*=1.92/r;}v.y=clamp(v.y,.02,h+.7);return v}
 const trunk=[];let lean=(rnd()-.5)*.65,twist=(rnd()-.5)*.55;
 for(let j=0;j<=8;j++){let t=j/8;trunk.push(V(lean*t+.10*Math.sin(t*6+seed)*t,h*t,twist*t+.09*Math.sin(t*8+seed*.5)*t))}
 tube(trunk,.205,.045,9);
 // Exposed buttress roots stay within the actual local footprint.
 for(let j=0;j<5;j++){let ang=j*2.399+seed*.7,r=.48+rnd()*.25;let a=V(Math.cos(ang)*r,.025,Math.sin(ang)*r),b=V(Math.cos(ang)*r*.48,.19,Math.sin(ang)*r*.48);tube([a,b,trunk[1].clone()],.035,.105,6);stats.connections++;}
 const style=Math.abs(Math.floor(seed))%3,count=style===0?8:style===1?10:7;
 for(let j=0;j<count;j++){
  let level=3+Math.floor(j*5/count),start=trunk[level].clone(),ag=j*2.399+seed*.7+(rnd()-.5)*.85,span=(style===1?.72:1.18)*(1-.27*j/count)+rnd()*.30;
  let yRise=style===1?.68:style===2?.34:.49,mid=limit(start.clone().add(V(Math.cos(ag)*span*.49,yRise*.48,Math.sin(ag)*span*.49)));
  let end=limit(start.clone().add(V(Math.cos(ag)*span,yRise,Math.sin(ag)*span)));
  tube([start,mid,end],.085*(1-.35*j/count),.025,7);stats.limbs++;stats.connections++;
  for(let q=0;q<3;q++){
   let origin=q===0?mid.clone():end.clone(),theta=ag+(q-1)*1.10+(rnd()-.5)*.6,dy=.14+rnd()*.26;
   let tip=limit(origin.clone().add(V(Math.cos(theta)*(.33+rnd()*.26),dy,Math.sin(theta)*(.33+rnd()*.26))));
   tube([origin,origin.clone().lerp(tip,.52).add(V(.01,.05,-.015)),tip],.024,.006,5);stats.twigCount++;stats.connections++;
   let leaves=style===1?16:style===2?18:20;
   for(let l=0;l<leaves;l++){let a=l*2.399+rnd()*.7,dist=.10+rnd()*.29,base=limit(origin.clone().lerp(tip,.42+.58*rnd()).add(V(Math.cos(a)*dist,(rnd()-.4)*.26,Math.sin(a)*dist)));
    const va=V(Math.cos(a),-.18+rnd()*.7,Math.sin(a));let length=(style===2?.42:style===1?.30:.38)*(.72+rnd()*.74);leaf(base,va,length,length*(style===1?.62:style===2?.50:.78),rnd()*2.5);
   }
  }
 }
 for(let j=0;j<5;j++){
   let origin=trunk[7+j%2].clone(),ang=seed*.41+j*2.399,tip=limit(origin.clone().add(V(Math.cos(ang)*(.46+rnd()*.33),.26+rnd()*.35,Math.sin(ang)*(.46+rnd()*.33))));
   tube([origin,origin.clone().lerp(tip,.53).add(V(0,.07,0)),tip],.035,.008,6);stats.twigCount++;stats.connections++;
   for(let i=0;i<18;i++){let a=i*2.399+rnd()*.6,rad=.1+rnd()*.32,pt=limit(origin.clone().lerp(tip,.3+rnd()*.7).add(V(Math.cos(a)*rad,(rnd()-.4)*.23,Math.sin(a)*rad)));let len=.27+rnd()*.15;leaf(pt,V(Math.cos(a),.1+rnd()*.35,Math.sin(a)),len,len*.63,rnd()*2.8);}
 }
 function geo(out){let z=new T.BufferGeometry();z.setAttribute('position',new T.Float32BufferAttribute(out.p,3));z.setIndex(out.i);if(out.uv)z.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));z.computeVertexNormals();z.computeBoundingBox();z.computeBoundingSphere();return z;}
 let bark=geo(branch),leaves=geo(foliage);stats.branchTriangles=branch.i.length/3;stats.leafTriangles=foliage.i.length/3;stats.branchVertices=branch.p.length/3;stats.leafVertices=foliage.p.length/3;stats.detail=detail;
 return {bark,leaves,stats};
}
g.METAOrganicEngravingTree={build,version:'0.1.2'};
})(typeof globalThis!=='undefined'?globalThis:window);
