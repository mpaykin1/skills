// Original bounded city facade source: individual closed radial voussoirs, irregular dressed masonry,
// projecting relief belts and pilaster stone caps, supported by actual existing wall/arch triangles.
// No copied imagery, no global light or source random sequence, no original opening geometry removed.
export function installCityFacadeRelief(T,root,art,materials,{enabled=true,seed=17027}={}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Z=V(0,0,1),ray=new T.Raycaster(),records=[],created=[],materialsByRole=new Map();
 let triChecks=0,hash=2166136261;const hbytes=(a,h)=>{if(!a)return h;for(const v of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^v,16777619);return h>>>0};
 const cityRoots=root.children.filter(o=>/^(terraced city house|hilltop civic dome|hillside terrace|distant waterfront masonry colonnade|cypress silhouette)/.test(o.name));
 const digest=()=>{let h=2166136261,meshes=0,vertices=0,triangles=0;root.updateMatrixWorld(true);for(const q of cityRoots)q.traverse(o=>{if(!o.isMesh||o.userData.r17FacadeDetail)return;const g=o.geometry;meshes++;vertices+=g.attributes.position.count;triangles+=(g.index?.count??g.attributes.position.count)/3;for(const k of Object.keys(g.attributes).sort())h=hbytes(g.attributes[k].array,h);h=hbytes(g.index?.array,h);h=hbytes(new Float64Array(o.matrixWorld.elements),h);});return{hash:h>>>0,meshes,vertices,triangles};};
 const before=digest(),rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 function material(role,tone,source){
  // Continue the actual support's material palette and existing small source emission; do not
  // create dark detached appliques or brighten the whole city. Exposed mineral surface shares
  // the already-existing stone PBR map allocation, with subtle tonal family variation.
  let k=source.uuid+'/'+tone;if(materialsByRole.has(k))return materialsByRole.get(k);
  const m=source.clone();m.name='R17 source-linked dressed mineral '+source.name+' '+tone;
  const t=[.96,1.045,1.085][tone%3];m.color.multiplyScalar(t);m.map=art.stone.map;m.normalMap=art.stone.normalMap;
  m.vertexColors=true;m.roughness=.94;m.metalness=0;m.normalScale?.set(.68,.68);
  // source emissive/color intensity is inherited byte-for-byte; no new scene light.
  materialsByRole.set(k,m);return m}
 function triangles(o,fn){const g=o.geometry,p=g.attributes.position,ix=g.index?.array,n=ix?.length??p.count;for(let i=0;i<n;i+=3){let a=V().fromBufferAttribute(p,ix?ix[i]:i).applyMatrix4(o.matrixWorld),b=V().fromBufferAttribute(p,ix?ix[i+1]:i+1).applyMatrix4(o.matrixWorld),c=V().fromBufferAttribute(p,ix?ix[i+2]:i+2).applyMatrix4(o.matrixWorld);fn(a,b,c);}}
 function contact(a,b){let A=[],B=[];triangles(a,(...p)=>A.push({p,b:new T.Box3().setFromPoints(p)}));triangles(b,(...p)=>B.push({p,b:new T.Box3().setFromPoints(p)}));let n=0;const r=new T.Ray(),hit=V(),d=V();function edge(p,q,t){d.subVectors(q,p);let l=d.length();if(l<1e-9)return false;r.set(p,d.multiplyScalar(1/l));let h=r.intersectTriangle(...t,false,hit);return !!h&&h.distanceTo(p)<=l+1e-7}
  for(const u of A)for(const v of B){if(!u.b.intersectsBox(v.b))continue;triChecks++;if([0,1,2].some(i=>edge(u.p[i],u.p[(i+1)%3],v.p)||edge(v.p[i],v.p[(i+1)%3],u.p)))n++;}return n;}
 function closedGeometry(poly,back,front,s,role){
  // Normalize every polygon to CCW before side/cap construction. Earcut winding is checked
  // per triangle; directed-edge topology (not only unsigned manifold) is gated below.
  let area=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0];}if(area<0)poly=poly.slice().reverse();
  const r=rng(s),c=poly.reduce((a,q)=>[a[0]+q[0],a[1]+q[1]],[0,0]).map(v=>v/poly.length);let N=poly.length,ps=[],uv=[],co=[],ix=[],rings=3;
  let width=Math.max(...poly.map(q=>q[0]))-Math.min(...poly.map(q=>q[0])),height=Math.max(...poly.map(q=>q[1]))-Math.min(...poly.map(q=>q[1])),texU=r()*5,texV=r()*5,shade=.91+r()*.11;const frontBevel=role==='spandrel'?.985+r()*.005:.87+r()*.06;
  for(let k=0;k<rings;k++)for(let j=0;j<N;j++){let q=poly[j],bevel=k===2?frontBevel:k===1?1:(role==='spandrel'?.995:.98),x=c[0]+(q[0]-c[0])*bevel,y=c[1]+(q[1]-c[1])*bevel,z=k===0?back:k===1?front-.016:front+.010*(r()-.5);ps.push(x,y,z);uv.push(x*.52+texU,y*.52+texV);let lum=shade*(k===0?.85:k===1?.88+.06*r():.96+.055*r());co.push(lum,lum*(.97+.06*r()),lum*(.92+.09*r()));}
  const cap=T.ShapeUtils.triangulateShape(poly.map(q=>new T.Vector2(...q)),[]);for(let [a,b,c]of cap){const A=poly[a],B=poly[b],C=poly[c],cross=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(cross<0)[b,c]=[c,b];ix.push(a,c,b,a+2*N,b+2*N,c+2*N);}
  for(let k=0;k<2;k++)for(let j=0;j<N;j++){let a=k*N+j,b=k*N+(j+1)%N;ix.push(a,b,b+N,a,b+N,a+N);}
  let vol=0;for(let i=0;i<ix.length;i+=3){let a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;vol+=ps[a]*(ps[b+1]*ps[c+2]-ps[b+2]*ps[c+1])+ps[a+1]*(ps[b+2]*ps[c]-ps[b]*ps[c+2])+ps[a+2]*(ps[b]*ps[c+1]-ps[b+1]*ps[c]);}
  if(vol<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  let capErrors=0;for(let i=0;i<ix.length;i+=3){let a=ix[i],b=ix[i+1],c=ix[i+2],A=a*3,B=b*3,C=c*3,zz=(ps[B]-ps[A])*(ps[C+1]-ps[A+1])-(ps[B+1]-ps[A+1])*(ps[C]-ps[A]);if(a>=2*N&&b>=2*N&&c>=2*N&&zz<=0)capErrors++;if(a<N&&b<N&&c<N&&zz>=0)capErrors++;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();return{g,vol:Math.abs(vol/6),width,height,capErrors};
 }
 function chippedRect(x,y,w,h,s){let r=rng(s),a=w*.5,b=h*.5,f=()=>.035+r()*.11;return [[x-a+w*f(),y-b],[x+a-w*f(),y-b+h*.012*(r()-.5)],[x+a,y-b+h*f()],[x+a-w*.015*r(),y+b-h*f()],[x+a-w*f(),y+b],[x-a+w*f(),y+b+h*.012*(r()-.5)],[x-a,y+b-h*f()],[x-a+w*.012*r(),y-b+h*f()]];}
 function topology(g){const m=new Map(),ix=g.index.array;for(let i=0;i<ix.length;i+=3)for(const [a,b]of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){let k=Math.min(a,b)+','+Math.max(a,b),v=m.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;m.set(k,v);}return{open:[...m.values()].filter(v=>v[0]!==2).length,orientation:[...m.values()].filter(v=>v[1]!==0).length};}
 const cache=new Map();function oldParts(owner){if(cache.has(owner))return cache.get(owner);let a=[];owner.updateMatrixWorld(true);owner.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material?.transparent&&!o.material?.name?.startsWith('localized old room glow'))a.push({o,b:new T.Box3().setFromObject(o,true)});});cache.set(owner,a);return a;}
 function seat(owner,support,poly,depth,s,role,tone){let parent=support.parent,front0=support.position.z+(support.geometry.boundingBox??(support.geometry.computeBoundingBox(),support.geometry.boundingBox)).max.z;let center=poly.reduce((a,q)=>[a[0]+q[0],a[1]+q[1]],[0,0]).map(v=>v/poly.length),direction=Z.clone().transformDirection(parent.matrixWorld).negate();
  let samples=[center,...poly.map(q=>[center[0]+(q[0]-center[0])*.72,center[1]+(q[1]-center[1])*.72])],supportHits=0,maxError=0;
  for(const [x,y]of samples){const p=V(x,y,front0+.45).applyMatrix4(parent.matrixWorld);ray.set(p,direction);ray.near=0;ray.far=.8;const hits=ray.intersectObject(support,false);if(hits.length){let z=hits[0].point.clone().applyMatrix4(parent.matrixWorld.clone().invert()).z;maxError=Math.max(maxError,Math.abs(z-front0));if(Math.abs(z-front0)<.004)supportHits++;}}
  if(supportHits!==samples.length){records.push({owner:owner.name,role,accepted:false,reason:'actual support face ray missed',supportHits,samples:samples.length});return null;}
  const prior=oldParts(owner);const raw=closedGeometry(poly,front0-.006,front0+depth,s,role),o=new T.Mesh(raw.g,material(role,tone,support.material));o.name='R17 original '+role+' relief';o.castShadow=false;o.receiveShadow=true;o.userData.r17FacadeDetail=true;parent.add(o);o.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(o,true),actual=contact(o,support),unexpected=[];let checked=0;
  for(const q of prior){if(q.o===support||q.o===o||!bb.intersectsBox(q.b))continue;checked++;let n=contact(o,q.o);if(n)unexpected.push({name:q.o.name,n});}
  let detached=0,detachedTested=!records.some(q=>q.role===role&&q.accepted&&q.detachedTested); // actual support negative for first accepted in each family.
  if(detachedTested){o.position.z+=depth+.22;o.updateMatrixWorld(true);detached=contact(o,support);o.position.z-=depth+.22;o.updateMatrixWorld(true);}
  const edges=topology(raw.g),accepted=actual>0&&unexpected.length===0&&edges.open===0&&edges.orientation===0&&raw.capErrors===0&&raw.vol>1e-8&&detached===0;
  const rec={owner:owner.name,support:support.name,role,accepted,supportHits,samples:samples.length,maxSupportError:maxError,matingTrianglePairs:actual,detachedTested,detached,checked,unexpected,openEdges:edges.open,windingErrors:edges.orientation,capNormalErrors:raw.capErrors,volume:raw.vol,vertices:raw.g.attributes.position.count,triangles:raw.g.index.count/3,depth,width:raw.width,height:raw.height,center};
  records.push(rec);if(!accepted){parent.remove(o);raw.g.dispose();return null;}o.userData.r17Record=records.length-1;created.push(o);prior.push({o,b:bb});return o;}
 function bound(o){o.geometry.computeBoundingBox();const q=o.geometry.boundingBox;return {min:q.min.clone().add(o.position),max:q.max.clone().add(o.position)};}
 function archRelief(owner,support,idx,count){let b=bound(support),cx=(b.min.x+b.max.x)*.5,y=b.min.y,outer=(b.max.x-b.min.x)*.5,inner=outer-(support.name.startsWith('lower actual')?.24:.235),rr=rng(seed+idx*57);const narrow=inner+.032,wide=outer-.021;
  for(let j=0;j<count;j++){let a=j*Math.PI/count+.012,b=(j+1)*Math.PI/count-.012,poly=[];for(let k=0;k<=3;k++){let t=a+(b-a)*k/3,r=narrow+.010*(rr()-.5);poly.push([cx+r*Math.cos(t),y+r*Math.sin(t)]);}for(let k=3;k>=0;k--){let t=a+(b-a)*k/3,r=wide+.008*(rr()-.5);poly.push([cx+r*Math.cos(t),y+r*Math.sin(t)]);}seat(owner,support,poly,.075+.065*rr(),seed+idx*101+j*23,'arch',(idx+j)%3);}
 }
 function spandrelSeat(owner,support,idx){
  // A real structural solid above the existing radial arch ring, within its lower-colonnade
  // envelope: no plate across aperture, no new roof silhouette. The lower perimeter shares
  // the measured original outer radial ring, not its interior opening.
  let b=bound(support),cx=(b.min.x+b.max.x)*.5,sy=b.min.y,outer=(b.max.x-b.min.x)*.5,rr=rng(seed+idx*401),lo=.18,hi=Math.PI-.18,inner=outer-.045,top=b.max.y+.085;
  const xL=cx+inner*Math.cos(hi),xR=cx+inner*Math.cos(lo),poly=[[xL,top-.022*rr()],[xR,top-.022*rr()]];
  for(let j=0;j<=18;j++){let a=lo+(hi-lo)*j/18;poly.push([cx+inner*Math.cos(a),sy+inner*Math.sin(a)]);}
  const originZ=support.position.z,sb=support.geometry.boundingBox,z0=originZ+sb.min.z+.035,z1=originZ+sb.max.z-.038,mid=(z0+z1)*.5,parent=support.parent,prior=oldParts(owner);
  let samples=0,supportHits=0,maxSupportError=0;
  for(let j=1;j<=9;j++){let a=lo+(hi-lo)*j/10,dx=Math.cos(a),dy=Math.sin(a),p=V(cx+(outer+.18)*dx,sy+(outer+.18)*dy,mid).applyMatrix4(parent.matrixWorld),d=V(-dx,-dy,0).transformDirection(parent.matrixWorld);ray.set(p,d);ray.near=0;ray.far=.55;samples++;let h=ray.intersectObject(support,false)[0];if(h){let q=h.point.clone().applyMatrix4(parent.matrixWorld.clone().invert()),r=Math.hypot(q.x-cx,q.y-sy);let e=Math.abs(r-outer);maxSupportError=Math.max(maxSupportError,e);if(e<.045)supportHits++;}}
  if(supportHits!==samples){records.push({owner:owner.name,role:'spandrel',accepted:false,reason:'actual radial support ray missed',samples,supportHits,maxSupportError});return null;}
  const raw=closedGeometry(poly,z0,z1,seed+idx*137,'spandrel'),o=new T.Mesh(raw.g,material('spandrel',idx%3,support.material));o.name='R17 original thick supported arcade spandrel above radial ring';o.castShadow=false;o.receiveShadow=true;o.userData.r17FacadeDetail=true;parent.add(o);o.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(o,true),actual=contact(o,support),unexpected=[];let checked=0;
  for(const q of prior){if(q.o===support||q.o===o||!bb.intersectsBox(q.b))continue;checked++;let n=contact(o,q.o);if(n)unexpected.push({name:q.o.name,n});}
  const detachedTested=!records.some(q=>q.role==='spandrel'&&q.accepted&&q.detachedTested);let detached=0;if(detachedTested){o.position.y+=outer+.35;o.updateMatrixWorld(true);detached=contact(o,support);o.position.y-=outer+.35;o.updateMatrixWorld(true);}
  let edges=topology(raw.g),accepted=actual>0&&unexpected.length===0&&edges.open===0&&edges.orientation===0&&raw.capErrors===0&&raw.vol>1e-8&&detached===0;
  const rec={owner:owner.name,support:support.name,role:'spandrel',accepted,supportHits,samples,maxSupportError,matingTrianglePairs:actual,detachedTested,detached,checked,unexpected,openEdges:edges.open,windingErrors:edges.orientation,capNormalErrors:raw.capErrors,volume:raw.vol,vertices:raw.g.attributes.position.count,triangles:raw.g.index.count/3,depth:z1-z0,width:raw.width,height:raw.height,center:[cx,sy],radialOpeningClearance:inner-(outer-(support.name.startsWith('lower actual')?.24:.235))};
  records.push(rec);if(!accepted){parent.remove(o);raw.g.dispose();return null;}o.userData.r17Record=records.length-1;created.push(o);prior.push({o,b:bb});return o;
 }
 function pierRelief(owner,support,idx){let b=bound(support),w=b.max.x-b.min.x,h=b.max.y-b.min.y,x=(b.min.x+b.max.x)*.5,rr=rng(seed+idx*301),n=Math.max(3,Math.floor(h/.39));for(let i=0;i<n;i++){let y=b.min.y+h*(i+.5)/n,hh=h/n-.034,ww=w*.88;seat(owner,support,chippedRect(x+.008*(rr()-.5),y,ww,hh,seed+idx*73+i),i===n-1?.15:.065+.055*rr(),seed+idx*100+i,'pier',(idx+i)%3);}}
 function facadeRelief(owner,facade,id,tier){
  const rr=rng(seed+id*119),side=facade.children.filter(o=>o.name==='masonry side segment'&&o.isMesh),below=facade.children.filter(o=>o.name==='masonry below opening'&&o.isMesh),above=facade.children.filter(o=>o.name==='masonry above actual opening'&&o.isMesh),palace=id===199,style=id%3;
  // Distinct facade families. Main palace has fewer continuous stone pilasters aligned across
  // stories; other houses choose worn mineral bands, restrained pilasters, or scattered erosion.
  let k=0;for(const o of side){let serial=k++,b=bound(o),w=b.max.x-b.min.x,h=b.max.y-b.min.y,x=(b.min.x+b.max.x)*.5;
   if(w<.31||h<.85||(palace&&serial%2!==0)||(!palace&&(style===1||rr()>(style===0?.45:.25))))continue;
   const y0=b.min.y+.10,y1=b.max.y-.10,N=palace?4:Math.max(3,Math.min(4,Math.floor((y1-y0)/.46))),width=Math.min(w*.76,palace?.36:.34);
   // Unequal actual individual courses in one vertical architectural strip, close mortar joints.
   let weights=Array.from({length:N},()=>.86+.28*rr()),sum=weights.reduce((a,b)=>a+b,0),yy=y0;
   for(let i=0;i<N;i++){let span=(y1-y0)*weights[i]/sum,y=yy+span*.5,hh=span-.018,ww=width*(i===N-1?1.06:i===0?1.04:.94+.08*rr());yy+=span;
    seat(owner,o,chippedRect(x+(rr()-.5)*.012,y,ww,hh,seed+id*1000+serial*13+i),.052+.025*rr()+(i===N-1?.025:0),seed+id*1000+serial*31+i,'pilaster',(id+Math.floor(i/2))%3);}
  }
  k=0;for(const o of below){let b=bound(o),w=b.max.x-b.min.x,h=b.max.y-b.min.y,x=(b.min.x+b.max.x)*.5;
   if(w<.43||h<.32||(!palace&&rr()>(style===1?.72:.29)))continue;
   let y=b.min.y+h*.38,ww=w*(.78+.09*rr()),hh=Math.min(h*.29,.19);if(y+hh*.53>b.max.y-.085)continue;
   seat(owner,o,chippedRect(x+(rr()-.5)*.025,y,ww,hh,seed+id*300+k*19),.033+.025*rr(),seed+id*301+k*17,'course',(id+k)%3);k++;
  }
  k=0;for(const o of above){let b=bound(o),w=b.max.x-b.min.x,h=b.max.y-b.min.y,x=(b.min.x+b.max.x)*.5;if(h<.29||w<.43||(!palace&&rr()>(style===1?.82:.34)))continue;
   let y=b.min.y+Math.min(h*.69,.29),hh=Math.min(.11,h*.23),ww=w*.88;
   if(y-hh*.5>b.min.y+.09&&y+hh*.5<b.max.y-.025)seat(owner,o,chippedRect(x,y,ww,hh,seed+id*45+k*13),.068+.03*rr(),seed+id*47+k*19,'belt',(id+k)%3);k++;}
 }
 if(enabled){
  const owners=[199,34,35,36,63,64,65,66,93,94,5,6,4];for(const id of owners){let owner=root.getObjectByName('terraced city house '+id);if(!owner)continue;owner.updateMatrixWorld(true);const facade=owner.getObjectByName('actual segmented wall 0');if(facade)facadeRelief(owner,facade,id,0);
   if(id===199){let arches=owner.children.filter(o=>o.isMesh&&o.name==='lower actual open waterfront arch'),piers=owner.children.filter(o=>o.isMesh&&o.name==='waterfront arcade masonry pier');arches.forEach((o,j)=>{archRelief(owner,o,1990+j,13);spandrelSeat(owner,o,1990+j);});piers.forEach((o,j)=>pierRelief(owner,o,1990+j));}
  }
  const q=root.getObjectByName('distant waterfront masonry colonnade');if(q){q.children.filter(o=>o.isMesh&&o.name==='open waterfront lateral arch').slice().forEach((o,j)=>{archRelief(q,o,2000+j,11);spandrelSeat(q,o,2000+j);});q.children.filter(o=>o.isMesh&&o.name==='waterfront quay real pier').slice().forEach((o,j)=>pierRelief(q,o,2000+j));}
 }
 root.updateMatrixWorld(true);
 // Actual neighbouring-city owner broad/narrow contacts: no new relief crosses terrace,
 // adjacent house or colonnade. Existing same-owner checks remain independent.
 const rootBounds=new Map(cityRoots.map(q=>[q,new T.Box3().setFromObject(q,true)]));
 let crossOwner={broadOwnerPairs:0,narrowMeshPairs:0,rejected:[],acceptedUnexpected:0},bad=new Map();
 for(const o of created){let owner=o;while(owner.parent&&owner.parent!==root)owner=owner.parent;const bb=new T.Box3().setFromObject(o,true);for(const q of cityRoots){if(q===owner||!bb.intersectsBox(rootBounds.get(q)))continue;crossOwner.broadOwnerPairs++;for(const part of oldParts(q)){if(!bb.intersectsBox(part.b))continue;crossOwner.narrowMeshPairs++;let n=contact(o,part.o);if(n){let a=bad.get(o)||[];a.push({owner:owner.name,other:q.name,part:part.o.name,n});bad.set(o,a);}}}}
 for(const [o,c]of bad){const rec=records[o.userData.r17Record];rec.accepted=false;rec.reason='actual cross-owner collision rejected';rec.crossOwner=c;crossOwner.rejected.push({record:o.userData.r17Record,contacts:c});o.removeFromParent();o.geometry.dispose();const i=created.indexOf(o);if(i>=0)created.splice(i,1);}
 const after=digest();if(JSON.stringify(before)!==JSON.stringify(after))throw Error('R17 source changed old city geometry arrays/matrix');
 // Actual 23 original light-room aperture clearance: ray from inside the old opening outward,
 // intersect only added relief geometry (original window test remains separately unchanged).
 let aperture={rooms:0,rays:0,blocked:0,records:[]};for(const room of root.userData.cityWindowController?.rooms??[]){const q=room.userData.windowInteriorRecord,normal=Z.clone().transformDirection(room.matrixWorld);aperture.rooms++;let blocked=0;for(let sx of [-.30,0,.30])for(let sy of [.33,.68]){let p=V(sx*q.width,q.bottom+(q.head-q.bottom)*sy,q.frontZ-.10).applyMatrix4(room.matrixWorld);ray.set(p,normal);ray.near=0;ray.far=2;let hits=ray.intersectObjects(created,false);aperture.rays++;if(hits.length){blocked++;aperture.blocked++;}}aperture.records.push({id:q.id,blocked});}
 if(aperture.blocked)throw Error('R17 new relief blocks actual original room aperture '+aperture.blocked);
 // QA-only actual geometry negative: translate a real accepted stone onto existing room opening ray.
 // This geometry is never added to scene and source arrays are untouched.
 aperture.negative={tested:false,blocked:false};
 if(created.length&&root.userData.cityWindowController?.rooms?.length){const room=root.userData.cityWindowController.rooms[0],q=room.userData.windowInteriorRecord,normal=Z.clone().transformDirection(room.matrixWorld),p=V(0,q.bottom+(q.head-q.bottom)*.5,q.frontZ-.10).applyMatrix4(room.matrixWorld),source=created[0],geom=source.geometry.clone().applyMatrix4(source.matrixWorld);geom.computeBoundingBox();let delta=p.clone().addScaledVector(normal,.45).sub(geom.boundingBox.getCenter(V()));geom.translate(...delta.toArray());let o=new T.Mesh(geom,source.material);o.updateMatrixWorld(true);ray.set(p,normal);ray.near=0;ray.far=2;let hit=ray.intersectObject(o,false);aperture.negative={tested:true,blocked:hit.length>0,actualTriangleHits:hit.length};geom.dispose();if(!hit.length)throw Error('R17 aperture negative not detected');}

 const accepted=records.filter(q=>q.accepted),counts={};for(let q of accepted)counts[q.role]=(counts[q.role]||0)+1;
 return {created,probe(){return{enabled,before,after,sourceGeometryExact:true,accepted:accepted.length,rejected:records.length-accepted.length,counts,owners:[...new Set(accepted.map(q=>q.owner))],materials:materialsByRole.size,sourceTextureAllocations:0,triChecks,addedVertices:accepted.reduce((s,q)=>s+q.vertices,0),addedTriangles:accepted.reduce((s,q)=>s+q.triangles,0),records,aperture,crossOwner,scope:'actual original facade/arch support rays and bidirectional surface triangle contacts, local no unintended geometry intersections; 23 aperture ray clearance; no full world dynamic containment claim'}}};
}
