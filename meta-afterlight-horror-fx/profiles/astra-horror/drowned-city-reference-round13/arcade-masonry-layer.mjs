// Original source-derived metric masonry spall and physically perforated lime-shell geometry.
// All original exterior boundary points, original UV/rest payload and unselected geometry retained.
// Local inward removal only; no new lights, textures or masks.
export function installArcadeMasonryLayers(T,root,{seed=78361,enabled=true}={}){
 root.updateMatrixWorld(true);const chosen=[],audit={seed,scope:'two original near piers and two original arch bays; real inward eroded caps and through-shell openings, source metric map unchanged',records:[],skipped:{shellInvalid:0,shellSupport:0},originalGroups:[],trianglesBefore:0,trianglesAfter:0,verticesBefore:0,verticesAfter:0,hiddenOriginalVertices:0};
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),smooth=(x)=>x*x*(3-2*x);
 const groups=root.children.filter(o=>/^(arcade pier [12]|open stone arcade bay [12])$/.test(o.name));audit.originalGroups=groups.map(g=>g.name);
 const rand=s=>{let a=(s|0)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}};
 const pos=(g,i)=>V().fromBufferAttribute(g.attributes.position,i),triCount=g=>(g.index?.count??g.attributes.position.count)/3;
 const signedArea=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const pointKey=v=>[v.x,v.y,v.z].map(x=>Math.round(x*1e5)).join(',');
 function topological(g,negative=false){const p=g.attributes.position,ix=g.index?.array??Array.from({length:p.count},(_,i)=>i),edges=new Map(),verts=new Map();let deg=0,volume=0,used=new Set();const n=negative?ix.length-3:ix.length;
  const id=i=>{const k=pointKey(pos(g,i));if(!verts.has(k))verts.set(k,verts.size);return verts.get(k)};
  for(let i=0;i<n;i+=3){const pa=pos(g,ix[i]),pb=pos(g,ix[i+1]),pc=pos(g,ix[i+2]),a=id(ix[i]),b=id(ix[i+1]),c=id(ix[i+2]);used.add(a);used.add(b);used.add(c);if(a===b||b===c||c===a||pb.clone().sub(pa).cross(pc.clone().sub(pa)).length()<1e-8)deg++;
   volume+=pa.dot(pb.clone().cross(pc))/6;for(let [x,y]of[[a,b],[b,c],[c,a]]){const k=x<y?x+','+y:y+','+x;let r=edges.get(k)||[0,0];r[0]++;r[1]+=x<y?1:-1;edges.set(k,r)}}
  return {triangles:n/3,weldedVertices:used.size,boundary:[...edges.values()].filter(x=>x[0]===1).length,nonManifold:[...edges.values()].filter(x=>x[0]>2).length,winding:[...edges.values()].filter(x=>x[0]===2&&x[1]!==0).length,degenerate:deg,signedVolume:volume,euler:used.size-edges.size+n/3};
 }
 function writer(o){const g=o.geometry,attrs=g.attributes,arrays={};for(const [k,a]of Object.entries(attrs))arrays[k]=Array.from(a.array);let ix=[];const n0=attrs.position.count;
  function append(p,ids,weights,shade=1){const i=arrays.position.length/3;for(const [key,a]of Object.entries(attrs)){if(key==='position'){arrays[key].push(p.x,p.y,p.z);continue}if(key==='legacyRest'){const w=p.clone().applyMatrix4(o.matrixWorld);arrays[key].push(w.x,w.y,w.z);continue}for(let j=0;j<a.itemSize;j++){let q=0;for(let k=0;k<ids.length;k++)q+=a.array[ids[k]*a.itemSize+j]*weights[k];arrays[key].push(key==='color'?q*shade:q)}}return i}
  function finish(){const q=new T.BufferGeometry();for(const [k,a]of Object.entries(attrs))q.setAttribute(k,new T.BufferAttribute(new a.array.constructor(arrays[k]),a.itemSize,a.normalized));q.setIndex(ix);q.computeVertexNormals();const n=q.attributes.normal,old=attrs.normal;for(let i=0;i<n0;i++)n.setXYZ(i,old.getX(i),old.getY(i),old.getZ(i));q.computeBoundingBox();q.computeBoundingSphere();return q}
  return {append,ix,finish,n0};
 }
 function baryXY(g,ids,x,y){const a=pos(g,ids[0]),b=pos(g,ids[1]),c=pos(g,ids[2]),den=signedArea(a,b,c);const p=V(x,y,0),u=signedArea(p,b,c)/den,v=signedArea(a,p,c)/den,w=1-u-v;return {ids,weights:[u,v,w],z:a.z*u+b.z*v+c.z*w,min:Math.min(u,v,w)}}
 function sampleCap(g,front,x,y){const a=front?16:0,c=front?25:24;let best=null;for(let j=0;j<8;j++){const q=baryXY(g,[c,a+j,a+(j+1)%8],x,y);if(!best||q.min>best.min)best=q;}if(best.min<-.0001)throw Error('source cap projected outside actual stone');return best}
 function ringConnect(ix,a,b,invert=false){for(let j=0;j<a.length;j++){const k=(j+1)%a.length;if(invert)ix.push(a[j],b[k],a[k],a[j],b[j],b[k]);else ix.push(a[j],a[k],b[k],a[j],b[k],b[j]);}}
 // Variable angular interior mesh: exterior 8 structural points stay unsplit; each
 // original fan sector receives its own inner samples, so the original nonplanar cap can never be overrun.
 function connectOuter(ix,outer,inner,N,invert=false){const push=(a,b,c)=>invert?ix.push(a,c,b):ix.push(a,b,c);for(let j=0;j<outer.length;j++){const a=outer[j],b=outer[(j+1)%outer.length],first=j*N,last=((j+1)*N)%inner.length;push(a,b,inner[last]);for(let k=N;k>0;k--)push(a,inner[(first+k)%inner.length],inner[first+k-1]);}}
 function angular(ext,N){let a=[];for(let j=0;j<ext.length;j++)for(let k=0;k<N;k++)a.push(ext[j].clone().lerp(ext[(j+1)%ext.length],k/N));return a;}
 function sstep(a,b,x){let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
 function testRay(g,origin,direction){const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));m.updateMatrixWorld(true);const r=new T.Raycaster(origin,direction,0,5),hits=r.intersectObject(m,false);m.material.dispose();return hits.filter((h,i)=>!i||Math.abs(h.distance-hits[i-1].distance)>1e-6).map(h=>({d:h.distance,z:h.point.z,face:h.faceIndex}));}
 function record(o,owner,kind,src,dst,extra){const before=topological(src),after=topological(dst),negative=topological(dst,true),err={position:0,uv:0,legacyRest:0,normal:0};for(const k of Object.keys(err)){const a=src.attributes[k],b=dst.attributes[k];for(let i=0;i<a.array.length;i++)err[k]=Math.max(err[k],Math.abs(a.array[i]-b.array[i]));}
  let restError=0;for(let i=src.attributes.position.count;i<dst.attributes.position.count;i++){const w=pos(dst,i).applyMatrix4(o.matrixWorld),a=dst.attributes.legacyRest;restError=Math.max(restError,w.distanceTo(V().fromBufferAttribute(a,i)))}
  if(after.boundary||after.nonManifold||after.winding||after.degenerate||negative.boundary===0||after.signedVolume<=0||after.signedVolume>=before.signedVolume+1e-7||Object.values(err).some(x=>x!==0)||restError>1e-5)throw Error('masonry source gate '+JSON.stringify({kind,before,after,negative,err,restError,owner}));
  const r={owner,kind,name:o.name,world:o.getWorldPosition(V()).toArray(),before,after,negativeBoundary:negative.boundary,retainedExact:err,restError,volumeRemoved:before.signedVolume-after.signedVolume,sourceVertices:src.attributes.position.count,candidateVertices:dst.attributes.position.count,...extra};
  audit.records.push(r);audit.trianglesBefore+=before.triangles;audit.trianglesAfter+=after.triangles;audit.verticesBefore+=r.sourceVertices;audit.verticesAfter+=r.candidateVertices;chosen.push({o,src,dst,r});if(enabled)o.geometry=dst;
 }
 function stone(o,owner,s){let g=o.geometry,rr=rand(s),w=writer(o),a=g.attributes.position;
  if(a.count!==26||!g.index)return;
  for(let i=0;i<g.index.count;i+=3){const v=Array.from(g.index.array.slice(i,i+3));if(v.includes(25))continue;w.ix.push(...v)}
  const ext=Array.from({length:8},(_,j)=>pos(g,16+j)),hw=Math.max(...ext.map(p=>Math.abs(p.x))),hh=Math.max(...ext.map(p=>Math.abs(p.y))),d=Math.max(.01,Math.min(...ext.map(p=>p.z))-pos(g,24).z);
  const style=Math.floor(rr()*3),theta=rr()*Math.PI*2,centerR=.34+rr()*.31,cx=Math.cos(theta)*centerR,cy=Math.sin(theta)*centerR;
  const deep=rr()<.20,depth=Math.min(deep?.062:.037,d*(deep?.43:.34),Math.min(hw,hh)*.44),N=Math.max(hw,hh)>.26?3:2,ang=angular(ext,N),bounds=ext.map((_,j)=>16+j),rings=[];
  let rx=style===0?.55+rr()*.20:style===1?.45+rr()*.24:.45+rr()*.12,ry=style===0?.26+rr()*.13:style===1?.42+rr()*.20:.24+rr()*.16,rot=theta+(rr()-.5)*1.3,phase=rr()*9,deepest={depth:0,x:0,y:0};
  function erode(x,y,r){let u=x/hw-cx,v=y/hh-cy,c=Math.cos(rot),sn=Math.sin(rot),X=(u*c+v*sn)/rx,Y=(-u*sn+v*c)/ry,ph=Math.atan2(Y,X),boundary=1+.19*Math.sin(ph*5+phase)+.10*Math.sin(ph*9-phase*1.3),t=Math.hypot(X,Y)/boundary;
   const band=.30*(1-sstep(.77,1.08,t))+.41*(1-sstep(.44,.68,t))+.29*(1-sstep(.16,.38,t)),grain=.89+.10*Math.sin(x*97+y*137+phase)*Math.sin(x*63-y*119-phase);
   // Real depth, localized irregular laminae. Exterior strip untouched; no repeating central holes.
   return depth*band*grain*(1-sstep(.73,.88,r));}
  const make=(r)=>ang.map((p,j)=>{let x=p.x*r,y=p.y*r,q=sampleCap(g,true,x,y),dz=erode(x,y,r);if(dz>deepest.depth)deepest={depth:dz,x,y};let scale=1-.11*dz/Math.max(depth,.001)+.025*Math.sin(j*2.3+phase)*Math.min(1,dz/.005);return w.append(V(x,y,q.z-dz),q.ids,q.weights,scale);});
  // radial bands in EACH original triangle + ragged directional microfacets.
  for(let r of [.90,.73,.54,.35,.17])rings.push(make(r));
  connectOuter(w.ix,bounds,rings[0],N);let prior=rings[0];for(let k=1;k<rings.length;k++){ringConnect(w.ix,prior,rings[k]);prior=rings[k]}
  let c=sampleCap(g,true,0,0),dz=erode(0,0,0);if(dz>deepest.depth)deepest={depth:dz,x:0,y:0};let ci=w.append(V(0,0,c.z-dz),c.ids,c.weights,1-.10*dz/depth);
  for(let j=0;j<prior.length;j++)w.ix.push(ci,prior[j],prior[(j+1)%prior.length]);
  if(deepest.depth<.004)return;
  const dst=w.finish(),origin=V(deepest.x,deepest.y,Math.max(...ext.map(q=>q.z))+1),old=testRay(g,origin,V(0,0,-1)),now=testRay(dst,origin,V(0,0,-1));
  if(old.length<2||now.length<2||now[0].d-old[0].d<deepest.depth*.9||now[1].d-now[0].d<.025)throw Error('actual stone recess/back closure');
  record(o,owner,'stone-laminated-spall',g,dst,{style,plannedDepth:deepest.depth,actualRecess:now[0].d-old[0].d,remainingThickness:now[1].d-now[0].d,rayOld:old.slice(0,2),rayNew:now.slice(0,2),radialSamples:ang.length,center:[cx,cy],preservedOutline:'original perimeter/back unchanged, all vertices constrained to physical source cap sectors'});
 }
 function shell(o,owner,s){const g=o.geometry,p=o.parent;if(g.attributes.position.count!==26||!g.index||!p?.isMesh)return;const rr=rand(s),w=writer(o),ext=Array.from({length:8},(_,j)=>pos(g,16+j)),back=Array.from({length:8},(_,j)=>pos(g,j));
  if(ext.some((v,j)=>v.z-back[j].z<.004)){audit.skipped.shellInvalid++;return}
  const N=3,ang=angular(ext,N),phase=rr()*Math.PI*2,frontHole=[],backHole=[];
  // A directional tear with jagged torn mineral edge, not a constant rectangular frame.
  for(let j=0;j<ang.length;j++){const t=j/ang.length*Math.PI*2,rad=Math.max(.15,Math.min(.84,.48+.21*Math.cos(t-phase)+.095*Math.sin(t*7+phase)+.05*(rr()-.5))),x=ang[j].x*rad,y=ang[j].y*rad,u=sampleCap(g,true,x,y),v=sampleCap(g,false,x,y);if(u.z-v.z<.005){audit.skipped.shellInvalid++;return}frontHole.push(w.append(V(x,y,u.z),u.ids,u.weights,.96+rr()*.04));backHole.push(w.append(V(x,y,v.z),v.ids,v.weights,.86+rr()*.10));}
  for(let i=0;i<g.index.count;i+=3){let f=Array.from(g.index.array.slice(i,i+3));if(!f.includes(24)&&!f.includes(25))w.ix.push(...f)}
  connectOuter(w.ix,ext.map((_,j)=>16+j),frontHole,N);connectOuter(w.ix,back.map((_,j)=>j),backHole,N,true);ringConnect(w.ix,frontHole,backHole);
  const dst=w.finish(),origin=V(0,0,1),dir=V(0,0,-1),old=testRay(g,origin,dir),now=testRay(dst,origin,dir);
  const parentOrigin=origin.clone().applyMatrix4(o.matrix),parentDir=dir.clone().transformDirection(o.matrix),hit=testRay(p.geometry,parentOrigin,parentDir),contacts=[];
  for(let j=0;j<8;j++){const q=back[j].clone().applyMatrix4(o.matrix),start=q.clone().addScaledVector(parentDir,-.25),h=testRay(p.geometry,start,parentDir);if(h.length)contacts.push(h[0].d-.25)}
  if(now.length||!old.length||!hit.length||contacts.filter(v=>v<.012&&v>-.05).length<2){audit.skipped.shellSupport++;return}
  record(o,owner,'lime-through-flake',g,dst,{apertureOldHits:old.length,apertureNewHits:now.length,actualBaseHits:hit.length,baseDistance:hit[0].d,sourceSupportGaps:contacts,attachedSamples:contacts.filter(v=>v<.012&&v>-.05).length,tearEdgeSamples:ang.length,layer:'real closed annular lime film with irregular directional tear; actual source stone behind open aperture'});
 }
 // Selected cap triangles of actual thick voussoirs / molding. Each pocket stays strictly inside existing face.
 function wedge(o,owner,s){const g=o.geometry;if(g.index||g.attributes.position.count<30)return;const rr=rand(s),w=writer(o),p=g.attributes.position,faces=[];for(let i=0;i<p.count;i+=3){let a=pos(g,i),b=pos(g,i+1),c=pos(g,i+2),area=signedArea(a,b,c)/2;if(area>.011&&Math.max(a.z,b.z,c.z)-Math.min(a.z,b.z,c.z)<.00002)faces.push({i,area})}
  if(!faces.length)return;faces.sort((a,b)=>b.area-a.area);let selected=faces[Math.min(faces.length-1,Math.floor(rr()*Math.min(3,faces.length)))],ii=selected.i,ids=[ii,ii+1,ii+2],corners=ids.map(i=>pos(g,i)),z=corners[0].z;
  const center=V();
  let u=.23+rr()*.14,v=.23+rr()*.12;center.copy(corners[0]).multiplyScalar(u).addScaledVector(corners[1],v).addScaledVector(corners[2],1-u-v);
  const outline=[];for(let j=0;j<3;j++){outline.push(corners[j].clone().lerp(center,.40+rr()*.20));for(let k=1;k<4;k++)outline.push(corners[j].clone().lerp(corners[(j+1)%3],k/4).lerp(center,.34+rr()*.29));}
  const points=corners.concat(outline),shape=points.map(a=>new T.Vector2(a.x,a.y)),tris=T.ShapeUtils.triangulateShape(shape.slice(0,3),[shape.slice(3)]);
  const top=outline.map(q=>{const b=baryXY(g,ids,q.x,q.y);return w.append(q,b.ids,b.weights,.95+rr()*.04)});
  const depth=Math.min(.032,Math.sqrt(selected.area)*.15),inner=outline.map(q=>{const a=q.clone().lerp(center,.18+rr()*.14),b=baryXY(g,ids,a.x,a.y);a.z=z-depth*(.68+rr()*.30);return w.append(a,b.ids,b.weights,.89+rr()*.09)});
  const all=ids.concat(top);for(let i=0;i<p.count;i+=3)if(i!==ii)w.ix.push(i,i+1,i+2);
  for(let tri of tris){let [a,b,c]=tri;if(signedArea(points[a],points[b],points[c])<0)[b,c]=[c,b];w.ix.push(all[a],all[b],all[c]);}
  ringConnect(w.ix,top,inner);let cb=baryXY(g,ids,center.x,center.y),ci=w.append(V(center.x,center.y,z-depth),cb.ids,cb.weights,.82);for(let j=0;j<inner.length;j++)w.ix.push(ci,inner[j],inner[(j+1)%inner.length]);
  const dst=w.finish(),origin=V(center.x,center.y,z+1),old=testRay(g,origin,V(0,0,-1)),now=testRay(dst,origin,V(0,0,-1));if(old.length<2||now.length<2||now[0].d-old[0].d<depth*.7||now[1].d-now[0].d<.05)return;
  record(o,owner,'arch-cap-spall',g,dst,{actualRecess:now[0].d-old[0].d,plannedDepth:depth,remainingThickness:now[1].d-now[0].d,sourceTriangle:ii/3,sourceTriangleArea:selected.area,rayOld:old.slice(0,2),rayNew:now.slice(0,2),preservedOutline:'only enclosed front triangle interior; original structural arch profile and aperture exact'});
 }
 let ordinal=0;for(let group of groups){const objects=[];group.traverse(o=>{if(o.isMesh)objects.push(o)});for(let o of objects){ordinal++;const s=seed+ordinal*7919,rr=rand(s);if(o.material?.userData?.std08?.role==='lime-shell'&&o.name.includes('lime plaster shell')&&rr()<.60)shell(o,group.name,s);else if(o.name==='closed chipped dressed stone'&&o.geometry?.attributes.position.count===26&&!o.children.some(q=>q.name.includes('lime plaster shell'))){const n=V(0,0,1).transformDirection(o.matrixWorld),w=o.getWorldPosition(V());if((n.x>.2||n.z>.2)&&w.y>.60&&rr()<.47)stone(o,group.name,s)}else if(/^(closed tapered structural voussoir|inner molded stone arch lip|broken outer archivolt molding)$/.test(o.name)&&rr()<.55)wedge(o,group.name,s)}}
 audit.counts={};for(let q of audit.records)audit.counts[q.kind]=(audit.counts[q.kind]||0)+1;
 audit.allClosed=audit.records.every(q=>!q.after.boundary&&!q.after.nonManifold&&!q.after.winding&&!q.after.degenerate);
 audit.changedMeshCount=chosen.length;const mode={value:enabled?1:0};return {audit,chosen,mode,restore(){for(const q of chosen)q.o.geometry=q.src;mode.value=0},apply(){for(const q of chosen)q.o.geometry=q.dst;mode.value=1},probe(){return {...audit,mode:mode.value}}};
}
