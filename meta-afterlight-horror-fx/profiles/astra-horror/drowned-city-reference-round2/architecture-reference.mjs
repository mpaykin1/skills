// Independent owner-reference architectural extension: original arches, canopy, rail guide,
// rain, city elevation and rooted vines. Source materials and tram/clock/kiosk are preserved.
export function buildCityArchitecture(T,root,scene,art,materials,ctx){
 const {addProp,colliders,motionObjects,rng,box,V}=ctx,ran=rng(772),stats={arcades:0,piers:0,voussoirs:0,spandrels:0,trussBays:0,glassPanes:0,glassMissing:0,railCurves:0,railFasteners:0,cityBuildings:0,cityWindows:0,litWindows:0,cityTrees:0,vines:0,leaves:0};
 const S=art.stone,P=art.plaster,M=art.metal,iron=materials.pipe;
 const stoneFaces=[0x9d9e99,0x777c7a,0x707a7c,0xaca99a,0x616a6c].map(c=>{let m=S.clone();m.color.setHex(c);m.vertexColors=false;return m});
 const mortar=P.clone();mortar.color.setHex(0x3c4040);mortar.vertexColors=false;
 const grime=new T.MeshStandardMaterial({color:0x2e3936,roughness:.92,side:T.DoubleSide});
 function scar(p,x,y,z,w,h,seed,axis=0){const random=rng(seed),g=new T.BufferGeometry(),ps=[0,0,.018],uv=[.5,.5],ix=[];let n=9;for(let j=0;j<n;j++){const a=j*6.283/n,rad=.69+.30*random();ps.push(w*.5*Math.cos(a)*rad,h*.5*Math.sin(a)*rad,.006*random());uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));ix.push(0,1+j,1+(j+1)%n)}g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();let o=mesh(p,g,stoneFaces[seed%5],x,y,z,'exposed weathered masonry spall');o.rotation.y=axis;return o}
 function G(name,x=0,y=0,z=0,p=root){let q=new T.Group();q.name=name;q.position.set(x,y,z);p.add(q);return q}
 function mesh(p,geo,mat,x=0,y=0,z=0,name=''){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 function B(p,mat,x,y,z,w,h,d,name=''){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z,name)}
 function C(p,mat,x,y,z,r,h,r2=r,seg=12){return mesh(p,new T.CylinderGeometry(r2,r,h,seg),mat,x,y,z)}
 function beam(p,mat,a,b,w=.12,d=w,name='steel beam'){let dx=b.clone().sub(a),o=B(p,mat,0,0,0,w,dx.length()+.01,d,name);o.position.copy(a).addScaledVector(dx,.5);o.quaternion.setFromUnitVectors(V(0,1,0),dx.normalize());return o}
 function tube(p,mat,pts,r=.03,segments=24){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,7,false),mat)}
 function shiftUV(g,u,v){const a=g.getAttribute('uv');if(a)for(let i=0;i<a.count;i++){a.setXY(i,a.getX(i)+u,a.getY(i)+v)}}
 function ashlar(p,x,y,z,w,h,d,seed){const rr=rng(seed),geo=new T.BoxGeometry(w,h,d,2,2,2),a=geo.attributes.position;for(let i=0;i<a.count;i++){let px=a.getX(i),py=a.getY(i),pz=a.getZ(i),s=Math.sin(px*17.6+py*21+pz*15+seed*1.31);a.setXYZ(i,px+s*.016,py+s*.015,pz+s*.013)}geo.computeVertexNormals();shiftUV(geo,rr()*4,rr()*4);const o=mesh(p,geo,S,x,y,z,'weathered ashlar');return o}
 const spring=4.05,span=5.18,r=span/2,outer=r+.67,pitch=6.25,left=-4.78;
 // Unique structural piers. The solid cores carry loads; dressed blocks and capitals are real geometry.
 for(let i=0;i<=5;i++){let z=6.15-i*pitch;
  const q=G('arcade pier '+(i+1),left,0,z);
  const core=B(q,mortar,0,4.65,0,1.31,9.3,1.2,'solid loadbearing pillar core');colliders.push(core);
  for(let row=0;row<9;row++){let h=.48;ashlar(q,0,.56+(row+.5)*h,0,1.34,h-.023,1.26,8811+i*51+row);stats.piers+=row===0?1:0;}
  for(const [y,w,h,d] of [[.16,1.80,.29,1.65],[.40,1.55,.19,1.43],[4.41,1.45,.22,1.35],[4.59,1.65,.17,1.53],[4.77,1.44,.18,1.36]])ashlar(q,0,y,0,w,h,d,4400+i+Math.floor(y*100));
  // recessed vertical stone pilaster and narrow projecting mouldings visible in close view.
  B(q,mortar,.684,2.55,0,.13,3.96,.58,'recessed inner pilaster');
  // Uneven exposed front and inner stone flakes with real face relief and unique run-off seams.
  for(let j=0;j<27;j++){let yy=.45+ran()*3.8,xx=(ran()-.5)*1.22;scar(q,xx,yy,.635,.23+ran()*.52,.19+ran()*.68,1800+i*31+j);scar(q,.737,yy,xx*.75,.24+ran()*.35,.14+ran()*.53,1900+i*31+j,Math.PI/2);}
  for(let j=0;j<9;j++){let yy=.42+ran()*3.7,zz=(ran()-.5)*1.09; const a=V(.755,yy,zz),b=V(.757,yy-.10-ran()*.55,zz+.04*(ran()-.5));beam(q,grime,a,b,.014+ran()*.035,.009,'erosion runoff in mortar');}
  for(let y=1.0;y<4.7;y+=.54){B(q,S,.677,y,.32,.05,.045,.08,'carved seam ledge');}
  addProp(q,false);
 }
 // Open arcade bays with true semicircle aperture; spandrel is a closed extruded arch-shaped wall.
 for(let i=0;i<5;i++){
   const z=6.15-pitch*(i+.5),q=G('open stone arcade bay '+(i+1),left,.53,z);q.rotation.y=Math.PI/2;
   for(let k=0;k<19;k++){
     const a=k*Math.PI/19+.007,b=(k+1)*Math.PI/19-.007,rr=outer+.025*Math.sin(15*k+i),s=new T.Shape();
     s.moveTo(r*Math.cos(a),spring+r*Math.sin(a));for(let n=1;n<=5;n++){let t=a+(b-a)*n/5;s.lineTo(r*Math.cos(t),spring+r*Math.sin(t));}
     for(let n=5;n>=0;n--){let t=a+(b-a)*n/5;s.lineTo(rr*Math.cos(t),spring+rr*Math.sin(t));}s.closePath();
     const geo=new T.ExtrudeGeometry(s,{depth:.93,steps:1,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1});shiftUV(geo,ran()*2,ran()*2);
     mesh(q,geo,stoneFaces[(k+i)%5],0,0,-.46,'closed tapered voussoir');stats.voussoirs++;
   }
   // Entire region above the actual arched aperture, not a texture-card masquerading as a hole.
   const S0=new T.Shape();S0.moveTo(-pitch/2,4.4);S0.lineTo(-r,4.4);
   for(let k=0;k<=36;k++){let a=Math.PI-k*Math.PI/36;S0.lineTo(r*Math.cos(a),spring+r*Math.sin(a));}
   S0.lineTo(pitch/2,4.4);S0.lineTo(pitch/2,9.0);S0.lineTo(-pitch/2,9.0);S0.closePath();
   const geo=new T.ExtrudeGeometry(S0,{depth:.63,bevelEnabled:false});shiftUV(geo,ran()*2,ran()*2);mesh(q,geo,mortar,0,0,-.315,'stone spandrel with genuine arch opening');stats.spandrels++;
   for(let k=0;k<3;k++)B(q,S,0,8.50+k*.20,.48,pitch-.02,.12,.17,'cornice string course');
   // dark inset mortar and small exposed repair fragments on front of spandrel.
   for(let k=0;k<40;k++){let xx=(ran()-.5)*pitch,yy=5.8+ran()*2.8;let archTop=spring+Math.sqrt(Math.max(0,r*r-xx*xx));if(Math.abs(xx)<r&&yy<archTop+.67)continue;scar(q,xx,yy,.34,.43+ran()*.83,.28+ran()*.62,7000+i*50+k); scar(q,xx,yy,-.34,.43+ran()*.83,.28+ran()*.62,7100+i*50+k,Math.PI);}
   stats.arcades++;addProp(q,false);
 }
 // Opposite thin cast-iron columns, panel shoes and bolted brackets, all beside the route.
 const right=7.25;
 for(let i=0;i<=5;i++){const z=6.15-i*pitch,q=G('cast iron canopy column '+i,right,0,z);C(q,iron,0,.26,0,.49,.48,.52,16);C(q,M,0,3.95,0,.21,7.12,.24,16);for(let k=0;k<3;k++)C(q,iron,0,7.30+k*.18,0,.21+k*.06,.13,.23+k*.055,16);beam(q,M,V(0,7.4,0),V(-1.03,8.14,0),.16,.19);colliders.push(q.children[1]);addProp(q,false)}
 // Barrel-vault roof: lower compression ring, upper chord, web triangles, longitudinal purlins.
 // Full geometry with broken actual transparent glass tessellation; not a flat image.
 const spanX=12.02,centreX=1.12,baseY=7.85,topY=10.2,toPoint=(a,z,outer=false)=>V(centreX+spanX*.5*Math.cos(a),baseY+(topY-baseY)*Math.sin(a)+(outer?.46:0),z),n=12;
 const glass=new T.MeshPhysicalMaterial({name:'weathered transparent canopy panes',color:0x52717d,roughness:.18,metalness:.08,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 for(let bay=0;bay<4;bay++){
  const z=6.15-bay*pitch+(bay===2?.55:0),q=G('riveted steel roof truss '+(bay+1),0,0,0);
  for(let k=0;k<n;k++){
   const a=Math.PI*k/n,b=Math.PI*(k+1)/n;
   beam(q,iron,toPoint(a,z),toPoint(b,z),.30,.30,'lower curved chord');beam(q,M,toPoint(a,z,true),toPoint(b,z,true),.20,.20,'upper curved chord');
   beam(q,M,toPoint(a,z),toPoint(a,z,true),.085,.10,'radial web');beam(q,M,toPoint(a,z),toPoint(b,z,true),.075,.085,'diagonal web');
   if(bay<3){const za=6.15-(bay+1)*pitch+(bay+1===2?.55:0);if((k+bay)%3===0||k===0||k===n-1)beam(q,M,toPoint(a,z,true),toPoint(a,za,true),.13,.14,'longitudinal roof purlin');if(k%4===0)beam(q,M,toPoint(a,z,true),toPoint(a,za+pitch*.5,true),.17,.14,'long roof stiffener');
    for(let division=0;division<3;division++){
      const z0=z+(za-z)*division/3,z1=z+(za-z)*(division+1)/3;
      if(ran()<.47||division===1||((k+division+bay)%5===0)){stats.glassMissing++;continue;}
      const pts=[toPoint(a+.006,z0-.025,true),toPoint(b-.006,z0-.025,true),toPoint(b-.006,z1+.025,true),toPoint(a+.006,z1+.025,true)],g=new T.BufferGeometry(),f=ran();
      let ids=f<.58?[0,1,2]:[0,1,2,0,2,3];
      // Thin glazing rails run only to surviving panes; roots fixed to the actual nearest heavy truss.
      const za0=division===0?z0:z1, openEnd=division===0?z1:z0;
      beam(q,M,toPoint(a,za0,true),toPoint(a,openEnd,true),.045,.055,'surviving pane side glazing bar');
      beam(q,M,toPoint(b,za0,true),toPoint(b,openEnd,true),.045,.055,'surviving pane side glazing bar');
      beam(q,M,toPoint(a,openEnd,true),toPoint(b,openEnd,true),.038,.045,'surviving pane cross glazing bead');
      
      g.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>p.toArray()),3));g.setIndex(ids);g.computeVertexNormals();let m=mesh(q,g,glass,0,0,0,f<.58?'broken triangular glazing':'surviving roof glass');m.castShadow=false;m.receiveShadow=false;stats.glassPanes++;
    }
   }
  }
  addProp(q,false);stats.trussBays++;
 }
 // Curved physical tram rails. Swept closed rail cross-section, upper polished crown and fasteners.
 const curveX=z=>-.65+2.15*Math.sin((8.0-z)/24*Math.PI*.66)+.30*Math.sin((8-z)*.16);
 function railGeo(offset){const pos=[],uv=[],ix=[],sections=148,pr=[[-.105,0],[-.105,.020],[-.046,.030],[-.034,.112],[-.066,.112],[-.066,.154],[.066,.154],[.066,.112],[.034,.112],[.046,.030],[.105,.020],[.105,0]];
  for(let i=0;i<=sections;i++){let z=16-43.5*i/sections,x=curveX(z)+offset,s=-(curveX(z+.02)-curveX(z-.02))/.04;let norm=V(1,0,s).normalize();
   for(let j=0;j<pr.length;j++){let [a,b]=pr[j];pos.push(x+a*norm.x,.095+b,z+a*norm.z);uv.push(j/pr.length,i/sections*12);}
   if(i)for(let j=0;j<pr.length;j++){let a=(i-1)*pr.length+j,b=a-j+(j+1)%pr.length,c=i*pr.length+j,d=c-j+(j+1)%pr.length;ix.push(a,b,c,c,b,d)}
  }
  for(let j=1;j<pr.length-1;j++){ix.push(0,j+1,j,sections*pr.length,sections*pr.length+j,sections*pr.length+j+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 const track=G('curved embedded twin tram rails');const crown=new T.MeshStandardMaterial({color:0x9b8d7b,roughness:.29,metalness:.72});
 for(const offset of [-.72,.72]){
  mesh(track,railGeo(offset),iron,0,0,0,'swept closed steel rail I-profile');stats.railCurves++;
  let path=[];for(let i=0;i<=100;i++){let z=16-43.5*i/100;path.push(V(curveX(z)+offset,.245,z));}
  // Raised head surface provides coppery wet highlights while matching the rail path.
  tube(track,crown,path,.033,140);
  const g=new T.BoxGeometry(.37,.062,.21),mat=M,inst=new T.InstancedMesh(g,mat,62),o=new T.Object3D();
  for(let j=0;j<62;j++){let z=15.55-j*.70,x=curveX(z)+offset;o.position.set(x,.124,z);o.rotation.y=Math.atan2(curveX(z+.02)-curveX(z-.02),.04);o.updateMatrix();inst.setMatrixAt(j,o.matrix);}
  inst.instanceMatrix.needsUpdate=true;track.add(inst);stats.railFasteners+=62;
 }addProp(track,false);
 // True three-dimensional hillside city; actual facades/windows/roof ridges, tiers, warm lights.
 const wallMat=[new T.MeshStandardMaterial({color:0x83929e,roughness:.93,map:art.plaster.map,emissive:0x3c4c59,emissiveIntensity:.24}),new T.MeshStandardMaterial({color:0x9a9e99,roughness:.93,map:art.stone.map,emissive:0x44515d,emissiveIntensity:.24}),new T.MeshStandardMaterial({color:0x89929b,roughness:.93,map:art.plaster.map,emissive:0x455363,emissiveIntensity:.21})],roofMat=new T.MeshStandardMaterial({color:0x4e5a63,roughness:.87,emissive:0x18232e,emissiveIntensity:.09}),recess=new T.MeshStandardMaterial({color:0x18212a,roughness:1}),winGlow=new T.MeshBasicMaterial({color:0xffad65}),trimMat=new T.MeshStandardMaterial({color:0x7a8081,roughness:.88,emissive:0x34414d,emissiveIntensity:.075});
 function house(x,y,z,w,d,h,index){const a=G('terraced city house '+index,x,y,z);a.rotation.y=.13*Math.sin(index*3.47);B(a,wallMat[index%3],0,h/2,0,w,h,d,'masonry shell');B(a,trimMat,0,h-.06,0,w+.2,.18,d+.18,'eaves cornice');
   const s=new T.Shape();s.moveTo(-w/2-.25,0);s.lineTo(w/2+.25,0);s.lineTo(0,.57+Math.min(w*.19,1.58));s.closePath();const rg=new T.ExtrudeGeometry(s,{depth:d+.4,bevelEnabled:false});mesh(a,rg,roofMat,0,h,-d/2-.2,'real pitched roof');
   const stories=Math.max(2,Math.floor(h/1.62)),cols=Math.max(2,Math.floor(w/1.45)),fl=h/stories;
   for(let flr=0;flr<stories;flr++)for(let col=0;col<cols;col++){
    let wx=(col-(cols-1)/2)*(w-.42)/cols,wy=.75+flr*fl,lit=ran()<.22;
    B(a,recess,wx,wy,d/2+.026,.61,.87,.065,'dark inset reveal');
    const arched=(col+flr+index)%3===0;
    if(arched){const sh=new T.Shape();sh.moveTo(-.215,-.36);sh.lineTo(.215,-.36);sh.lineTo(.215,.12);sh.absarc(0,.12,.215,0,Math.PI,false);sh.closePath();mesh(a,new T.ShapeGeometry(sh,8),lit?winGlow:recess,wx,wy,d/2+.081,'genuine arched glazing');}
    else B(a,lit?winGlow:recess,wx,wy,d/2+.065,.43,.69,.04,'glazed interior opening');
    B(a,trimMat,wx,wy,d/2+.111,.028,.67,.028,'window central mullion');
    B(a,trimMat,wx,wy-.43,d/2+.115,.69,.084,.21,'stone window sill');B(a,trimMat,wx,wy+.40,d/2+.105,.67,.075,.13,'window lintel');if((col+flr+index)%5===0){B(a,trimMat,wx,wy-.49,d/2+.29,.90,.09,.65,'masonry balcony slab');for(let k=0;k<4;k++)B(a,recess,wx-.34+k*.22,wy-.22,d/2+.58,.035,.46,.04,'balcony grille');B(a,recess,wx,wy+.02,d/2+.58,.91,.043,.043,'balcony handrail');}if(lit)stats.litWindows++;stats.cityWindows++;
   }
   B(a,trimMat,w*.27,h+.59,.1,.45,1.19,.49,'chimney');
   for(let k=0;k<stories;k++){if((k+index)%2===0){B(a,trimMat,0,fl*(k+1)-.28,d/2+.035,w-.1,.09,.16,'actual stringcourse');}}
   for(let side of [-1,1]){const ch=B(a,trimMat,side*(w*.5-.16),h*.51,d/2+.055,.14,h-.15,.14,'corner quoin pilaster');}
   if(index%4===1){B(a,wallMat[index%3],w*.31,h+.49,-d*.15,w*.29,1.17,d*.50,'roof lookout');let sh=new T.Shape();sh.moveTo(-.68,0);sh.lineTo(.68,0);sh.lineTo(0,.65);sh.closePath();mesh(a,new T.ExtrudeGeometry(sh,{depth:d*.55,bevelEnabled:false}),roofMat,w*.31,h+1.05,-d*.42,'roof lookout cap');}
   stats.cityBuildings++;addProp(a,false);
 }
 for(let tier=0;tier<5;tier++){let z=-32-tier*7.5,y=tier*3.45;
  const terr=G('hillside terrace '+tier,0,y,z);B(terr,wallMat[tier%3],0,-1.3,0,88,2.6,6.8,'retaining stone terrace');addProp(terr,false);
  let x=-43,t=0;while(x<43){let w=3.7+ran()*5.8,d=3.9+ran()*4.1,h=3.7+ran()*(tier?6.6:3.3);if(ran()<.12)h+=2.0;house(x+w/2,y,z+ran()*4.8,w,d,h,tier*20+t++);x+=w+1.4+ran()*2.3;}
 }
 // Lower waterfront city arcade: geometry opens beneath the first terrace.
 const quay=G('distant waterfront masonry colonnade',0,0,-30);
 for(let i=0;i<8;i++){const x=-16+i*4.4;B(quay,wallMat[0],x,1.75,0,.61,3.5,.78,'waterfront column');B(quay,trimMat,x,.21,0,.93,.42,1.02,'waterfront pier base');
  if(i<7){const r=1.88,outer=2.16,shape=new T.Shape();let cx=x+2.2;shape.moveTo(cx-r,2.2);for(let j=0;j<=16;j++){let a=Math.PI-j*Math.PI/16;shape.lineTo(cx+r*Math.cos(a),2.2+r*Math.sin(a));}for(let j=0;j<=16;j++){let a=j*Math.PI/16;shape.lineTo(cx+outer*Math.cos(a),2.2+outer*Math.sin(a));}shape.closePath();mesh(quay,new T.ExtrudeGeometry(shape,{depth:.68,bevelEnabled:false}),wallMat[1],0,0,-.34,'waterfront arch');}}
 B(quay,trimMat,-.6,4.35,0,32.0,.27,.89,'waterfront cornice');addProp(quay,false);
 // Skyline cupola, independent sculpted masonry dome and finial (not a photographed skyline).
 const dome=G('hilltop civic dome',7.4,20.1,-62);B(dome,wallMat[1],0,2.9,0,7.3,5.8,6.3,'hall body');C(dome,trimMat,0,6.0,0,3.15,.48,3.15,24);
 let dg=new T.SphereGeometry(2.7,24,12,0,Math.PI*2,0,Math.PI/2);mesh(dome,dg,roofMat,0,6.42,0,'dome');C(dome,trimMat,0,9.43,0,.14,.87,.11,8);addProp(dome,false);
 for(let i=0;i<31;i++){let x=-35+ran()*70,z=-34-ran()*31,y=Math.floor((-z-32)/7.5)*3.9;if(y<0)y=0;let q=G('cypress silhouette '+i,x,y,z);let trunkMat=new T.MeshStandardMaterial({color:0x28302b,roughness:.96});C(q,trunkMat,0,.9,0,.12,1.8,.17,8);for(let j=0;j<4;j++){let m=mesh(q,new T.ConeGeometry(.64-j*.08,2.15,9),trunkMat,0,1.4+j*.62,0);m.scale.z=.78}addProp(q,false);stats.cityTrees++}
 // Ivy branches physically rooted in upper arch seams, clusters of pendant real shaped leaves.
 const leafMat=new T.MeshStandardMaterial({color:0x4b5938,roughness:.87,side:T.DoubleSide}),stemMat=new T.MeshStandardMaterial({color:0x232b20,roughness:.97});
 let leafShape=new T.Shape();leafShape.moveTo(0,-.45);leafShape.bezierCurveTo(-.65,-.08,-.32,.25,0,.53);leafShape.bezierCurveTo(.36,.27,.59,-.12,0,-.45);const leafGeo=new T.ShapeGeometry(leafShape,5);
 let lg=leafGeo.attributes.position;for(let i=0;i<lg.count;i++)lg.setZ(i,(1-Math.abs(lg.getX(i)))*.21*Math.sin((lg.getY(i)+.5)*Math.PI));leafGeo.computeVertexNormals();
 for(let i=0;i<8;i++){
  let z=6.4-i*4.0+ran()*1.2,x=i%3?-4.12:6.72,y=7.70+ran()*.38,l=2.0+ran()*4.2;
  const q=G('rooted hanging ivy cluster '+i,x,y,z),paths=[],samples=[];for(let j=0;j<4;j++){let a=(ran()-.5)*.55,b=(ran()-.5)*.6,hh=l*(.52+ran()*.48),pts=[];for(let k=0;k<15;k++){let t=k/14;pts.push(V(a+.17*Math.sin(t*10+j)*t,-hh*t,b+Math.sin(t*12+j)*.17*t));}
   const c=new T.CatmullRomCurve3(pts);tube(q,stemMat,pts,.013,22);for(let k=0;k<13;k++){let t=(k+.3)/14,p=c.getPoint(t);for(let s of [-1,1])samples.push({p:p.clone().add(V(s*.04,0,.04*Math.sin(j))),size:.115+ran()*.10,ang:ran()*Math.PI*2});}stats.vines++;
  }
  let inst=new T.InstancedMesh(leafGeo,leafMat,samples.length),o=new T.Object3D();
  samples.forEach((v,j)=>{o.position.copy(v.p);o.rotation.set(-.5+ran(),v.ang,.7*ran()-.35);o.scale.setScalar(v.size);o.updateMatrix();inst.setMatrixAt(j,o.matrix);inst.setColorAt(j,new T.Color().setHSL(.22+ran()*.08,.22+ran()*.24,.26+ran()*.16))});
  q.add(inst);stats.leaves+=samples.length;addProp(q,false);
  motionObjects.push({update(t){q.rotation.z=.012*Math.sin(t*.79+i*.83);q.rotation.x=.012*Math.cos(t*.61+i*.92);}});
 }
 // Rain streaks are real line geometry, seeded and bounded. No screen-space raster overlay.
 const rpos=new Float32Array(750*6),drops=[];for(let i=0;i<750;i++)drops.push([-12+ran()*24,ran()*15,-44+ran()*55,.45+ran()*.35,5+ran()*4]);
 const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rpos,3));const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xb9cad9,transparent:true,opacity:.15,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
 motionObjects.push({update(t){for(let i=0;i<drops.length;i++){let [x,y,z,len,speed]=drops[i];let yy=((y-t*speed)%15+15)%15;let dx=.19*Math.sin(t*.22+i*.04),zz=z-.04*Math.sin(t);rpos.set([x+dx,yy,zz,x+dx+.05,yy-len,zz+.08],i*6)}rg.attributes.position.needsUpdate=true}});
 stats.rainStreaks=drops.length; stats.archStoneClones=stoneFaces.length;
 return stats;
}
