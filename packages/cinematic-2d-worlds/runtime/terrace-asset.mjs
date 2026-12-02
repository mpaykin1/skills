/* Optional candidate Three.js adapter. Uses the existing pinned three dependency. No extra engine. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Attach only at valid authored deck anchors. anchors: [[x,y,z], ...] in metres, Y-up.
// No collider creation: caller must attach authored solid geometry to the shared physics owner.
export async function installTerraceAsset(scene,{glbBase64,atlasURL,foliage,anchors}) {
  if (!Array.isArray(anchors)||!anchors.length||anchors.some(a=>a.length!==3||a.some(v=>!Number.isFinite(v)))) throw Error('Valid terrace anchors required');
  const binary=atob(glbBase64), bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');
  gltf.scene.updateMatrixWorld(true);
  const geometries=[];
  gltf.scene.traverse(node=>{
    if(!node.isMesh)return;
    const input=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();
    input.applyMatrix4(node.matrixWorld); if(!input.attributes.normal)input.computeVertexNormals();
    const g=new THREE.BufferGeometry();g.setAttribute('position',input.attributes.position.clone());g.setAttribute('normal',input.attributes.normal.clone());
    const n=input.attributes.position.count,c=new Float32Array(n*3),src=input.attributes.color,mat=node.material;
    const base=mat?.color??new THREE.Color(1,1,1);
    for(let i=0;i<n;i++){c[i*3]=(src?src.getX(i):1)*base.r;c[i*3+1]=(src?src.getY(i):1)*base.g;c[i*3+2]=(src?src.getZ(i):1)*base.b;}
    g.setAttribute('color',new THREE.BufferAttribute(c,3));geometries.push(g);input.dispose();
  });
  const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());
  if(!merged)throw Error('Terrace geometry merge failed');
  const root=new THREE.Group();root.name='terrace_architecture_candidate';
  const railMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.32});
  const rail=new THREE.InstancedMesh(merged,railMaterial,anchors.length);
  const dummy=new THREE.Object3D();anchors.forEach((a,i)=>{dummy.position.set(...a);dummy.updateMatrix();rail.setMatrixAt(i,dummy.matrix)});rail.instanceMatrix.needsUpdate=true;rail.computeBoundingSphere();root.add(rail);
  const atlas=await new THREE.TextureLoader().loadAsync(atlasURL);atlas.colorSpace=THREE.SRGBColorSpace;atlas.magFilter=THREE.NearestFilter;atlas.minFilter=THREE.NearestFilter;atlas.generateMipmaps=false;
  const F=foliage,rows=Math.ceil(F.layers/F.columns),plantWidth=F.width*F.pitch,plantDepth=F.depth*F.pitch;
  const plane=new THREE.PlaneGeometry(plantWidth,plantDepth).rotateX(-Math.PI/2);
  const count=anchors.length*2*F.layers,uv=new Float32Array(count*4),wind=new Float32Array(count*2),time={value:0};
  plane.setAttribute('sliceRect',new THREE.InstancedBufferAttribute(uv,4));plane.setAttribute('sliceWind',new THREE.InstancedBufferAttribute(wind,2));
  const material=new THREE.MeshStandardMaterial({map:atlas,alphaTest:.5,transparent:false,depthWrite:true,side:THREE.DoubleSide,roughness:1});
  material.onBeforeCompile=shader=>{
    shader.uniforms.terraceTime=time;
    shader.vertexShader='attribute vec4 sliceRect; attribute vec2 sliceWind; uniform float terraceTime;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=vMapUv*sliceRect.zw+sliceRect.xy;\n#endif');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(terraceTime*0.92+sliceWind.y+sliceWind.x*2.6)*0.064*sliceWind.x*sliceWind.x;');
  };material.customProgramCacheKey=()=> 'meta-terrace-slice-v1';
  const leaves=new THREE.InstancedMesh(plane,material,count);let i=0;
  anchors.forEach((a,k)=>{for(const x of [-.94,.94])for(let n=0;n<F.layers;n++){
    const h=n*F.pitch;dummy.position.set(a[0]+x,a[1]+.245+h,a[2]+.46);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
    uv.set([(n%F.columns)/F.columns,1-(Math.floor(n/F.columns)+1)/rows,1/F.columns,1/rows],i*4);wind.set([h,k*1.7+x],i*2);i++;
  }});leaves.instanceMatrix.needsUpdate=true;leaves.computeBoundingSphere();leaves.boundingSphere.radius+=.12;root.add(leaves);scene.add(root);
  return {root,rail,leaves,update(t){time.value=t},dispose(){root.removeFromParent();merged.dispose();plane.dispose();railMaterial.dispose();material.dispose();atlas.dispose()}};
}
