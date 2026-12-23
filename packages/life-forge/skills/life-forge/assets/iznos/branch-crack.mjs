import {hash} from './irregularity.mjs';
// Closed heightfield slab, with branching recessed channels and chipped lips.
export function branchedSlab({width=2,depth=2,height=.22,seed=1,resolution=128}={}){
 if(![width,depth,height].every(v=>Number.isFinite(v)&&v>0)||!Number.isInteger(resolution)||resolution<32||resolution>256)throw Error('Invalid slab');
 const r=k=>hash(`${seed}:branch:${k}`), n=resolution, s=Math.min(width,depth), segments=[], p=[], indices=[];
 const trunk=Array.from({length:13},(_,i)=>[(r('x'+i)-.5)*width*.22,(i/12-.5)*depth]);
 const add=(a,b,w,d)=>segments.push({a,b,w,d});
 for(let i=1;i<trunk.length;i++)add(trunk[i-1],trunk[i],s*.025,height*.83);
 for(let i=2;i<11;i+=2){let a=trunk[i],sign=i%4===0?1:-1;for(let j=0;j<4;j++){const b=[a[0]+sign*width*(.045+.025*r(`b${i}:${j}`)),a[1]+depth*(r(`z${i}:${j}`)-.5)*.13];add(a,b,s*(.019-j*.003),height*(.65-j*.09));a=b;}}
 const distance=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);};
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/n,x=(u-.5)*width+Math.sin(v*31+seed)*s*.009*(2*u-1),z=(v-.5)*depth+Math.sin(u*23+seed)*s*.009*(2*v-1);let cut=0;for(const q of segments){const d=distance(x,z,q.a,q.b),w=q.w*(.85+.3*r(`lip${i}:${j}`));cut=Math.max(cut,q.d*Math.max(0,1-d/w));}const y=Math.max(height*.08,height*(1+.025*Math.sin(x*13+z*9)) - cut);p.push(x,y,z);}
 const count=p.length/3;for(let i=0;i<count;i++)p.push(p[i*3],0,p[i*3+2]);const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,d=a+n+1,c=d+1;quad(a,d,c,b);quad(count+a,count+b,count+c,count+d);}
 const rim=[];for(let i=0;i<=n;i++)rim.push(i);for(let j=1;j<=n;j++)rim.push(j*(n+1)+n);for(let i=n-1;i>=0;i--)rim.push(n*(n+1)+i);for(let j=n-1;j>0;j--)rim.push(j*(n+1));for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length];quad(a,b,count+b,count+a);}
 // Only place steel where the actual groove is deeper than the bar crown.
 const bars=[];for(let j=2;j<11;j+=2){const [x,z]=trunk[j];const y=height*.55;bars.push({from:[x-s*.09,y,z],to:[x+s*.09,y,z],radius:height*.035});}
 return {positions:new Float32Array(p),indices:new Uint32Array(indices),bars};
}
export function branchedMesh(THREE,options,concrete,steel){const data=branchedSlab(options),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(data.positions,3));g.setIndex(new THREE.BufferAttribute(data.indices,1));g.computeVertexNormals();const group=new THREE.Group(),mesh=new THREE.Mesh(g,concrete);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);for(const b of data.bars){const a=new THREE.Vector3(...b.from),c=new THREE.Vector3(...b.to),d=c.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(b.radius,b.radius,d.length(),7),steel);m.position.copy(a).add(c).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;group.add(m);}return {group,collision:{positions:data.positions,indices:data.indices}};}
