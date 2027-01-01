// Original combined local planted-roll and sagittal knee shift math. No asset parser, rig creation, gait or physics engine.
export function collar(y,lo,hi){
 if(![y,lo,hi].every(Number.isFinite)||hi<=lo)throw Error("bad collar");
 const t=Math.max(0,Math.min(1,(hi-y)/(hi-lo)));
 return [t*t*(3-2*t),t>0&&t<1?-6*t*(1-t)/(hi-lo):0]
}
function valid(q){return q.length===3&&q.every(Number.isFinite)}
export function combinedLeg(points,pivot,degrees,knee=0,{maxDegrees=4,maxKnee=.005,maxKneeWeight=1.05,minJacobian=.7}={}){
 if(!Number.isFinite(knee)||!Number.isFinite(maxKnee)||maxKnee<0||!Number.isFinite(maxKneeWeight)||maxKneeWeight<1||maxKneeWeight>1.05||Math.abs(knee)>maxKnee||!Array.isArray(points)||points.length===0||!valid(pivot)||!Number.isFinite(degrees)||!Number.isFinite(maxDegrees)||degrees<0||degrees>maxDegrees||!(minJacobian>0))throw Error("bad roll inputs");
 const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),[,py,pz]=pivot;let min=Infinity;
 for(const q of points){
  if(!valid(q.p)||!valid(q.n)||!(q.w>=0&&q.w<=1)||!Number.isFinite(q.dw)||!(q.kw>=0&&q.kw<=maxKneeWeight)||!Number.isFinite(q.kdw)||!(q.w>0||q.kw>0))throw Error("bad weighted sample");
  if(!q.w)continue;const [,y,z]=q.p,ry=(c-1)*(y-py)-s*(z-pz);min=Math.min(min,y/q.w+ry);
 }
 if(!Number.isFinite(min))throw Error("missing planted support");const dy=-min;let floor=Infinity,minDet=Infinity;
 const samples=points.map(q=>{
  const [x,y,z]=q.p,[nx,ny,nz]=q.n,w=q.w,dw=q.dw,deltaY=(c-1)*(y-py)-s*(z-pz)+dy,deltaZ=s*(y-py)+(c-1)*(z-pz);
  const Y=y+w*deltaY,Z=z+w*deltaZ+q.kw*knee,A=1+w*(c-1)+dw*deltaY,B=-w*s,C=w*s+dw*deltaZ+q.kdw*knee,D=1+w*(c-1),det=A*D-B*C;
  if(!Number.isFinite(det)||det<=minJacobian)throw Error("invalid local Jacobian");
  minDet=Math.min(minDet,det);const uy=(D*ny-C*nz)/det,uz=(-B*ny+A*nz)/det,len=Math.hypot(nx,uy,uz);if(!(len>0))throw Error("invalid source normal");
  const p=[Math.fround(x),Math.fround(Y),Math.fround(Z)];floor=Math.min(floor,p[1]);
  return {p,n:[nx/len,uy/len,uz/len],det};
 });
 return {samples,dy,floor,minDet}
}
