/* C25: actual retained overhead handrail bracket wall connection.
 * Source-only; old rail, bracket tubes, donor, seat, shell, C24, pose/maps stay exact.
 * A filled source-ring loft seals and supports each actual open outer tube end.
 */
const EPS=2e-6;
function bounds(T,o,inv){let b=new T.Box3().makeEmpty(),p=o.geometry.attributes.position,m=inv.clone().multiply(o.matrixWorld),v=new T.Vector3();for(let i=0;i<p.count;i++)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m));return b;}
function localVertices(T,o,inv){const a=o.geometry.attributes.position,m=inv.clone().multiply(o.matrixWorld);return Array.from({length:a.count},(_,i)=>new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m));}
function localTriangles(T,o,inv){let V=localVertices(T,o,inv),i=o.geometry.index?.array,n=i?.length??V.length,out=[];for(let k=0;k<n;k+=3)out.push([V[i?.[k]??k],V[i?.[k+1]??k+1],V[i?.[k+2]??k+2]]);return out;}
function cast(T,o,inv,p,d){const ray=new T.Ray(p,d),out=[];for(const t of localTriangles(T,o,inv)){const q=ray.intersectTriangle(...t,false,new T.Vector3());if(q)out.push(q);}return out;}
function loften(T,rings,m,name,parent){
 const n=rings[0].length,k=rings.length,P=rings.flatMap(r=>r.flatMap(v=>v.toArray())),I=[];
 for(let j=0;j<k-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;I.push(a,b,d,a,d,c);}
 for(let i=1;i<n-1;i++){I.push(0,i+1,i,(k-1)*n,(k-1)*n+i,(k-1)*n+i+1);}
 let vol=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;vol+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);}
 if(Math.abs(vol)<1e-12)throw Error('C25 source support volume vanishes');if(vol<0)for(let i=0;i<I.length;i+=3){let a=I[i+1];I[i+1]=I[i+2];I[i+2]=a;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 const p=g.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i); // source-metre longitudinal and circumference projection
   uv[i*2]=z/1.42;uv[i*2+1]=(y+.32*x)/1.42;}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('sourceMetres',new T.BufferAttribute(new Float32Array(p.array),3));g.computeBoundingBox();g.computeBoundingSphere();
 const o=new T.Mesh(g,m);o.name=name;o.castShadow=true;o.receiveShadow=true;o.userData.closedPanel=true;parent.add(o);return o;
}
export function installTramInteriorMountC25(T,tram,M,{enabled=true}={}){
 if(!enabled)return{enabled:false,scope:'exact original interior OFF'};
 tram.updateMatrixWorld(true);const inv=tram.matrixWorld.clone().invert(),items=[];
 tram.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.visible)return;let q=o;while(q&&q!==tram){if(!q.visible)return;q=q.parent;}items.push({o,b:bounds(T,o,inv)});});
 const brackets=items.filter(v=>v.o.name==='overhead rail support bracket'),beams=items.filter(v=>v.o.name==='upper continuous belt beam'),rails=items.filter(v=>v.o.name==='long interior overhead grab rail');
 if(brackets.length!==8||beams.length!==2||rails.length!==2)throw Error('C25 exact source bracket/belt/rail count changed; re-audit');
 const group=new T.Group();group.name='C25 source-fitted cast overhead handrail mounting feet';const parts=[],records=[];
 for(const item of brackets){
  const o=item.o,source=localVertices(T,o,inv),rad=o.geometry.parameters?.radialSegments,seg=o.geometry.parameters?.tubularSegments;
  if(rad!==7||seg!==9||source.length!==(rad+1)*(seg+1))throw Error('C25 exact original source tube topology changed');
  const s=Math.sign(item.b.getCenter(new T.Vector3()).x),r0=source.slice(0,rad),r1=source.slice(rad+1,rad+1+rad),inner=source.slice(seg*(rad+1),seg*(rad+1)+rad);
  const center=(r)=>r.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(1/r.length),c=center(r0),c1=center(r1),ci=center(inner);
  const n=r0[1].clone().sub(r0[0]).cross(r0[2].clone().sub(r0[0])).normalize();if(n.x*s<0)n.negate();
  const signed=v=>v.clone().sub(c).dot(n),oldMax=Math.max(...source.map(signed)),ringPlaneError=Math.max(...r0.map(v=>Math.abs(signed(v))));
  if(oldMax>EPS||ringPlaneError>EPS||Math.abs(c.x-s*1.22)>EPS||Math.abs(c.y-2)>EPS||n.x*s<.94)throw Error('C25 source open ring plane or support pose changed');
  const beam=beams.find(v=>s*v.b.getCenter(new T.Vector3()).x>0);
  const d=new T.Vector3(s,0,0),hits=cast(T,beam.o,inv,c,d).sort((a,b)=>s*(a.x-b.x));
  if(!hits.length)throw Error('C25 actual upper beam ray absent');const face=hits[0].x,gap=s*(face-c.x),ringGap=Math.min(...r0.map(v=>s*(face-v.x)));
  if(gap<.025||gap>.035||ringGap<.024)throw Error('C25 source gap missing/not expected');
  const rail=rails.find(v=>s*v.b.getCenter(new T.Vector3()).x>0);let near=Infinity;
  for(const p of localTriangles(T,rail.o,inv)){let q=new T.Triangle(...p).closestPointToPoint(ci,new T.Vector3());near=Math.min(near,q.distanceTo(ci));}
  if(!(near>.008&&near<.032))throw Error('C25 inner end no longer associated with original handrail');
  // Preserve exact old open rim; taper body into a subtly enlarged flattened foot.
  // Centre lowered by 3 mm near beam to stay beneath existing roof, not a random ornament.
  const rings=[r0];
  // Where an actual transverse roof bow crosses this source mount, use a
  // shorter curved downward socket neck and a lower supported foot. This is
  // derived from the real retained bow bounds, not a blind uniform clone.
  const roofBowNearby=items.some(v=>v.o.name==='structural curved roof bow'&&v.b.min.z<c.z+.025&&v.b.max.z>c.z-.025&&v.b.min.x<c.x&&v.b.max.x>c.x);
  const profile=roofBowNearby?[[.006,-.014,.78],[gap-.006,-.018,.82],[gap,-.018,.90]]:[[.010,-.001,.96],[gap-.006,-.003,1.04],[gap,-.003,1.12]];
  for(const [dx,dy,sc] of profile){
   rings.push(r0.map(v=>new T.Vector3(c.x+s*dx,c.y+dy+(v.y-c.y)*sc,c.z+(v.z-c.z)*sc)));
  }
  const verts=rings.flat(),planeMin=Math.min(...verts.map(signed)),faceMax=Math.max(...verts.map(v=>s*(v.x-face)));
  if(planeMin < -EPS||faceMax>EPS)throw Error('C25 extension penetrates source bracket or support beam');
  // Actual rays from cap and edge midpoints must end at the same original belt-beam
  // planar face. We validate the first visible source receiver, not a named assumption.
  const end=rings.at(-1),ec=center(end),probes=[ec,...end,...end.map((v,i)=>v.clone().lerp(end[(i+1)%rad],.5))],rayErrors=[];
  for(const v of probes){const p=v.clone().addScaledVector(d,-.002),all=[];
   for(const b of items){if(b===item||b.b.min.y>p.y+EPS||b.b.max.y<p.y-EPS||b.b.min.z>p.z+EPS||b.b.max.z<p.z-EPS)continue;if(s>0&&(b.b.min.x>face+EPS||b.b.max.x<p.x-EPS)||s<0&&(b.b.max.x<face-EPS||b.b.min.x>p.x+EPS))continue;
     for(const h of cast(T,b.o,inv,p,d))if(s*(h.x-p.x)>=-EPS&&s*(h.x-face)<=EPS)all.push({b,h});
   }
   all.sort((a,b)=>s*(a.h.x-b.h.x));if(!all.length||all[0].b!==beam)throw Error('C25 source mounting face occluded by unrelated geometry');rayErrors.push(Math.abs(all[0].h.x-face));
  }
  const e=Math.max(...rayErrors);if(e>EPS)throw Error('C25 support does not meet real face');
  const mesh=loften(T,rings,M.frame,'C25 original-rim fitted overhead rail beam socket',group);
  parts.push(mesh);records.push({mesh,sourceBracket:o,sourceBeam:beam.o,sourceRail:rail.o,side:s,originalOuterCenter:c.toArray(),sourceRim:r0.map(v=>v.toArray()),sourcePlaneNormal:n.toArray(),oldPlaneMax:oldMax,newPlaneMin:planeMin,sourceRimPlaneError:ringPlaneError,sourceBeamFace:face,sourceCenterGap:gap,sourceMinRimGap:ringGap,innerRailSurfaceDistance:near,roofBowNearby,loweredFoot:roofBowNearby,mountingRays:probes.length,maxMountingRayError:e});
 }
 const inside=brackets[0].o.parent;if(!brackets.every(v=>v.o.parent===inside))throw Error('C25 original interior owner mismatch');
 inside.add(group);tram.updateMatrixWorld(true);
 return{enabled:true,group,parts,records,restore(){group.removeFromParent();tram.updateMatrixWorld(true)},probe(){return{enabled:true,scope:'actual original overhead handrail outer tube socket only. Original inner rail joints, old seats/windows, C24 and source transform not changed; no new animation.',mounts:records.map(({mesh,sourceBracket,sourceBeam,sourceRail,...r})=>r),meshes:parts.length,triangles:parts.reduce((n,o)=>n+o.geometry.index.count/3,0)}}};
}
