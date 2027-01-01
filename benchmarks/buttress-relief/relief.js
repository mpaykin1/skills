/* Source-supported carved buttress relief, original geometry, stock owner PBR. */
(function(g){'use strict';
function layer(T,e,base){
 if(T.REVISION!=='160'||!['vault','gallery'].includes(e.type)||e.rise!==0)throw Error('horizontal masonry relief required');
 const walls=base.boxes.filter(q=>q.role==='wall'&&q.mesh.visible&&!q.dynamic&&Math.abs(q.mesh.position.y-q.h/2)<1e-7&&Math.abs(q.mesh.rotation.x)+Math.abs(q.mesh.rotation.y)+Math.abs(q.mesh.rotation.z)<1e-7);
 const p=[],uv=[],ix=[],parts=[],mat=walls[0]?.mesh.material;
 if(!mat||!mat.isMeshStandardMaterial||walls.some(w=>w.mesh.material!==mat))throw Error('missing uniform source material');
 let seed=2166136261;for(const ch of e.id+'/relief')seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Closed tapering carved stone fins with chipped octagonal profile.
 function carved(face,side,y,z,h,w,depth,wall,kind){
  const start=p.length/3,first=ix.length;const N=8;
  const poly=[[-.39,-.5],[.38,-.5],[.5,-.39],[.5,.38],[.36,.5],[-.37,.5],[-.5,.36],[-.5,-.37]];
  for(let l=0;l<3;l++)for(let k=0;k<N;k++){
   const [u,v]=poly[k],scale=[1,.91,.70][l],sh=.92+.08*rnd(),d=[-.006,depth*.38,depth][l];
   const Y=y+v*h*scale*sh,Z=z+u*w*scale*sh;const X=face-side*d;
   p.push(X,Y,Z);uv.push(Z/1.42,Y/1.42);
  }
  for(let l=0;l<2;l++)for(let k=0;k<N;k++){const a=start+l*N+k,b=start+l*N+(k+1)%N;ix.push(a,b,a+N,b,b+N,a+N)}
  for(let k=1;k<N-1;k++)ix.push(start,start+k+1,start+k,start+16,start+16+k,start+16+k+1);
  let volume=0;for(let k=first;k<ix.length;k+=3){const a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3;volume+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]);}
  if(Math.abs(volume)<1e-9)throw Error('degenerate relief');if(volume<0)for(let i=first;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  parts.push({wall,kind,start,count:24,indexStart:first,triangles:(ix.length-first)/3,face,side,depth});
 }
 for(let i=0;i<walls.length;i++){
  const a=walls[i],q=a.mesh.position,side=Math.sign(q.x);if(!side||q.z<e.landing+.35||q.z>e.length-e.landing-.35)continue;
  const face=q.x-side*a.w/2,clear=Math.abs(face)-(e.width/2-.28),depth=Math.min(.025,clear-.008);
  if(depth<.012||a.d<.30||a.h<2.25)continue;
  const w=a.d*.18,h=.57+.08*rnd(),y=1.64+(rnd()-.5)*.035;
  for(let j=-1;j<=1;j++)carved(face,side,y+(rnd()-.5)*.024,q.z+j*a.d*.246,h*(.91+.09*rnd()),w*(.91+.09*rnd()),depth*(.79+.21*rnd()),i,'flute');
  for(const s of [-1,1])carved(face,side,y+s*(h*.5+.062),q.z,.074,a.d*.80,depth*.80,i,'collar');
 }
 if(!parts.length)throw Error('no supported source buttress relief');
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere();
 const material=mat.clone();material.name='Carved buttress: source wall PBR';const mesh=new T.Mesh(geo,material);mesh.name='Source-contact carved buttress relief';mesh.receiveShadow=true;base.group.add(mesh);
 return {kind:'connectorRelief',mesh,parts,walls,stats:{parts:parts.length,triangles:ix.length/3,vertices:p.length/3,draws:1,playerEnvelope:e.width/2-.28},dispose(){mesh.removeFromParent();geo.dispose();material.dispose()}};
}
g.META_CONNECTOR_RELIEF_R1={layer};
})(globalThis);
