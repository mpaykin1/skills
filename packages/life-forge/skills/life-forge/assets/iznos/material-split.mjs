// Procedural closed rectangular stock split along a shared irregular surface.
// Axis Y follows wood grain. Both pieces share identical cut vertices.
export function splitStock(THREE,{width=1,height=2,depth=.5,seed=1,material='wood',segments=16}={}){
 if(![width,height,depth].every(x=>Number.isFinite(x)&&x>0)||!Number.isInteger(segments)||segments<2||segments>128)throw Error('Invalid stock');
 const n=segments,cut=(i,j)=>{const u=i/n,v=j/n;return width*(.5+.11*Math.sin(v*17+seed+u*3)+.06*Math.sin(u*23+v*31+seed)*(material==='wood'?.25:1));};
 return [0,1].map(side=>{const p=[],idx=[],N=(n+1)**2;for(let layer=0;layer<2;layer++)for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=layer===0?(side?cut(i,j):0):(side?width:cut(i,j));p.push(x-width/2,height*(j/n-.5),depth*(i/n-.5));}const q=(a,b,c,d)=>idx.push(a,b,c,a,c,d);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,d=a+n+1,c=d+1;q(a,b,c,d);q(N+a,N+d,N+c,N+b);}for(let i=0;i<n;i++){let a=i,b=i+1;q(b,a,N+a,N+b);a=n*(n+1)+i;b=a+1;q(a,b,N+b,N+a);a=i*(n+1);b=a+n+1;q(a,b,N+b,N+a);a+=n;b+=n;q(b,a,N+a,N+b);} // reverse winding: z cross y points toward -x already
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;});
}
