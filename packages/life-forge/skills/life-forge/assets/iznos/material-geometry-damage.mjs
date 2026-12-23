// Local-space, reversible surface deformation; host must rebuild collider after commit.
export function materialGeometryDamage(THREE, mesh, kind, seed=1){
 if(!['stone','concrete','wood','steel'].includes(kind)) throw Error('Unknown material');
 const original=mesh.geometry, g=original.clone(); g.computeBoundingBox(); g.computeVertexNormals();
 const p=g.attributes.position,n=g.attributes.normal, base=Float32Array.from(p.array), normals=Float32Array.from(n.array);
 const size=g.boundingBox.getSize(new THREE.Vector3()), scale=Math.min(size.x,size.y,size.z); if(!(scale>0))throw Error('Closed volumetric mesh required');
 const hash=x=>{const a=Math.sin(x*127.1+seed*71.7)*43758.5453;return a-Math.floor(a);};
 const centers=Array.from({length:9},(_,i)=>{const j=Math.floor(hash(i+1)*p.count);return [base[j*3],base[j*3+1],base[j*3+2],.12+hash(i+20)*.3];});
 mesh.geometry=g;
 return {update(damage){const d=Math.max(0,Math.min(1,Number.isFinite(damage)?damage:0));
 for(let i=0;i<p.count;i++){const j=i*3,x=base[j],y=base[j+1],z=base[j+2];let depth=0;
 for(const [a,b,c,r] of centers){let dx=(x-a)/scale,dy=(y-b)/scale,dz=(z-c)/scale;if(kind==='wood')dy*=.12;
 const dist=Math.hypot(dx,dy,dz);const q=Math.max(0,1-dist/r);const jag=kind==='steel'?1:.78+.22*Math.sin(x/scale*83+z/scale*47+seed);depth=Math.max(depth,q*q*jag);}
 const amount=depth*d*scale*(kind==='steel'?.16:kind==='wood'?.10:.20);p.setXYZ(i,x-normals[j]*amount,y-normals[j+1]*amount,z-normals[j+2]*amount);}
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;},
 dispose(){if(mesh.geometry===g)mesh.geometry=original;g.dispose();}};
}
