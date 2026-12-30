// Preserve original six-sided open tube strip and its exact triangle order.
// Keep the duplicated 2π seam sample rather than changing its floating point position.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),
cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
export function indexedTube(a,b,r){
 const d=unit(sub(b,a));if(Math.hypot(...sub(b,a))<.001)return{position:new Float32Array(),index:new Uint32Array()};
 const e=unit(cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),f=cross(d,e),V=[],I=[];
 for(let i=0;i<=6;i++){let t=i*Math.PI/3,q=add(mul(e,r*Math.cos(t)),mul(f,r*Math.sin(t)));V.push(...add(a,q),...add(b,q));}
 for(let i=0;i<6;i++){let A=i*2,B=A+1,D=A+2,E=A+3;I.push(A,B,D,D,B,E);}
 return {position:new Float32Array(V),index:new Uint32Array(I)};
}
export function referenceTube(a,b,r){
 const d=unit(sub(b,a));if(Math.hypot(...sub(b,a))<.001)return new Float32Array();
 const e=unit(cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),f=cross(d,e),V=[];
 for(let i=0;i<6;i++){let t=i*Math.PI/3,u=(i+1)*Math.PI/3,q=add(mul(e,r*Math.cos(t)),mul(f,r*Math.sin(t))),s=add(mul(e,r*Math.cos(u)),mul(f,r*Math.sin(u)));let A=add(a,q),B=add(b,q),D=add(a,s),E=add(b,s);V.push(...A,...B,...D,...D,...B,...E);}
 return new Float32Array(V);
}
