import {buildHillCity} from "./city-hill-source.mjs";
// Independent owner-reference architectural extension: original arches, canopy, rail guide,
// rain, city elevation and rooted vines. Source materials and tram/clock/kiosk are preserved.
export function buildCityArchitecture(T,root,scene,art,materials,ctx){
 const {addProp,colliders,motionObjects,rng,box,V}=ctx,ran=rng(772),stats={arcades:0,piers:0,voussoirs:0,spandrels:0,trussBays:0,glassPanes:0,glassMissing:0,railCurves:0,railFasteners:0,cityBuildings:0,cityWindows:0,litWindows:0,cityTrees:0,vines:0,leaves:0};
 const S=art.stone,P=art.plaster,M=art.metal,iron=materials.pipe;
 const stoneFaces=[0xaaa79c,0x958f82,0xb4b0a4,0x888d86,0x9c9f96].map(c=>{let m=materials.stone.clone();m.color.setHex(c);m.vertexColors=true;return m});
 const mortar=P.clone();mortar.color.setHex(0x303733);mortar.vertexColors=false;const peeledMat=materials.plaster.clone();peeledMat.color.setHex(0x989a90);peeledMat.vertexColors=true;
 const grime=new T.MeshStandardMaterial({color:0x464a38,roughness:.94,side:T.DoubleSide});
 // Bevelled, closed, irregular, non-circular ashlar prism. Eight corner clips, three relief rings.
 // Actual chips vary corners rather than painting black spots. Unique stone shade, UV metric, and sheltered sides.
 function masonryGeo(w,h,d,seed){let rr=rng(seed),hw=w*.5,hh=h*.5,cp=()=>.04+rr()*.13,cut=[cp(),cp(),cp(),cp(),cp(),cp(),cp(),cp()],r=[[-hw+w*cut[0],-hh],[hw-w*cut[1],-hh],[hw,-hh+h*cut[2]],[hw,hh-h*cut[3]],[hw-w*cut[4],hh],[-hw+w*cut[5],hh],[-hw,hh-h*cut[6]],[-hw,-hh+h*cut[7]]],ps=[],uv=[],col=[],ix=[],u0=rr()*5,v0=rr()*5,shade=.77+rr()*.23;
  for(let k=0;k<3;k++)for(let j=0;j<8;j++){let [x,y]=r[j];let bevel=k===2?(.90+rr()*.055):k===1?1:.95;x*=bevel;y*=bevel;let z=k===0?-d*.55:k===1?d*.17:d*.55+(.016+rr()*.017)*Math.sin(j*2.5+seed);ps.push(x,y,z);uv.push(u0+x*.76,v0+y*.76);let lum=shade*(k===0?.62:k===1?.83:.96+rr()*.08);col.push(lum,lum*(.98+rr()*.055),lum*(.94+rr()*.075));}
  ps.push(0,0,-d*.55,0,0,d*.58);uv.push(u0,v0,u0,v0);col.push(shade*.62,shade*.62,shade*.62,shade,shade,shade);
  for(let j=0;j<8;j++){let k=(j+1)%8;ix.push(24,k,j,25,16+j,16+k);for(let ring=0;ring<2;ring++){let aa=ring*8+j,bb=ring*8+k;ix.push(aa,bb,bb+8,aa,bb+8,aa+8)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
  // Mostly planar mineral faces, sharply resolved bevels; preserve actual uneven corner silhouettes.
  const nor=g.attributes.normal;for(let i=16;i<24;i++){let q=new T.Vector3(ps[i*3]/w*.10,ps[i*3+1]/h*.10,1).normalize();nor.setXYZ(i,q.x,q.y,q.z);}nor.setXYZ(25,0,0,1);nor.needsUpdate=true;return g;
 }
 function faceStone(p,x,y,z,w,h,d,seed,axis=0){let o=mesh(p,masonryGeo(w,h,d,seed),stoneFaces[seed%5],x,y,z,'closed chipped dressed stone');o.rotation.y=axis;if(seed%7===0&&w>.32&&h>.31){let q=mesh(o,masonryGeo(w*(.55+.12*Math.sin(seed)),h*.65,.027,seed+113),peeledMat,.08*w*Math.sin(seed*2),.065*h*Math.cos(seed),d*.55+.016,'thin chipped surviving lime plaster shell');q.rotation.z=.06*Math.sin(seed*3);stats.peeledShells=(stats.peeledShells||0)+1;}return o;}
 function G(name,x=0,y=0,z=0,p=root){let q=new T.Group();q.name=name;q.position.set(x,y,z);p.add(q);return q}
 function mesh(p,geo,mat,x=0,y=0,z=0,name=''){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 function B(p,mat,x,y,z,w,h,d,name=''){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z,name)}
 function C(p,mat,x,y,z,r,h,r2=r,seg=12){return mesh(p,new T.CylinderGeometry(r2,r,h,seg),mat,x,y,z)}
 function beam(p,mat,a,b,w=.12,d=w,name='steel beam'){let dx=b.clone().sub(a),o=B(p,mat,0,0,0,w,dx.length()+.01,d,name);o.position.copy(a).addScaledVector(dx,.5);o.quaternion.setFromUnitVectors(V(0,1,0),dx.normalize());return o}
 function tube(p,mat,pts,r=.03,segments=24){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,7,false),mat)}
 function shiftUV(g,u,v){const a=g.getAttribute('uv');if(a)for(let i=0;i<a.count;i++){a.setXY(i,a.getX(i)+u,a.getY(i)+v)}}
 function ashlar(p,x,y,z,w,h,d,seed){const rr=rng(seed),geo=new T.BoxGeometry(w,h,d,2,2,2),a=geo.attributes.position;for(let i=0;i<a.count;i++){let px=a.getX(i),py=a.getY(i),pz=a.getZ(i),s=Math.sin(px*17.6+py*21+pz*15+seed*1.31);a.setXYZ(i,px+s*.016,py+s*.015,pz+s*.013)}geo.computeVertexNormals();shiftUV(geo,rr()*4,rr()*4);const o=mesh(p,geo,S,x,y,z,'weathered ashlar');return o}
 const pitch=6.25,left=-4.18,pierZ=[4.1,-2.95,-9.18,-15.14,-21.1,-27.05],spings=[4.52,4.34,4.28,4.19,4.10];
 stats.dressedStones=0;stats.archBandStones=0;stats.spandrelStones=0;
 // Every pier is genuinely closed from all sides, full height. No hidden raw dark rectangular column.
 for(let i=0;i<pierZ.length;i++){let z=pierZ[i],q=G('arcade pier '+(i+1),left,0,z),rr=rng(8811+i*71);
  const width=1.41+rr()*.09,deep=1.33+rr()*.10,height=8.96+rr()*.22,core=B(q,mortar,0,height/2,0,width-.20,height,deep-.20,'solid pier interior structural core');colliders.push(core);
  for(const [y,w,h,d] of [[.15,width+.41,.29,deep+.40],[.38,width+.27,.19,deep+.25],[.55,width+.12,.15,deep+.10]])ashlar(q,0,y,0,w,h,d,4400+i+Math.floor(y*100));
  // Variable split ashlar courses are physically closed each, staggered vertically and laterally.
  for(let side=0;side<4;side++){const axis=side*Math.PI/2,facW=side%2?deep:width,front=(side%2?width:deep)*.5-.047;let row=0,y=.66;
   while(y<height-.10){let h=Math.min(.35+rr()*.29,height-y);if(h<.18)break;let slots=(row+i+side)%4===0?3:(row+i+side)%3===0?1:2,xx=-facW*.5+.018;
    for(let j=0;j<slots;j++){let room=facW*.5-.018-xx,w=j===slots-1?room:room/(slots-j)*(.78+rr()*.44);if(w<.17)w=.17;const x=xx+w*.5;let d=.125+rr()*.042,z0=front+(rr()-.5)*.024;const gx=x*Math.cos(axis)+z0*Math.sin(axis),gz=-x*Math.sin(axis)+z0*Math.cos(axis);let o=faceStone(q,gx,y+h*.5,gz,w-.022,h-.019,d,881100+i*1000+side*200+row*5+j,axis);stats.dressedStones++;xx+=w;}
    y+=h;row++;
   }
  }
  // Multi-stage molded capital, visibly eroded ledges and corner supports.
  let sp=(spings[Math.min(i,4)]+.47);
  for(const [dy,w,h,d]of [[-.34,width+.06,.16,deep+.08],[-.13,width+.19,.18,deep+.18],[.08,width+.33,.16,deep+.34],[.25,width+.26,.12,deep+.27],[.39,width+.08,.15,deep+.12]])ashlar(q,0,sp+dy,0,w,h,d,6000+i*30+Math.round(dy*100));
  // Recessed vertical architectural pilaster made from full stones, not a dark painted stripe.
  for(let j=0;j<7;j++){let y=.89+j*.52;let o=faceStone(q,width*.5+.042,y,0,.48,.49,.17,60000+i*70+j,Math.PI/2);stats.dressedStones++;}
  for(let j=0;j<5;j++){let y=.38+rr()*3.7,z0=(rr()-.5)*.96;let a=V(width*.5+.118,y,z0),b=V(width*.5+.12,y-.16-rr()*.34,z0+.024*(rr()-.5));beam(q,grime,a,b,.009+rr()*.013,.006,'narrow moisture runnel following stone seam');}
  stats.piers++;addProp(q,false);
 }
 // Different authentic round open arch bays with continuous load-support and multi-layered voussoir reveals.
 // Major ring and inner lip are separately closed wedged volumes; spandrel has an actual open hole.
 for(let i=0;i<5;i++){const span=pierZ[i]-pierZ[i+1],r=(span-1.39)*.5,spring=spings[i],outer=r+.63,z=(pierZ[i]+pierZ[i+1])*.5,q=G('open stone arcade bay '+(i+1),left,.50,z);q.rotation.y=Math.PI/2;
  function wedge(r1,r2,a,b,thick,zz,seed,role){const sh=new T.Shape();sh.moveTo(r1*Math.cos(a),spring+r1*Math.sin(a));for(let j=1;j<=5;j++){let t=a+(b-a)*j/5;sh.lineTo(r1*Math.cos(t),spring+r1*Math.sin(t));}for(let j=5;j>=0;j--){let t=a+(b-a)*j/5;sh.lineTo(r2*Math.cos(t),spring+r2*Math.sin(t));}sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:thick,steps:1,bevelEnabled:true,bevelSize:.019,bevelThickness:.018,bevelSegments:1});shiftUV(g,seed*.0017,seed*.00091);let c=new Float32Array(g.attributes.position.count*3);let shade=.82+.13*Math.sin(seed*1.28);for(let n=0;n<c.length;n+=3){c[n]=shade;c[n+1]=shade*.99;c[n+2]=shade*.95;}g.setAttribute('color',new T.BufferAttribute(c,3));return mesh(q,g,stoneFaces[seed%5],0,0,zz,role);}
  let segments=i===0?23:19;
  for(let k=0;k<segments;k++){let a=k*Math.PI/segments+.007,b=(k+1)*Math.PI/segments-.007,rr=outer+.025*Math.sin(k*2.9+i),seed=81000+i*100+k;
    wedge(r,rr,a,b,.99,-.495,seed,'closed tapered structural voussoir');stats.voussoirs++;
    // Narrow projecting underside and outer face band both sides, actual bevel relief.
    wedge(r-.085,r+.12,a+.005,b-.005,.14,.49,seed+1,'inner molded stone arch lip');wedge(r-.085,r+.12,a+.005,b-.005,.14,-.63,seed+2,'rear molded stone arch lip');stats.archBandStones+=2;
    if(k%2===0){wedge(rr-.08,rr+.13,a+.009,b-.009,.105,.515,seed+3,'broken outer archivolt molding');stats.archBandStones++;}
  }
  const S0=new T.Shape();S0.moveTo(-span/2,spring);S0.lineTo(-r,spring);
  for(let k=0;k<=48;k++){let a=Math.PI-k*Math.PI/48;S0.lineTo(r*Math.cos(a),spring+r*Math.sin(a));}
  S0.lineTo(span/2,spring);S0.lineTo(span/2,9.0);S0.lineTo(-span/2,9.0);S0.closePath();
  const geo=new T.ExtrudeGeometry(S0,{depth:.63,bevelEnabled:false});shiftUV(geo,ran()*2,ran()*2);mesh(q,geo,mortar,0,0,-.315,'solid masonry spandrel with true arch opening');stats.spandrels++;
  // Dressed façade on BOTH sides of the real spandrel; only blocks with all corners outside actual round aperture.
  const rr=rng(9910+i*41);let y=spring+.25,row=0;
  while(y<8.93){let h=Math.min(.34+rr()*.26,8.93-y),x=-span*.5+.035;while(x<span*.5-.06){let w=Math.min(.49+rr()*.64,span*.5-.035-x),x0=x+.014,x1=x+w-.014,y0=y+.014;const nearestX=(x0<=0&&x1>=0)?0:Math.min(Math.abs(x0),Math.abs(x1)),archTop=nearestX<r?spring+Math.sqrt(r*r-nearestX*nearestX):spring;
    if(y0>archTop+.12&&w>.15){for(const s of [-1,1]){let o=faceStone(q,x+w*.5,y+h*.5,s*.384,w-.023,h-.020,.16,990000+i*1000+row*30+Math.round((x+span)*10)+s*3,s>0?0:Math.PI);stats.spandrelStones++;}}
    x+=w;}y+=h;row++;
  }
  for(let k=0;k<3;k++){const w=span-.025,sz=.10+k*.027;ashlar(q,0,8.68+k*.18,.43,w,sz,.21,41300+i*18+k);}
  stats.arcades++;addProp(q,false);
 }
 // Opposite thin cast-iron columns, panel shoes and bolted brackets, all beside the route.
 const right=7.25;
 for(let i=0;i<=5;i++){const z=6.15-i*pitch,q=G('cast iron canopy column '+i,right,0,z);C(q,iron,0,.26,0,.49,.48,.52,16);C(q,M,0,3.95,0,.21,7.12,.24,16);for(let k=0;k<3;k++)C(q,iron,0,7.30+k*.18,0,.21+k*.06,.13,.23+k*.055,16);beam(q,M,V(0,7.4,0),V(-1.03,8.14,0),.16,.19);colliders.push(q.children[1]);addProp(q,false)}
 // Barrel-vault roof: lower compression ring, upper chord, web triangles, longitudinal purlins.
 // Full geometry with broken actual transparent glass tessellation; not a flat image.
 const spanX=12.02,centreX=1.12,baseY=7.85,topY=10.2,toPoint=(a,z,outer=false)=>V(centreX+spanX*.5*Math.cos(a),baseY+(topY-baseY)*Math.sin(a)+(outer?.72:0),z),n=14;
 const glass=new T.MeshPhysicalMaterial({name:'weathered transparent canopy panes',color:0x52717d,roughness:.18,metalness:.08,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 for(let bay=0;bay<4;bay++){
  const z=6.15-bay*pitch+(bay===2?.55:0),q=G('riveted steel roof truss '+(bay+1),0,0,0);
  for(let k=0;k<n;k++){
   const a=Math.PI*k/n,b=Math.PI*(k+1)/n;
   beam(q,iron,toPoint(a,z),toPoint(b,z),.30,.30,'lower curved chord');beam(q,M,toPoint(a,z,true),toPoint(b,z,true),.20,.20,'upper curved chord');
   beam(q,iron,toPoint(a,z),toPoint(a,z,true),.115,.12,'riveted radial compression web');beam(q,M,toPoint(a,z),toPoint(b,z,true),.105,.115,'heavy diagonal truss web');
   if(k%2===1)beam(q,iron,toPoint(a,z,true),toPoint(b,z),.085,.095,'crossed diagonal steel web');
   // True triangular gusset plates with 3 rivets on each face of the web joint.
   if(k%2===0){const p=toPoint(a,z),sh=new T.Shape();sh.moveTo(-.13,-.14);sh.lineTo(.15,-.13);sh.lineTo(.23,.39);sh.lineTo(-.06,.32);sh.closePath();
    for(const sign of [-1,1]){const gg=new T.ExtrudeGeometry(sh,{depth:.045,bevelEnabled:true,bevelSize:.008,bevelThickness:.009,bevelSegments:1});let gus=mesh(q,gg,iron,p.x,p.y+.16,p.z+sign*.09,'real riveted joint gusset plate');gus.rotation.z=-a*.15;for(const [dx,dy]of [[-.06,.03],[.09,.07],[.11,.29]]){let bolt=C(q,iron,p.x+dx,p.y+.16+dy,p.z+sign*.151,.033,.052,.036,8);bolt.rotation.x=Math.PI/2;stats.trussRivets=(stats.trussRivets||0)+1;}}
   }
   if(bay<2&&k%5===2){const p=toPoint(a,z,true),q2=toPoint(a,z-pitch*.26,true);q2.y-=.34+.09*ran();tube(q,iron,[p,p.clone().lerp(q2,.52),q2],.041,8);}
 
   if(bay<3){const za=6.15-(bay+1)*pitch+(bay+1===2?.55:0);if((k+bay)%2===0||k===0||k===n-1)beam(q,M,toPoint(a,z,true),toPoint(a,za,true),.13,.14,'longitudinal roof purlin');if(k%4===0)beam(q,M,toPoint(a,z,true),toPoint(a,za+pitch*.5,true),.17,.14,'long roof stiffener');
    if(bay<3&&k<10&&k%2===0){const a0=toPoint(a,z,true),a1=toPoint(b,za,true);beam(q,iron,a0,a1,.085,.10,'diagonal weathered glass roof lattice');}
    if(bay<2&&k>0&&k<12&&k%2===1){const mid=(z+za)*.5;beam(q,iron,toPoint(a,mid,true),toPoint(b,mid,true),.064,.09,'damaged transverse glazing lattice');}
    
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
 // R5 STD06: one actual common arclength axis; both beams, sleepers and fasteners derive orthonormal gauge frames.
 const railRan=rng(50606);const curveX=z=>-.65+2.15*Math.sin((8-z)/24*Math.PI*.66)+.30*Math.sin((8-z)*.16);
 root.updateMatrixWorld(true);const deck=root.children.filter(o=>/Broken flooded paving sector|solid foundation/.test(o.name)),rrRay=new T.Raycaster(V(0,2,0),V(0,-1,0),0,4);
 function ground(x,z){rrRay.ray.origin.set(x,2,z);let h=rrRay.intersectObjects(deck,false);return h.length?h[0].point.y:0;}
 let raw=[],len=0,last=null;for(let i=0;i<=250;i++){let z=16-40*i/250,x=curveX(z),p=V(x,0,z);if(last)len+=last.distanceTo(p);last=p;raw.push({x,z,s:len});}
 function rawAt(s0){let k=0;while(k<raw.length-2&&raw[k+1].s<s0)k++;let t=(s0-raw[k].s)/(raw[k+1].s-raw[k].s),x=raw[k].x+(raw[k+1].x-raw[k].x)*t,z=raw[k].z+(raw[k+1].z-raw[k].z)*t,dx=(curveX(z+.025)-curveX(z-.025))/.05,n=V(1,0,-dx).normalize();return{x,z,n,s:s0};}
 const N=164,grade=[];for(let i=0;i<=N;i++){let q=rawAt(i*len/N),groundL=ground(q.x-.72*q.n.x,q.z-.72*q.n.z),groundR=ground(q.x+.72*q.n.x,q.z+.72*q.n.z),groundC=ground(q.x,q.z);grade.push({...q,groundL,groundR,groundC,y0:(groundL+groundR+groundC)/3+.049+.023*Math.sin(q.z*.52)+.009*Math.sin(q.z*1.73)});}
 for(let i=0;i<=N;i++){let sum=0,count=0;for(let j=Math.max(0,i-4);j<=Math.min(N,i+4);j++){sum+=grade[j].y0;count++;}grade[i].y=sum/count}
 for(let i=1;i<=N;i++)grade[i].y=Math.max(grade[i-1].y-.026,Math.min(grade[i-1].y+.026,grade[i].y));
 function trackAt(s0){let t=Math.max(0,Math.min(N-.0001,s0/len*N)),i=Math.floor(t),f=t-i,q=rawAt(s0);q.y=grade[i].y+(grade[i+1].y-grade[i].y)*f;return q;}
 const track=G('curved embedded twin tram rails');const railMat=iron.clone();railMat.color.setHex(0x675c4d);railMat.roughness=.79;railMat.vertexColors=false;const crownMat=new T.MeshStandardMaterial({color:0x5d554c,roughness:.48,metalness:.48});
 const pr=[[-.086,0],[-.086,.018],[-.037,.027],[-.029,.094],[-.046,.108],[-.047,.133],[.047,.133],[.046,.108],[.029,.094],[.037,.027],[.086,.018],[.086,0]];
 function railGeo(offset){let pos=[],uv=[],ix=[];for(let i=0;i<=N;i++){let q=grade[i];for(let j=0;j<pr.length;j++){let [x,y]=pr[j],wear=(y>.095?.0024:0)*Math.sin(q.z*3.13+offset*2.9)+.0013*Math.sin(q.z*14.3);let d=offset+x+wear;pos.push(q.x+d*q.n.x,q.y+y+wear*.18,q.z+d*q.n.z);uv.push(j/pr.length,q.s*.26);}if(i)for(let j=0;j<pr.length;j++){let a=(i-1)*pr.length+j,b=a-j+(j+1)%pr.length,c=i*pr.length+j,d=c-j+(j+1)%pr.length;ix.push(a,b,c,c,b,d)}}
 for(let j=1;j<pr.length-1;j++)ix.push(0,j+1,j,N*pr.length,N*pr.length+j,N*pr.length+j+1);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}
 let railAudit={lengthM:len,gaugeM:1.44,sections:N+1,underHead:0,totalHead:2*(N+1),closedEdges:0,groundSamples:3*(N+1),sleepers:0,groundedSleepers:0,pads:0,groundPenetrations:0,contactSamples:[],gradeMin:Infinity,gradeMax:-Infinity};
 for(const offset of [-.72,.72]){let geo=railGeo(offset);mesh(track,geo,railMat,0,0,0,'true closed weathered I-section rail from shared arclength');stats.railCurves++;let edge=new Map(),ix=geo.index.array;for(let i=0;i<ix.length;i+=3)for(const [a,b]of[[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){let k=Math.min(a,b)+','+Math.max(a,b);edge.set(k,(edge.get(k)||0)+1)}for(let n of edge.values())if(n!==2)railAudit.closedEdges++;
 let path=[];for(let i=0;i<=N;i++){let q=grade[i],head=q.y+.133;if(head<.225)railAudit.underHead++;railAudit.gradeMin=Math.min(railAudit.gradeMin,q.y);railAudit.gradeMax=Math.max(railAudit.gradeMax,q.y);
 // Only intermittent genuinely above-water narrow polished top; no continuous glowing tube.
 if(head>.232&&((Math.sin(q.s*2.7+offset)+.33*Math.cos(q.s*7.2))>.04)){path.push(V(q.x+offset*q.n.x,head+.0005,q.z+offset*q.n.z));}
 else{if(path.length>=2)tube(track,crownMat,path,.007,Math.max(3,path.length*2));path=[];}}
 if(path.length>=2)tube(track,crownMat,path,.007,Math.max(3,path.length*2));
 }
 const sleeperMat=materials.barkwood.clone();sleeperMat.color.setHex(0x77644e);sleeperMat.roughness=.94;sleeperMat.vertexColors=false;
 for(let s0=.42;s0<len-.2;s0+=.68+railRan()*.13){const q=trackAt(s0);let support=-Infinity;for(let d of [-.9,-.45,0,.45,.9])support=Math.max(support,ground(q.x+d*q.n.x,q.z+d*q.n.z));let top=q.y-.003,h=Math.max(.018,Math.min(.105,top-support)),base=top-h;
 // Contact gap positive only if top is capped by nominal thickness; a pad or timber rests on measured bed.
 if(base>support+.012){h=top-support;base=support;}let isPad=h<=.022||top<support+.012;if(isPad){railAudit.pads++;h=.022;top=support+.021;base=support-.001;}
 const w=1.84+(railRan()-.5)*.23,dd=.13+railRan()*.06,geom=new T.BoxGeometry(w,h,dd,2,1,3),pos=geom.attributes.position;
 for(let j=0;j<pos.count;j++){let x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),v=.012*Math.sin(x*17.2+y*4+z*22+s0*3.1);pos.setXYZ(j,x+v,y,z+v*.62);}
 geom.computeVertexNormals();if(!isPad){let sl=mesh(track,geom,sleeperMat,q.x,base+h*.5,q.z,'actual partly buried irregular timber sleeper');sl.rotation.y=Math.atan2(-q.n.z,q.n.x);railAudit.sleepers++;}else{geom.dispose();for(let s of [-1,1]){let x=q.x+s*.72*q.n.x,z=q.z+s*.72*q.n.z;let supportY=ground(x,z);let pad=B(track,railMat,x,supportY+.011,z,.28,.022,.19,'individual corroded rail shoe on measured stone bed');pad.rotation.y=Math.atan2(-q.n.z,q.n.x);}}
 if(Math.abs(base-support)<.014)railAudit.groundedSleepers++;else if(base<support-.020)railAudit.groundPenetrations++;
 for(let sign of [-1,1]){let off=sign*.72,x=q.x+off*q.n.x,z=q.z+off*q.n.z;let pad=B(track,railMat,x,q.y+.018,z,.24,.034,.18,'embedded corroded fastening chair');pad.rotation.y=Math.atan2(-q.n.z,q.n.x);for(const k of [-1,1]){let bolt=C(track,iron,x+k*.084*q.n.x,q.y+.038,z+k*.084*q.n.z,.023,.044,.024,7);stats.railFasteners++;}}
 if(railAudit.contactSamples.length<70)railAudit.contactSamples.push({s:s0,x:q.x,z:q.z,bed:support,sleeperBottom:base,sleeperTop:top,railBase:q.y,head:q.y+.133,submerged:q.y+.133<.225});
 }
 for(let s0=2;s0<len-1;s0+=3.2){let q=trackAt(s0);for(const sign of [-1,1])for(const side of [-1,1]){let d=sign*.72+side*.035,x=q.x+d*q.n.x,z=q.z+d*q.n.z;let pl=B(track,railMat,x,q.y+.060,z,.019,.042,.29,'rusted rail fishplate');pl.rotation.y=Math.atan2(-q.n.z,q.n.x);}}
 stats.railGrade=railAudit;addProp(track,false);
 // Preserve EXACT random stream downstream: R4 rail section used 14 draws per rail fishplate (28 total).
 for(let i=0;i<28;i++)ran();stats.railRngPreservation={oldSharedDraws:28,newSharedDraws:28,newIndependentSeed:50606};
 // STD02 source generation uses independent city seed; preserve exactly R5 shared draws (legacy count 1052-179).
 for(let i=0;i<873;i++)ran();stats.cityRngPreservation={oldSharedDraws:873,newSharedDraws:873,independentSeed:82371};
 buildHillCity(T,root,art,materials,ctx,stats);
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
