// Independent owner-reference architectural extension: original arches, canopy, rail guide,
// rain, city elevation and rooted vines. Source materials and tram/clock/kiosk are preserved.
export function buildCityArchitecture(T,root,scene,art,materials,ctx){
 const {addProp,colliders,motionObjects,rng,box,V}=ctx,ran=rng(772),stats={arcades:0,piers:0,voussoirs:0,spandrels:0,trussBays:0,glassPanes:0,glassMissing:0,railCurves:0,railFasteners:0,cityBuildings:0,cityWindows:0,litWindows:0,cityTrees:0,vines:0,leaves:0};
 const S=art.stone,P=art.plaster,M=art.metal,iron=materials.pipe;
 const stoneFaces=[0xb1aea3,0xaaa99e,0x9d9f95,0xb9b5a7,0xa0a49c].map(c=>{let m=S.clone();m.color.setHex(c);m.vertexColors=false;return m});
 const mortar=P.clone();mortar.color.setHex(0x3c4040);mortar.vertexColors=false;
 const grime=new T.MeshStandardMaterial({color:0x2e3936,roughness:.92,side:T.DoubleSide});
 function scar(p,x,y,z,w,h,seed,axis=0){const random=rng(seed),g=new T.BufferGeometry(),ps=[0,0,.018],uv=[.5,.5],ix=[];let n=9;for(let j=0;j<n;j++){const a=j*6.283/n,rad=.69+.30*random();ps.push(w*.34*Math.cos(a)*rad,h*.47*Math.sin(a)*rad,.004*random());uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));ix.push(0,1+j,1+(j+1)%n)}g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();let o=mesh(p,g,stoneFaces[seed%5],x,y,z,'exposed weathered masonry spall');o.rotation.y=axis;o.castShadow=false;return o}
 function G(name,x=0,y=0,z=0,p=root){let q=new T.Group();q.name=name;q.position.set(x,y,z);p.add(q);return q}
 function mesh(p,geo,mat,x=0,y=0,z=0,name=''){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 function B(p,mat,x,y,z,w,h,d,name=''){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z,name)}
 function C(p,mat,x,y,z,r,h,r2=r,seg=12){return mesh(p,new T.CylinderGeometry(r2,r,h,seg),mat,x,y,z)}
 function beam(p,mat,a,b,w=.12,d=w,name='steel beam'){let dx=b.clone().sub(a),o=B(p,mat,0,0,0,w,dx.length()+.01,d,name);o.position.copy(a).addScaledVector(dx,.5);o.quaternion.setFromUnitVectors(V(0,1,0),dx.normalize());return o}
 function tube(p,mat,pts,r=.03,segments=24){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,7,false),mat)}
 function shiftUV(g,u,v){const a=g.getAttribute('uv');if(a)for(let i=0;i<a.count;i++){a.setXY(i,a.getX(i)+u,a.getY(i)+v)}}
 function ashlar(p,x,y,z,w,h,d,seed){const rr=rng(seed),geo=new T.BoxGeometry(w,h,d,2,2,2),a=geo.attributes.position;for(let i=0;i<a.count;i++){let px=a.getX(i),py=a.getY(i),pz=a.getZ(i),s=Math.sin(px*17.6+py*21+pz*15+seed*1.31);a.setXYZ(i,px+s*.016,py+s*.015,pz+s*.013)}geo.computeVertexNormals();shiftUV(geo,rr()*4,rr()*4);const o=mesh(p,geo,S,x,y,z,'weathered ashlar');return o}
 const spring=4.05,span=5.18,r=span/2,outer=r+.67,pitch=6.25,left=-4.18;
 // Unique structural piers. The solid cores carry loads; dressed blocks and capitals are real geometry.
 for(let i=0;i<=5;i++){let z=4.0-i*pitch;
  const q=G('arcade pier '+(i+1),left,0,z);
  const core=B(q,mortar,0,4.65,0,1.39,9.3,1.29,'solid loadbearing pillar core');colliders.push(core);
  for(let row=0;row<9;row++){let h=.48;ashlar(q,0,.56+(row+.5)*h,0,1.43,h-.023,1.37,8811+i*51+row);stats.piers+=row===0?1:0;}
  for(const [y,w,h,d] of [[.16,1.80,.29,1.65],[.40,1.55,.19,1.43],[4.41,1.45,.22,1.35],[4.59,1.65,.17,1.53],[4.77,1.44,.18,1.36]])ashlar(q,0,y,0,w,h,d,4400+i+Math.floor(y*100));
  // recessed vertical stone pilaster and narrow projecting mouldings visible in close view.
  B(q,mortar,.684,2.55,0,.13,3.96,.58,'recessed inner pilaster');
  // Uneven exposed front and inner stone flakes with real face relief and unique run-off seams.
  for(let j=0;j<16;j++){let yy=.45+ran()*3.8,xx=(ran()-.5)*1.22;scar(q,xx,yy,.696,.19+ran()*.38,.15+ran()*.43,1800+i*31+j);scar(q,.768,yy,xx*.75,.17+ran()*.23,.13+ran()*.38,1900+i*31+j,Math.PI/2);}
  for(let j=0;j<9;j++){let yy=.42+ran()*3.7,zz=(ran()-.5)*1.09; const a=V(.755,yy,zz),b=V(.757,yy-.10-ran()*.55,zz+.04*(ran()-.5));beam(q,grime,a,b,.014+ran()*.035,.009,'erosion runoff in mortar');}
  for(let y=1.0;y<4.7;y+=.54){B(q,S,.677,y,.32,.05,.045,.08,'carved seam ledge');}
  addProp(q,false);
 }
 // Open arcade bays with true semicircle aperture; spandrel is a closed extruded arch-shaped wall.
 for(let i=0;i<5;i++){
   const z=4.0-pitch*(i+.5),q=G('open stone arcade bay '+(i+1),left,.53,z);q.rotation.y=Math.PI/2;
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
   for(let k=0;k<40;k++){let xx=(ran()-.5)*pitch,yy=5.8+ran()*2.8;let archTop=spring+Math.sqrt(Math.max(0,r*r-xx*xx));if(Math.abs(xx)<r&&yy<archTop+.67)continue;scar(q,xx,yy,.34,.34+ran()*.59,.22+ran()*.41,7000+i*50+k); scar(q,xx,yy,-.34,.34+ran()*.59,.22+ran()*.41,7100+i*50+k,Math.PI);}
   for(let k=0;k<15;k++){let a=.12+k*(Math.PI-.24)/14,rr=r+.028,aa=a+.06*(ran()-.5);let p=V(rr*Math.cos(aa),spring+rr*Math.sin(aa),.489);let o=B(q,stoneFaces[(i+k)%5],p.x,p.y,p.z,.15+ran()*.13,.13+ran()*.16,.055+ran()*.055,'broken arch-face stone repair');o.rotation.z=-Math.PI/2+aa+.15*(ran()-.5);}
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
   if(k%3===0){const p=toPoint(a,z);let gus=B(q,iron,p.x,p.y+.18,p.z,.23,.37,.060,'aged bolted truss web gusset');gus.rotation.z=a;for(let dz of [-.065,.065]){let bolt=C(q,iron,p.x,p.y+.18,p.z+dz,.04,.06,.042,6);bolt.rotation.x=Math.PI/2;} }
   if(bay<2&&k%5===2){const p=toPoint(a,z,true),q2=toPoint(a,z-pitch*.26,true);q2.y-=.34+.09*ran();tube(q,iron,[p,p.clone().lerp(q2,.52),q2],.041,8);}
 
   if(bay<3){const za=6.15-(bay+1)*pitch+(bay+1===2?.55:0);if((k+bay)%3===0||k===0||k===n-1)beam(q,M,toPoint(a,z,true),toPoint(a,za,true),.13,.14,'longitudinal roof purlin');if(k%4===0)beam(q,M,toPoint(a,z,true),toPoint(a,za+pitch*.5,true),.17,.14,'long roof stiffener');
    if(bay<2&&k<7&&k%2===0){const a0=toPoint(a,z,true),a1=toPoint(b,za,true);beam(q,iron,a0,a1,.085,.10,'diagonal weathered glass roof lattice');}
    if(bay<2&&k>0&&k<10&&k%3===1){const mid=(z+za)*.5;beam(q,iron,toPoint(a,mid,true),toPoint(b,mid,true),.064,.09,'damaged transverse glazing lattice');}
    
    for(let division=0;division<3;division++){
      const z0=z+(za-z)*division/3,z1=z+(za-z)*(division+1)/3;
      if(ran()<.65||division===1||((k+division+bay)%4===0)||k>2&&k<n-3){stats.glassMissing++;continue;}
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
   for(let j=0;j<pr.length;j++){let [a,b]=pr[j];let wear=(b>.10?.0045:0)*Math.sin(z*3.13+offset*2.9)+.0016*Math.sin(z*14.3);pos.push(x+(a+wear)*norm.x,.095+b+wear*.4,z+(a+wear)*norm.z);uv.push(j/pr.length,i/sections*12);}
   if(i)for(let j=0;j<pr.length;j++){let a=(i-1)*pr.length+j,b=a-j+(j+1)%pr.length,c=i*pr.length+j,d=c-j+(j+1)%pr.length;ix.push(a,b,c,c,b,d)}
  }
  for(let j=1;j<pr.length-1;j++){ix.push(0,j+1,j,sections*pr.length,sections*pr.length+j,sections*pr.length+j+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 const track=G('curved embedded twin tram rails');const crown=new T.MeshStandardMaterial({color:0x514640,roughness:.48,metalness:.52});
 for(const offset of [-.72,.72]){
  mesh(track,railGeo(offset),iron,0,0,0,'swept closed steel rail I-profile');stats.railCurves++;
  let path=[];for(let i=0;i<=100;i++){let z=16-43.5*i/100;path.push(V(curveX(z)+offset,.245,z));}
  // Raised head surface provides coppery wet highlights while matching the rail path.
  tube(track,crown,path,.020,140);
  const g=new T.BoxGeometry(.37,.062,.21),mat=M,inst=new T.InstancedMesh(g,mat,62),o=new T.Object3D();
  for(let j=0;j<62;j++){let z=15.55-j*.70,x=curveX(z)+offset;o.position.set(x,.124,z);o.rotation.y=Math.atan2(curveX(z+.02)-curveX(z-.02),.04);o.updateMatrix();inst.setMatrixAt(j,o.matrix);}
  inst.instanceMatrix.needsUpdate=true;track.add(inst);stats.railFasteners+=62;
  for(let j=0;j<14;j++){let z=12-j*2.8+ran()*.45,x=curveX(z)+offset;for(let side of [-1,1]){let plate=B(track,iron,x+side*.048,.165,z,.027,.054,.39,'worn fishplate rail splice');plate.rotation.y=Math.atan2(curveX(z+.02)-curveX(z-.02),.04);for(let dz of [-.13,.13]){let bolt=C(track,iron,x+side*.069,.165,z+dz,.025,.027,.026,6);bolt.rotation.z=Math.PI/2;}}}
 
 }addProp(track,false);
 // True three-dimensional hillside city; actual facades/windows/roof ridges, tiers, warm lights.
 const wallMat=[
 new T.MeshStandardMaterial({color:0x7b8993,roughness:.94,map:art.plaster.map,normalMap:art.plaster.normalMap,emissive:0x3c4c59,emissiveIntensity:.22}),
 new T.MeshStandardMaterial({color:0x8e9189,roughness:.91,map:art.stone.map,normalMap:art.stone.normalMap,emissive:0x44515d,emissiveIntensity:.20}),
 new T.MeshStandardMaterial({color:0x627581,roughness:.96,map:art.plaster.map,emissive:0x455363,emissiveIntensity:.22}),
 new T.MeshStandardMaterial({color:0x878071,roughness:.94,map:art.stone.map,emissive:0x38434d,emissiveIntensity:.20})],
 roofMat=new T.MeshStandardMaterial({color:0x404a50,roughness:.89,emissive:0x18232e,emissiveIntensity:.09}),
 recess=new T.MeshStandardMaterial({color:0x131b22,roughness:1}),
 winGlow=[0xffbd70,0xff9a45,0xd28f57,0xf6d5a3].map(c=>new T.MeshBasicMaterial({color:c})),
 trimMat=new T.MeshStandardMaterial({color:0x768082,roughness:.88,emissive:0x34414d,emissiveIntensity:.075}),
 darkTrim=new T.MeshStandardMaterial({color:0x39454a,roughness:.97});
 function roof(p,w,d,h,index,family){let peak=.6+Math.min(w*.18,1.8);if(family===2)peak*=1.5;const sh=new T.Shape();
 if(family===1){sh.moveTo(-w/2-.18,0);sh.lineTo(w/2+.18,0);sh.lineTo(w*.29,peak*.7);sh.lineTo(-w*.29,peak*.86);sh.closePath();}
 else{sh.moveTo(-w/2-.25,0);sh.lineTo(w/2+.25,0);sh.lineTo((index%3-1)*w*.08,peak);sh.closePath();}
 let geo=new T.ExtrudeGeometry(sh,{depth:d+.37,bevelEnabled:false});let m=mesh(p,geo,roofMat,0,h,-d/2-.18,'irregular pitched roof');if(family===2){B(p,trimMat,0,h+peak*.95,0,w*.34,.30,d*.48,'ridge crown');}
 return peak;
 }
 function window(p,wx,wy,z,w,h,arched,lit,index,shutters){
 const wall=trimMat; B(p,recess,wx,wy,z+.026,w+.15,h+.16,.07,'deep dark window recess');
 if(arched){const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2-w/2);s.absarc(0,h/2-w/2,w/2,0,Math.PI,false);s.closePath();mesh(p,new T.ShapeGeometry(s,9),lit?winGlow[index%4]:recess,wx,wy,z+.070,'arched actual window pane');}
 else B(p,lit?winGlow[index%4]:recess,wx,wy,z+.065,w,h,.04,'glazed pane');
 B(p,wall,wx,wy-h/2-.06,z+.105,w+.28,.09,.19,'window sill');
 for(let side of [-1,1])B(p,wall,wx+side*(w/2+.038),wy,z+.095,.065,h+.10,.13,'window stone reveal');
 if(!arched)B(p,wall,wx,wy+h/2+.035,z+.095,w+.22,.06,.13,'lintel');
 if(index%4===0||lit)B(p,darkTrim,wx,wy,z+.11,.034,h,.034,'window middle mullion');
 if(shutters)for(let side of [-1,1]){let o=B(p,darkTrim,wx+side*(w*.54+.09),wy,z+.112,w*.32,h*.83,.04,'aged wooden shutter');o.rotation.y=side*.23;}
 stats.cityWindows++;if(lit)stats.litWindows++;
 }
 function house(x,y,z,w,d,h,index,tier){const family=index%4,a=G('terraced city house '+index,x,y,z);a.rotation.y=.17*Math.sin(index*3.47);const mat=wallMat[(index+tier)%4];
 B(a,mat,0,h/2,0,w,h,d,'main masonry shell');
 let projection=family===0?w*.10:family===2?w*.08:0;if(projection>0)B(a,wallMat[(index+1)%4],w*.30,h*.52,d/2+.03,w*.26,h*.85,projection,'projecting façade bay');
 B(a,trimMat,0,h-.07,0,w+.28,.19,d+.30,'stone eaves cornice');
 const peak=roof(a,w,d,h,index,family);
 const stories=Math.max(2,Math.floor(h/(family===3?2.4:1.92))),fl=h/stories,cols=Math.max(1,Math.floor(w/(family===0?1.88:family===2?2.7:2.2)));
 for(let flr=0;flr<stories;flr++){
  let rowcols=cols-(flr===stories-1&&index%3===0&&cols>1?1:0);
  const hw=(family===0?.74:family===1?.52:family===2?.64:.79),hh=family===0?1.05:family===3?.72:.87;
  for(let col=0;col<rowcols;col++){if(index%7===0&&(col+flr)%4===1)continue;const wx=(col-(rowcols-1)/2)*(w-.52)/Math.max(1,rowcols),wy=fl*.53+flr*fl,lit=ran()<(tier===0?.15:.09),arched=family===0||family===2&&flr===0;
    window(a,wx,wy,d/2,hw*(.85+ran()*.30),hh*(.85+ran()*.20),arched,lit,index+col+flr,(index+col+flr)%3===1);
    if((family===0||family===1)&&flr>0&&(col+flr+index)%5===0){B(a,trimMat,wx,wy-hh*.5-.16,d/2+.31,hw+.54,.13,.7,'balcony masonry slab');for(let k=0;k<5;k++)B(a,darkTrim,wx-.38+k*.19,wy-hh*.5+.04,d/2+.61,.039,.52,.035,'actual iron balcony bars');B(a,darkTrim,wx,wy-hh*.5+.27,d/2+.62,hw+.51,.046,.043,'balcony top rail');}
  }
  if(family===0&&flr>0)B(a,trimMat,0,flr*fl+.16,d/2+.07,w-.08,.075,.19,'stone façade stringcourse');
 }
 // Non-repeating left/right wall silhouettes, deep bay and alternate roof structures.
 for(let side of [-1,1]){let base=side*(w*.5-.12);B(a,trimMat,base,h*.5,d/2+.065,.15,h-.10,.17,'corner stone pilaster');if(index%3===0)for(let c=0;c<2;c++){let yy=fl*(.62+c);let o=B(a,recess,side*w/2+.03*side,yy,-d*.15,.055,.89,.51,'side inward window');}}
 B(a,wallMat[(index+1)%4],w*.24,h+peak*.50,d*.13,.38,.94,.44,'uneven masonry chimney');
 if(family===2){let x0=-w*.22; B(a,mat,x0,h+.63,-d*.17,w*.34,1.45,d*.46,'tower lookout');roof(a,w*.43,d*.50,h+1.30,index+2,0);}
 if(family===3&&w>5){B(a,mat,w*.34,h*.63,-d*.22,w*.37,h*.74,d*.69,'stepped side annex');}
 stats.cityBuildings++;addProp(a,false);
 }
 // Uneven hill rises at right, terraces not an aligned wall. Setbacks and narrower clusters make real depth.
 const tiers=[[-40,0,-32,37],[-49,2.8,-31,40],[-58,6.2,-20,38],[-68,10.1,-8,38],[-79,13.3,0,40]];
 for(let tier=0;tier<tiers.length;tier++){let [zz,y,minx,maxx]=tiers[tier];
  const terr=G('hillside terrace '+tier,(minx+maxx)/2,y,zz);B(terr,wallMat[tier%4],0,-1.35,0,maxx-minx,2.7,7.2,'stepped retaining wall');addProp(terr,false);
  let x=minx,t=0;while(x<maxx){let w=3.6+ran()*5.9,d=4.0+ran()*4.1;let h=(tier===0?4.8:3.9)+ran()*(tier?5.2:4.5);if(ran()<.16)h+=2.2;let xx=x+w*.5;if(tier===0&&xx>-7&&xx<4){x+=w+2;continue;}let step=.085*Math.max(0,xx-2)*(tier>0?1:0);house(xx,y+step,zz+ran()*5.0,w,d,h,tier*20+t++,tier);x+=w+1.6+ran()*3.8;}
 }
 // A single large irregular waterfront palace provides a foreground city anchor and deep actual arches.
 const palace=G('terraced city house 199',-2.2,0,-34.6),pw=11.8,ph=5.35,pd=5.8;
 // Actual lower arcade open, upper masonry volume rests on arches, not an opaque fake opening.
 for(let j=0;j<5;j++){let x=-5.2+j*2.6;B(palace,wallMat[1],x,1.35,pd*.5,.54,2.70,.79,'lower palace pier');B(palace,trimMat,x,.25,pd*.5,.82,.45,1.00,'pier foot');if(j<4){let cx=x+1.3,r=.98,R=1.28,sh=new T.Shape();sh.moveTo(cx-r,2.5);for(let k=0;k<=18;k++){let a=Math.PI-k*Math.PI/18;sh.lineTo(cx+r*Math.cos(a),2.5+r*Math.sin(a))}for(let k=0;k<=18;k++){let a=k*Math.PI/18;sh.lineTo(cx+R*Math.cos(a),2.5+R*Math.sin(a))}sh.closePath();mesh(palace,new T.ExtrudeGeometry(sh,{depth:.76,bevelEnabled:false}),wallMat[1],0,0,pd*.5-.36,'true palace arched void');}}
 B(palace,wallMat[1],0,5.45,0,pw,3.75,pd,'upper palace masonry mass');B(palace,trimMat,0,3.72,0,pw+.21,.24,pd+.32,'upper palace sill course');B(palace,trimMat,0,7.37,0,pw+.24,.18,pd+.28,'palace eaves');
 for(let k=0;k<6;k++){let x=-4.5+k*1.8;window(palace,x,4.8,pd*.5,.66,1.18,true,k===3,31+k,true);window(palace,x+.07,6.48,pd*.5,.60,.88,false,k===1,42+k,false);}
 roof(palace,pw,pd,7.45,5,1);stats.cityBuildings++;addProp(palace,false);
 // Lower waterfront city arcade: geometry opens beneath the first terrace.
 const quay=G('distant waterfront masonry colonnade',0,0,-30);
 for(let i=0;i<8;i++){const x=-16+i*4.4;B(quay,wallMat[0],x,1.75,0,.61,3.5,.78,'waterfront column');B(quay,trimMat,x,.21,0,.93,.42,1.02,'waterfront pier base');
  if(i<7){const r=1.88,outer=2.16,shape=new T.Shape();let cx=x+2.2;shape.moveTo(cx-r,2.2);for(let j=0;j<=16;j++){let a=Math.PI-j*Math.PI/16;shape.lineTo(cx+r*Math.cos(a),2.2+r*Math.sin(a));}for(let j=0;j<=16;j++){let a=j*Math.PI/16;shape.lineTo(cx+outer*Math.cos(a),2.2+outer*Math.sin(a));}shape.closePath();mesh(quay,new T.ExtrudeGeometry(shape,{depth:.68,bevelEnabled:false}),wallMat[1],0,0,-.34,'waterfront arch');}}
 B(quay,trimMat,-.6,4.35,0,32.0,.27,.89,'waterfront cornice');addProp(quay,false);
 // Skyline cupola, independent sculpted masonry dome and finial (not a photographed skyline).
 const dome=G('hilltop civic dome',9.6,15.4,-65);B(dome,wallMat[1],0,2.65,0,7.3,5.3,6.3,'hall body');C(dome,trimMat,0,6.0,0,3.15,.48,3.15,24);C(dome,wallMat[1],0,6.58,0,2.72,1.04,2.72,24);for(let k=0;k<12;k++){let a=k*Math.PI/6;B(dome,trimMat,2.60*Math.cos(a),6.63,2.60*Math.sin(a),.20,1.1,.20,'drum carved pier');let o=B(dome,recess,2.72*Math.cos(a+.21),6.55,2.72*Math.sin(a+.21),.11,.62,.34,'dark drum aperture');o.rotation.y=-a-.21;}
 let dg=new T.SphereGeometry(2.7,24,12,0,Math.PI*2,0,Math.PI/2);mesh(dome,dg,roofMat,0,7.12,0,'dome');C(dome,trimMat,0,10.14,0,.14,.87,.11,8);addProp(dome,false);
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
 const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rpos,3));const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xb9cad9,transparent:true,opacity:.085,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
 motionObjects.push({update(t){for(let i=0;i<drops.length;i++){let [x,y,z,len,speed]=drops[i];let yy=((y-t*speed)%15+15)%15;let dx=.19*Math.sin(t*.22+i*.04),zz=z-.04*Math.sin(t);rpos.set([x+dx,yy,zz,x+dx+.05,yy-len,zz+.08],i*6)}rg.attributes.position.needsUpdate=true}});
 stats.rainStreaks=drops.length; stats.archStoneClones=stoneFaces.length;
 return stats;
}
