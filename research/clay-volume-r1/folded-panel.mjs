// Closed sculpted curved clay panel, triangulated with genuine openings.
// Shared edge subdivisions preserve manifold topology and identical boundaries.
// The input contour and hole loops are geometry, not image alpha.
export function foldedPanel(THREE,noise,{outline,holes=[],seed=0,depth=0,thickness=.08,subdivision=3,topReach=0}){
 const vec=p=>new THREE.Vector2(p[0],p[1]);
 const outer=outline.map(vec),inner=holes.map(([x,y,rx,ry])=>Array.from({length:20},(_,i)=>{let a=i*2*Math.PI/20,r=1+.09*Math.sin(a*3+seed);return new THREE.Vector2(x+rx*r*Math.cos(a),y+ry*r*Math.sin(a));}));
 let pts=[...outer,...inner.flat()].map(v=>[v.x,v.y]);
 let tri=THREE.ShapeUtils.triangulateShape(outer,inner).map(f=>{let [a,b,c]=f,A=pts[a],B=pts[b],C=pts[c];return (B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0?[a,b,c]:[a,c,b]});
 for(let it=0;it<subdivision;it++){let edges=new Map(),next=[];const mid=(a,b)=>{let k=Math.min(a,b)+':'+Math.max(a,b);if(edges.has(k))return edges.get(k);let n=pts.length;pts.push([(pts[a][0]+pts[b][0])*.5,(pts[a][1]+pts[b][1])*.5]);edges.set(k,n);return n};
  for(let [a,b,c]of tri){let ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}tri=next;}
 let N=pts.length,P=[],I=[],edge=new Map();
 for(let side=0;side<2;side++)for(let [x,y] of pts){
  const fold=.071*Math.sin(x*17+y*4.8+seed)+.027*Math.sin(x*31-y*5.3)+.019*noise(x*7+seed,y*5,seed*.05);
  const top=Math.max(0,Math.min(1,(y+.18)/.40));const z=-.20+.115*(x/.72)**2+depth+fold+topReach*top*top;
  P.push(x+.010*noise(x*6,y*5,seed),y+.012*noise(x*6+seed,y*9,0),z+(side?-1:1)*thickness*.5*(.94+.08*Math.sin(x*11+y*8)));
 }
 for(let [a,b,c]of tri){I.push(a,b,c,a+N,c+N,b+N);for(let [u,v]of [[a,b],[b,c],[c,a]]){let k=Math.min(u,v)+':'+Math.max(u,v),rec=edge.get(k);if(rec)rec[0]++;else edge.set(k,[1,u,v]);}}
 for(let [n,a,b] of edge.values())if(n===1)I.push(b,a,a+N,b,a+N,b+N);
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();return g;
}
