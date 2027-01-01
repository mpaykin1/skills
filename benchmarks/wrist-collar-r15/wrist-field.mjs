// Source-neutral terminal joint field. Use only with actual connected component membership and a cut plane.
const finite=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
export function collar(P,dir,low,high){
 if(!finite(P)||!finite(dir)||!Number.isFinite(low)||!Number.isFinite(high)||!(high>low)||Math.abs(Math.hypot(...dir)-1)>.05)throw Error('invalid collar');
 const t=Math.max(0,Math.min(1,(P[0]*dir[0]+P[1]*dir[1]+P[2]*dir[2]-low)/(high-low))),w=t*t*(3-2*t),dw=t>0&&t<1?6*t*(1-t)/(high-low):0;return{w,grad:dir.map(k=>k*dw)}
}
export function wristPose(P,N,pivot,dir,low,high,axis,degrees){
 if(!finite(N)||!finite(pivot)||!['x','z'].includes(axis)||!Number.isFinite(degrees)||Math.abs(degrees)>8)throw Error('unsupported terminal motion');
 const {w,grad}=collar(P,dir,low,high),a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),R=axis==='z'?[c,-s,0,s,c,0,0,0,1]:[1,0,0,0,c,-s,0,s,c],A=R.map((v,i)=>v-(i%4===0?1:0)),r=P.map((k,i)=>k-pivot[i]),delta=[A[0]*r[0]+A[1]*r[1]+A[2]*r[2],A[3]*r[0]+A[4]*r[1]+A[5]*r[2],A[6]*r[0]+A[7]*r[1]+A[8]*r[2]],position=P.map((v,i)=>v+w*delta[i]),J=A.map((k,i)=>(i%4===0?1:0)+w*k+delta[Math.floor(i/3)]*grad[i%3]);
 const [aa,b,cc,d,e,f,h,i,k]=J,co=[e*k-f*i,f*h-d*k,d*i-e*h,cc*i-b*k,aa*k-cc*h,b*h-aa*i,b*f-cc*e,cc*d-aa*f,aa*e-b*d],det=aa*co[0]+b*co[1]+cc*co[2];if(!(det>.65))throw Error('invalid Jacobian');
 const [nx,ny,nz]=N,X=co[0]*nx+co[1]*ny+co[2]*nz,Y=co[3]*nx+co[4]*ny+co[5]*nz,Z=co[6]*nx+co[7]*ny+co[8]*nz,len=Math.hypot(X,Y,Z);if(!(len>0))throw Error('invalid normal');return {position,normal:[X/len,Y/len,Z/len],J,det,w};
}
export function independentAngles(t,peaks=[6,3,8,-6]){
 if(!Number.isFinite(t)||t<0||t>1||!Array.isArray(peaks)||peaks.length!==4||!peaks.every(x=>Number.isFinite(x)&&Math.abs(x)<=8))throw Error('phase outside validated loop');
 return peaks.map((x,i)=>x*(.5-.5*Math.cos(2*Math.PI*(t+[0,.19,.43,.68][i]))))
}
