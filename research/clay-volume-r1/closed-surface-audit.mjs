// Original topology gate; requires indexed finite nondegenerate triangles,
// two oppositely oriented incidences at every edge and positive signed volume.
// It does not certify self-intersection or assembly contacts.
export function closedSurfaceAudit(geometry){
 const p=geometry.attributes.position?.array,I=geometry.index?.array;
 if(!p||!I||p.length%3||I.length%3||!p.every(Number.isFinite))throw Error('invalid mesh arrays');
 let edges=new Map(),v=0,zero=0;
 for(let q=0;q<I.length;q+=3){let [a,b,c]=I.slice(q,q+3);if(![a,b,c].every(x=>Number.isInteger(x)&&x>=0&&3*x+2<p.length)||a===b||b===c||a===c)throw Error('invalid triangle');
  for(let [u,w]of [[a,b],[b,c],[c,a]]){let k=Math.min(u,w)+':'+Math.max(u,w),r=edges.get(k)||[0,0];r[0]++;r[1]+=u<w?1:-1;edges.set(k,r);}
  a*=3;b*=3;c*=3;let x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],j=p[c]-p[a],k=p[c+1]-p[a+1],l=p[c+2]-p[a+2];
  if(Math.hypot(y*l-z*k,z*j-x*l,x*k-y*j)<1e-12)zero++;
  v+=(p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]))/6;
 }
 const boundary=[...edges.values()].filter(([n,s])=>n!==2||s!==0).length;
 return {valid:!boundary&&!zero&&v>0,boundaryOrOrientation:boundary,degenerate:zero,signedVolume:v,triangles:I.length/3};
}
