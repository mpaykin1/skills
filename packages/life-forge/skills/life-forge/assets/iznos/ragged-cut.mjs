// Clip triangles against a continuous piecewise-linear fracture field sampled at vertices.
// Returns open shells and matching seam segments; cap construction is a separate operation.
export function raggedCut(THREE, geometry, {normal=[1,0,0], offset=0, amplitude=.05, frequency=8, seed=1}={}) {
 const n=new THREE.Vector3(...normal).normalize(); if(!n.lengthSq())throw Error('Zero normal');
 const p=geometry.getAttribute('position'), ix=geometry.index, count=ix?ix.count:p.count;
 const u=new THREE.Vector3().crossVectors(n,Math.abs(n.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0)).normalize(),v=new THREE.Vector3().crossVectors(n,u);
 const field=q=>q.dot(n)-offset-amplitude*(.65*Math.sin(q.dot(u)*frequency+seed)+.35*Math.sin(q.dot(v)*frequency*1.7+seed*2));
 const out=[[],[]], seams=[]; const uv=geometry.getAttribute('uv'), tex=[[],[]];
 const mix=(a,b)=>{const t=a.d/(a.d-b.d);return {q:a.q.clone().lerp(b.q,t),uv:a.uv.map((x,i)=>x+(b.uv[i]-x)*t),d:0};};
 for(let i=0;i<count;i+=3){const tri=[0,1,2].map(j=>{const k=ix?ix.getX(i+j):i+j,q=new THREE.Vector3().fromBufferAttribute(p,k);return {q,d:field(q),uv:uv?[uv.getX(k),uv.getY(k)]:[0,0]};});
 const cross=[];for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3];if(a.d*b.d<0)cross.push(mix(a,b).q.toArray());}if(cross.length===2)seams.push(cross);
 for(let s=0;s<2;s++){const sign=s?1:-1,poly=[];for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],inside=a.d*sign>=0,next=b.d*sign>=0;if(inside)poly.push(a);if(inside!==next&&a.d!==0&&b.d!==0)poly.push(mix(a,b));}for(let j=1;j+1<poly.length;j++)for(const a of [poly[0],poly[j],poly[j+1]]){out[s].push(...a.q.toArray());tex[s].push(...a.uv);}}
 }
 const shells=out.map((a,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(tex[i],2));g.computeVertexNormals();return g;});return {negative:shells[0],positive:shells[1],seams};
}
