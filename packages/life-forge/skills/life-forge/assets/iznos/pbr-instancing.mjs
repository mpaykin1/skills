import {hash} from './irregularity.mjs';
// Procedural tileable PBR maps, shared by all debris instances.
export function weatherMaterial(THREE,{seed=1,metal=false,size=128}={}){
 size=Math.max(16,Math.min(512,Math.floor(size))); const a=new Uint8Array(size*size*4),r=new Uint8Array(a.length),m=new Uint8Array(a.length),b=new Uint8Array(a.length);
 const tau=2*Math.PI, clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=x/size*tau,v=y/size*tau,g=hash(`${seed}:${x}:${y}`),n=.5+.22*Math.sin(3*u+Math.sin(2*v+seed)*2)+.18*Math.cos(5*v+Math.sin(4*u))+.1*(g-.5),t=Math.max(0,Math.min(1,(n-.35)*2.5)),i=(y*size+x)*4;
 const clean=metal?[125,130,132]:[135,129,116],aged=metal?[133,62,29]:[74,70,57];
 for(let c=0;c<3;c++){a[i+c]=clamp(clean[c]*(1-t)+aged[c]*t+(g-.5)*24);r[i+c]=clamp(255*(metal?.32+.61*t:.78+.18*t));m[i+c]=clamp(metal?255*(1-t):0);b[i+c]=clamp(100+100*n+30*g);}a[i+3]=r[i+3]=m[i+3]=b[i+3]=255;
 }
 const tex=(data,color=false)=>{const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;if(color)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 const maps=[tex(a,true),tex(r),tex(m),tex(b)];const material=new THREE.MeshStandardMaterial({map:maps[0],roughnessMap:maps[1],metalnessMap:maps[2],bumpMap:maps[3],roughness:1,metalness:metal?1:0,bumpScale:.025});return {material,dispose(){material.dispose();maps.forEach(t=>t.dispose());}};
}
// Static settled rubble: eight shared irregular meshes, bounded draw calls.
export function instancedRubble(THREE,{seed=1,count=4000,width=20,depth=20,ground=()=>0}={},material){
 count=Math.max(0,Math.min(20000,Math.floor(count)));const group=new THREE.Group(),dummy=new THREE.Object3D(),meshes=[],r=k=>hash(`${seed}:rubble:${k}`);
 for(let k=0;k<8;k++){const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),f=.75+.45*r(`${k}:${x}:${y}:${z}`);p.setXYZ(j,x*f,y*f*.6,z*f);}g.computeVertexNormals();const n=Math.floor(count/8)+(k<count%8?1:0);if(!n){g.dispose();continue;}const mesh=new THREE.InstancedMesh(g,material,n);mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<n;i++){const id=k+8*i,x=(r(id+'x')-.5)*width,z=(r(id+'z')-.5)*depth,s=.025+.16*r(id+'s')**2;dummy.position.set(x,ground(x,z)+s*.35,z);dummy.rotation.set((r(id+'a')-.5)*.4,r(id+'b')*6.28,(r(id+'c')-.5)*.4);dummy.scale.set(s,s,s*(.7+.6*r(id+'d')));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);meshes.push(mesh);}
 return {group,dispose(){for(const mesh of meshes){mesh.geometry.dispose();mesh.dispose();}group.clear();}};
}
