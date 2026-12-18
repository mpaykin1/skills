// Shared world coordinates; both samplers must return finite heights.
export function terrainStitch(a,b,{start=0,end=64,axis='x'}={}) {
 if (!(end>start)||!['x','z'].includes(axis)) throw new RangeError('Invalid transition corridor');
 const weight=(x,z)=>{const t=Math.max(0,Math.min(1,((axis==='x'?x:z)-start)/(end-start)));return t*t*t*(10+t*(-15+6*t));};
 const height=(x,z)=>{const t=weight(x,z);if(t===0)return a(x,z);if(t===1)return b(x,z);return a(x,z)*(1-t)+b(x,z)*t;};
 const normal=(x,z,e=.1)=>{const dx=(height(x+e,z)-height(x-e,z))/(2*e),dz=(height(x,z+e)-height(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);return [-dx/l,1/l,-dz/l];};
 return {height,normal,weight};
}
// Generate adjacent tiles on the same global sample lattice.
export function terrainTile(field,ix,iz,{cells=32,step=1}={}) {
 if(!Number.isInteger(cells)||cells<1||!(step>0))throw new RangeError('Invalid grid');
 const n=cells+1,positions=new Float32Array(n*n*3),normals=new Float32Array(n*n*3),weights=new Float32Array(n*n),indices=new Uint32Array(cells*cells*6);let k=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(ix*cells+i)*step,z=(iz*cells+j)*step,p=j*n+i;positions.set([x,field.height(x,z),z],p*3);normals.set(field.normal(x,z),p*3);weights[p]=field.weight(x,z);if(i<cells&&j<cells){indices.set([p,p+n,p+1,p+1,p+n,p+n+1],k);k+=6;}}
 return {positions,normals,weights,indices};
}
