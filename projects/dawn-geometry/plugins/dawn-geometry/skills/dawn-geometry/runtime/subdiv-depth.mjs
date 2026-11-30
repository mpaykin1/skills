// Depth-only meshes sampled from actual evaluated OpenSubdiv poses. All positions
// are in the same Y-up actor-local coordinate system as the emissive stack.
export function createSubdivDepth(THREE, manifest, bytes){
 const d=manifest.depthPoses, clip=manifest.clips?.[0];
 if(!d||!(bytes instanceof ArrayBuffer)||bytes.byteLength!==d.byteLength||d.frameCount!==clip?.frames.length||!d.meshes?.length)throw Error('invalid subdiv depth data');
 const group=new THREE.Group(), material=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,depthTest:true,side:THREE.FrontSide}), items=[];
 try{
  for(const m of d.meshes){
   const {vertexCount:n,indexCount:k,indexOffset:io,positionOffset:po}=m;
   if(![n,k,io,po].every(Number.isSafeInteger)||n<3||k<3||k%3||io<0||po<0||io%4||po%4||io+4*k>bytes.byteLength||po+12*n*d.frameCount>bytes.byteLength)throw Error('invalid pose offsets');
   const index=new Uint32Array(bytes,io,k), frames=new Float32Array(bytes,po,n*3*d.frameCount);
   if(index.some(i=>i>=n)||frames.some(v=>!Number.isFinite(v)))throw Error('invalid pose mesh');
   const geometry=new THREE.BufferGeometry();geometry.setIndex(new THREE.BufferAttribute(index,1));
   const pos=new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('position',pos);
   const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=-10;group.add(mesh);items.push({geometry,pos,frames,n});
  }
 }catch(e){for(const x of items)x.geometry.dispose();material.dispose();throw e;}
 let last=-1;
 const api={group,recipeSha256:d.recipeSha256,sample(i){if(!Number.isInteger(i)||i<0||i>=d.frameCount)throw Error('depth pose index');if(last===i)return;for(const x of items){x.pos.array.set(x.frames.subarray(i*x.n*3,(i+1)*x.n*3));x.pos.needsUpdate=true;}last=i;},dispose(){for(const x of items)x.geometry.dispose();material.dispose();group.removeFromParent();}};
 api.sample(0);return api;
}
