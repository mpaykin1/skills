// Complementary closed fragments; the shared fracture is a jagged height-dependent strip.
export function raggedChip(THREE,{width=1,height=1,depth=1,a=.25,b=.3,roughness=.3,segments=12,seed=1}={}){
 if(![width,height,depth,a,b,roughness,segments,seed].every(Number.isFinite)||Math.min(width,height,depth)<=0||a<=0||a>=1||b<=0||b>=1||roughness<0||roughness>.8||segments<2||segments>128||!Number.isInteger(segments))throw Error('Invalid dimensions');
 let s=seed>>>0;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const x=width/2,z=depth/2, rows=[];
 for(let j=0;j<=segments;j++){const y=height*(j/segments-.5), A=[x-width*a,y,z],B=[x,y,z-depth*b],cut=[A];
 for(let i=1;i<segments;i++){const t=i/segments,k=(rnd()*2-1)*roughness*Math.sin(Math.PI*t);cut.push([A[0]+(B[0]-A[0])*t+k*width*a*.35,y,A[2]+(B[2]-A[2])*t+k*depth*b*.35]);}cut.push(B);rows.push(cut);}
 return [0,1].map(piece=>{const rings=rows.map(c=>{const y=c[0][1];return piece?[[x,y,z],...c]:[[-x,y,-z],[x,y,-z],...c.slice().reverse(),[-x,y,z]]});const out=[];const tri=(a,b,c)=>out.push(...a,...b,...c);const n=rings[0].length;
 for(let j=0;j<segments;j++)for(let i=0;i<n;i++){const k=(i+1)%n;tri(rings[j][i],rings[j+1][i],rings[j+1][k]);tri(rings[j][i],rings[j+1][k],rings[j][k]);}
 for(const j of [0,segments]){const r=rings[j],p=r.map(v=>new THREE.Vector2(v[0],v[2]));for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(p,[])){if(j===0)tri(r[a],r[b],r[c]);else tri(r[c],r[b],r[a]);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(out,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;});
}
