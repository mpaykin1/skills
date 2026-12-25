/* M14g: geometry-aware effective inspection distance; requested pinch remains independent. */
const m14gDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const m14gLen=a=>Math.hypot(...a);
const m14gFinite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
function m14gBoxPoints(size){if(!m14gFinite(size)||size.some(v=>v<0)||!size.some(v=>v>0))throw Error('invalid selection box');let out=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])out.push([size[0]*x*.5,size[1]*y*.5,size[2]*z*.5]);return out;}
function m14gCameraPlan(bounds,witnesses,dir,requested,aspect,isolated){
 if(!Array.isArray(bounds)||bounds.length!==8||!bounds.every(m14gFinite)||!Array.isArray(witnesses)||!m14gFinite(dir)||m14gLen(dir)<1e-8||![requested,aspect].every(Number.isFinite)||requested<=0||aspect<=0||aspect>20)throw Error('invalid inspection camera input');
 let n=dir.map(x=>x/m14gLen(dir)),horizontal=Math.hypot(n[0],n[2]),right=horizontal>1e-8?[n[2]/horizontal,0,-n[0]/horizontal]:[1,0,0],up=[n[1]*right[2]-n[2]*right[1],n[2]*right[0]-n[0]*right[2],n[0]*right[1]-n[1]*right[0]],tanV=Math.tan(47*Math.PI/360),tanH=tanV*aspect,front=-Infinity,back=Infinity,extent=0,planeRadius=0,cornerFit=0,xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
 for(let r of bounds){let d=m14gDot(r,n),x=m14gDot(r,right),y=m14gDot(r,up);front=Math.max(front,d);back=Math.min(back,d);extent=Math.max(extent,m14gLen(r));planeRadius=Math.max(planeRadius,Math.hypot(x,y));xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);cornerFit=Math.max(cornerFit,d+Math.max(Math.abs(x)/(tanH*.85),Math.abs(y)/(tanV*.85)));}
 if(extent<1e-7||front<back)throw Error('degenerate inspection geometry');
 let gap=Math.max(.012,Math.min(1.5,extent*.055),Math.min(.5,planeRadius*.035)),baseMargin=isolated?gap:gap+.035;
 // Only when the requested radius would physically enter/clamp against the source bounds,
 // give the axial cross-section a legible close framing margin. Safe requested zoom is not enlarged.
 let crossFit=Math.min((xmax-xmin)*.5/tanH,(ymax-ymin)*.5/tanV),forcedSupport=requested<front+baseMargin-1e-8;
 let margin=forcedSupport?Math.max(baseMargin,Math.min(extent*1.5,crossFit*.86)):baseMargin;
 let distance=Math.max(requested,front+margin),best=Infinity,any=Infinity,frontFacing=0;
 for(let w of witnesses){if(!w||!m14gFinite(w.p)||!m14gFinite(w.normal))throw Error('invalid inspection witness');let p=w.p,h=m14gDot(p,n),x=Math.abs(m14gDot(p,right)),y=Math.abs(m14gDot(p,up)),required=Math.max(front+margin,h+Math.max(x/(tanH*.72),y/(tanV*.72),gap)),d=Math.max(distance,required);
  any=Math.min(any,required);let facing=w.twoSided||(m14gDot(w.normal,n)*d-m14gDot(w.normal,p)>1e-7);if(facing){best=Math.min(best,required);frontFacing++;}}
 // Keep a real front-facing triangle centroid comfortably within the frustum when zooming into a hollow object.
 // If samples have no front-facing member, retain a conservative whole-bound fit (not an unverified empty-center zoom).
 let witnessLimit=witnesses.length?(Number.isFinite(best)?best:Math.max(front+margin,cornerFit+gap)):0;
 distance=Math.max(distance,witnessLimit);let clearance=distance-front;
 let near=isolated?Math.max(.002,Math.min(clearance*.40,Math.max(.035,extent*.08))):.035;
 let far=isolated?Math.max(near+.10,distance-back+Math.max(.08,extent*.14)):Math.max(160,distance-back+Math.max(.10,extent*.14));
 if(![distance,front,back,near,far,clearance].every(Number.isFinite)||near<=0||far<=near||clearance-near<=1e-7||far-(distance-back)<=1e-7)throw Error('inspection camera unsafe clip plan');
 return{direction:n,distance,requested,front,back,extent,planeRadius,margin,baseMargin,crossFit,forcedSupport,near,far,clearance,witnessLimit,witnessCount:witnesses.length,frontFacing,clamped:distance>requested+1e-7};
}
// Exact central ray on cached selected source triangles. This frees close zoom on continuous
// visible surfaces; the centroid witness fit is only a fallback for a genuinely empty center.
function m14gCenterHit(triangles,dir,distance,near,far,side=1){
 if(!(triangles instanceof Float32Array)||triangles.length%9||!m14gFinite(dir)||m14gLen(dir)<1e-8||![distance,near,far].every(Number.isFinite)||near<=0||far<=near||![-1,0,1].includes(side))throw Error('invalid center ray source');
 let n=dir.map(x=>x/m14gLen(dir)),dx=-n[0],dy=-n[1],dz=-n[2],ox=n[0]*distance,oy=n[1]*distance,oz=n[2]*distance;
 for(let i=0;i<triangles.length;i+=9){let ax=triangles[i],ay=triangles[i+1],az=triangles[i+2],e1x=triangles[i+3]-ax,e1y=triangles[i+4]-ay,e1z=triangles[i+5]-az,e2x=triangles[i+6]-ax,e2y=triangles[i+7]-ay,e2z=triangles[i+8]-az;
 let px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(side===1?det<=1e-10:side===-1?det>=-1e-10:Math.abs(det)<=1e-10)continue;
 let inv=1/det,tx=ox-ax,ty=oy-ay,tz=oz-az,u=(tx*px+ty*py+tz*pz)*inv;if(u<-1e-7||u>1+1e-7)continue;let qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)*inv;if(v<-1e-7||u+v>1+1e-7)continue;
 let t=(e2x*qx+e2y*qy+e2z*qz)*inv;if(t>=near+1e-7&&t<=far-1e-7)return t;
 }
 return null;
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14gBoxPoints,m14gCameraPlan,m14gCenterHit};
