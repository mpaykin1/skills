import {hash} from './irregularity.mjs';
// Closed slab with a real recessed, zigzag groove across its entire width.
// Grid columns share vertices; the central three columns form the two walls and floor.
export function groovedSlab({width=2,depth=2,height=.22,seed=1,segments=32}={}) {
 if (![width,depth,height].every(x=>Number.isFinite(x)&&x>0)||!Number.isInteger(segments)||segments<4||segments>512) throw Error('Invalid dimensions');
 const p=[],idx=[],r=k=>hash(`${seed}:groove:${k}`), s=Math.min(width,depth), cols=5;
 for(let j=0;j<=segments;j++){
 const t=j/segments,z=(t-.5)*depth, center=(r('c'+j)-.5)*width*.16+Math.sin(t*13)*width*.045, half=s*(.009+.012*r('w'+j)), floor=height*(.24+.22*r('f'+j));
 const left=-width/2+s*.025*r('l'+j),right=width/2-s*.025*r('r'+j),top=height*(1+.06*(r('h'+j)-.5));
 const xs=[left,center-half,center,center+half,right], ys=[top,top,floor,top,top];
 for(let k=0;k<cols;k++)p.push(xs[k],ys[k],z);
 }
 const n=p.length/3;for(let i=0;i<n;i++)p.push(p[i*3],0,p[i*3+2]);
 const quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
 for(let j=0;j<segments;j++)for(let k=0;k<cols-1;k++){const a=j*cols+k,b=a+1,c=b+cols,d=a+cols;quad(a,d,c,b);quad(n+a,n+b,n+c,n+d);}
 const rim=[];for(let k=0;k<cols;k++)rim.push(k);for(let j=1;j<=segments;j++)rim.push(j*cols+cols-1);for(let k=cols-2;k>=0;k--)rim.push(segments*cols+k);for(let j=segments-1;j>0;j--)rim.push(j*cols);
 for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length];quad(a,b,n+b,n+a);}
 return {positions:new Float32Array(p),indices:new Uint32Array(idx)};
}
export function grooveGeometry(THREE,options){const m=groovedSlab(options),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));g.setIndex(new THREE.BufferAttribute(m.indices,1));const flat=g.toNonIndexed();g.dispose();flat.computeVertexNormals();flat.computeBoundingSphere();return flat;}
