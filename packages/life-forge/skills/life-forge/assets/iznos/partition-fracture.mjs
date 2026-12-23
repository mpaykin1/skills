// Exact partition of the piecewise-linear branchedSlab heightfield into closed patches.
// Grid cuts are shared, so no volume is discarded. Steel remains in the original frame.
export function partitionSlab(data,{columns=3,rows=3}={}){
 const p=data.positions, n=Math.sqrt(p.length/6)-1;
 if(!Number.isInteger(n)||![columns,rows].every(v=>Number.isInteger(v)&&v>0&&v<=n))throw Error('Invalid heightfield partition');
 const stride=n+1, count=stride*stride, result=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
 const x0=Math.floor(i*n/columns),x1=Math.floor((i+1)*n/columns),z0=Math.floor(j*n/rows),z1=Math.floor((j+1)*n/rows),w=x1-x0+1,h=z1-z0+1,k=w*h,verts=[],ix=[];
 for(let layer=0;layer<2;layer++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const a=3*(layer*count+z*stride+x);verts.push(p[a],p[a+1],p[a+2]);}
 const quad=(a,b,c,d)=>ix.push(a,b,c,a,c,d);
 for(let z=0;z<h-1;z++)for(let x=0;x<w-1;x++){const a=z*w+x,b=a+1,d=a+w,c=d+1;quad(a,d,c,b);quad(k+a,k+b,k+c,k+d);}
 const rim=[];for(let x=0;x<w;x++)rim.push(x);for(let z=1;z<h;z++)rim.push(z*w+w-1);for(let x=w-2;x>=0;x--)rim.push((h-1)*w+x);for(let z=h-2;z>0;z--)rim.push(z*w);
 for(let t=0;t<rim.length;t++){const a=rim[t],b=rim[(t+1)%rim.length];quad(a,b,k+b,k+a);}
 result.push({id:j*columns+i,positions:new Float32Array(verts),indices:new Uint32Array(ix)});
 }return {pieces:result,bars:data.bars??[]};
}
export function partitionMeshes(THREE,data,material,{detachIds=[],...options}={}){
 const {pieces,bars}=partitionSlab(data,options),detached=new Set(detachIds),fixed=new THREE.Group(),loose=[];
 for(const piece of pieces){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(piece.positions,3));g.setIndex(new THREE.BufferAttribute(piece.indices,1));g.computeVertexNormals();g.computeBoundingBox();const mesh=new THREE.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;if(detached.has(piece.id)){const center=g.boundingBox.getCenter(new THREE.Vector3());g.translate(-center.x,-center.y,-center.z);mesh.position.copy(center);loose.push({id:piece.id,mesh,positions:g.attributes.position.array,indices:g.index.array});}else fixed.add(mesh);}
 return {fixed,loose,bars};
}
