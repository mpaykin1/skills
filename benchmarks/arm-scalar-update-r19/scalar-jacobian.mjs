// Scalar form of source collar displacement/Jacobian. Order of arithmetic preserved.
export function scalar(A,P,N,pivot,w,grad) {
 const rx=P[0]-pivot[0],ry=P[1]-pivot[1],rz=P[2]-pivot[2],dx=A[0]*rx+A[1]*ry+A[2]*rz,dy=A[3]*rx+A[4]*ry+A[5]*rz,dz=A[6]*rx+A[7]*ry+A[8]*rz;
 const x=P[0]+w*dx,y=P[1]+w*dy,z=P[2]+w*dz;
 const a=1+w*A[0]+dx*grad[0],b=0+w*A[1]+dx*grad[1],c=0+w*A[2]+dx*grad[2],d=0+w*A[3]+dy*grad[0],e=1+w*A[4]+dy*grad[1],f=0+w*A[5]+dy*grad[2],h=0+w*A[6]+dz*grad[0],i=0+w*A[7]+dz*grad[1],k=1+w*A[8]+dz*grad[2],C0=e*k-f*i,C1=f*h-d*k,C2=d*i-e*h,C3=c*i-b*k,C4=a*k-c*h,C5=b*h-a*i,C6=b*f-c*e,C7=c*d-a*f,C8=a*e-b*d,det=a*C0+b*C1+c*C2;
 if(!(det>.65))throw Error("wrist Jacobian");
 const [nx,ny,nz]=N,X=C0*nx+C1*ny+C2*nz,Y=C3*nx+C4*ny+C5*nz,Z=C6*nx+C7*ny+C8*nz,len=Math.hypot(X,Y,Z);if(!(len>0))throw Error('wrist normal');
 return {p:[x,y,z],n:[X/len,Y/len,Z/len],det,maxMove:w*Math.hypot(dx,dy,dz)}
}
