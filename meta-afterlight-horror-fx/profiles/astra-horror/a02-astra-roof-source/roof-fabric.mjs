// Original A02 roof-only additions. All positions in metres. Builds on exact R16 bearing geometry.
// No displacement of the old trusses/cable support triangles and no camera/lighting edits.
export function installRoofFabric(T,root,{legacy,addProp,enabled=true}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),Z=V(0,0,1),roots=[],parts=[],mates=[],seats=[],holes=[],glazings=[];
 const rec={enabled,counts:{},glazing:[],bearing:[],secondary:[],materials:[],scopedOnly:true};
 if(!enabled)return{roots,parts,mates,probe:()=>rec};
 const stores=legacy.sets;
 function mat(name,col,role,metal,rough,glass=false){
  const set=stores.get(role),p={name,color:col,roughness:rough,metalness:metal,vertexColors:true,map:set.map,normalMap:set.normalMap,roughnessMap:set.roughnessMap};
  if(glass)Object.assign(p,{opacity:.45,transparent:true,depthWrite:false,side:T.FrontSide,alphaMap:set.alphaMap,clearcoat:.49,clearcoatRoughness:.17,ior:1.51,forceSinglePass:true});
  const m=glass?new T.MeshPhysicalMaterial(p):new T.MeshStandardMaterial(p);m.normalScale.setScalar(glass?.21:.52);
  if(glass){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float nvRF=clamp(abs(dot(normalize(normal),normalize(vViewPosition))),.06,1.);float frRF=.041+(.959)*pow(1.-nvRF,5.);float trRF=exp(-.049/nvRF);diffuseColor.a=clamp(1.-(1.-diffuseColor.a)*(1.-frRF)*trRF,.03,.96);
#include <opaque_fragment>`);};m.customProgramCacheKey=()=>'RF thin crown Schlick Fresnel and absorption V1';}
  rec.materials.push({name,role,shared:true});return m;
 }
 const Fe=mat('RF rolled black wrought flange',0x717b7c,'roof-iron',.48,.82),rust=mat('RF oxidised iron web and clips',0x9c7460,'roof-iron',.25,.96),hot=mat('RF burnished fixing and puddle weld',0xab9780,'rail-fastener',.61,.72),clear=mat('RF old green crown sheet',0x91b7bc,'roof-glass',.01,.67,true),smoke=mat('RF smoky lead gray crown sheet',0x9ca9a7,'roof-glass',.02,.82,true);
 function grp(name){let g=new T.Group();g.name='Canopy '+name;g.userData.roofFabric=true;root.add(g);roots.push(g);addProp(g,false);return g}
 function mesh(g,name,geom,m){const p=geom.attributes.position,uv=[],c=[];if(!geom.attributes.normal)geom.computeVertexNormals();
  const n=geom.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));uv.push((ax>=ay&&ax>=az?z:x)/2.55+.17,(ay>=ax&&ay>=az?z:y)/2.55+.42);let k=.82+.075*Math.sin(x*2.8+y*.71+z*2.4)+.037*Math.sin(z*17+x*4.3);c.push(k,k*.991,k*.966)}
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setAttribute('color',new T.Float32BufferAttribute(c,3));let o=new T.Mesh(geom,m);o.name=name;o.castShadow=!m.transparent;o.receiveShadow=!m.transparent;g.add(o);parts.push(o);rec.counts[name]=(rec.counts[name]||0)+1;return o}
 // Closed, consistently outward-oriented swept section. For concave profiles use true cap triangulation.
 function sweep(g,name,path,uv,frame,m){let pos=[],idx=[],shape=uv.map(([u,v])=>new T.Vector2(u,v));for(let i=0;i<path.length;i++){let [u,v]=frame(i);for(let q of uv)pos.push(...path[i].clone().addScaledVector(u,q[0]).addScaledVector(v,q[1]).toArray());}
  const N=uv.length,L=path.length,ends=T.ShapeUtils.triangulateShape(shape,[]),A=V(),B=V(),C=V();
  const q=(i)=>V(...pos.slice(3*i,3*i+3));function tri(i,j,k,out){A.copy(q(i));B.copy(q(j)).sub(A);C.copy(q(k)).sub(A);if(B.cross(C).dot(out)<0)idx.push(i,k,j);else idx.push(i,j,k)}
  for(let i=0;i<L-1;i++){let [u,v]=frame(i);for(let j=0;j<N;j++){let k=(j+1)%N,a=i*N+j,b=i*N+k,d=(i+1)*N+j,c=(i+1)*N+k,dx=uv[k][0]-uv[j][0],dy=uv[k][1]-uv[j][1],out=u.clone().multiplyScalar(dy).addScaledVector(v,-dx);tri(a,b,c,out);tri(a,c,d,out)}}
  for(let [a,b,c]of ends){const off=(L-1)*N;tri(a,b,c,path[0].clone().sub(path[1]));tri(off+a,off+b,off+c,path[L-1].clone().sub(path[L-2]));}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(g,name,geo,m)
 }
 function section(g,name,path,w,d,t,m,axis=Z){let cross;
  if(t){const h=w*.5,b=d*.5,k=t*.5;cross=[[-h,-b],[h,-b],[h,-b+t],[k,-b+t],[k,b-t],[h,b-t],[h,b],[-h,b],[-h,b-t],[-k,b-t],[-k,-b+t],[-h,-b+t]]}
  if(t){const r=Math.min(.004,t*.14);cross=cross.flatMap((p,i,a)=>{let prev=a[(i+a.length-1)%a.length],next=a[(i+1)%a.length],move=(b)=>{let dx=b[0]-p[0],dy=b[1]-p[1],k=r/Math.hypot(dx,dy);return[p[0]+k*dx,p[1]+k*dy]};return[move(prev),move(next)]});}
  else cross=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
  return sweep(g,name,path,cross,i=>{let tan=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize(),u=axis.clone().addScaledVector(tan,-tan.dot(axis));if(u.lengthSq()<1e-5)u=V(1,0,0).addScaledVector(tan,-tan.x);u.normalize();return[u,tan.clone().cross(u).normalize()]},m)}
 function rod(g,name,a,b,r,m,sides=8){let v=b.clone().sub(a),geo=new T.CylinderGeometry(r,r,v.length(),sides,1,false);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.clone().normalize()));geo.translate(...a.clone().lerp(b,.5).toArray());return mesh(g,name,geo,m)}
 function sheet(g,name,poly,depth,m){let U=poly[1].clone().sub(poly[0]).normalize(),N=U.clone().cross(poly[poly.length-1].clone().sub(poly[0])).normalize(),W=N.clone().cross(U).normalize();
  let profile=poly.map(p=>{let d=p.clone().sub(poly[0]);return[d.dot(U),d.dot(W)]});const o=sweep(g,name,[poly[0].clone().addScaledVector(N,-depth/2),poly[0].clone().addScaledVector(N,depth/2)],profile,()=>[U,W],m);return o}
 // Through-drilled steel: cap triangulation excludes real bores and each cylindrical inner wall is closed.
 function drilled(g,name,world,z,d,holes,m){let out=world.map(p=>new T.Vector2(p.x,p.y));
  const circle=(h)=>Array.from({length:h.s||8},(_,i)=>{let t=-2*Math.PI*i/(h.s||8);return new T.Vector2(h.x+h.r*Math.sin(t),h.y-h.r*Math.cos(t))});
  if(T.ShapeUtils.area(out)<0)out.reverse();const rings=[out,...holes.map(h=>{let r=circle(h);if(T.ShapeUtils.area(r)>0)r.reverse();return r})],flat=rings.flat(),N=flat.length,xy=flat.map(p=>p.toArray()),pos=[],idx=[];
  for(let iz of [-1,1])for(let [x,y]of xy)pos.push(x,y,z+iz*d*.5);
  const faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));for(let [a,b,c]of faces){const A=flat[a],B=flat[b],C=flat[c],area=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(area<0)[b,c]=[c,b];idx.push(a,c,b,a+N,b+N,c+N);}
  let off=0;for(let rr of rings){for(let i=0;i<rr.length;i++){let a=off+i,b=off+(i+1)%rr.length;idx.push(a,b,b+N,a,b+N,a+N);}off+=rr.length;}
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(idx);geom.computeVertexNormals();let o=mesh(g,name,geom,m);o.userData.rfBores=holes.map(h=>({x:h.x,y:h.y,z,r:h.r,d}));return o;
 }
 function meet(a,b,role){mates.push({a,b,role})}
 const zB=i=>6.15-i*6.25+(i===2?.55:0),P=(k,z,out=false)=>{let a=k*Math.PI/14;return V(1.12+6.01*Math.cos(a),7.85+2.35*Math.sin(a)+(out?.72:0),z)};
 const old=Array.from({length:4},(_,i)=>root.getObjectByName('riveted steel roof truss '+(i+1)));if(old.some(q=>!q))throw Error('Exact four R16 trusses are required');
 root.updateMatrixWorld(true);const ray=new T.Raycaster();
 function hit(origin,dir,items){ray.set(origin,dir);ray.near=0;ray.far=35;let h=ray.intersectObjects(items,false)[0];if(!h)throw Error('Missing physical roof seat '+origin.toArray());return h}
 function bell(g,a,z,idx,host,sign){ // twin scalloped bearing plates sandwich vertical knee web, split collar catches column.
  let shape=[[-.025,-.22],[.20,-.20],[.54,.19],[.48,.31],[.22,.13],[-.025,.22]].map(([x,y])=>V(a.x+sign*x,a.y+y,z-.086));let holes=[[.042,-.14],[.062,.112],[.33,.095]].map(([x,y])=>({x:a.x+sign*x,y:a.y+y,r:.032,s:8}));
  let m=drilled(g,'Forged scalloped knee clevis',shape,z-.086,.048,holes,rust);
  let m2=drilled(g,'Forged scalloped knee clevis',shape,z+.080,.048,holes,rust);
  for(let [x,y]of[[.042,-.14],[.062,.112],[.33,.095]]){let p=V(a.x+sign*x,a.y+y,z-.13),pin=rod(g,'Full bearing pin',p,p.clone().add(V(0,0,.26)),.032,hot,8);meet(pin,m,'clevis through bolt');meet(pin,m2,'exit bearing face');let hw=Array.from({length:6},(_,j)=>V(p.x+.055*Math.cos(j*Math.PI/3),p.y+.055*Math.sin(j*Math.PI/3),0));
   let head=drilled(g,'Bolted keeper hex nut',hw,z-.126,.032,[{x:p.x,y:p.y,r:.032,s:8}],hot);meet(pin,head,'hex nut over shaft');meet(head,m,'hexagonal keeper seated on drilled clevis')}
  meet(m,host,'bearing shoes seat to column');return [m,m2]
 }
 const oldGlass=[];for(let owner of old)for(let o of owner.children.filter(x=>x.material?.transparent)){let b=new T.Box3().setFromObject(o,true);oldGlass.push(b)}
 for(let i=0;i<4;i++){let z=zB(i),za=zB(i+1),mid=(z+za)/2;
  const g=grp('bearing and tied roof bay '+(i+1)),column=root.getObjectByName('cast iron canopy column '+i);let shaft=column.children[1],colZ=column.position.z;
  const brokenOuterBay=i===2||i===3; if(!brokenOuterBay){const xReach=brokenOuterBay?6.29:4.22+(i%2)*.15,low=hit(V(4,brokenOuterBay?7.085:6.22,colZ),V(1,0,0),[shaft]),hi=hit(V(xReach,6,z),up,old[i].children.filter(o=>o.name==='lower curved chord'));
  const a=low.point.clone().add(V(.024,0,0)),b=hi.point.clone().add(V(0,.023,0)),path=[];for(let j=0;j<=10;j++){let t=j/10;const p=a.clone().lerp(b,t);p.x+=.48*Math.sin(t*Math.PI);p.y-=.12*Math.sin(t*Math.PI);if(i===2)p.z-=.54*Math.sin(Math.PI*t);path.push(p)}
  const brace=section(g,'Cast swept haunch with two flange lips',path,.205,.14,.03,Fe);meet(brace,shaft,'haunch foot to source column');meet(brace,hi.object,'haunch head to original chord');
  rec.bearing.push({bay:i+1,foot:low.point.toArray(),head:hi.point.toArray(),sourceFace:[low.faceIndex,hi.faceIndex]});
  let f=bell(g,a,colZ,i,shaft,-1);meet(brace,f[0],'web held between clevis');meet(brace,f[1],'web held between clevis');
  for(let j of (brokenOuterBay?[5]:[3,6,8])){let d=path[j];let top=hit(V(d.x,6,z),up,old[i].children.filter(o=>o.name==='lower curved chord'));const s=section(g,'Graduated haunch stiffener',[d.clone(),top.point.clone().add(V(0,.02,0))],.073,.056,0,rust);meet(s,top.object,'short post bears on lower chord');meet(s,brace,'short post bears on haunch');}
  } // The two storm-stripped far bays retain the actual archived cast head brackets.
  // A flange follows the original lower web at the crown (preserve underside cable anchors).
  for(let j=i===3?4:0;j<(i===0?14:11);j++){let chord=old[i].children.filter(o=>o.name==='lower curved chord')[j],p=P(j,z),q=P(j+1,z),side=chord.geometry.parameters?.depth/2||.15;
   for(let sign of [-1,1]){let o=section(g,'Rolled lap along main chord face',[p.clone().add(V(0,.083,sign*(side+.002))),q.clone().add(V(0,.083,sign*(side+.002)))],.052,.066,0,Fe);meet(o,chord,'flange lapped to source chord');}
  }
  if(i<3){ 
   // One deep, longitudinal lattice eave, with diagonal orientation alternating by bay.
   const edge=grp('longitudinal lattice and repair '+(i+1)),right=P(1,z,true).add(V(.29,-.075,0)),end=P(1,za,true).add(V(.29,-.075,0)),hiPath=[right.clone(),end.clone()],loPath=hiPath.map(v=>v.clone().add(V(0,-.61,0))),u=V(1,0,0);
   // The final eave span has fallen away. Its archived primary chords and older purlins remain.
   if(i!==2){const high=section(edge,'Rolled longitudinal border girder',hiPath,.184,.21,.028,Fe,u),lowBeam=section(edge,'Lower tension rail below eaves',loPath,.128,.118,.022,Fe,u);
   for(let [zz,dz,host]of[[z,-.145,old[i]],[za,.145,old[i+1]]]){const main=host.children.filter(o=>o.name==='upper curved chord')[1],seat0=P(1.20,zz,true);
    const endPos=V(right.x,right.y,zz+dz),sole=section(edge,'Cantilever eaves end bearing shoe',[seat0,endPos],.13,.118,0,Fe,Z);
    meet(sole,main,'eaves shoe on primary chord');meet(sole,high,'end bearing supports longitudinal frame');}
   for(let j=0;j<7;j++){let t=j/6,p=hiPath[0].clone().lerp(hiPath[1],t),q=loPath[0].clone().lerp(loPath[1],t),post=(i===0||j>0)?section(edge,'Vertical eaves webbed post',[p,q],.07,.071,0,rust,u):null;if(post){meet(post,high,'upper eave joint');meet(post,lowBeam,'lower eave joint');}
    if(j<6){let d=loPath[0].clone().lerp(loPath[1],(j+1)/6),h=hiPath[0].clone().lerp(hiPath[1],(j+1)/6),diag=rod(edge,'Diagonal eaves tension tie',j%2?p:q,j%2?d:h,.022,hot);meet(diag,high,'ridge tie');meet(diag,lowBeam,'lower tie');}
    if((j===0&&i===0)||j===3||j===6){let face=p.clone().add(V(-.096,0,0)),plate=sheet(edge,'Diamond junction splice plate',[face.clone().add(V(0,.047,-.16)),face.clone().add(V(0,.047,.16)),face.clone().add(V(0,-.091,.106)),face.clone().add(V(0,-.143,-.095))],.018,rust);meet(plate,high,'eaves lap plate');
     for(let dz of [-.075,.075]){let at=face.clone().add(V(-.022,-.013,dz)),r=rod(edge,'Upset eaves rivet',at,at.clone().add(V(.055,0,0)),.032,hot,8);meet(r,plate,'riveted splice');}
     let p1=face.clone().add(V(-.002,.043,-.14)),p2=p1.clone().add(V(0,0,.28));let bead=rod(edge,'Short repair weld bead',p1,p2,.010,hot,7);meet(bead,plate,'weld at overlap');}
   }
   }
   // Asymmetric canopy shoulders. A light secondary hoop sweeps to physical purlin lines; low/open central aperture retained.
   for(let hand of (i===2?[1]:[0,1])){const path=[];let begin=hand?9:0,endK=hand?11:4;for(let k=begin;k<=endK;k++){let at=P(k,mid,true);at.y-=.035;path.push(at)}const half=section(edge,'Secondary half-hoop glazing rafter',path,.095,.135,.019,Fe);
    rec.secondary.push({bay:i+1,side:hand?'masonry':'iron',points:path.map(p=>p.toArray())});for(let k=begin;k<=endK;k++){let beams=old[i].children.filter(o=>o.name==='longitudinal roof purlin'&&Math.abs(o.position.x-P(k,mid,true).x)<.015);for(let o of beams)meet(half,o,'secondary rafter on actual longitudinal purlin');}}
  }
 }
 // An oblique wind truss stiffens the surviving headwall: the right near and left distant bearing belong
 // to adjacent real bays. It supplies a strong receding roof edge rather than another front-facing rainbow.
 {const edge=grp('oblique headwall wind truss'),za=zB(3),zb=zB(2),point=(j,lo)=>{let t=j/5,k=8.59-6.96*t,z=za+(zb-za)*t,p=P(k,z,true);let soften=Math.min(1,Math.sin(Math.PI*t)*3.4);p.y-=(lo?.055+.65*soften:.026+.095*soften);return p;};
  const top=[],bot=[];for(let j=0;j<=5;j++){top.push(point(j,false));bot.push(point(j,true));}
  const roofUp=section(edge,'Swept I section oblique headwall chord',top,.188,.174,.027,Fe,Z),roofLo=section(edge,'Lower oblique tension chord',bot,.147,.145,.024,Fe,Z);
  for(let [j,i,k]of[[0,3,8],[5,2,1]]){let host=old[i].children.filter(o=>o.name==='upper curved chord')[k];meet(roofUp,host,'skew upper chord to archived headwall');meet(roofLo,host,'skew lower chord heel to archived headwall');}
  for(let j=1;j<5;j++){let upright=section(edge,'Headwall vertical strut at a panel point',[bot[j],top[j]],.079,.074,0,rust,V(1,0,0));meet(upright,roofUp,'headwall through web top');meet(upright,roofLo,'headwall through web bottom');
   if(j%2){let tie=section(edge,'Headwall diagonal angle at alternate panel',[bot[j],top[j+1]],.067,.067,.013,Fe,Z);meet(tie,roofUp,'wind brace top panel');meet(tie,roofLo,'wind brace bottom panel');}
  }
  rec.obliqueHeadwall={spanMetres:top[0].distanceTo(top[5]),longitudinalOffset:zb-za,physicalEndBays:[4,3],panels:5,actualChord:top.map(p=>p.toArray())};
 }
 // A deliberately sparse, broken glazed shoulder. Screen opening follows missing structural infill, not a dark painted pane.
 const layouts=[[0,11,0,2],[0,12,0,1],[0,13,2,1],[0,3,0,1],[1,10,2,2],[1,11,0,1],[1,9,2,1],[1,2,0,1],[2,11,0,1],[2,9,2,2],[2,13,0,1],[2,10,2,1],[2,11,2,2]];
 for(let [i,k,div,kind] of layouts){const z=zB(i),za=zB(i+1),inward=div===0?-1:1,base=div===0?z:za;
  const pa=P(k,base,true),pb=P(k+1,base,true),dir=pb.clone().sub(pa),len=dir.length();dir.normalize();
  const N=dir.clone().cross(Z);if(N.y<0)N.negate();const A=pa.clone().addScaledVector(N,.122).addScaledVector(Z,inward*.108),depth=Math.min(1.78,Math.abs(za-z)/3-.2);
  const pp=(u,v,h=0)=>A.clone().addScaledVector(dir,u*len).addScaledVector(Z,v*depth*inward).addScaledVector(N,h);
  const center=pp(.5,.5),occupied=oldGlass.some(b=>center.x>b.min.x-.02&&center.x<b.max.x+.02&&center.z>b.min.z&&center.z<b.max.z);if(occupied){holes.push({bay:i,k,div,reason:'older surviving panel; untouched'});continue;}
  const G=grp('fractured glass saddle '+(i+1)+'-'+k+'-'+div),host=old[div===0?i:i+1].children.filter(o=>o.name==='upper curved chord')[k];
  const c=section(G,'Lead crown glazing seat',[pp(0,0,-.045),pp(1,0,-.045)],.09,.10,0,Fe);meet(c,host,'glazing seat to upper chord');
  let ptsL=[pp(.033,0,-.033),pp(.041,.22,-.035),pp(.064,.58,-.056),pp(.105,.83,-.109)];let damaged=section(G,'Buckled projecting glazing channel',ptsL,.052,.079,.012,rust,dir);meet(damaged,c,'buckled bar still rooted');
  let intact=section(G,'Retained margin glazing bar',[pp(.960,0,-.026),pp(.960,.69,-.028)],.042,.06,.009,Fe,dir);meet(intact,c,'glazing margin fixed to seat'); 
  const shape=kind===2?[[.026,0],[.974,0],[.974,.64],[.80,.69],[.742,.55],[.68,.572],[.614,.362],[.56,.409],[.452,.277],[.369,.453],[.21,.48],[.164,.66],[.026,.66]]:
    [[.026,0],[.974,0],[.974,.39],[.842,.28],[.797,.354],[.68,.184],[.582,.218],[.49,.158],[.398,.30],[.32,.287],[.159,.62],[.026,.57]];
  for(let s=3;s<shape.length-1;s++){const q=shape[s];q[1]+=.047*Math.sin((i+1)*3.11+k*1.37+s*2.11);q[0]+=.006*Math.sin(k*2+s*1.61)}
  let glass=sheet(G,'Fractured retained crown pane',shape.map(([u,v])=>pp(u,v)),.007,(i+k)%3===0?smoke:clear);glass.userData.roofSheet=true;{const n=shape.length,pa=glass.geometry.attributes.position,hi=pa.getY(n)>pa.getY(0),idx=glass.geometry.index.array;glass.userData.roofCapFaces=[];for(let v=0;v<idx.length;v+=3)if([idx[v],idx[v+1],idx[v+2]].every(j=>hi?j>=n:j<n))glass.userData.roofCapFaces.push(v/3);
   const offset=hi?n:0,key=p=>p.toArray().map(z=>z.toFixed(5)).join(',');
   glass.userData.exposedEdgeKeys=[];for(let j=2;j<n-1;j++){const p=new T.Vector3().fromBufferAttribute(pa,offset+j),q=new T.Vector3().fromBufferAttribute(pa,offset+j+1);glass.userData.exposedEdgeKeys.push([key(p),key(q)].sort().join('|'));}}meet(glass,c,'sheet captured on lower bevel of lead bar');
  for(let t of [.16,.59,.89]){let top=pp(t,.018,.005),bot=pp(t,-.018,.005);let clip=section(G,'Folded copper glazing sprig',[bot,top],.034,.016,0,hot,dir);meet(clip,glass,'sprig retains sheet');meet(clip,c,'sprig foot to bedding')}
  rec.glazing.push({bay:i+1,k,div,thicknessM:.007,projectedGlassArea:Math.abs(T.ShapeUtils.area(shape.map(([u,v])=>new T.Vector2(u*len,v*depth)))),corners:shape.length,crackShape:kind,nominalDepthM:depth});
  glazings.push(glass);seats.push(c)
 }
 root.updateMatrixWorld(true);rec.preservedOldPaneCount=oldGlass.length;rec.skipped=holes;rec.roots=roots.length;rec.parts=parts.length;rec.triangles=parts.reduce((s,o)=>s+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);rec.minimumHeight=Math.min(...parts.map(o=>new T.Box3().setFromObject(o,true).min.y));return{roots,parts,mates,glazings,seats,probe:()=>rec}
}

