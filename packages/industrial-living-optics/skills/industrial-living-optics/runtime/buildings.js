// Winter Night industrial district: three mechanically distinct buildings on the
// already accepted hall footprints. Add-on only; no new route placement or cutaway.
const IB={built:0,types:{},assemblies:0,fasteners:0,lampCount:0,animated:[],heights:[],rejects:[],clearance:[]};
const ibRoots=[],ibDynamics=[];
const ibM=(kind,i=0)=>foMaterial(kind,i%2);
function ibAssembly(p,n,x=0,y=0,z=0){const g=colGroup(p,n,x,y,z);g.userData.foundryNetwork=true;g.userData.ibFeature=true;IB.assemblies++;return g;}
function ibFast(p,kind,x,y,z,r=.052,h=.045,axis='z'){foFast(p,kind,x,y,z,r,h,axis);IB.fasteners++;}
function ibFastRadial(p,kind,x,y,z,a,r=.029,h=.026){
 let groups=foFastenerLoads.get(p);if(!groups){groups={};foFastenerLoads.set(p,groups);}let aMat=groups[kind]??=[],o=new T.Object3D();o.position.set(x,y,z);o.quaternion.setFromUnitVectors(V(0,1,0),V(Math.cos(a),0,Math.sin(a)));o.scale.set(r,h,r);o.updateMatrix();aMat.push(o.matrix.clone());FO.fasteners[kind]=(FO.fasteners[kind]||0)+1;IB.fasteners++;
}
function ibCircularBolts(p,x,y,z,r,n,axis='y',seed=0){
 for(let j=0;j<n;j++){let a=(j+.5)*Math.PI*2/n,u=r*Math.cos(a),v=r*Math.sin(a),kind=['flange','rivet','cotter','double','eye','castle','square'][((j+seed)*3+j)%7];if(axis==='y')ibFast(p,kind,x+u,y,z+v,.043,.045,'y');else if(axis==='z')ibFast(p,kind,x+u,y+v,z,.043,.045,'z');else ibFast(p,kind,x,y+u,z+v,.043,.045,'x');}}
