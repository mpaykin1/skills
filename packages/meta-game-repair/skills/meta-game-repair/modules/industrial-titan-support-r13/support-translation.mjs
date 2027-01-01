// Generic parent-support coupling; source-derived weights and derivatives supplied by caller.
// Parent/world translation moves rigid torso/bones together. Countertranslate only actual support-connected leg vertices.
export function supportCouple({position,normal,jac,weight,derivative,offset,minDet=.7}) {
 if(![position,normal,offset].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))||!Array.isArray(jac)||jac.length!==4||!jac.every(Number.isFinite)||!Number.isFinite(weight)||weight<0||weight>1.05||!Number.isFinite(derivative)||!Number.isFinite(minDet)||minDet<=0)throw Error('invalid support domain');
 const m=offset.map(Math.fround),[sx,sy,sz]=m,[x,y,z]=position,[nx,ny,nz]=normal;
 const A=jac[0]+derivative*sy,B=jac[1],C=jac[2]+derivative*sz,D=jac[3],E=derivative*sx,det=A*D-B*C;
 if(!(det>=minDet))throw Error('singular support transform');
 const rhs=ny-E*nx,uy=(D*rhs-C*nz)/det,uz=(-B*rhs+A*nz)/det,len=Math.hypot(nx,uy,uz);if(!(len>0))throw Error('zero normal');
 const local=[x+(weight-1)*sx,y+(weight-1)*sy,z+(weight-1)*sz].map(Math.fround);
 return {local,parentOffset:m,world:local.map((v,i)=>v+m[i]),normal:[nx/len,uy/len,uz/len],jac:[1,E,0,0,A,B,0,C,D],det};
}
