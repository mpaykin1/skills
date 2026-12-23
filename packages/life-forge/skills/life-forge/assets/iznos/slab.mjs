import {hash} from './irregularity.mjs';
// Convex chipped slab, closed indexed mesh, Y-up. Same mesh can feed a static triangle collider.
export function chippedSlab({width=2,depth=2,height=.22,seed=1,damage=.5}={}) {
 if(![width,depth,height].every(v=>Number.isFinite(v)&&v>0)) throw Error('Positive finite dimensions required');
 damage=Math.max(.05,Math.min(1,damage));
 const r=k=>hash(`${seed}:${k}`), w=width/2,d=depth/2;
 const corners=[[-w,-d],[-w,d],[w,d],[w,-d]];
 const ring=[];
 for(let i=0;i<4;i++) {const p=corners[i],a=corners[(i+3)%4],b=corners[(i+1)%4];for(const [j,q] of [a,b].entries()){const t=.025+damage*(.035+.13*r(`chip${i}:${j}`));ring.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}
 const positions=[],indices=[],n=ring.length;
 const tiltX=(r('tx')-.5)*height*.3,tiltZ=(r('tz')-.5)*height*.3;
 for(let layer=0;layer<2;layer++)for(let i=0;i<n;i++){const [x,z]=ring[i],y=layer?height+tiltX*x/w+tiltZ*z/d+(r(`y${i}`)-.5)*height*.12:0;positions.push(x,y,z);}
 for(let i=1;i<n-1;i++){indices.push(0,i+1,i,n,n+i,n+i+1);}
 for(let i=0;i<n;i++){const j=(i+1)%n;indices.push(i,j,n+j,i,n+j,n+i);}
 return {positions:new Float32Array(positions),indices:new Uint16Array(indices)};
}
export function slabGeometry(THREE,options){const m=chippedSlab(options),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));g.setIndex(new THREE.BufferAttribute(m.indices,1));g.computeVertexNormals();g.computeBoundingSphere();return g;}