function ibLamp(p,x,y,z,color){let q=colLight(p,x,y,z,color);IB.lampCount++;return q;}
function ibBatch(p){return batchLocal(p);}
function ibFan(p,x,y,z,r,i=0){
 let g=ibAssembly(p,'Дутьевой вентилятор котла',x,y,z);
 let shell=colGroup(g,'Литой кожух вентилятора');colCyl(shell,ibM('black',i),0,0,-.10,r,.26,'z','Кожух');colRing(shell,ibM('pitted',i),0,0,.07,r*.94,.085,'z','Кольцо корпуса');colRing(shell,ibM('brushed',i),0,0,.18,r*.84,.029,'z','Кромка защитного кольца');ibCircularBolts(shell,0,0,.16,r*.94,12,'z',i);ibBatch(shell);
 let turn=colGroup(g,'Крыльчатка дутьевого вентилятора',0,0,.105);turn.name='ibBoilerRotor'+i;turn.userData.ibMotion='boilerFan';turn.userData.ibPhase=i;
 for(let k=0;k<6;k++){let a=k*Math.PI/3+Math.PI/10;let o=colBox(turn,ibM(k%2?'chipped':'brushed',i),Math.cos(a)*r*.47,Math.sin(a)*r*.47,0,r*.58,r*.17,.07,'Лопасть вентилятора');o.rotation.z=a+.22;}
 colCyl(turn,ibM('brass',i),0,0,0,.16,.16,'z','Ступица ротора');ibBatch(turn);ibDynamics.push(turn);
 let cage=colGroup(g,'Решётка безопасности');for(let j=0;j<6;j++){let a=j*Math.PI/3;colRod(cage,ibM('black',0),[0,0,.27],[r*.85*Math.cos(a),r*.85*Math.sin(a),.27],.025,.025,'Защитный пруток');}ibBatch(cage);return g;
}
function ibBoiler(g){
 const shell=ibAssembly(g,'Котельная — два паровых котла и вытяжка');
 for(let i=0;i<2;i++){
  let x=i?1.93:-1.93,z=-1.53,r=.77+i*.08,body=ibAssembly(shell,'Клёпаный котёл №'+(i+1),x,0,z);
  let vessel=colGroup(body,'Герметичный корпус котла');
  colCyl(vessel,ibM(i?'chipped':'pitted',i),0,1.43,0,r,2.12,'y','Цилиндрический барабан котла',r,28);
  colCyl(vessel,ibM('black',i),0,.34,0,r*.83,.22,'y','Опорное кольцо котла',r);
  colCyl(vessel,ibM('zincSalt',i),0,2.67,0,r,.38,'y','Закрытая коническая крышка',r*.51);
  for(let y of [.59,1.29,2.29,2.52]){colRing(vessel,ibM(y===1.29?'brushed':'orange',i),0,y,0,r+.015,.049,'y','Обруч усиления котла');ibCircularBolts(vessel,0,y+.04,0,r+.04,12,'y',i);}
  colCyl(vessel,ibM('black',i),0,1.35,r+.02,.43,.16,'z','Закрытая крышка люка');colRing(vessel,ibM('brushed',i),0,1.35,r+.12,.42,.038,'z','Фланец люка');ibCircularBolts(vessel,0,1.35,r+.15,.36,10,'z',i);colRod(vessel,ibM('brass',i),[-.16,1.36,r+.24],[.16,1.36,r+.24],.035,.035,'Рукоятка люка');ibBatch(vessel);
  ibFan(body,0,.60,r+.04,.31,i);
  let y=2.48;colPipe(body,[[.34,y,-.35],[.45,y,-.75],[.45,y+.20,-1.10],[.45,y+.48,-1.22]],.12,ibM('zincSalt',i),'Отвод пара к наружной трубе');
 }
 // Rear vertical stacks remain outside the stairs and decks. Both are supported
 // by anchored base blocks, strapped to the existing structural storeys.
 for(let i=0;i<2;i++){
  let x=i?2.27:-2.27,z=-2.76,H=i?10.95:11.48,pipe=ibAssembly(shell,'Дымовая труба №'+(i+1),x,0,z);
  let p=colGroup(pipe,'Секционная стальная дымовая труба');
  colBox(p,coConcrete,0,.25,0,.64,.50,.58,'Бетонный фундамент трубы');
  colCyl(p,ibM('pitted',i),0,(H+.50)*.5,0,.28,H-.50,'y','Корпус дымовой трубы',.24,28);
  for(let y of [1.10,2.84,5.75,7.95,H-.32]){let r=.27-.026*y/H;colRing(p,ibM('brushed',i),0,y,0,r,.032,'y','Стяжной фланец');ibCircularBolts(p,0,y+.04,0,r+.03,8,'y',i);if(y<8){colRod(p,ibM('black'),[-.37,y,-.02],[-.37,y,.32],.038,.038,'Скоба крепления трубы');colRod(p,ibM('black'),[.37,y,-.02],[.37,y,.32],.038,.038,'Скоба крепления трубы');}}
  // Open chimney mouth is functional exterior vent, not a cutaway of a vessel.
  deMesh(new T.CylinderGeometry(.31,.23,.31,24,1,true),ibM('black',i),p,0,H+.08,0,'Верхнее открытое устье');colRing(p,ibM('zincSalt',i),0,H+.24,0,.31,.035,'y','Край дымовой трубы');ibBatch(p);
 }
 // Sloping roof strip and vent purlins give this building a unique silhouette.
 let roof=ibAssembly(shell,'Кровля котельной с вытяжными гребнями');
 for(let k=0;k<7;k++){let x=-2.95+k*.98;let o=colBox(roof,ibM(k%3?'pitted':'zincSalt',k),x,8.39,-1.48,.94,.115,1.88,'Скат кровли');o.rotation.x=-.18;}
 for(let z of [-2.24,-.66])colRod(roof,ibM('brushed',0),[-3.43,8.46,z],[3.43,8.46,z],.044,.044,'Угловая кромка крыши');ibBatch(roof);
 ibLamp(shell,-2.92,2.44,-.58,0xffb465);ibLamp(shell,2.92,2.44,-.58,0xffd4a1);
}
function ibFoundry(g){
 let shell=ibAssembly(g,'Литейный цех — мостовой кран и металлургические агрегаты');
 // Distinct three-bay sawtooth roof, rear strip only (front remains open).
 let roof=ibAssembly(shell,'Пилообразная кровля литейного цеха');
 for(let i=0;i<3;i++){
  let x=-3.42+i*2.28,L=2.20,rise=.94,z=-1.45,y=8.31;
  let a=colBox(roof,ibM(i===1?'chipped':'pitted',i),x+L*.5,y+rise*.5,z,Math.hypot(L,rise),.12,1.92,'Скат высокого фонаря');a.rotation.z=Math.atan2(rise,L);
  let upper=colBox(roof,coWindow,x+L,y+rise*.5,z,.13,rise,1.88,'Закрытое остекление светового фонаря');
  for(let v of [-.82,-.22,.38,.83])colRod(roof,ibM('black',i),[x+L,y,z+v],[x+L,y+rise,z+v],.031,.031,'Стальной переплёт окна');
  for(let Z of [-2.33,-.55]){colRod(roof,ibM('black',i),[x,y,Z],[x+L,y+rise,Z],.063,.063,'Стропильная опора');colRod(roof,ibM('zincSalt',i),[x+L,y,Z],[x+L,y+rise,Z],.052,.052,'Стойка фонаря');}
 }
 ibBatch(roof);
 // The complete enclosed furnace has doors with lips, pipes and external controls.
 let furnace=ibAssembly(shell,'Закрытая литейная печь',0,0,-1.65),hot=colGroup(furnace,'Корпус и дверца печи');
 colBox(hot,coConcrete,0,.18,0,2.84,.36,1.32,'Огнеупорный фундамент');colBox(hot,ibM('black',1),0,1.20,0,2.60,1.74,1.22,'Корпус печи');colCyl(hot,ibM('pitted',0),0,2.10,0,.63,.45,'y','Вытяжной купол',.42);
 let trim=colGroup(hot,'Рамка герметичной дверцы',0,1.08,.68);colBox(trim,ibM('orange',0),0,0,0,1.88,1.14,.13,'Литая дверца');colPlate(trim,ibM('pitted',1),0,0,.10,1.60,.92,.11,'Рельефный лист дверцы');for(let y of [-.49,.49])for(let x=-.77;x<.79;x+=.22)ibFast(trim,'rivet',x,y,.18,.042,.04);for(let x of [-.84,.84])for(let y of [-.32,-.14,.14,.32])ibFast(trim,'square',x,y,.18,.047,.046);colRod(hot,ibM('brass',0),[-.30,1.08,.93],[.3,1.08,.93],.052,.052,'Термоизолированная рукоятка');ibBatch(hot);
 // Flues routed behind the working levels; closed conductor no flame gimmick.
 for(let s of [-1,1]){colPipe(furnace,[[s*.92,1.93,-.14],[s*1.11,2.23,-.29],[s*1.31,2.42,-.75]],.13,ibM('zincSalt',s>0?1:0),'Вытяжной канал печи');}
 // Gantry travels along actual rails. Pendulum pivot is trolley-mounted and each
 // rope endpoint is fixed to the load, with continuous geometric articulation.
 let crane=ibAssembly(shell,'Мостовой кран литейного цеха',0,7.46,.33);
 const rail=colGroup(crane,'Подкрановые рельсы и опоры');
 for(let z of [-.63,.63]){colIBeam(rail,[-3.28,0,z],[3.28,0,z],.25);colBox(rail,ibM('brushed',0),0,.20,z,6.56,.055,.13,'Полированная дорожка крана');for(let x of [-3,-1.5,0,1.5,3]){colBox(rail,ibM('black'),x,-.19,z,.23,.27,.32,'Кронштейн рельса');ibFast(rail,'flange',x,-.14,z-.18,.053,.045);}}
 ibBatch(rail);
 let trolley=colGroup(crane,'Подвижная тележка крана',0,0,0);trolley.name='ibFoundryTrolley';trolley.userData.ibMotion='craneTrolley';ibDynamics.push(trolley);
 let chassis=colGroup(trolley,'Рама тележки');colBox(chassis,ibM('chipped',1),0,.28,0,1.05,.30,1.42,'Рама каретки');colCyl(chassis,ibM('black',0),0,.39,0,.22,.62,'z','Корпус лебёдки');ibBatch(chassis);
 for(let s of [-1,1])for(let z of [-.63,.63]){let wheel=colGroup(trolley,'Колесо каретки',s*.38,.24,z);wheel.name='ibCraneWheel';wheel.userData.ibMotion='craneWheel';colCyl(wheel,ibM('brushed',0),0,0,0,.17,.13,'z','Колесо');colRing(wheel,ibM('pitted',0),0,0,.08,.143,.023,'z','Реборда колеса');ibBatch(wheel);ibDynamics.push(wheel);}
 let pend=colGroup(trolley,'Подвес лебёдки',0,.09,0);pend.name='ibCranePendulum';pend.userData.ibMotion='cranePend';ibDynamics.push(pend);
 for(let x of [-.07,.07])colRod(pend,ibM('brushed',0),[x,0,0],[x,-.77,0],.018,.018,'Натянутый канат');colBox(pend,ibM('pitted',1),0,-.85,0,.52,.14,.32,'Траверса');for(let x of [-.18,.18])colRing(pend,ibM('brass',0),x,-.95,0,.09,.021,'z','Крюк подъёмника');colCyl(pend,ibM('black',0),0,-1.08,0,.32,.18,'y','Подъёмная оснастка');ibBatch(pend);
 ibLamp(shell,-2.55,5.37,-1.12,0xffa25a);ibLamp(shell,2.55,2.35,-1.12,0xffcc90);
}
function ibWater(g){
 let shell=ibAssembly(g,'Водонапорный корпус — бак, насосная и магистраль');
 // Elevated closed tank supported on four real columns and cross-bracing.
 let tower=ibAssembly(shell,'Клёпаная водонапорная башня',0,0,-.85);
 let frame=colGroup(tower,'Опорная башня и диагональные фермы');
 for(let x of [-1.47,1.47])for(let z of [-1.40,1.40]){
  colBox(frame,ibM('black',0),x,8.14,z,.57,.18,.56,'Анкерная плита');colRod(frame,ibM('pitted',0),[x,8.20,z],[x*.85,9.32,z*.85],.112,.112,'Наклонная опорная колонна');for(let dx of [-.16,.16])for(let dz of [-.16,.16])ibFast(frame,'flange',x+dx,8.24,z+dz,.054,.045,'y');
 }
 for(let z of [-1.41,1.41]){colRod(frame,ibM('black',1),[-1.47,8.24,z],[1.15,9.27,z*.90],.07,.07,'Диагональ башни');colRod(frame,ibM('zincSalt',0),[1.47,8.24,z],[-1.15,9.27,z*.90],.067,.067,'Диагональ башни');}
 for(let x of [-1.42,1.42])colRod(frame,ibM('pitted',0),[x,8.23,-1.42],[x*.90,9.25,1.24],.065,.065,'Боковая связь башни');
 ibBatch(frame);
 let tank=ibAssembly(tower,'Цилиндрический клёпаный резервуар',0,0,0),body=colGroup(tank,'Герметичный корпус резервуара'),r=1.88;
 colCyl(body,ibM('chipped',0),0,10.31,0,r,2.18,'y','Вальцованный цилиндр',r,42);
 colCyl(body,ibM('pitted',1),0,9.08,0,r*.74,.35,'y','Закрытое нижнее днище',r);
 colCyl(body,ibM('zincSalt',0),0,11.54,0,r,.30,'y','Закрытая конусная крыша',r*.69);
 colCyl(body,ibM('pitted',1),0,11.77,0,.30,.17,'y','Верхняя крышка ревизионного люка');
 for(let y of [9.37,10.13,11.20]){colRing(body,ibM(y===10.13?'brushed':'pitted',0),0,y,0,r+.014,.047,'y','Стяжной пояс резервуара');ibCircularBolts(body,0,y+.04,0,r+.04,24,'y',Math.round(y));}
 // Longitudinal riveted seams distinct from the horizontal belts.
 for(let j=0;j<12;j++){let a=j*Math.PI/6,x=(r+.032)*Math.cos(a),z=(r+.032)*Math.sin(a);colRod(body,ibM(j%2?'iron':'zincSalt',j),[x,9.31,z],[x,11.31,z],.021,.021,'Вертикальный шов корпуса');for(let k=0;k<6;k++)ibFastRadial(body,'rivet',x,9.44+k*.308,z,a);}
 ibBatch(body);
 let walk=ibAssembly(tower,'Кольцевая обслуживающая площадка'),p=colGroup(walk,'Решётчатый настил с перилами');
 for(let j=0;j<24;j++){let a=(j+.5)*Math.PI/12,d=2.00;let o=colBox(p,ibM(j%5?'black':'brushed',0),d*Math.cos(a),9.28,d*Math.sin(a),.38,.095,.46,'Сектор настила');o.rotation.y=-a; if(j%2===0){colRod(p,ibM('iron',0),[2.20*Math.cos(a),9.30,2.20*Math.sin(a)],[2.20*Math.cos(a),10.02,2.20*Math.sin(a)],.028,.028,'Стойка кольцевых перил');}}
 for(let y of [9.66,10.03])colRing(p,ibM('brushed',0),0,y,0,2.20,.033,'y','Кольцевой пояс ограждения');ibBatch(p);
 let stair=ibAssembly(tower,'Лестница к верхней крышке бака');let s=colLadder(stair,1.53,1.20,8.12,3.44);s.rotation.y=-.83;ibBatch(stair);
 // External level indicator with visible vertical travel (no exposed liquid or cutaway).
 let gauge=ibAssembly(tower,'Наружный указатель уровня',0,0,1.95),rail=colGroup(gauge,'Направляющая шкала уровня');
 for(let x of [-.18,.18])colRod(rail,ibM('brushed',0),[x,9.52,0],[x,11.10,0],.025,.025,'Ось указателя');for(let j=0;j<9;j++)colBox(rail,ibM(j%2?'black':'zincSalt',0),.28,9.58+j*.18,.02,.16,.035,.05,'Деление шкалы');ibBatch(rail);
 let slider=colGroup(gauge,'Подвижный указатель уровня',0,10.13,0);slider.name='ibWaterLevel';slider.userData.ibMotion='waterLevel';colBox(slider,coRed,0,0,.055,.44,.095,.10,'Красный ползун уровня');ibBatch(slider);ibDynamics.push(slider);
 // Exterior downpipe remains behind the hall's rear wall and does not intersect stairs.
 let down=ibAssembly(shell,'Вертикальная водяная магистраль');colPipe(down,[[0,9.26,-.85],[0,8.90,-1.48],[0,8.55,-2.67],[0,7.85,-2.76],[0,2.50,-2.76],[0,1.97,-1.98]],.15,ibM('zincSalt',1),'Напорный трубопровод');
 let pump=ibAssembly(shell,'Насосная под водонапорной башней',0,0,-1.45),station=colGroup(pump,'Опорная станина насоса');colBox(station,coConcrete,0,.16,0,2.65,.32,1.29,'Фундамент насоса');colBox(station,ibM('chipped',1),-.71,.73,0,1.13,.73,.93,'Корпус электродвигателя');colCyl(station,ibM('pitted',0),.58,.88,0,.52,1.04,'x','Корпус напорного насоса');colCyl(station,ibM('brushed',0),.56,.88,.55,.34,.22,'z','Передний фланец насоса');ibCircularBolts(station,.56,.88,.68,.28,8,'z',1);colRod(station,ibM('brushed',0),[-.17,.73,0],[.07,.73,0],.15,.15,'Муфта вала');ibBatch(station);
 ibLamp(shell,-2.63,2.40,-1.10,0xbcddf4);ibLamp(shell,1.33,8.51,-1.0,0xadd8ff);
}
const ibKinds=[['Котельная двухбарабанная','boiler',ibBoiler],['Литейный цех мостового крана','foundry',ibFoundry],['Водонапорный корпус','waterTower',ibWater]];
function ibTick(t,roots=ibDynamics){
 const q=lfCycle(t),x=1.78*Math.sin(t*.24),dx=1.78*.24*Math.cos(t*.24);
 for(let o of roots){let k=o.userData.ibMotion;if(k==='boilerFan')o.rotation.z=lfTime(t,0)*(o.userData.ibPhase?1.30:1.05);else if(k==='craneTrolley')o.position.x=x;else if(k==='craneWheel')o.rotation.z=-x/.17;else if(k==='cranePend'){o.rotation.z=-.073*Math.sin(t*.24+.30);o.rotation.x=.017*Math.sin(t*.47);}else if(k==='waterLevel')o.position.y=9.61+q.pressure*1.42;}
 return{x,velocity:dx,pressure:q.pressure,level:9.61+q.pressure*1.42,fan:lfTime(t,0)*1.05};
}
// Refit the existing hall gallery to the complete new silhouette, without
// touching inspection controls. The passed center object is updated in place;
// the old lfHallButton's lookAt(center) therefore uses the true new centroid.
const ibPriorHallCamera=lfHallCamera;
lfHallCamera=function(g,center){
 if(!g.userData.ibType)return ibPriorHallCamera(g,center);
 g.updateWorldMatrix(true,true);S.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(g),sz=b.getSize(V());b.getCenter(center);if(typeof W!=='undefined')W.colGalleryFocus=center.clone();
 const corners=[];for(let x of [b.min.x,b.max.x])for(let y of [b.min.y,b.max.y])for(let z of [b.min.z,b.max.z])corners.push(V(x,y,z).sub(center));
 const front=V(0,0,1).transformDirection(g.matrixWorld),right=V(front.z,0,-front.x),up=V(0,1,0),ray=new T.Raycaster(),aspect=Math.max(.30,innerWidth/innerHeight),tanV=Math.tan((worldCam.fov||48)*Math.PI/360)*.86,tanH=tanV*aspect;
 const local=[V(0,sz.y*.51,0),V(-2.55,sz.y*.27,1.65),V(2.55,sz.y*.27,1.65),V(-1.85,sz.y*.72,.5),V(1.85,sz.y*.72,.5)],targets=local.map(p=>g.localToWorld(p)),external=foOccMeshes.filter(o=>{for(let a=o;a;a=a.parent)if(a===g)return false;return deVisible(o);});
 let best=null;for(let a of [.25,-.25,.60,-.60,1.05,-1.05,1.48,-1.48,2.1,-2.1,Math.PI])for(let e of [.22,.36,.54,.70]){
  let dir=front.clone().multiplyScalar(Math.cos(a)*Math.cos(e)).addScaledVector(right,Math.sin(a)*Math.cos(e)).addScaledVector(up,Math.sin(e)).normalize(),axisR=up.clone().cross(dir).normalize(),axisU=dir.clone().cross(axisR),r=17;
  for(let v of corners)r=Math.max(r,v.dot(dir)+Math.max(Math.abs(v.dot(axisR))/tanH,Math.abs(v.dot(axisU))/tanV));r=Math.min(68,r*1.035);
  let p=center.clone().addScaledVector(dir,r),blocked=0;
  for(let t of targets){let d=t.clone().sub(p),l=d.length();ray.set(p,d.normalize());ray.near=.12;ray.far=l-.23;if(ray.intersectObjects(external,false).length)blocked++;}
  let cost=100*blocked+Math.abs(a)*1.2+e*.75+r*.025;if(!best||cost<best.cost)best={p,blocked,cost,r};
  if(!blocked&&Math.abs(a)<.73)break;
 }
 LF.hallCameraBlocked=best?.blocked??5;IB.gallery={type:g.userData.ibType,blocked:LF.hallCameraBlocked,radius:best?.r||0,height:sz.y};return best?.p||ibPriorHallCamera(g,center);
};
function ibRefreshOcclusion(){foCacheOccluders();const seen=new Set(foOccMeshes);for(let g of lfHalls)g.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position&&!o.material?.transparent&&!o.material?.isShaderMaterial&&!seen.has(o)){seen.add(o);foOccMeshes.push(o);}});}
function ibBuildHall(g,index){
 if(g.userData.ibType||!ibKinds[index])return;
 let [name,k,fn]=ibKinds[index];g.userData.ibType=k;g.userData.pickName=name;g.name=name;
 fn(g);
 let b=new T.Box3().setFromObject(g),size=b.getSize(V()),center=b.getCenter(V());g.userData.ibWorldBounds={size:size.toArray(),center:center.toArray()};
 IB.heights.push({type:k,height:size.y});IB.types[k]=(IB.types[k]||0)+1;IB.built++;ibRoots.push(g);
}
function ibBuild(){
 if(window.__mapDonorOnly||typeof W==='undefined'||!W.ready||W.ibBuilt)return;W.ibBuilt=true;
 // Same accepted world-positioned support halls; additions remain within X ±3.60,
 // Z ±3.15, radial footprint <5.0 m, preserving the tested >=8.1m route clearance.
 for(let i=0;i<lfHalls.length;i++){let g=lfHalls[i],p=g.getWorldPosition(V()),clear=foRouteDistance(p.x,p.z);if(clear<8.1){IB.rejects.push({index:i,clear});continue;}ibBuildHall(g,i);IB.clearance.push({type:g.userData.ibType,clear,required:8.1});}
 colFlushBolts();foFastFlush();ibRefreshOcclusion();ibTick(W.t);
}
if(!window.__mapDonorOnly&&typeof W!=='undefined'&&window.__world){let prior=window.__world.finish;window.__world.finish=()=>{prior();ibBuild();worldDraw(W.t);};}
const ibRenderPrior=R.render.bind(R);R.render=function(s,c){if(!window.__mapDonorOnly&&typeof W!=='undefined'&&W.mode){if(s===S&&ibDynamics.length)ibTick(W.t);else if(typeof worldIso!=='undefined'&&s===worldIso&&typeof selectedRoot!=='undefined'&&selectedRoot){let clones=[];selectedRoot.traverse(o=>{if(o.userData.ibMotion)clones.push(o);});if(clones.length)ibTick(W.t,clones);}}return ibRenderPrior(s,c);};
window.__industrialBuildings={state:()=>({...IB,animated:ibDynamics.map(o=>({name:o.name,kind:o.userData.ibMotion,pos:o.position.toArray(),rot:o.rotation.toArray().slice(0,3)})),roots:ibRoots.map(g=>({type:g.userData.ibType,name:g.userData.pickName,bounds:g.userData.ibWorldBounds}))}),tick:ibTick};