// Atlas: merge only opaque roof members; keep transparent shells individually depth sorted.
// Original groups remain available for genuine orbit/closer picking, decoded by triangle ownership.
// Mirrors are registered with the existing per-face pick table, never fabricated screen hit rectangles.
export function batchRoofFabric(T,merge,root,rf,ownerMap){
 const bins=new Map(),outputs=[],glassProxy=new Map(),sourceRoots=rf.roots,identity=new T.Matrix4();root.updateMatrixWorld(true);
 let originals=0,opaqueBefore=0,alphaCount=0,opaqueTriangles=0;const records=[];
 for(let owner of sourceRoots)owner.traverse(o=>{if(!o.isMesh)return;originals++;let count=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  if(o.material.transparent){let m=o.clone(false);m.name='RF individually sorted glass shell';m.matrix.copy(o.matrixWorld);m.matrixAutoUpdate=false;root.add(m);ownerMap.set(m,[{start:0,end:count,owner}]);glassProxy.set(o,m);outputs.push(m);alphaCount++;return;}
  let key=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+!!o.geometry.index+'|'+o.castShadow+'|'+o.receiveShadow;
  let list=bins.get(key)||[];list.push({owner,o,count});bins.set(key,list);opaqueBefore++;opaqueTriangles+=count;
 });for(let list of bins.values()){let spans=[],n=0;const geos=list.map(({owner,o,count})=>{let g=o.geometry.clone();if(!o.matrixWorld.equals(identity))g.applyMatrix4(o.matrixWorld);spans.push({start:n,end:n+count,owner});n+=count;return g});
  const g=merge(geos,false);for(let x of geos)x.dispose();if(!g)throw Error('roof exact opaque merge changed source attribute schema');g.computeBoundingSphere();g.computeBoundingBox();let m=new T.Mesh(g,list[0].o.material);m.name='RF merged '+m.material.name;m.castShadow=list[0].o.castShadow;m.receiveShadow=list[0].o.receiveShadow;root.add(m);ownerMap.set(m,spans);outputs.push(m);records.push({material:m.material.name,triangles:n,spans:spans.length});}
 function toggle(on){for(let x of sourceRoots)x.visible=!on;for(let x of outputs)x.visible=on;return !!on;}
 const receipt={oldPerRootBatches:originals,oldOpaqueBatches:opaqueBefore,newOpaqueBatches:bins.size,uniqueTransparentShells:alphaCount,opaqueTriangles,worldBatches:outputs.length,records};
 return{outputs,glassProxy,toggle,receipt}
}
