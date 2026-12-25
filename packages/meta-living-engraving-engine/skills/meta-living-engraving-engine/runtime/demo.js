// Original test world: Wind Abbey on a dry ochre ridge. No borrowed game geometry, marks or music.
(function(){
'use strict';
const T=THREE,R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.appendChild(R.domElement);
const S=new T.Scene();S.background=new T.Color(0xc7a88c);
const C=new T.PerspectiveCamera(46,1,.08,130),look=new T.Vector3(),up=new T.Vector3(0,1,0);
const mat=(paper,ink,density,seed,shade=0)=>METAEngraving.make(T,{paper,ink,density,seed,shade,air:0xc7a88c,fog:.012});
const stone=mat(0xd4b48a,0x272324,7,1),dark=mat(0x786d57,0x241e24,9,2,.05),gold=mat(0xe0bf84,0x593c2b,8,3),wood=mat(0x9e6948,0x301d22,9,4,.08),leaf=mat(0x586e5e,0x222f27,8,5),sand=mat(0xc2a67b,0x574534,5,7),copper=mat(0xb66b4f,0x4f2a27,12,8);
const sceneObjects=[],animated=[],solids=[],seed=27;
function rnd(i){let x=Math.sin(i*91.37+seed*44.21)*45387.11;return x-Math.floor(x)}
function group(name,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);g.userData.pickName=name;S.add(g);sceneObjects.push(g);return g;}
function mesh(p,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;}
function box(p,w,h,d,m,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(p,r1,r2,h,m,x,y,z,n=12){return mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function rod(p,a,b,r,m){let A=new T.Vector3(...a),B=new T.Vector3(...b),q=mesh(p,new T.CylinderGeometry(r*.82,r,A.distanceTo(B),7),m);q.position.copy(A).lerp(B,.5);q.quaternion.setFromUnitVectors(up,B.sub(A).normalize());return q;}
function H(x,z){return -1.2+.56*Math.sin(x*.42)+.37*Math.cos(z*.47)+.17*Math.sin(x*.98+z*.65)}
let ground=group('Рельеф: охристый перевал'),geo=new T.PlaneGeometry(52,52,112,112);geo.rotateX(-Math.PI/2);let a=geo.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,H(a.getX(i),a.getZ(i)));geo.computeVertexNormals();mesh(ground,geo,sand);
function foundation(p,x,z,w,d,h){box(p,w,h,d,dark,x,h*.5-.8,z)}
function column(p,x,z,h){let b=cyl(p,.34,.42,h,stone,x,h*.5,z,10);b.rotation.y=.38;cyl(p,.56,.56,.22,dark,x,.11,z,10);cyl(p,.58,.43,.32,gold,x,h-.15,z,10);}
let tower=group('Ветровая обсерватория',0,0,0);
foundation(tower,0,0,5.6,5.6,.56);
for(let k=0;k<5;k++){
 let z=0,y=.75+k*1.18,s=4.3-k*.27;
 // Layered horizontal seams and offset blocks, not a painted facade.
 box(tower,s,1.10,s,stone,0,y,z);
 for(let i=0;i<4;i++){let aa=i*Math.PI/2,ox=Math.sin(aa)*(s*.5+.08),oz=Math.cos(aa)*(s*.5+.08);
  let sill=box(tower,.93,.14,.22,dark,ox,y-.36,oz);sill.rotation.y=aa;
  let pane=box(tower,.54,.65,.08,dark,ox,y,oz);pane.rotation.y=aa;
  let trim=box(tower,.82,.15,.22,gold,ox,y+.40,oz);trim.rotation.y=aa;
 }
 box(tower,s+.18,.10,s+.18,gold,0,y+.58,z);
}
for(let x of [-2.1,2.1])for(let z of [-2.1,2.1])column(tower,x,z,5.5);
let roof=cyl(tower,.15,2.45,2.2,copper,0,6.65,0,8);
for(let x of [-1.25,1.25])for(let z of [-1.25,1.25])cyl(tower,.10,.18,.9,dark,x,6.3,z,8);
let rotor=new T.Group();rotor.position.set(0,5.5,2.05);tower.add(rotor);
cyl(rotor,.28,.28,.5,gold,0,0,0).rotation.x=Math.PI/2;
for(let k=0;k<6;k++){
 let g=new T.Group();g.rotation.z=k*Math.PI/3;rotor.add(g);
 box(g,.19,2.05,.14,wood,0,1.03,0);
 let wing=box(g,.92,1.72,.09,gold,.40,1.42,-.025);wing.rotation.z=-.12;
 for(let i=0;i<7;i++)box(g,.87,.04,.14,dark,.40,.65+i*.24,.02);
}
animated.push(t=>rotor.rotation.z=t*.35);
let bridge=group('Каменная аркада');
for(let i=0;i<5;i++){
 const x=-10+i*2.5;
 box(bridge,2.48,.25,2.7,stone,x,.17,4.6);
 for(let z of [3.5,5.7]){
  column(bridge,x-1.20,z,2.5);
  let ar=new T.TorusGeometry(1.17,.16,7,20,Math.PI);mesh(bridge,ar,stone,x,1.13,z);
  box(bridge,2.52,.12,.29,wood,x,.35,z);
 }
}
for(let i=0;i<28;i++){
 let x=(rnd(i+15)-.5)*35,z=(rnd(i+71)-.5)*29;
 if(Math.hypot(x,z)<6|| (z>2&&z<7&&x<1&&x>-13))continue;
 let g=group('Кривое дерево',x,H(x,z),z),h=2.2+rnd(i+90)*2;
 const b=[(rnd(i+21)-.5)*.75,h,(rnd(i+56)-.5)*.6];rod(g,[0,0,0],b,.14,wood);
 for(let j=0;j<5;j++){
  let ag=j*2.399+i*.6,by=h*(.48+j*.10),ex=Math.cos(ag)*(1.05+rnd(i*7+j)*.60),ez=Math.sin(ag)*(1.05+rnd(i*7+j+9)*.4);
  rod(g,[b[0]*.6,by,0],[ex,by+.7,ez],.075,wood);
  let lt=mesh(g,new T.IcosahedronGeometry(.72+rnd(i*7+j+8)*.26,1),leaf,ex,by+.8,ez);lt.scale.set(1.25,.68,1.08);lt.rotation.set(ag,.2,j*.4);
 }
 animated.push(t=>g.rotation.z=.017*Math.sin(t*.83+i*.53));
}
for(let i=0;i<30;i++){let x=(rnd(i+229)-.5)*36,z=(rnd(i+313)-.5)*34;if(Math.hypot(x,z)<5)continue;let g=group('Камень',x,H(x,z),z);let o=mesh(g,new T.DodecahedronGeometry(.20+rnd(i+421)*.6),dark,0,.08,0);o.scale.set(1.3,.62,.85);o.rotation.y=i*1.3}
let satellite=group('Ветровой маяк',7,H(7,-4),-4);cyl(satellite,.50,.9,2.8,stone,0,1.4,0,8);cyl(satellite,.90,.90,.16,gold,0,2.72,0,8);cyl(satellite,.05,.74,1.0,copper,0,3.42,0,8);
let t=0,last=0,seek=false,inspect=null,down=null,az=.5,el=.36,rad=6,picked=0,frames=0;
const rc=new T.Raycaster();
function resize(){C.aspect=innerWidth/Math.max(1,innerHeight);C.updateProjectionMatrix();R.setSize(innerWidth,innerHeight,false);}
addEventListener('resize',resize);resize();
function inspectTarget(g){const bb=new T.Box3().setFromObject(g);if(bb.isEmpty())return;const size=bb.getSize(new T.Vector3());let center=bb.getCenter(new T.Vector3()),max=Math.max(size.x,size.y,size.z);inspect={g,center,phase:t};az=.5;el=.4;rad=Math.max(.8,max*2.0);picked++}
R.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,az,el};R.domElement.setPointerCapture(e.pointerId)});
R.domElement.addEventListener('pointermove',e=>{if(!down||!inspect)return;az=down.az-(e.clientX-down.x)*.009;el=Math.max(-.15,Math.min(1.25,down.el+(e.clientY-down.y)*.007))});
R.domElement.addEventListener('pointerup',e=>{if(!down)return;let drag=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(drag>7)return;if(inspect){inspect=null;return;}rc.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),C);let hits=rc.intersectObjects(sceneObjects,true);for(let h of hits){let p=h.object;while(p.parent&&p.parent!==S)p=p.parent;if(p!==ground&&p.userData.pickName){inspectTarget(p);break}}});
R.domElement.addEventListener('wheel',e=>{if(inspect){rad=Math.max(.5,Math.min(60,rad*Math.exp(e.deltaY*.001)));e.preventDefault()}},{passive:false});
function frame(u){
 for(let f of animated)f(u);
 if(inspect){let q=inspect.center;C.position.set(q.x+rad*Math.cos(el)*Math.sin(az),q.y+rad*Math.sin(el),q.z+rad*Math.cos(el)*Math.cos(az));look.copy(q)}
 else{let a=u*.14+.43,r=C.aspect<1?17.2:13.8;C.position.set(r*Math.sin(a),5.8+Math.sin(u*.13)*1.1,r*Math.cos(a));look.set(0,2.4,0)}
 C.lookAt(look);R.render(S,C);frames++;
}
function tick(now){if(!last)last=now;let dt=Math.min(.05,(now-last)/1000);last=now;if(!seek&&!inspect)t+=dt;frame(t);requestAnimationFrame(tick)}
window.__engraving={seek:(u)=>{seek=true;t=u;inspect=null;frame(t);return window.__engraving.state()},resume:()=>{seek=false;last=0},state:()=>({version:METAEngraving.version,phase:t,objects:sceneObjects.length,animated:animated.length,triangles:R.info.render.triangles,calls:R.info.render.calls,renderer:R.capabilities.isWebGL2?'WebGL2':'WebGL1',frames,picked,inspect:inspect?.g.userData.pickName??null,rotor:rotor.rotation.z}),setHatch:(v)=>{for(let m of [stone,dark,gold,wood,leaf,sand,copper])m.uniforms.uHatch.value=v;frame(t);}};
requestAnimationFrame(tick);
})();
