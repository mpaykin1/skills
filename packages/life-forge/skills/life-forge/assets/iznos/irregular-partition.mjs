import {hash} from './irregularity.mjs';
// Assign each original grid cell to a warped Voronoi region. Shared grid edges remain exact.
export function irregularPartition(data,{count=8,seed=1}={}){
 const p=data.positions,n=Math.sqrt(p.length/6)-1;if(!Number.isInteger(n)||n<2||!Number.isInteger(count)||count<2||count>n*n)throw Error('Invalid partition');
 const stride=n+1,N=stride*stride,r=k=>hash(`${seed}:${k}`),sites=Array.from({length:count},(_,i)=>[r(i+'x')*n,r(i+'z')*n]),labels=new Int32Array(n*n),pieces=[],links=new Map();
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){let best=Infinity,id=0;const u=x+.5+Math.sin(z*.37+seed)*1.6,v=z+.5+Math.sin(x*.41+seed)*1.6;for(let i=0;i<count;i++){const d=(u-sites[i][0])**2+(v-sites[i][1])**2;if(d<best){best=d;id=i;}}labels[z*n+x]=id;}
 // Split disconnected islands into distinct rigid fragments.
 const seen=new Uint8Array(n*n),owner=new Int32Array(n*n);owner.fill(-1);const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let k=0;k<labels.length;k++){if(seen[k])continue;const id=pieces.length,cells=[k];seen[k]=1;for(let t=0;t<cells.length;t++){const c=cells[t],x=c%n,z=Math.floor(c/n);owner[c]=id;for(const [dx,dz] of dirs){const X=x+dx,Z=z+dz,j=Z*n+X;if(X>=0&&X<n&&Z>=0&&Z<n&&!seen[j]&&labels[j]===labels[k]){seen[j]=1;cells.push(j);}}}pieces.push({id,cells});}
 for(const piece of pieces){const verts=[],indices=[],map=new Map();const vertex=a=>{if(!map.has(a)){map.set(a,verts.length/3);verts.push(...p.subarray(a*3,a*3+3));}return map.get(a);};const quad=(a,b,c,d)=>indices.push(...[a,b,c,a,c,d].map(vertex));for(const k of piece.cells){const x=k%n,z=Math.floor(k/n),a=z*stride+x,b=a+1,d=a+stride,c=d+1;quad(a,d,c,b);quad(N+a,N+b,N+c,N+d);const edges=[[a,b],[b,c],[c,d],[d,a]];for(let e=0;e<4;e++){const [dx,dz]=dirs[e],X=x+dx,Z=z+dz,j=X>=0&&X<n&&Z>=0&&Z<n?owner[Z*n+X]:-1;if(j===piece.id)continue;const [A,B]=edges[e];quad(A,B,N+B,N+A);if(j>piece.id){const key=`${piece.id}:${j}`,l=links.get(key)||{a:piece.id,b:j,edges:[]};l.edges.push([A,B]);links.set(key,l);}}}piece.positions=new Float32Array(verts);piece.indices=new Uint32Array(indices);delete piece.cells;}
 return {pieces,links:[...links.values()],bars:data.bars??[]};
}
export function bentBar(THREE,bar,{offset=[0,.05,0],segments=16}={}){const a=new THREE.Vector3(...bar.from),b=new THREE.Vector3(...bar.to),o=new THREE.Vector3(...offset),points=Array.from({length:segments+1},(_,i)=>{const t=i/segments;return a.clone().lerp(b,t).addScaledVector(o,Math.sin(Math.PI*t));});return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,bar.radius,7,false);}
// Anchors are local to the respective bodies; caller supplies physically meaningful anchors.
export function connectFragments(RAPIER,world,a,b,anchorA,anchorB){return world.createImpulseJoint(RAPIER.JointData.spherical(anchorA,anchorB),a,b,true);}
