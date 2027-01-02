/* Load-bearing-form pointed gallery arches; mount on real source wall pairs with conservative clearance. */
(function(g){'use strict';
function layer(T,e,base,{sourceStone=null,legacy=false,switchable=false}={}){
 if(T.REVISION!=='160'||e.type!=='gallery'||e.rise!==0)throw Error('horizontal gallery required');
 const walls=base.boxes.filter(q=>q.role==='wall'&&q.mesh.visible&&!q.dynamic&&Math.abs(q.mesh.position.y-q.h/2)<1e-7&&Math.abs(q.mesh.rotation.x)+Math.abs(q.mesh.rotation.y)+Math.abs(q.mesh.rotation.z)<1e-7);
 const mat=walls[0]?.mesh.material;if(!mat?.isMeshStandardMaterial||walls.some(q=>q.mesh.material!==mat))throw Error('source masonry missing');
 const p=[],uv=[],idx=[],parts=[];
 function prism(poly,z,depth,tag,wallsPair){
  const start=p.length/3,first=idx.length,N=poly.length;
  for(const dz of [-depth/2,depth/2])for(const [x,y]of poly){p.push(x,y,z+dz);uv.push(x/1.42,y/1.42);}
  for(let k=1;k<N-1;k++)idx.push(start,start+k+1,start+k,start+N,start+N+k,start+N+k+1);
  for(let k=0;k<N;k++){let a=start+k,b=start+(k+1)%N;idx.push(a,b,a+N,b,b+N,a+N);}
  let volume=0;for(let i=first;i<idx.length;i+=3){let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;volume+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]);}
  if(Math.abs(volume)<1e-8)throw Error('degenerate portal');if(volume<0)for(let i=first;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
  parts.push({start,count:N*2,indexStart:first,triangles:(idx.length-first)/3,tag,support:wallsPair,z});
 }
 let stations=[];
 for(let i=0;i<walls.length;i++){
  const a=walls[i],q=a.mesh.position;if(q.x<0||q.z<e.landing+.5||q.z>e.length-e.landing-.5||a.h<3.3)continue;
  const j=walls.findIndex(b=>b.mesh.position.x<0&&Math.abs(b.mesh.position.z-q.z)<1e-6&&Math.abs(b.w-a.w)<1e-6);
  if(j<0)continue;
  const half=q.x-a.w/2, left=walls[j].mesh.position.x+walls[j].w/2;if(Math.abs(half+left)>1e-6)continue;
  const H=half+.018,z=q.z;
  if(H<1.1||H>2.2)continue;
  // The lower six course pieces retain deliberate stone-to-stone contact. All underside points above 2.12m.
  const arch=(t)=>[H*(1-t),2.24+.94*Math.sin(t*Math.PI/2)**.78];
  for(const side of [-1,1])for(let k=0;k<6;k++){
   const t0=Math.max(0,k/6-.006),t1=Math.min(1,(k+1)/6+.006),a0=arch(t0),a1=arch(t1),tm=(t0+t1)/2,am=arch(tm),thick=.15+.037*Math.sin((k+1)*2.49+z);
   const poly=[[side*a0[0],a0[1]],[side*am[0],am[1]-.008],[side*a1[0],a1[1]],[side*a1[0],a1[1]+thick],[side*am[0],am[1]+thick+.006],[side*a0[0],a0[1]+thick]];
   prism(poly,z,.21+.025*Math.sin(k*2.2+z),'arch course',[i,j]);
  }
  // Closed carved central keystone intersects both upper courses; source beam remains unchanged.
  prism([[-.10,3.10],[.10,3.10],[.13,3.26],[.086,3.34],[-.09,3.34],[-.13,3.26]],z,.25,'crown',[i,j]);
  stations.push(z);
 }
 if(!parts.length)return null;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 const originalMaterial=legacy||switchable?mat.clone():null;if(originalMaterial)originalMaterial.name='Source masonry gallery arch';
 let mapped=null,stoneMaterial=null;
 if(!legacy||switchable){if(!sourceStone?.isMeshStandardMaterial||!sourceStone.map||!sourceStone.normalMap)throw Error('actual owner stone material required');
 mapped=META_CONNECTOR_SURFACE_R1.remap(T,geo);stoneMaterial=sourceStone.clone();stoneMaterial.name='Source stone; face-projected gallery arch';}
 const mesh=new T.Mesh(legacy?geo:mapped.geo,legacy?originalMaterial:stoneMaterial);mesh.name='Open gallery stone portal';mesh.receiveShadow=true;mesh.castShadow=false;base.group.add(mesh);
 if(!legacy&&!switchable){geo.dispose();for(const name of Object.keys(geo.attributes))geo.deleteAttribute(name);geo.setIndex(null);}
 const setSurface=mode=>{if(!switchable)throw Error('surface QA not enabled');if(!['legacy','mapped'].includes(mode))throw Error('bad surface mode');mesh.geometry=mode==='legacy'?geo:mapped.geo;mesh.material=mode==='legacy'?originalMaterial:stoneMaterial};
 return {kind:'connectorPortal',mesh,parts,walls,setSurface,stats:{parts:parts.length,stations:stations.length,triangles:idx.length/3,minHeight:Math.min(...p.filter((_,i)=>i%3===1)),surface:mapped?.stats??null},dispose(){mesh.removeFromParent();if(legacy||switchable)geo.dispose();mapped?.geo.dispose();originalMaterial?.dispose();stoneMaterial?.dispose()}};
}
g.META_CONNECTOR_PORTAL_R1={layer};
})(globalThis);
