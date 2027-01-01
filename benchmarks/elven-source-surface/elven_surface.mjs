// Source-preserving, eye-guarded sculpt of the actual original Wood head.
// The source mesh topology/UV remains exact; local signed displacement shapes a readable elven mask.
export function violetElvenFace(head){
 const old=head.geometry,g=old.clone(),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 const eye=[],protectedKeys=new Set(),key=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1e6)).join('/');
 for(let i=0;i<p.count;i++){
  const u=Math.floor(uv.getX(i)*4),v=Math.floor(uv.getY(i)*4);
  if((u===0&&v===3)||(u===2&&v===2)){let a=[p.getX(i),p.getY(i),p.getZ(i)];eye.push(a);protectedKeys.add(key(...a))}
 }
 const originalN=n.array.slice(),moved=new Uint8Array(p.count);
 const G=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
 const sm=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 let max=0,count=0;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(protectedKeys.has(key(x,y,z))||y<.762||y>.934||z<-.024)continue;
  let nearest=Infinity;for(const q of eye){let d=(x-q[0])**2+(y-q[1])**2+(z-q[2])**2;if(d<nearest)nearest=d}
  // Smooth guard around both actual eye surfaces, retain gap and avoid covering emissive details.
  let eyeFactor=sm(.006,.021,Math.sqrt(nearest)),front=sm(-.024,.026,z),lower=sm(.762,.787,y),upper=1-sm(.910,.934,y);
  let w=front*lower*upper*eyeFactor,a=Math.abs(x),side=x<0?-1:1;
  let dx=side*w*(.013*G(a,y,.041,.843,.021,.042)-.004*G(a,y,.032,.783,.019,.015));
  let brow=.012*G(a,y,.033,.878,.029,.019),cheek=.009*G(a,y,.041,.829,.025,.025);
  let nose=.013*G(x,y,-.005,.849,.018,.034)+.005*G(x,y,-.002,.822,.020,.018);
  let jaw=.008*G(a,y,.024,.778,.025,.019),mouth=-.004*G(x,y,-.005,.798,.029,.0065);
  let forehead=.005*G(x,y,-.004,.907,.040,.017);
  let dz=w*(brow+cheek+nose+jaw+mouth+forehead);
  if(Math.hypot(dx,dz)<.000015)continue;
  p.setXYZ(i,x+dx,y,z+dz);moved[i]=1;count++;max=Math.max(max,Math.hypot(dx,dz));
 }
 g.computeVertexNormals();for(let i=0;i<p.count;i++)if(!moved[i])n.setXYZ(i,originalN[i*3],originalN[i*3+1],originalN[i*3+2]);
 g.computeBoundingBox();g.computeBoundingSphere();head.geometry=g;
 head.userData.elvenFace={count,max,protectedVertices:eye.length};
 return head.userData.elvenFace;
}

// Separate exact source-derived eye class, guarded to head only. No borrowed eye shape or atlas.
export function violetElvenEyeSurface(THREE,head){
 const g=head.geometry,p=g.attributes.position,uv=g.attributes.uv,cls=new Uint8Array(p.count);
 for(let i=0;i<p.count;i++){let u=Math.floor(uv.getX(i)*4),v=Math.floor(uv.getY(i)*4);cls[i]=u===0&&v===3?2:u===2&&v===2?1:0;}
 g.setAttribute('aElvenEye',new THREE.BufferAttribute(cls,1,false));
 const parent=head.material,mat=parent.clone(),prior=parent.onBeforeCompile,priorKey=parent.customProgramCacheKey;
 mat.onBeforeCompile=function(sh,R){prior.call(parent,sh,R);
  if(!sh.fragmentShader.includes('diffuseColor.rgb=mineral;')||!sh.fragmentShader.includes('#include <emissivemap_fragment>'))throw Error('unsupported source eye material hook');
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aElvenEye; varying float vElvenEye;').replace('#include <begin_vertex>','#include <begin_vertex>\nvElvenEye=aElvenEye;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vElvenEye;').replace('diffuseColor.rgb=mineral;','diffuseColor.rgb=mineral;float maskSocket=step(.5,vElvenEye)*(1.-step(1.5,vElvenEye));float maskEye=step(1.5,vElvenEye); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.055,.034),maskSocket*.94);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.265,.037),maskEye);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=maskEye*vec3(.75,.31,.035);');
 };
 mat.customProgramCacheKey=function(){return priorKey.call(parent)+'|elven-eye-class-v1'};mat.needsUpdate=true;head.material=mat;
}

// Real ray-rooted plant geometry attached to the actual stone ribs. One indexed PBR batch.
// Root vertices never move locally; leaf flex is periodic with fixed bases, exact at a loop boundary.
export function violetElvenVines(THREE,body,d){
 if(!d||!Array.isArray(d.p)||d.p.length%3||!d.p.length||d.c.length!==d.p.length||d.w.length!==d.p.length/3||d.s.length!==d.w.length||d.i.length%3||d.i.some(x=>!Number.isInteger(x)||x<0||x>=d.w.length)||[...d.w,...d.s,...d.c].some(x=>!Number.isInteger(x)||x<0||x>255)||d.p.some(x=>!Number.isSafeInteger(x)))throw Error('invalid vine plan');
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(d.p,x=>x/1e5),3));
 g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(d.c),3,true));
 g.setAttribute('aVineFlex',new THREE.BufferAttribute(new Uint8Array(d.w),1,true));
 g.setAttribute('aVinePhase',new THREE.BufferAttribute(new Uint8Array(d.s),1,true));
 g.setIndex(d.i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const time={value:0},mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:0,side:2});
 mat.onBeforeCompile=function(sh,R){sh.uniforms.uVinePhase=time;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aVineFlex,aVinePhase; uniform float uVinePhase;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat vineSeed=aVinePhase*6.283185307;float vineW=aVineFlex*aVineFlex;transformed.x+=sin(uVinePhase+vineSeed)*vineW*.0017;transformed.z+=cos(uVinePhase+vineSeed*1.7)*vineW*.0012;');
 };
 mat.customProgramCacheKey=()=> 'elven-attached-vines-v1';
 const mesh=new THREE.Mesh(g,mat);mesh.name='Living root network and stone-rib foliage';mesh.receiveShadow=true;mesh.castShadow=false;mesh.frustumCulled=false;body.add(mesh);
 return{mesh,time,vertices:g.attributes.position.count,triangles:g.index.count/3};
}
