/* Original additive source-box seam moss. No third-party material, asset or route mutation. */
(function(g){
'use strict';
function layer(THREE,e,base){
 if(!['gallery','vault'].includes(e.type)||e.rise!==0)throw Error('wet horizontal masonry only');
 const walls=base.boxes.filter(q=>q.role==='wall'&&q.mesh.visible&&!q.dynamic&&Math.abs(q.mesh.position.y-q.h/2)<1e-7&&Math.abs(q.mesh.rotation.x)+Math.abs(q.mesh.rotation.y)+Math.abs(q.mesh.rotation.z)<1e-7);
 const decks=base.boxes.filter(q=>q.role==='deck'&&Math.abs(q.mesh.position.y+q.h/2)<1e-7);
 const p=[],c=[],ix=[],clumps=[],rng=(s)=>{let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}};
 function cushion(x,y,z,side,ry,rz,depth,rand,tag){
  const start=p.length/3,first=ix.length,N=8;const green=.18+rand()*.24, baseCol=[.037+.023*green,.068+.085*green,.016+.019*green];
  // x outward from the actual source wall is bounded by the player capsule clearance.
  for(let r=0;r<3;r++){
   const rad=[.80,1,.65][r], protr=[-.005,depth*.3,depth*.82][r];
   for(let k=0;k<N;k++){let a=k*2*Math.PI/N+(rand()-.5)*.16,b=rad*(.78+.28*rand()),qq=[x-side*protr,y+Math.sin(a)*ry*b,z+Math.cos(a)*rz*b];p.push(...qq);let light=.72+rand()*.48+(r===2?.16:0);c.push(baseCol[0]*light,baseCol[1]*light,baseCol[2]*light)}
  }
  const tip=p.length/3;p.push(x-side*depth,y+(rand()-.5)*ry*.2,z+(rand()-.5)*rz*.2);c.push(baseCol[0]*1.45,baseCol[1]*1.5,baseCol[2]*1.25)
  const bot=p.length/3;p.push(x+side*.005,y,z);c.push(...baseCol);
  for(let r=0;r<2;r++)for(let k=0;k<N;k++){let a=start+r*N+k,b=start+r*N+(k+1)%N;ix.push(a,b,a+N,b,b+N,a+N)}
  for(let k=0;k<N;k++)ix.push(tip,start+16+k,start+16+(k+1)%N,bot,start+(k+1)%N,start+k)
  let vol=0;for(let k=first;k<ix.length;k+=3){const a=ix[k]*3,b=ix[k+1]*3,d=ix[k+2]*3;vol+=p[a]*(p[b+1]*p[d+2]-p[b+2]*p[d+1])+p[a+1]*(p[b+2]*p[d]-p[b]*p[d+2])+p[a+2]*(p[b]*p[d+1]-p[b+1]*p[d])}
  if(Math.abs(vol)<1e-10)throw Error('degenerate moss clump');if(vol<0)for(let k=first;k<ix.length;k+=3){const q=ix[k+1];ix[k+1]=ix[k+2];ix[k+2]=q}
  clumps.push({tag,start,count:26,indexStart:first,triangles:(ix.length-first)/3,source:[x,y,z],side,ry,rz,depth})
 }
 let supported=0;
 for(let wi=0;wi<walls.length;wi++){
  const w=walls[wi],q=w.mesh.position,side=Math.sign(q.x);if(!side)continue;
  const x=q.x-side*w.w/2,clearance=Math.abs(x)-(e.width/2-.28);
  if(clearance<=.012)continue;
  const deck=decks.find(d=>Math.abs(x)<=d.w/2+1e-7&&Math.abs(q.z-d.mesh.position.z)<=d.d/2+1e-6);if(!deck)continue;
  supported++;const rand=rng(e.id+'/source-wall/'+wi),count=8+Math.floor(rand()*5),maxDepth=Math.min(.030,clearance-.008);
  for(let k=0;k<count;k++){
   const z=q.z+(rand()-.5)*w.d*.78, bottom=k<4,ry=bottom?.042+rand()*.044:.032+rand()*.083,rz=.032+rand()*.052;
   const y=bottom?ry*.76:(.10+rand()*.49)*(k%4===0?1.35:1),dep=maxDepth*(.37+.63*rand());
   cushion(x,y,z,side,ry,Math.min(rz,w.d*.11+Math.max(0,w.d/2-Math.abs(z-q.z))*.60),dep,rand,{wall:wi,deck:base.boxes.indexOf(deck),bottom});
  }
 }
 if(!supported||!clumps.length)throw Error('no actual wall-floor seam support');
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setAttribute('mossPosition',geo.getAttribute('position'));geo.userData.metaSourceVertexMoss=true;geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97,metalness:0});
 mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>',' #include <common>\nattribute vec3 mossPosition;\nvarying vec3 vSeamMoss;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSeamMoss=mossPosition;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSeamMoss;').replace('#include <color_fragment>','#include <color_fragment>\nfloat grain=fract(sin(dot(floor(vSeamMoss*730.),vec3(27.91,73.1,51.31)))*42313.87);float lod=1.-smoothstep(.7,2.,length(fwidth(vSeamMoss))*730.);diffuseColor.rgb*=mix(1.,.69+.62*grain,lod);');};
 mat.customProgramCacheKey=()=> 'corner-source-moss-r1';
 const mesh=new THREE.Mesh(geo,mat);mesh.name='Source supported wall-floor moss';mesh.receiveShadow=true;mesh.castShadow=false;base.group.add(mesh);
 return {kind:'connectorMoss',mesh,stats:{supportedWalls:supported,clumps:clumps.length,triangles:ix.length/3,vertices:p.length/3,draws:1,playerEnvelope:e.width/2-.28},clumps,dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
g.META_CONNECTOR_MOSS_R1={layer};
})(globalThis);

