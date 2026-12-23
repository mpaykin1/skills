import {hash} from './irregularity.mjs';
import {chippedSlab} from './slab.mjs';
// Sample actual top triangles, avoiding floating cracks on tilted slabs.
export function fractureSlab(options={}) {
 const mesh=chippedSlab(options), p=mesh.positions, n=p.length/6, seed=options.seed??1;
 const r=k=>hash(`${seed}:fracture:${k}`), w=options.width??2,d=options.depth??2;
 function surface(x,z){for(let i=1;i<n-1;i++){const a=n*3,b=(n+i)*3,c=(n+i+1)*3;const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vz=p[c+2]-p[a+2],det=ux*vz-uz*vx;const s=((x-p[a])*vz-(z-p[a+2])*vx)/det,t=(ux*(z-p[a+2])-uz*(x-p[a]))/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)return p[a+1]+s*(p[b+1]-p[a+1])+t*(p[c+1]-p[a+1]);}return null;}
 const cracks=[], debris=[]; const scale=Math.min(w,d);
 function grow(x,z,angle,count,level,key){let path=[];for(let i=0;i<count;i++){const y=surface(x,z);if(y===null)break;path.push([x,y+.002*scale,z]);if(level===0&&i>1&&i%3===0)grow(x,z,angle+(r(key+i)>.5?1:-1)*(0.65+r(key+'b'+i)*.65),4,1,key+'branch'+i);if(i%2===0){const dx=x+(r(key+'dx'+i)-.5)*scale*.06,dz=z+(r(key+'dz'+i)-.5)*scale*.06,dy=surface(dx,dz);if(dy!==null)debris.push({x:dx,y:dy,z:dz,size:scale*(.008+.018*r(key+'s'+i)),rotation:r(key+'r'+i)*Math.PI*2});}angle+=(r(key+'a'+i)-.5)*.85;x+=Math.cos(angle)*scale*.065;z+=Math.sin(angle)*scale*.065;}if(path.length>1)cracks.push({path,width:scale*(level?.002:.004)});}
 grow(-w*.32,(r('start')-.5)*d*.4,r('angle')*.6-.3,14,0,'main');return {mesh,cracks,debris};
}
// Shared seam: neighboring tiles must consume the same edge samples in reverse order.
export function sharedSeam(a,b,seed=1,segments=12,amplitude=.035){const reverse=a[0]>b[0]||(a[0]===b[0]&&a[1]>b[1]);const [u,v]=reverse?[b,a]:[a,b],dx=v[0]-u[0],dz=v[1]-u[1],len=Math.hypot(dx,dz);if(!len)return [a,b];const key=`${seed}:${u}:${v}`,out=[];for(let i=0;i<=segments;i++){const t=i/segments,off=Math.sin(Math.PI*t)*(hash(`${key}:${i}`)-.5)*2*amplitude*len;out.push([u[0]+dx*t-dz/len*off,u[1]+dz*t+dx/len*off]);}return reverse?out.reverse():out;}
export function crackGeometry(THREE,cracks){const positions=[],indices=[];for(const {path,width} of cracks){const base=positions.length/3;for(let i=0;i<path.length;i++){const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,half=width*.5*(1-.7*i/(path.length-1));const [x,y,z]=path[i];positions.push(x-dz/l*half,y,z+dx/l*half,x+dz/l*half,y,z-dx/l*half);if(i){const k=base+i*2;indices.push(k-2,k,k-1,k-1,k,k+1);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;}
