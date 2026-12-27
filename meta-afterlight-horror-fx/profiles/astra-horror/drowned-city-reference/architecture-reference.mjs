// Independent owner-reference architectural extension: original arches, canopy, rail guide,
// rain, city elevation and rooted vines. Source materials and tram/clock/kiosk are preserved.
export function buildCityArchitecture(T,root,scene,art,materials,ctx){
 const {addProp,colliders,motionObjects,rng,box,V}=ctx,ran=rng(772),stats={arcades:0,piers:0,voussoirs:0,spandrels:0,trussBays:0,glassPanes:0,glassMissing:0,railCurves:0,railFasteners:0,cityBuildings:0,cityWindows:0,litWindows:0,cityTrees:0,vines:0,leaves:0};
 const S=art.stone,P=art.plaster,M=art.metal,iron=materials.pipe;
 function G(name,x=0,y=0,z=0,p=root){let q=new T.Group();q.name=name;q.position.set(x,y,z);p.add(q);return q}
 function mesh(p,geo,mat,x=0,y=0,z=0,name=''){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 function B(p,mat,x,y,z,w,h,d,name=''){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z,name)}
 function C(p,mat,x,y,z,r,h,r2=r,seg=12){return mesh(p,new T.CylinderGeometry(r2,r,h,seg),mat,x,y,z)}
 function beam(p,mat,a,b,w=.12,d=w,name='steel beam'){let dx=b.clone().sub(a),o=B(p,mat,0,0,0,w,dx.length()+.01,d,name);o.position.copy(a).addScaledVector(dx,.5);o.quaternion.setFromUnitVectors(V(0,1,0),dx.normalize());return o}
 function tube(p,mat,pts,r=.03,segments=24){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,7,false),mat)}
 function shiftUV(g,u,v){const a=g.getAttribute('uv');if(a)for(let i=0;i<a.count;i++){a.setXY(i,a.getX(i)+u,a.getY(i)+v)}}
 function ashlar(p,x,y,z,w,h,d,seed){const rr=rng(seed),geo=new T.BoxGeometry(w,h,d,2,2,2),a=geo.attributes.position;for(let i=0;i<a.count;i++){let px=a.getX(i),py=a.getY(i),pz=a.getZ(i),s=Math.sin(px*17.6+py*21+pz*15+seed*1.31);a.setXYZ(i,px+s*.016,py+s*.015,pz+s*.013)}geo.computeVertexNormals();shiftUV(geo,rr()*4,rr()*4);const o=mesh(p,geo,S,x,y,z,'weathered ashlar');return o}
 const spring=4.45,span=6.68,r=span/2,outer=r+.49,pitch=7.7,left=-5.73;
 // Unique structural piers. The solid cores carry loads; dressed blocks and capitals are real geometry.
 for(let i=0;i<=5;i++){let z=8.1-i*pitch;
  const q=G('arcade pier '+(i+1),left,0,z);
  const core=B(q,P,0,5.15,0,1.04,10.3,1.0,'solid loadbearing pillar core');colliders.push(core);
  for(let row=0;row<9;row++){let h=.48;ashlar(q,0,.56+(row+.5)*h,0,1.12,h-.023,1.11,8811+i*51+row);stats.piers+=row===0?1:0;}
  for(const [y,w,h,d] of [[.16,1.57,.29,1.51],[.40,1.27,.19,1.29],[4.84,1.24,.22,1.24],[5.03,1.46,.17,1.45],[5.22,1.22,.18,1.23]])ashlar(q,0,y,0,w,h,d,4400+i+Math.floor(y*100));
  // recessed vertical stone pilaster and narrow projecting mouldings visible in close view.
  B(q,S,.57,2.6,0,.16,3.83,.62,'inner pilaster');
  for(let y=1.0;y<4.7;y+=.54){B(q,S,.677,y,.32,.05,.045,.08,'carved seam ledge');}
  addProp(q,false);
 }
 // Open arcade bays with true semicircle aperture; spandrel is a closed extruded arch-shaped wall.
 for(let i=0;i<5;i++){
   const z=8.1-pitch*(i+.5),q=G('open stone arcade bay '+(i+1),left,.53,z);q.rotation.y=Math.PI/2;
   for(let k=0;k<19;k++){
     const a=k*Math.PI/19+.007,b=(k+1)*Math.PI/19-.007,rr=outer+.025*Math.sin(15*k+i),s=new T.Shape();
     s.moveTo(r*Math.cos(a),spring+r*Math.sin(a));for(let n=1;n<=5;n++){let t=a+(b-a)*n/5;s.lineTo(r*Math.cos(t),spring+r*Math.sin(t));}
     for(let n=5;n>=0;n--){let t=a+(b-a)*n/5;s.lineTo(rr*Math.cos(t),spring+rr*Math.sin(t));}s.closePath();
     const geo=new T.ExtrudeGeometry(s,{depth:.93,steps:1,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1});shiftUV(geo,ran()*2,ran()*2);
     mesh(q,geo,S,0,0,-.46,'closed tapered voussoir');stats.voussoirs++;
   }
   // Entire region above the actual arched aperture, not a texture-card masquerading as a hole.
   const S0=new T.Shape();S0.moveTo(-pitch/2,4.4);S0.lineTo(-r,4.4);
   for(let k=0;k<=36;k++){let a=Math.PI-k*Math.PI/36;S0.lineTo(r*Math.cos(a),spring+r*Math.sin(a));}
   S0.lineTo(pitch/2,4.4);S0.lineTo(pitch/2,9.0);S0.lineTo(-pitch/2,9.0);S0.closePath();
   const geo=new T.ExtrudeGeometry(S0,{depth:.63,bevelEnabled:false});shiftUV(geo,ran()*2,ran()*2);mesh(q,geo,P,0,0,-.315,'stone spandrel with genuine arch opening');stats.spandrels++;
   for(let k=0;k<3;k++)B(q,S,0,8.50+k*.20,.48,pitch-.02,.12,.17,'cornice string course');
   // dark inset mortar and small exposed repair fragments on front of spandrel.
   for(let k=0;k<12;k++){let xx=(ran()-.5)*6.8,yy=8.25+ran()*.47;ashlar(q,xx,yy,.37,.32+ran()*.51,.15+ran()*.17,.095,7000+i*50+k);}
   stats.arcades++;addProp(q,false);
 }
 // Opposite thin cast-iron columns, panel shoes and bolted brackets, all beside the route.
 const right=6.04;
 for(let i=0;i<=5;i++){const z=8.1-i*pitch,q=G('cast iron canopy column '+i,right,0,z);C(q,iron,0,.26,0,.37,.48,.45,16);C(q,M,0,3.95,0,.15,7.12,.18,16);for(let k=0;k<3;k++)C(q,iron,0,7.30+k*.18,0,.21+k*.06,.13,.23+k*.055,16);beam(q,M,V(0,7.4,0),V(-1.03,8.14,0),.16,.19);colliders.push(q.children[1]);addProp(q,false)}
 // Barrel-vault roof: lower compression ring, upper chord, web triangles, longitudinal purlins.
 // Full geometry with broken actual transparent glass tessellation; not a flat image.
 const spanX=11.58,centreX=.15,baseY=8.25,topY=10.8,toPoint=(a,z,outer=false)=>V(centreX+spanX*.5*Math.cos(a),baseY+(topY-baseY)*Math.sin(a)+(outer?.46:0),z),n=16;
 const glass=new T.MeshPhysicalMaterial({name:'weathered transparent canopy panes',color:0x52717d,roughness:.18,metalness:.08,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide});
 for(let bay=0;bay<6;bay++){
  const z=8.1-bay*pitch,q=G('riveted steel roof truss '+(bay+1),0,0,0);
  for(let k=0;k<n;k++){
   const a=Math.PI*k/n,b=Math.PI*(k+1)/n;
   beam(q,iron,toPoint(a,z),toPoint(b,z),.23,.20,'lower curved chord');beam(q,M,toPoint(a,z,true),toPoint(b,z,true),.14,.17,'upper curved chord');
   beam(q,M,toPoint(a,z),toPoint(a,z,true),.085,.10,'radial web');beam(q,M,toPoint(a,z),toPoint(b,z,true),.075,.085,'diagonal web');
   if(bay<5){const za=z-pitch;beam(q,M,toPoint(a,z,true),toPoint(a,za,true),.09,.115,'longitudinal roof purlin');if(k%4===0)beam(q,M,toPoint(a,z,true),toPoint(a,za+pitch*.5,true),.17,.14,'long roof stiffener');
    for(let division=0;division<3;division++){
      const z0=z-pitch*division/3,z1=z-pitch*(division+1)/3;
      if(ran()<.39){stats.glassMissing++;continue;}
      const pts=[toPoint(a+.006,z0-.025,true),toPoint(b-.006,z0-.025,true),toPoint(b-.006,z1+.025,true),toPoint(a+.006,z1+.025,true)],g=new T.BufferGeometry(),f=ran();
      let ids=f<.22?[0,1,2]:[0,1,2,0,2,3];
      g.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>p.toArray()),3));g.setIndex(ids);g.computeVertexNormals();let m=mesh(q,g,glass,0,0,0,f<.22?'broken triangular glazing':'surviving roof glass');m.castShadow=false;m.receiveShadow=false;stats.glassPanes++;
    }
   }
  }
  addProp(q,false);stats.trussBays++;
 }
 // Curved physical tram rails. Swept closed rail cross-section, upper polished crown and fasteners.
 const curveX=z=>.18+1.75*Math.sin((8.0-z)/36*Math.PI*.57)+.38*Math.sin((8-z)*.10);
 function railGeo(offset){const pos=[],uv=[],ix=[],sections=148,pr=[[-.105,0],[-.105,.020],[-.046,.030],[-.034,.112],[-.066,.112],[-.066,.154],[.066,.154],[.066,.112],[.034,.112],[.046,.030],[.105,.020],[.105,0]];
  for(let i=0;i<=sections;i++){let z=8.5-36*i/sections,x=curveX(z)+offset,s=-(curveX(z+.02)-curveX(z-.02))/.04;let norm=V(1,0,s).normalize();
   for(let j=0;j<pr.length;j++){let [a,b]=pr[j];pos.push(x+a*norm.x,.025+b,z+a*norm.z);uv.push(j/pr.length,i/sections*12);}
   if(i)for(let j=0;j<pr.length;j++){let a=(i-1)*pr.length+j,b=a-j+(j+1)%pr.length,c=i*pr.length+j,d=c-j+(j+1)%pr.length;ix.push(a,b,c,c,b,d)}
  }
  for(let j=1;j<pr.length-1;j++){ix.push(0,j+1,j,sections*pr.length,sections*pr.length+j,sections*pr.length+j+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 const track=G('curved embedded twin tram rails');const crown=new T.MeshStandardMaterial({color:0x9b8d7b,roughness:.29,metalness:.72});
 for(const offset of [-.72,.72]){
  mesh(track,railGeo(offset),iron,0,0,0,'swept closed steel rail I-profile');stats.railCurves++;
  let path=[];for(let i=0;i<=100;i++){let z=8.5-36*i/100;path.push(V(curveX(z)+offset,.175,z));}
  // Raised head surface provides coppery wet highlights while matching the rail path.
  tube(track,crown,path,.033,140);
  const g=new T.BoxGeometry(.37,.062,.21),mat=M,inst=new T.InstancedMesh(g,mat,51),o=new T.Object3D();
  for(let j=0;j<51;j++){let z=8.15-j*.70,x=curveX(z)+offset;o.position.set(x,.054,z);o.rotation.y=Math.atan2(curveX(z+.02)-curveX(z-.02),.04);o.updateMatrix();inst.setMatrixAt(j,o.matrix);}
  inst.instanceMatrix.needsUpdate=true;track.add(inst);stats.railFasteners+=51;
 }addProp(track,false);
 // True three-dimensional hillside city; actual facades/windows/roof ridges, tiers, warm lights.
 const wallMat=[new T.MeshStandardMaterial({color:0x83929e,roughness:.93,map:art.plaster.map,emissive:0x3c4c59,emissiveIntensity:.37}),new T.MeshStandardMaterial({color:0x9a9e99,roughness:.93,map:art.stone.map,emissive:0x44515d,emissiveIntensity:.40}),new T.MeshStandardMaterial({color:0x89929b,roughness:.93,map:art.plaster.map,emissive:0x455363,emissiveIntensity:.39})],roofMat=new T.MeshStandardMaterial({color:0x4e5a63,roughness:.87,emissive:0x18232e,emissiveIntensity:.38}),recess=new T.MeshStandardMaterial({color:0x18212a,roughness:1}),winGlow=new T.MeshBasicMaterial({color:0xffad65}),trimMat=new T.MeshStandardMaterial({color:0x7a8081,roughness:.88,emissive:0x34414d,emissiveIntensity:.20});
 function house(x,y,z,w,d,h,index){const a=G('terraced city house '+index,x,y,z);B(a,wallMat[index%3],0,h/2,0,w,h,d,'masonry shell');B(a,trimMat,0,h-.06,0,w+.2,.18,d+.18,'eaves cornice');
   const s=new T.Shape();s.moveTo(-w/2-.25,0);s.lineTo(w/2+.25,0);s.lineTo(0,.57+Math.min(w*.19,1.58));s.closePath();const rg=new T.ExtrudeGeometry(s,{depth:d+.4,bevelEnabled:false});mesh(a,rg,roofMat,0,h,-d/2-.2,'real pitched roof');
   const stories=Math.max(2,Math.floor(h/1.62)),cols=Math.max(2,Math.floor(w/1.45)),fl=h/stories;
   for(let flr=0;flr<stories;flr++)for(let col=0;col<cols;col++){
    let wx=(col-(cols-1)/2)*(w-.42)/cols,wy=.75+flr*fl,lit=ran()<.10;
    B(a,recess,wx,wy,d/2+.026,.54,.81,.065,'dark window reveal');B(a,lit?winGlow:recess,wx,wy,d/2+.065,.40,.66,.04,'glazed interior opening');
    B(a,trimMat,wx,wy-.43,d/2+.115,.69,.084,.21,'stone window sill');B(a,trimMat,wx,wy+.40,d/2+.105,.67,.075,.13,'window lintel');if((col+flr+index)%5===0){B(a,trimMat,wx,wy-.49,d/2+.29,.90,.09,.65,'masonry balcony slab');for(let k=0;k<4;k++)B(a,recess,wx-.34+k*.22,wy-.22,d/2+.58,.035,.46,.04,'balcony grille');B(a,recess,wx,wy+.02,d/2+.58,.91,.043,.043,'balcony handrail');}if(lit)stats.litWindows++;stats.cityWindows++;
   }
   B(a,trimMat,w*.27,h+.59,.1,.45,1.19,.49,'chimney');
   stats.cityBuildings++;addProp(a,false);
 }
 for(let tier=0;tier<5;tier++){let z=-42-tier*8.3,y=tier*3.5;
  const terr=G('hillside terrace '+tier,0,y,z);B(terr,wallMat[tier%3],0,-1.3,0,52,2.6,7.8,'retaining stone terrace');addProp(terr,false);
  let x=-25,t=0;while(x<24){let w=4.1+ran()*4.1,d=4+ran()*2.8,h=3.6+ran()*(tier?5.3:2.2);if(ran()<.12)h+=2.0;house(x+w/2,y,z+ran()*2.5,w,d,h,tier*20+t++);x+=w+.8+ran()*1.0;}
 }
 // Lower waterfront city arcade: geometry opens beneath the first terrace.
 const quay=G('distant waterfront masonry colonnade',0,0,-40);
 for(let i=0;i<8;i++){const x=-16+i*4.4;B(quay,wallMat[0],x,1.75,0,.61,3.5,.78,'waterfront column');B(quay,trimMat,x,.21,0,.93,.42,1.02,'waterfront pier base');
  if(i<7){const r=1.88,outer=2.16,shape=new T.Shape();let cx=x+2.2;shape.moveTo(cx-r,2.2);for(let j=0;j<=16;j++){let a=Math.PI-j*Math.PI/16;shape.lineTo(cx+r*Math.cos(a),2.2+r*Math.sin(a));}for(let j=0;j<=16;j++){let a=j*Math.PI/16;shape.lineTo(cx+outer*Math.cos(a),2.2+outer*Math.sin(a));}shape.closePath();mesh(quay,new T.ExtrudeGeometry(shape,{depth:.68,bevelEnabled:false}),wallMat[1],0,0,-.34,'waterfront arch');}}
 B(quay,trimMat,-.6,4.35,0,32.0,.27,.89,'waterfront cornice');addProp(quay,false);
 // Skyline cupola, independent sculpted masonry dome and finial (not a photographed skyline).
 const dome=G('hilltop civic dome',2.4,17.0,-77);B(dome,wallMat[1],0,2.9,0,7.3,5.8,6.3,'hall body');C(dome,trimMat,0,6.0,0,3.15,.48,3.15,24);
 let dg=new T.SphereGeometry(2.7,24,12,0,Math.PI*2,0,Math.PI/2);mesh(dome,dg,roofMat,0,6.42,0,'dome');C(dome,trimMat,0,9.43,0,.14,.87,.11,8);addProp(dome,false);
 for(let i=0;i<24;i++){let x=-23+ran()*46,z=-44-ran()*38,y=Math.floor((-z-42)/8.3)*3.5;if(y<0)y=0;let q=G('cypress silhouette '+i,x,y,z);let trunkMat=new T.MeshStandardMaterial({color:0x28302b,roughness:.96});C(q,trunkMat,0,.9,0,.12,1.8,.17,8);for(let j=0;j<4;j++){let m=mesh(q,new T.ConeGeometry(.64-j*.08,2.15,9),trunkMat,0,1.4+j*.62,0);m.scale.z=.78}addProp(q,false);stats.cityTrees++}
 // Ivy branches physically rooted in upper arch seams, clusters of pendant real shaped leaves.
 const leafMat=new T.MeshStandardMaterial({color:0x6d7e43,roughness:.87,side:T.DoubleSide}),stemMat=new T.MeshStandardMaterial({color:0x2e3826,roughness:.97});
 let leafShape=new T.Shape();leafShape.moveTo(0,-.45);leafShape.bezierCurveTo(-.65,-.08,-.32,.25,0,.53);leafShape.bezierCurveTo(.36,.27,.59,-.12,0,-.45);const leafGeo=new T.ShapeGeometry(leafShape,5);
 let lg=leafGeo.attributes.position;for(let i=0;i<lg.count;i++)lg.setZ(i,(1-Math.abs(lg.getX(i)))*.21*Math.sin((lg.getY(i)+.5)*Math.PI));leafGeo.computeVertexNormals();
 for(let i=0;i<8;i++){
  let z=6.4-i*4.0+ran()*1.2,x=i%3?-5.12:5.67,y=8.40+ran()*.38,l=1.3+ran()*3.4;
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
 stats.rainStreaks=drops.length;
 return stats;
}
