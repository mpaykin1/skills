// Winter Night: contact wear and secondary motion on the real five machine types.
// Source host: Industry Atlas 8dba669c...; intentionally adds no donor-only geometry.
// Every new animation is evaluated from the shared scene time (also on isolated clones).
const WM={machines:0,repairPlates:0,paintLayers:0,pits:0,flakes:0,cracks:0,fasteners:0,fastenerTypes:{},hoses:0,chainLinks:0,suspendedLoads:0,flaps:0,motionTypes:{}};
const wmRoots=[],wmFastCache=new Map(),wmPrevFastGeo=foFastGeo;
Object.assign(foProfiles,{
 millScale:{metal:[66,76,94],oxide:[127,52,33],secondary:[31,38,42],rough:[.23,.97],rust:.38,streak:.86},
 redPrimer:{metal:[124,76,62],oxide:[97,39,24],secondary:[54,53,56],rough:[.33,.95],rust:.45,streak:.56},
 coldNickel:{metal:[174,191,199],oxide:[139,102,65],secondary:[66,88,108],rough:[.10,.76],rust:.69,streak:.29},
 agedRepair:{metal:[105,128,99],oxide:[157,81,37],secondary:[55,70,49],rough:[.29,.96],rust:.47,streak:.67}
});
Object.assign(foFastNames,{wmSocket:'Болт с глубоким шестигранным гнездом',wmCarriage:'Кареточный болт с квадратной шейкой',wmCountersunk:'Потайной винт с крестообразным гнездом',wmHammer:'Т-образный фундаментный болт',wmPeened:'Расклёпанная гранёная заклёпка'});
const wmFastKinds=Object.keys(foFastNames).filter(k=>k.startsWith('wm'));
function wmContour(sx,sy,seed,n=12){
 let sh=new T.Shape();for(let j=0;j<n;j++){let a=j/n*Math.PI*2,r=.72+.28*foRand(seed,j+19);let x=sx*.5*r*Math.cos(a),y=sy*.5*r*Math.sin(a);j?sh.lineTo(x,y):sh.moveTo(x,y);}sh.closePath();return sh;
}
function wmHole(sh,x,y,rx,ry,seed,n=8){let ph=new T.Path();for(let j=0;j<n;j++){let a=-j/n*Math.PI*2,r=.72+.28*foRand(seed,j+37),u=x+rx*r*Math.cos(a),v=y+ry*r*Math.sin(a);j?ph.lineTo(u,v):ph.moveTo(u,v);}ph.closePath();sh.holes.push(ph);}
function wmFastAnnulus(ro,n,ri,ni,h,y,cr=false){
 let s=new T.Shape();for(let j=0;j<n;j++){let a=j/n*Math.PI*2,x=ro*Math.cos(a),z=ro*Math.sin(a);j?s.lineTo(x,z):s.moveTo(x,z);}s.closePath();let p=new T.Path();
 if(cr){const u=ri,v=ri*.36,pts=[[-v,-u],[v,-u],[v,-v],[u,-v],[u,v],[v,v],[v,u],[-v,u],[-v,v],[-u,v],[-u,-v],[-v,-v]].reverse();pts.forEach((q,j)=>j?p.lineTo(...q):p.moveTo(...q));}
 else for(let j=0;j<ni;j++){let a=-j/ni*Math.PI*2,x=ri*Math.cos(a),z=ri*Math.sin(a);j?p.lineTo(x,z):p.moveTo(x,z);}
 p.closePath();s.holes.push(p);let g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y,0);return g;
}
foFastGeo=function(k,high=false){
 if(!wmFastKinds.includes(k))return wmPrevFastGeo(k,high);let key=k+':'+high;if(wmFastCache.has(key))return wmFastCache.get(key);let gg=[];
 const cyl=(rt,rb,h,y,n=16)=>{let a=new T.CylinderGeometry(rt,rb,h,n);a.translate(0,y,0);gg.push(a);},box=(x,y,z,w,h,d)=>{let a=new T.BoxGeometry(w,h,d);a.translate(x,y,z);gg.push(a);};
 if(k==='wmSocket'){
  cyl(1.04,1.04,.12,-.26,20);cyl(.84,.92,.32,-.08,18);gg.push(wmFastAnnulus(.92,20,.47,6,.58,.08));
 }else if(k==='wmCarriage'){
  cyl(.96,1.03,.13,-.24,18);let dome=new T.SphereGeometry(.99,20,10,0,Math.PI*2,0,Math.PI/2);dome.scale(1,.47,1);dome.translate(0,.03,0);gg.push(dome);box(0,-.07,0,1.12,.28,1.12);if(high)box(0,-.51,0,.84,.50,.84);
 }else if(k==='wmCountersunk'){
  cyl(.96,.42,.30,-.23,20);cyl(.95,.95,.07,-.05,24);gg.push(wmFastAnnulus(.96,24,.67,4,.19,-.01,true));
 }else if(k==='wmHammer'){
  box(0,.14,0,1.80,.61,.73);box(0,-.18,0,.78,.18,1.29);cyl(.74,.74,.10,-.34,20);
 }else{
  let a=new T.SphereGeometry(.98,11,7,0,Math.PI*2,0,Math.PI/2),p=a.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),r=1+.09*Math.sin(Math.atan2(z,x)*5.0);p.setXYZ(i,x*r,p.getY(i)*(.31+.04*Math.cos(Math.atan2(z,x)*3)),z*r);}a.computeVertexNormals();a.translate(0,-.01,0);gg.push(a);cyl(.98,1.01,.12,-.10,13);
 }
 if(high){
  if(k==='wmPeened'){cyl(.37,.36,1.69,-.91,15);let a=new T.SphereGeometry(.45,12,8);a.scale(1,.40,1);a.translate(0,-1.75,0);gg.push(a);}
  else{let top=k==='wmCarriage'?-.67:-.32,len=k==='wmHammer'?2.25:1.92;let y=top-len*.5;cyl(.39,.39,len,y,16);let pts=[];for(let j=0;j<=84;j++){let u=j/84,a=u*Math.PI*12;pts.push(V(.42*Math.cos(a),top-.06-u*(len-.15),.42*Math.sin(a)));}gg.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),84,.052,5,false));cyl(.39,.27,.16,top-len-.03,16);}
 }
 let geo=colMergeGeo(gg);geo.computeBoundingBox();wmFastCache.set(key,geo);return geo;
};
function wmFast(p,k,x,y,z,r,h,axis='z'){foFast(p,k,x,y,z,r,h,axis);WM.fasteners++;WM.fastenerTypes[k]=(WM.fastenerTypes[k]||0)+1;}
const wmPatchSets=[
 [[2.32,1.38,1.01,1.18,.69],[-2.2,1.21,-1.14,.86,.67]],
 [[-2.67,1.43,1.62,.70,1.05],[2.76,1.48,-1.38,.75,1.04]],
 [[-1.80,1.05,-1.4,.80,.52],[1.80,6.3,1.69,.66,.76]],
 [[-2.8,1.10,1.45,.70,.68],[2.78,1.19,-1.75,.80,.54]],
 [[-2.1,1.16,.99,.64,1.0],[2.08,5.4,1.12,.70,.74]]
];
function wmLayer(p,shape,mat,x,y,z,d,name){let geo=new T.ExtrudeGeometry(shape,{depth:d,steps:1,bevelEnabled:false});return deMesh(geo,mat,p,x,y,z,name);}
function wmCrack(p,a,b,w,z,m){let d=V(b[0]-a[0],b[1]-a[1],0),l=d.length();if(l<1e-5)return;let n=V(-d.y,d.x,0).multiplyScalar(w/l*.5),sh=new T.Shape();sh.moveTo(a[0]+n.x,a[1]+n.y);sh.lineTo(b[0]+n.x*.26,b[1]+n.y*.26);sh.lineTo(b[0]-n.x*.26,b[1]-n.y*.26);sh.lineTo(a[0]-n.x,a[1]-n.y);sh.closePath();let o=deMesh(new T.ShapeGeometry(sh),m,p,0,0,z,'Тонкая трещина защитного покрытия');o.castShadow=false;WM.cracks++;}
function wmRepair(g,desc,id){
 let [x,y,z,w,h]=desc,s=17+id*11,p=colGroup(g,'Многослойная латка и коррозия после ремонта',x,y,z+.084),seed=id%2;
 // Same physical service-panel positions as the host, offset from its actual .06 m extruded face.
 // Keep the already existing aperture x=.20w,y=.13h clear by working on the opposite half.
 const cx=-w*.18,cy=-h*.02,pw=w*.52,ph=h*.47;
 wmLayer(p,wmContour(pw,ph,s),foMaterial('millScale',seed),cx,cy,0,.029,'Стальная ремонтная накладка с неровным краем');WM.repairPlates++;
 let outer=wmContour(pw*.86,ph*.80,s+1),pitN=3;
 for(let j=0;j<pitN;j++)wmHole(outer,(j-1)*pw*.19,(j%2?1:-1)*ph*.065,pw*(.045+.012*foRand(s,j)),ph*(.084+.015*foRand(j,s)),s+3+j);
 wmLayer(p,outer,foMaterial('redPrimer',seed),cx,cy,.029,.012,'Ржавый слой под краской с настоящими углублениями');WM.pits+=pitN;WM.paintLayers++;
 let top=wmContour(pw*.55,ph*.58,s+11);wmHole(top,0,0,pw*.065,ph*.075,s+16,7);
 wmLayer(p,top,foMaterial('agedRepair',seed),cx-pw*.08,cy+ph*.08,.041,.008,'Старая зелёная грунтовка, участки отслоения');WM.pits++;WM.paintLayers++;
 // Flakes start tangent to the upper coating and curl away a few millimetres from the substrate.
 for(let j=0;j<3;j++){let a=wmLayer(p,wmContour(pw*.18,ph*.19,s+j+31,7),foMaterial(j%2?'coldNickel':'agedRepair',seed),cx+pw*(.07+.15*j),cy+ph*(j%2?-.23:.23),.039,.007,'Приподнятая чешуйка покрытия');a.rotation.x=(j%2?-1:1)*(.09+.11*foRand(s,j));a.rotation.y=(j-1)*.10;WM.flakes++;}
 const dark=foMaterial('black',seed);for(let j=0;j<3;j++){let a=[cx-pw*.13+j*pw*.09,cy-ph*.12+foRand(s,j)*ph*.12],b=[a[0]+pw*.09,a[1]-ph*.16],c=[b[0]-pw*.035,b[1]-ph*.09];wmCrack(p,a,b,.006,.051,dark);wmCrack(p,b,c,.003,.051,dark);}
 // Fasteners physically seat at the patch perimeter; different head families are not material-only.
 for(let j=0;j<4;j++){let xx=cx+(j%2?1:-1)*pw*.30,yy=cy+(j<2?1:-1)*ph*.27,k=wmFastKinds[(id+j)%wmFastKinds.length];wmFast(p,k,xx,yy,.039,.036+.008*foRand(s,j),.032+.007*foRand(j,s));}
 p.userData.wmRepair=true;foFastFlush();for(let child of p.children)if(child.isInstancedMesh){let k=child.userData.foFastener;child.material=foMaterial(k==='wmPeened'?'millScale':k==='wmHammer'?'redPrimer':'coldNickel',seed);}
 // Keep one compact batch per material, preserving the original component ranges for detail inspection.
 batchLocal(p);foDetails.push(p);
}
// Shared lightweight physical segment and sphere meshes, no geometry creation per frame.
const wmTubeSegment=new T.CylinderGeometry(1,1,1,9,1,false),wmJointGeo=new T.SphereGeometry(1,8,5),wmLinkGeo=(()=>{let a=new T.TorusGeometry(.073,.017,7,14);a.scale(1.23,.87,1);return a;})();
const wmTmpD=new T.Object3D(),wmAxis=V(0,1,0),wmXAxis=V(1,0,0);
function wmInstances(p,name,geo,m,n){let a=new T.InstancedMesh(geo,m,n);a.userData.pickName=name;a.castShadow=true;a.receiveShadow=true;a.frustumCulled=false;p.add(a);return a;}
function wmFitting(p,x,y,z){colCyl(p,foMaterial('coldNickel',0),x,y,z,.073,.105,'z','Штуцер гибкой магистрали');colRing(p,foMaterial('millScale',0),x,y,z+.06,.071,.014,'z','Обжимная манжета');}
function wmHose(p,name,r=.044,n=14){let a=colGroup(p,'Гибкая шланговая магистраль');a.name=name;a.userData.wmHose={r,n};let m=foMaterial('black',1);const seg=wmInstances(a,'Гибкий участок шланга',wmTubeSegment,m,n);seg.name='wmHoseSeg';const bend=wmInstances(a,'Поворот гибкой магистрали',wmJointGeo,m,n+1);bend.name='wmHoseJoint';WM.hoses++;return a;}
function wmHoseTick(group,A,B,bulge,phase){
 let {r,n}=group.userData.wmHose,seg=group.getObjectByName('wmHoseSeg'),joints=group.getObjectByName('wmHoseJoint'),P=A.clone(),len=0,maxOffset=0;let point=(u)=>{let v=A.clone().lerp(B,u),s=Math.sin(Math.PI*u),ripple=.018*Math.sin(phase*2.2-u*8)*s;v.z+=bulge*s+ripple;v.y-=.10*s;return v;};
 for(let j=0;j<=n;j++){let u=j/n,Q=point(u);wmTmpD.position.copy(Q);wmTmpD.quaternion.identity();wmTmpD.scale.setScalar(r);wmTmpD.updateMatrix();joints.setMatrixAt(j,wmTmpD.matrix);if(j){let d=Q.clone().sub(P),l=d.length();len+=l;wmTmpD.position.copy(P).lerp(Q,.5);wmTmpD.quaternion.setFromUnitVectors(wmAxis,d.normalize());wmTmpD.scale.set(r,l+.012,r);wmTmpD.updateMatrix();seg.setMatrixAt(j-1,wmTmpD.matrix);}maxOffset=Math.max(maxOffset,Q.distanceTo(A.clone().lerp(B,u)));P.copy(Q);}
 seg.instanceMatrix.needsUpdate=joints.instanceMatrix.needsUpdate=true;seg.boundingSphere=joints.boundingSphere=null;seg.boundingBox=joints.boundingBox=null;return {length:len,startError:point(0).distanceTo(A),endError:point(1).distanceTo(B),maxOffset};
}
function wmBuildMotion(g,type){
 if(type===0){let slide=g.getObjectByName('coSlide');wmFitting(g,2.30,2.48,1.91);wmFitting(slide,0,.15,.25);wmHose(g,'wmPumpHose',.048,16);WM.motionTypes.pump='flexible piston feedback hose';}
 else if(type===1){
  const p=colGroup(g,'Шарнир вибрирующей инспекционной заслонки',2.99,3.12,1.54);p.name='wmFanPivot';colRod(p,foMaterial('millScale',0),[0,-.30,-.02],[0,.30,-.02],.057,.057,'Палец и кронштейн заслонки');
  let flap=colGroup(p,'Ненесущий подвижный лист заслонки');flap.name='wmFanFlap';colPlate(flap,foMaterial('agedRepair',1),.15,0,.024,.29,.64,.035,'Погнутая крышка воздушного канала');colRod(flap,foMaterial('coldNickel',1),[.27,-.28,.050],[.27,.30,.05],.014,.014,'Сколотая блестящая кромка');for(let y of [-.21,.20])wmFast(flap,'wmCountersunk',.05,y,.052,.032,.031);foFastFlush();WM.flaps++;WM.motionTypes.fan='airflow hinge with bounded vibration';
 }
 else if(type===2){
  let crane=g.getObjectByName('foCrane'),hook=crane?.getObjectByName('foCraneHook');if(hook){let p=colGroup(hook,'Подъёмная стропа и подвешенный ремонтный груз',.24,-.18,0);p.name='wmCraneLoad';for(let j=0;j<4;j++){let a=deMesh(wmLinkGeo,foMaterial('millScale',1),p,0,-.10-j*.13,0,'Отдельное звено грузовой стропы');a.rotation.z=Math.PI/2;a.rotation.y=j%2?Math.PI/2:0;}
   let load=colGroup(p,'Подвесной литой ремонтный груз',0,-.69,0);colCyl(load,foMaterial('millScale',1),0,.07,0,.13,.26,'y','Проушина груза');colBox(load,foMaterial('agedRepair',0),0,-.13,0,.42,.34,.32,'Литой короб груза');for(let j=0;j<4;j++)wmFast(load,j%2?'wmCarriage':'wmSocket',j%2?.14:-.14,j<2?.015:-.26,.18,.038,.036);foFastFlush();WM.chainLinks+=4;WM.suspendedLoads++;}
  WM.motionTypes.hoist='crane pendulum and taut exact-length cable';
 }
 else if(type===3){
  let p=colGroup(g,'Свисающая предохранительная цепь ограждения конвейера',0,0,0);p.name='wmDrumChain';let n=33;let a=wmInstances(p,'Звено предохранительной цепи',wmLinkGeo,foMaterial('millScale',0),n);a.name='wmChainMesh';p.userData.wmN=n;
  for(let x of [-2.14,2.14]){colRing(p,foMaterial('coldNickel',1),x,.96,-2.78,.085,.023,'z','Анкерная проушина цепи');colRod(p,foMaterial('millScale',1),[x,.96,-2.78],[x,.83,-2.56],.038,.043,'Крепление к внешней раме конвейера');}
  WM.chainLinks+=n;WM.motionTypes.drum='external slack chain; never alters belt phase';
 }
 else {
  let gate=g.getObjectByName('coGate');wmFitting(g,2.13,4.13,1.43);wmFitting(gate,1.60,.77,.29);wmHose(g,'wmGateHose',.041,18);
  WM.motionTypes.gate='lubrication hose follows gate travel with fixed terminal fittings';
 }
}
function wmEnhance(g){
 if(!g?.userData.colossus||g.userData.wmBuilt||window.__mapDonorOnly)return;g.userData.wmBuilt=true;let type=g.userData.colType??0;
 wmRoots.push(g);WM.machines++;wmPatchSets[type]?.forEach((p,i)=>wmRepair(g,p,type*2+i));wmBuildMotion(g,type);
 // Initialize transform-only details before any pick; scene tick establishes the true shared phase.
}
function wmSwing(t,kind){return (.072*Math.sin(t*(kind===2?.79:1.14)+.8)+.030*Math.sin(t*.33+1.7));}
function wmTick(g,t,r){
 if(!g.userData.wmBuilt||!r)return null;let type=g.userData.colType??0,q=lfCycle(t-type*.9),result={kind:r.kind};
 if(type===0){
  let a=V(2.30,2.48,1.97),b=g.getObjectByName('coSlide').position.clone().add(V(0,.15,.31)),hose=g.getObjectByName('wmPumpHose');result.hose=wmHoseTick(hose,a,b,.22+.054*q.pressure,r.angle);
 }
 else if(type===1){
  let a=g.getObjectByName('wmFanFlap');a.rotation.y=.11+.035*q.flow*Math.sin(5*r.angle)+.018*Math.sin(2.1*r.angle+.6);result.flapAngle=a.rotation.y;
 }
 else if(type===2){
  let p=g.getObjectByName('foCrane'),h=p?.getObjectByName('foCraneHook'),c=p?.getObjectByName('foCraneCable'),a=p?.getObjectByName('foCraneTrolley');if(h&&c&&a){
   // Prior crane solver already evaluated trolley and cable length. Secondary pendulum uses its exact same anchor and length.
   let A=V(a.position.x,-.33,0),L=c.scale.y,theta=wmSwing(t,2),phi=.043*Math.sin(t*.51+.6),D=V(Math.sin(theta)*Math.cos(phi),-Math.cos(theta)*Math.cos(phi),Math.sin(phi)).normalize(),B=A.clone().addScaledVector(D,L);
   h.quaternion.setFromUnitVectors(V(0,-1,0),D);let off=V(0,.16,0).applyQuaternion(h.quaternion);h.position.copy(B).sub(off);let actual=colSetRod(c,A,B);result.craneLength=L;result.craneLengthError=Math.abs(actual-L);result.anchorError=h.position.clone().add(off).distanceTo(B);result.swing=[theta,phi];let load=h.getObjectByName('wmCraneLoad');if(load)load.rotation.z=.043*Math.sin(t*.87+.2);
  }
 }
 else if(type===3){
  let p=g.getObjectByName('wmDrumChain'),a=p.getObjectByName('wmChainMesh'),n=p.userData.wmN,phase=r.angle,flow=r.conveyorFlow??0,curve=u=>V(-2.14+4.28*u,.96-.19*Math.sin(Math.PI*u)+.016*flow*Math.sin(Math.PI*u)*Math.sin(phase*6+u*8),-2.78+.036*flow*Math.sin(Math.PI*u)*Math.sin(phase*3-u*4));
  let A=curve(0),B=curve(1);for(let j=0;j<n;j++){let u=(j+.5)/n,v=curve(u),d=curve(Math.min(1,u+.002)).sub(curve(Math.max(0,u-.002))).normalize();wmTmpD.position.copy(v);wmTmpD.quaternion.setFromUnitVectors(wmXAxis,d);if(j%2)wmTmpD.rotateX(Math.PI/2);wmTmpD.scale.set(1,1,1);wmTmpD.updateMatrix();a.setMatrixAt(j,wmTmpD.matrix);}a.instanceMatrix.needsUpdate=true;a.boundingSphere=a.boundingBox=null;result.chainAnchors=[A.toArray(),B.toArray()];result.chainMid=curve(.5).toArray();result.linkCount=n;
 }
 else{
  let a=V(2.13,4.13,1.49),b=g.getObjectByName('coGate').position.clone().add(V(1.60,.77,.35)),hose=g.getObjectByName('wmGateHose');result.hose=wmHoseTick(hose,a,b,.27+.032*Math.sin(r.angle*.22+.4),r.angle*.35);
 }return result;
}
const wmPrevTick=colTickOne;colTickOne=function(g,t){let r=wmPrevTick(g,t),s=wmTick(g,t,r);return s?{...r,secondary:s}:r;};
const wmPrevMachine=lfMachine;lfMachine=function(g){wmPrevMachine(g);wmEnhance(g);};
if(!window.__mapDonorOnly)for(let g of foRoots){wmEnhance(g);colTickOne(g,0);}
window.__wearMotion={
 state:()=>({...WM,roots:wmRoots.length,materials:[...foMaterials.keys()].filter(k=>/^(millScale|redPrimer|coldNickel|agedRepair)-/.test(k))}),
 phase:t=>wmRoots.map(g=>({name:g.userData.pickName,...colTickOne(g,t)})),
 fastGeometry:()=>wmFastKinds.map(k=>({kind:k,low:foFastGeo(k).attributes.position.count,high:foFastGeo(k,true).attributes.position.count,lowBounds:foFastGeo(k).boundingBox.getSize(V()).toArray(),highBounds:foFastGeo(k,true).boundingBox.getSize(V()).toArray()}))
};
