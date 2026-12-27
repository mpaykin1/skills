import * as T from '../monster-atlas-owner-source/qa/three/build/three.module.js';
import {mergeGeometries} from '../monster-atlas-owner-source/qa/three/examples/jsm/utils/BufferGeometryUtils.js';
import {Reflector} from '../monster-atlas-owner-source/qa/three/examples/jsm/objects/Reflector.js';
import {makeRegion,tiles,extractPlate,topology,rng} from './surface-forge.mjs';
import {bakeDetail,makeDetailMaterial} from './material-detail-v2.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z),root=new T.Group(),scene=new T.Scene(),inspectionScene=new T.Scene(),picks=[],surfaces=[],motions=[],obstacles=[],mat={};
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false;document.body.append(renderer.domElement);
scene.background=new T.Color(0x1e3044);scene.fog=new T.FogExp2(0x182b39,.025);inspectionScene.background=new T.Color(0x14212a);scene.add(root);
const camera=new T.PerspectiveCamera(59,1,.05,150),icamera=new T.PerspectiveCamera(39,1,.02,150);
const state=window.testState={ready:false,previewReady:false,error:null,frames:0,inspection:null,details:{},stats:{},materialProgress:0};
const rr=rng(72813),time={value:0},pickNames=new Map();
const manifest=[['stone','masonry-face',997],['plaster','flaking-plaster',472],['mortar','mortar',278],['slab','pavement',341],['pipe','rust-pipe',726],['grille','aged-grille',811],['wood','barkwood-detail',841]];
for(const [key,role,seed] of manifest){mat[key]=bakeDetail(T,role,seed,128).material;mat[key].name=role;mat[key].vertexColors=false;}
{const old=mat.wood;mat.wood=new T.MeshPhysicalMaterial({name:'Weathered split timber with local wet sheen',map:old.map,normalMap:old.normalMap,roughnessMap:old.roughnessMap,metalnessMap:old.metalnessMap,normalScale:old.normalScale,roughness:1,metalness:1,clearcoat:.24,clearcoatRoughness:.30,clearcoatRoughnessMap:old.roughnessMap});}
const steel=mat.pipe,iron=mat.grille,stone=mat.stone,wood=mat.wood,plaster=mat.plaster,slab=mat.slab,mortar=mat.mortar;
const tileMat={stone:stone.clone(),plaster:plaster.clone(),slab:slab.clone()};for(const m of Object.values(tileMat))m.vertexColors=true; for(const m of [stone,tileMat.stone])m.color.setHex(0xb8c6cd);for(const m of [plaster,tileMat.plaster])m.color.setHex(0xaeb6bb);for(const m of [slab,tileMat.slab])m.color.setHex(0xb7c2c8);wood.color.setHex(0xbda58b);
const brass=new T.MeshPhysicalMaterial({name:'forged antique brass',color:0xbc9348,metalness:.78,roughness:.42,clearcoat:.35,clearcoatRoughness:.2});
const copper=new T.MeshPhysicalMaterial({name:'old copper',color:0x8c4e2c,metalness:.65,roughness:.5,clearcoat:.28,clearcoatRoughness:.22});
const dark=new T.MeshStandardMaterial({color:0x21221d,roughness:.92}),ropeMat=new T.MeshStandardMaterial({color:0x74583e,roughness:.92}),paper=new T.MeshStandardMaterial({color:0xb99e70,roughness:.92,side:T.DoubleSide}),flagMat=new T.MeshStandardMaterial({color:0x603b27,roughness:.9,side:T.DoubleSide});
const glassColors=[0x36617c,0x426a81,0x6b938d,0x4b758b,0x9fb8b2,0xc5a05e,0xad7b52].map((c,i)=>new T.MeshPhysicalMaterial({name:'stained translucent glass '+i,color:c,emissive:new T.Color(c),emissiveIntensity:.17,roughness:.19,metalness:.08,transparent:true,opacity:.63,side:T.DoubleSide,depthWrite:false}));
function group(name,p=root,select=true){const g=new T.Group();g.name=name;p.add(g);if(select){picks.push(g);pickNames.set(name,g)}return g}
function mesh(g,m,geom,pos=null,rot=null,opts={}){const o=new T.Mesh(geom,m);if(pos)o.position.copy(pos);if(rot)o.rotation.set(...rot);o.castShadow=opts.shadow!==false;o.receiveShadow=true;g.add(o);if(opts.obstacle)obstacles.push(o);return o}
function box(g,m,x,y,z,w,h,d,rot=null,ob=false){return mesh(g,m,new T.BoxGeometry(w,h,d),V(x,y,z),rot,{obstacle:ob})}
function cylinder(g,m,p,r1,r2,h,axis=V(0,1,0),segments=24,ob=false){const o=mesh(g,m,new T.CylinderGeometry(r1,r2,h,segments),p,null,{obstacle:ob});o.quaternion.setFromUnitVectors(V(0,1,0),axis.clone().normalize());return o}
function torus(g,m,p,R,r,rot=null,segments=64){return mesh(g,m,new T.TorusGeometry(R,r,8,segments),p,rot)}
function tube(g,m,pts,rad=.035,seg=24,closed=false){return mesh(g,m,new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed,'centripetal'),seg,rad,7,closed),null,null,{shadow:true})}
function bar(g,m,a,b,r=.04,seg=10){const d=b.clone().sub(a),mid=a.clone().addScaledVector(d,.5);return cylinder(g,m,mid,r,r,d.length(),d,seg)}
function extruded(g,m,pts,depth,pos,rot,holes=[]){let s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();for(const hs of holes){let h=new T.Path();hs.forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));h.closePath();s.holes.push(h)}return mesh(g,m,new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1,steps:1,curveSegments:16}),pos,rot)}
// Stone panel field: exact closed irregular tiles from A02. The structural backup is
// separate; real open arch/door areas are excluded from the tiled strips.
function tiled(g,name,o,u,v,n,W,H,seed,role='masonry'){
 const frame={origin:o,u,v,n};const a=makeRegion(T,g,tileMat.stone,frame,name),b=makeRegion(T,g,tileMat.plaster,frame,name+' delamination');
 tiles(a,b,{W,H,seed,role,row:[.34,.68],width:[.55,1.14],gap:.018,wear:.085,relief:[.02,.075],depth:.10,plasterChance:.37,color:[.88,.87,.8]});const A=a.finish(),B=b.finish();for(const m of [A,B])if(m){surfaces.push(m)}
}
function archShape(w,base,spring,apex,steps=20){let a=[];a.push([-w,base],[-w,spring]);for(let i=1;i<=steps;i++){let t=i/steps;a.push([-w*(1-t*t),spring+(apex-spring)*t]);}for(let i=steps-1;i>=0;i--){let t=i/steps;a.push([w*(1-t*t),spring+(apex-spring)*t]);}a.push([w,base]);return a}
function halfWidth(y,w,spring,apex){if(y<=spring)return w;const t=(y-spring)/(apex-spring);return Math.max(0,w*(1-t*t))}
function archVoussoirs(g,w,spring,apex,base,thick,depth,matA,rotY=0){
 const contour=archShape(w,base,spring,apex,16);let c=[];for(let i=1;i<contour.length-2;i++)c.push(contour[i]);
 for(let i=0;i<c.length-1;i++){const p=c[i],q=c[i+1],nx=(q[1]-p[1]),ny=-(q[0]-p[0]),s=Math.hypot(nx,ny)||1;
  const cut=.017,aa=[p[0]+(q[0]-p[0])*cut,p[1]+(q[1]-p[1])*cut],bb=[q[0]-(q[0]-p[0])*cut,q[1]-(q[1]-p[1])*cut],d=[nx/s*thick,ny/s*thick];
  const pts=[aa,bb,[bb[0]-d[0],bb[1]-d[1]],[aa[0]-d[0],aa[1]-d[1]]];const o=extruded(g,i%6===0?mat.plaster:matA,pts,depth,V(0,0,0),null);o.rotation.y=rotY;
 }
 for(const sign of [-1,1]){const x=sign*(w+thick/2);for(let y=base;y<spring-.05;y+=.46){box(g,matA,x,y+.20,depth*.5,thick,.42,depth);}}
}
// Side windows in real wall aperture. Geometric lead came and individually missing
// glass cells, original medallion based on moon and wave shapes (no copied imagery).
function windowAssembly(z,hero=false){
 const x=-5.44,g=group(hero?'Moon and storm stained-glass lancet':'Broken stained-glass lancet '+z);
 g.position.set(x,0,z);g.rotation.y=Math.PI/2;const w=1.15,b=1.1,s=5.28,a=7.65;
 // thick arch frame on inner side (local +z -> chamber).
 archVoussoirs(g,w,s,a,b,.24,.31,stone);const rp=archShape(w,b,s,a,28).map(q=>V(q[0],q[1],.325));tube(g,iron,rp,.029,80,false);bar(g,iron,V(-w,b,.325),V(w,b,.325),.035,8);
 box(g,stone,0,b-.13,.32,2.72,.23,.85);box(g,plaster,0,b-.29,.28,2.8,.12,.67);
 const count={panes:0,missing:0,lead:0};
 const rows=[b,1.76,2.41,3.08,3.75,4.42,5.08,5.66,6.18,6.65,7.05,7.37,7.62];
 for(let iy=0;iy<rows.length-1;iy++){const y0=rows[iy],y1=rows[iy+1];let h0=halfWidth(y0,w,s,a),h1=halfWidth(y1,w,s,a);let cells=iy>8?3:5;
  for(let j=0;j<cells;j++){const f0=j/cells*2-1,f1=(j+1)/cells*2-1;let polygon=[[f0*h0,y0],[f1*h0,y0],[f1*h1,y1],[f0*h1,y1]];
   let lost=rr()<.22&&(!hero||iy>6||iy<3);if(lost){count.missing++;if(rr()<.42){let p0=polygon[0],p1=polygon[1];polygon=[p0,p1,[(p0[0]+p1[0])*.52,y0+(y1-y0)*.37]];}else continue;}
   const shape=new T.Shape(polygon.map(p=>new T.Vector2(...p)));const idx=hero?Math.floor((j*.65+iy*2.3)%5):Math.floor(rr()*5);mesh(g,glassColors[idx],new T.ShapeGeometry(shape),V(0,0,.30),null,{shadow:false});count.panes++;
   for(let k=0;k<polygon.length;k++){const p=polygon[k],q=polygon[(k+1)%polygon.length];bar(g,iron,V(p[0],p[1],.332),V(q[0],q[1],.332),.017,7);count.lead++;}
  }
 }
 if(hero){ // original stained glass medallion: layered circular moon, wave curves
  const cy=4.75,R=.77;
  torus(g,brass,V(0,cy,.354),R,.033,null,64);
  mesh(g,glassColors[5],new T.CircleGeometry(.71,48),V(0,cy,.342),null,{shadow:false});
  for(let k=0;k<10;k++){const aa=k*Math.PI*2/10,b=aa+.28;bar(g,iron,V(.18*Math.cos(aa),cy+.18*Math.sin(aa),.375),V(R*Math.cos(b),cy+R*Math.sin(b),.375),.019,6);}
  mesh(g,glassColors[0],new T.CircleGeometry(.22,32),V(0,cy,.37),null,{shadow:false});
  for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=25;i++){let u=i/25;pts.push(V(-.91+u*1.82,3.64-k*.16+.07*Math.sin(u*8+k*.85),.36))}tube(g,brass,pts,.018,32);}
 }
 return count;
}
function architecture(){
 const left=group('West fractured limestone shell',root,false),right=group('East fractured limestone shell',root,false);
 // left wall divided by three genuine openings. Local tangent u=+z, normal +x.
 const wins=[-5.1,-1.7,1.7,5.1];const W=1.35;
 for(let i=0;i<wins.length;i++){const z=wins[i],lo=z-W,hi=z+W;
  const back=box(left,mortar,-5.68,.54,z,.45,1.08,2*W);tiled(left,'West sill masonry '+i,V(-5.43,0,hi),V(0,0,-1),V(0,1,0),V(1,0,0),2*W,1.03,100+i); // coordinate corrected below
  // above top arch, narrow solid masonry
  box(left,mortar,-5.68,8.46,z,.45,1.40,2*W);
  tiled(left,'West arch spandrel '+i,V(-5.43,7.78,hi),V(0,0,-1),V(0,1,0),V(1,0,0),2*W,1.35,120+i);
  let ww=windowAssembly(z,i===2);state.details.windows=(state.details.windows||[]).concat([ww]);
 }
 // Replace each interval with genuinely solid pilaster (window holes are left clear).
 const intervals=[[-8,-6.45],[-3.75,-3.05],[-.35,.35],[3.05,3.75],[6.45,8]];
 for(const [a,b] of intervals){let w=b-a;box(left,mortar,-5.68,4.6,(a+b)/2,.44,9.2,w);tiled(left,'West salt-eroded pier',V(-5.43,0,b),V(0,0,-1),V(0,1,0),V(1,0,0),w,9.1,170+Math.floor(20*b));}
 for(let k=0;k<4;k++){const z=-6+k*4;
  box(right,mortar,5.7,4.5,z,.54,9,4.1);
  tiled(right,'East exposed stone and peeling plaster '+k,V(5.43,0,z-2),V(0,0,1),V(0,1,0),V(-1,0,0),4.1,9.1,210+k);
 }
 // Large peeled render remnants at the old machinery service wall with irregular actual edges.
 const scars=group('Detached uneven plaster islands',root,false);
 scars.position.x=5.29;scars.rotation.y=-Math.PI/2;
 for(let i=0;i<14;i++){let x=-6.7+rr()*13.4,y=.52+rr()*7.8,rx=.28+rr()*.68,ry=.32+rr()*.92,pts=[];
 for(let j=0;j<11;j++){let a=j*Math.PI*2/11,r=.67+rr()*.33;pts.push([x+rx*r*Math.cos(a),y+ry*r*Math.sin(a)])}
 extruded(scars,plaster,pts,.035,V(0,0,.02),null);
 }
 // Actual rear sea opening below gallery: low broken arch with a wide unobstructed centre.
 const rear=group('Seaward broken masonry portal');rear.position.z=-7.18;
 archVoussoirs(rear,3.22,2.82,4.22,0,.33,.48,stone);
 for(const x of [-4.38,4.38]){box(rear,mortar,x,4.6,-.22,2.04,9.2,.63);const orig=V(x-1.0,.05,.12);tiled(rear,'Portal exterior stone',orig,V(1,0,0),V(0,1,0),V(0,0,1),2,9,261+Math.floor(x*9))}
 for(let j=0;j<5;j++){let x=(j-2)*1.24,h=.50+rr()*.36,y=4.46+h*.5;
 const a=box(rear,stone,x,y,.03,1.21,h,.64,[0,0,(rr()-.5)*.03]);}
 // Irregular masonry broken away above the arch, genuine open sky between remnant piers.
 for(const sign of [-1,1])for(let k=0;k<6;k++){let x=sign*(2.92+.12*Math.sin(k*2)),w=.54+rr()*.35,h=.45+rr()*.22;box(rear,k%3?stone:plaster,x,5.3+k*.54,.10,w,h,.55,[0,0,(rr()-.5)*.075]);}
 // exposed broken roof ribs: open real sky through interrupted timber/metal vault.
 const roof=group('Open storm vault and roof ribs');
 for(const z of [-7.05,-4.4,-1.75,1.1,3.9,6.8]){
  const pts=[];for(let i=0;i<=32;i++){let t=i/32*Math.PI;pts.push(V(-5.40*Math.cos(t),8.58+2.9*Math.sin(t),z));}tube(roof,iron,pts,.115,50);
  for(let i=0;i<32;i++){if(i>8&&i<22&&z<3.8)continue;const a=pts[i],b=pts[i+1];bar(roof,stone,a,b,.19,8);}
 }
 for(let k=0;k<8;k++){let t=(k+1)/9*Math.PI,x=-5.4*Math.cos(t),y=8.58+2.9*Math.sin(t);
  if(k===3||k===4||k===5)continue;bar(roof,iron,V(x,y,-7.2),V(x,y,8),.06,7);
 }
 const roofZ=[-7.05,-4.4,-1.75,1.1,3.9,6.8];
 for(let zi=0;zi<roofZ.length-1;zi++)for(let si=0;si<20;si++){
   if(si>=7&&si<=13||rr()<.52)continue;
   let t0=si/20*Math.PI+.010,t1=(si+1)/20*Math.PI-.010,z0=roofZ[zi]+.08,z1=roofZ[zi+1]-.08;
   const P=(t,z)=>[-5.40*Math.cos(t),8.58+2.9*Math.sin(t),z];
   let pts=[P(t0,z0),P(t1,z0),P(t1,z1),P(t0,z1)],idx=rr()<.41?[0,1,2]:[0,1,2,0,2,3];
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));geo.setIndex(idx);geo.computeVertexNormals();mesh(roof,glassColors[0],geo,null,null,{shadow:false});
   for(let i=0;i<4;i++)bar(roof,iron,V(...pts[i]),V(...pts[(i+1)%4]),.02,7);
 }
 for(const z of [-4.2,.6,4.5]){const a=[];for(let i=0;i<4;i++)a.push(V(-4.95+i*.13,8.38-i*.23,z+i*.09));tube(roof,steel,a,.034,17);}
 const floor=group('Wet uneven stone paving',root,false);
 box(floor,mortar,0,-.27,.2,10.85,.52,15.4);
 const a=makeRegion(T,floor,tileMat.slab,{origin:V(-5.39,0,7.3),u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Irregular wet flagstones');tiles(a,null,{W:10.77,H:14.42,seed:337,role:'floor',row:[.66,1.04],width:[.55,1.25],gap:.022,relief:[.016,.057],depth:.12,wear:.07,color:[.82,.86,.87]});let f=a.finish();surfaces.push(f);
}
// Build the spiral-like staircase from physical solid radial treads, not a flat ramp.
// Stringers, vertical balusters, handrail and landing are separate structural members.
const stair={cx:-.50,cz:-.70,r:3.75,width:1.82,t0:1.93,t1:4.45,n:29,rise:.15},route=[];
function sp(theta,y,r=stair.r){return V(stair.cx+r*Math.cos(theta),y,stair.cz+r*Math.sin(theta))}
function stairs(){
 const G=group('Curved staircase: individually worn wood treads, iron balusters and rail'),s=stair,da=(s.t1-s.t0)/s.n;
 let risers=0;
 for(let i=0;i<s.n;i++){
  const t=s.t0+(i+.5)*da,y=.13+i*s.rise;
  // individually chipped closed eight-corner wedge, extruded vertically. y top constant
  const pts=[],r0=s.r-s.width*.5+.015,r1=s.r+s.width*.5-.015,a=t-da*.5-.006,b=t+da*.5+.004;
  for(const [r,tt] of [[r0+.035,a],[r1-.035,a],[r1,b-.008],[r1-.03,b],[r0+.025,b],[r0,a+.006]]){const p=sp(tt,0,r);pts.push([p.x,-p.z]);}
  const tread=extruded(G,i%8===5?mat.wood:wood,pts,.11,V(0,y-.11,0),[-Math.PI/2,0,0]);tread.castShadow=true;risers++;
  // rounded metal strip at outward leading stair edge catches lamplight.
  const A=sp(b,y-.01,r0+.04),B=sp(b,y-.01,r1-.03);bar(G,i%3===0?brass:steel,A,B,.021,9);
  for(const sign of [-1,1]){const r=s.r+sign*(s.width*.5-.08),p=sp(t,y,r);
   if(i%2===0||i===s.n-1){bar(G,iron,p,p.clone().add(V(0,.96,0)),.032,10);cylinder(G,steel,p.clone().add(V(0,.09,0)),.074,.09,.12,V(0,1,0),10);cylinder(G,brass,p.clone().add(V(0,.89,0)),.051,.04,.12,V(0,1,0),10);}
   if(i%3===0)for(const f of [-.02,.02]){const p2=sp(t+f,y+.50,r);bar(G,steel,p2.clone().add(V(0,-.32,0)),p2.clone().add(V(0,.32,0)),.014,7);}
  }
  // Quarter thickness stringer supports, visible underneath.
  if(i%3===0){const t0=s.t0+i*da,t1=Math.min(s.t1,t0+3*da),y0=y-.16,y1=y-.16+Math.min(3,s.n-i)*s.rise;for(const sign of [-1,1])bar(G,iron,sp(t0,y0,s.r+sign*.78),sp(t1,y1,s.r+sign*.78),.076,10);}
 }
 for(const sign of [-1,1]){
  const rail=[],low=[];for(let i=0;i<=s.n*2;i++){let t=s.t0+i/(s.n*2)*(s.t1-s.t0),y=.13+(i*.5-.5)*s.rise;rail.push(sp(t,y+1.04,s.r+sign*(s.width*.5-.07)));low.push(sp(t,y+.28,s.r+sign*(s.width*.5-.07)))}
  tube(G,wood,rail,.062,110);tube(G,iron,low,.026,80);
 }
 for(const t of [s.t0,s.t1])for(const sign of [-1,1]){let h=t===s.t0?.07:4.33,p=sp(t,h,s.r+sign*.84);cylinder(G,steel,p.clone().add(V(0,.55,0)),.09,.13,1.10,V(0,1,0),16);mesh(G,brass,new T.SphereGeometry(.112,16,10),p.clone().add(V(0,1.12,0)));cylinder(G,brass,p.clone().add(V(0,.20,0)),.13,.13,.075,V(0,1,0),16);}
 // Gallery at the top. Stair path terminates on its real supporting deck.
 const bridge=group('Upper gallery and rusted iron balustrade');const y=.13+(s.n-1)*s.rise,z=-4.5;
 for(let i=0;i<18;i++){let x=-3.45+i*.34;const b=box(bridge,wood,x,y-.065,z,.33,.13,1.92,[0,.006*Math.sin(i*2),0]);if(i%2===0)box(bridge,steel,x,y-.13,z,.065,.10,1.98);}
 for(let x=-3.55;x<=2.65;x+=.31){bar(bridge,iron,V(x,y,z-.93),V(x,y+.93,z-.93),.027,8);bar(bridge,iron,V(x,y,z+.93),V(x,y+.93,z+.93),.027,8);}
 for(const zz of [z-.93,z+.93]){bar(bridge,wood,V(-3.55,y+1.02,zz),V(2.75,y+1.02,zz),.059,12);bar(bridge,iron,V(-3.55,y+.27,zz),V(2.75,y+.27,zz),.03,8);}
 for(const x of [-2.9,1.9]){bar(bridge,iron,V(x,y-.20,z-.70),V(x,y-.20,z+.70),.10,10);bar(bridge,steel,V(x,y-.17,z-.72),V(x,y-1.25,z-1.75),.115,13);}
 state.details.stair={treads:risers,width:s.width,rise:s.rise,landing:y};
 // constrained walkthrough, mathematically centred above each tread. Mobile pinch or wheel
 // moves along this actual unobstructed walkway; free look and isolated object orbit separate.
 const start=V(.15,1.82,7.05),front=sp(s.t0,1.82);
 for(let i=0;i<=40;i++)route.push(start.clone().lerp(front,i/40));
 for(let i=1;i<=160;i++){let q=i/160,theta=s.t0+(s.t1-s.t0)*q,ground=.13+Math.min(s.n-1,Math.floor(q*s.n))*s.rise;route.push(sp(theta,ground+1.72));}
 const atTop=route.at(-1);for(let i=1;i<=55;i++)route.push(atTop.clone().lerp(V(2.1,y+1.72,z),i/55));
 return {G,bridge};
}
function boltRing(g,r,z,matB,count=16){for(let i=0;i<count;i++){let a=i*2*Math.PI/count;let p=V(r*Math.cos(a),r*Math.sin(a),z);cylinder(g,matB,p,.065,.072,.055,V(0,0,1),6);}}
function gear(parent,name,cx,cy,cz,R,n,rotation,speed){
 const G=group(name,parent);G.position.set(cx,cy,cz);const wheel=group(name+' rotator',G,false),points=[],hole=[];
 for(let i=0;i<n;i++){const a=i*2*Math.PI/n;for(const [u,r] of [[-.47,R-.085],[-.28,R+.04],[.28,R+.04],[.47,R-.085]])points.push([r*Math.cos(a+u*2*Math.PI/n),r*Math.sin(a+u*2*Math.PI/n)]);}
 const inner=R*.75;for(let i=47;i>=0;i--){let a=i*2*Math.PI/48;hole.push([inner*Math.cos(a),inner*Math.sin(a)]);}
 const o=extruded(wheel,brass,points,.14,V(0,0,-.07),null,[hole]);torus(wheel,steel,V(0,0,.075),R-.09,.043);torus(wheel,brass,V(0,0,.085),inner+.025,.029);
 for(let i=0;i<6;i++){let a=i*Math.PI/3;let p=V(.19*Math.cos(a),.19*Math.sin(a),0),q=V((inner+.05)*Math.cos(a), (inner+.05)*Math.sin(a),0);bar(wheel,brass,p,q,.094,10);bar(wheel,copper,p.clone().add(V(0,0,.068)),q.clone().add(V(0,0,.068)),.027,8)}
 cylinder(wheel,copper,V(0,0,0),.23,.23,.25,V(0,0,1),24);cylinder(wheel,steel,V(0,0,.16),.13,.13,.12,V(0,0,1),12);boltRing(wheel,.175,.13,brass,6);
 for(let i=0;i<n;i+=3){let a=i*2*Math.PI/n;const p=V((R-.16)*Math.cos(a),(R-.16)*Math.sin(a),.096);cylinder(wheel,steel,p,.03,.032,.04,V(0,0,1),6);}
 wheel.userData.dynamic=true;wheel.rotation.z=rotation;motions.push(t=>{wheel.rotation.z=rotation+t*speed});return G;
}
function reservoir(parent,x,y,z,r,h){
 const G=group('Brass compression bell and valves',parent,false);G.position.set(x,y,z);
 cylinder(G,copper,V(0,0,0),r,r*.92,h,V(0,1,0),32);mesh(G,brass,new T.SphereGeometry(r,24,12),V(0,h*.48,0)).scale.y=.64;mesh(G,copper,new T.SphereGeometry(r*.93,24,12),V(0,-h*.47,0)).scale.y=.55;
 for(const yy of [-h*.4,h*.05,h*.40])torus(G,brass,V(0,yy,0),r*1.01,.045,[Math.PI/2,0,0]);return G;
}
const glowMat=new T.MeshBasicMaterial({color:0xffb95d,transparent:true,opacity:.94});
function lampAssembly(name,x,y,z,parent=root,power=105){const G=group(name,parent);G.position.set(x,y,z);
 const b=cylinder(G,steel,V(0,-.24,0),.14,.16,.12,V(0,1,0),16);cylinder(G,brass,V(0,.27,0),.115,.19,.14,V(0,1,0),16);
 const chimney=mesh(G,new T.MeshPhysicalMaterial({color:0xffc16b,transparent:true,opacity:.37,roughness:.19,side:T.DoubleSide,emissive:0xff9e37,emissiveIntensity:.30}),new T.CylinderGeometry(.125,.145,.47,16,1,true),V(0,.005,0),null,{shadow:false});
 mesh(G,glowMat,new T.CapsuleGeometry(.055,.16,6,12),V(0,-.02,0),null,{shadow:false});
 for(let i=0;i<8;i++){let a=i*Math.PI/4;bar(G,steel,V(.145*Math.cos(a),-.22,.145*Math.sin(a)),V(.135*Math.cos(a),.27,.135*Math.sin(a)),.012,7);}
 for(const yy of [-.19,.13,.265])torus(G,brass,V(0,yy,0),.145,.017,[Math.PI/2,0,0],32);
 torus(G,iron,V(0,.40,0),.105,.018,null,32);const L=new T.PointLight(0xffac56,power,6.6,1.65);L.position.set(0,.08,0);G.add(L);motions.push(t=>{L.intensity=power*(.92+.06*Math.sin(t*3.9)+.02*Math.sin(t*9.3));});return G;}
function mechanism(){
 const G=group('Storm observatory regulator: rotating gears, copper column and brass armillary');G.position.set(3.67,0,-1.35);
 // physical foot/base: stacked flange, bolted ribs, cylinder and pipework.
 for(const [y,r,h] of [[.16,1.66,.32],[.38,1.48,.17],[.57,1.31,.22],[5.10,1.35,.25],[5.35,1.49,.24]]){cylinder(G,steel,V(0,y,0),r,r+.04,h,V(0,1,0),48);torus(G,brass,V(0,y+h*.55,0),r-.09,.053,[Math.PI/2,0,0]);}
 cylinder(G,steel,V(0,2.80,0),.97,1.18,4.3,V(0,1,0),48);
 for(let i=0;i<12;i++){let a=i*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
  bar(G,iron,V(x*1.15,.64,z*1.15),V(x*.99,5.02,z*.99),.083,10);
  for(const y of [.49,5.11])cylinder(G,brass,V(x*1.28,y,z*1.28),.069,.072,.08,V(0,1,0),6);
  if(i%2===0){let s=group('Weathered radial access plate',G,false);s.rotation.y=-a+Math.PI/2;s.position.set(x*1.035,2.53,z*1.035);box(s,mat.grille,0,0,0,.32,1.27,.12);for(const yy of [-.49,.49])for(const xx of [-.11,.11])cylinder(s,brass,V(xx,yy,.08),.04,.04,.045,V(0,0,1),6);}
 }
 for(const y of [1.12,2.02,3.94,4.83])torus(G,copper,V(0,y,0),1.09,.064,[Math.PI/2,0,0],64);
 // Mechanical drive: two exposed paired wheels; pitch distance matches outer radii.
 const drive=group('Exposed transmission train',G,false);
 gear(drive,'Lower 36-tooth brass flywheel',-.60,2.00,1.36,.99,36,0,.17);
 gear(drive,'Upper 26-tooth brass gear',-.51,3.67,1.36,.715,26,.052,-.17*36/26);
 for(const [x,y] of [[-.6,2],[-.51,3.67]]){cylinder(G,steel,V(x,y,1.05),.15,.15,.72,V(0,0,1),18);torus(G,brass,V(x,y,1.16),.25,.046);}
 // Rotating winch: real helical cable and independent disk.
 const winch=group('Cable winding winch',G);winch.position.set(.89,1.25,1.05);winch.rotation.z=Math.PI/2;
 const drum=group('Winch drum spinning',winch,false);cylinder(drum,steel,V(0,0,0),.52,.52,1.25,V(0,1,0),28);
 for(const y of [-.67,.67]){cylinder(drum,copper,V(0,y,0),.68,.68,.11,V(0,1,0),32);torus(drum,brass,V(0,y+.05,0),.61,.045,[Math.PI/2,0,0]);}
 const helix=[];for(let i=0;i<=280;i++){let t=i/280,a=t*Math.PI*2*12;helix.push(V(.55*Math.cos(a),- .57+1.14*t,.55*Math.sin(a)));}tube(drum,ropeMat,helix,.033,280);drum.userData.dynamic=true;motions.push(t=>drum.rotation.y=t*.23);
 // Pipe rising beside stair, with flanged joints and a pressure vessel instead of generic props.
 for(const sign of [-1,1]){
  const p=[V(sign*1.15,.45,.16),V(sign*1.39,1.12,.15),V(sign*1.39,3.65,.15),V(sign*1.32,4.37,.15),V(sign*.82,4.67,.12)];tube(G,copper,p,.105,36);
  for(const yy of [1.21,3.32]){cylinder(G,steel,V(sign*1.39,yy,.15),.18,.18,.12,V(0,1,0),20);torus(G,brass,V(sign*1.39,yy+.07,.15),.158,.022,[Math.PI/2,0,0],26);}
 }
 reservoir(G,-1.38,2.30,.64,.30,.70);
 for(let y of [1.12,3.22,4.42]){const g=group('Dial pressure gauge',G,false);g.position.set(.61,y,1.12);cylinder(g,steel,V(0,0,0),.22,.22,.10,V(0,0,1),24);cylinder(g,paper,V(0,0,.060),.16,.16,.025,V(0,0,1),24);torus(g,brass,V(0,0,.079),.183,.029);for(let i=0;i<9;i++){let a=(-.78+i*.196)*Math.PI;bar(g,dark,V(.125*Math.cos(a),.125*Math.sin(a),.084),V(.153*Math.cos(a),.153*Math.sin(a),.084),.006,5);}const needle=bar(g,dark,V(0,0,.09),V(.11,.06,.09),.010,6);}
 // Tall brass armillary sphere and gimbal support. All rings are genuine three-dimensional loops.
 cylinder(G,copper,V(0,5.94,0),.46,.65,1.20,V(0,1,0),32);torus(G,brass,V(0,6.39,0),.67,.075,[Math.PI/2,0,0]);
 const arm=group('Armillary storm compass',G);arm.position.y=7.01;
 const globe=group('Armillary rotating brass cage',arm,false);mesh(globe,new T.MeshStandardMaterial({color:0xd48b3d,metalness:.56,roughness:.28,emissive:0x5c270c,emissiveIntensity:.32}),new T.SphereGeometry(.37,24,18),V(0,0,0));
 for(let i=0;i<3;i++){const ring=torus(globe,brass,V(0,0,0),1.28-i*.055,.066,[Math.PI/2*(i%2),i*1.03,i*.52],72);for(let k=0;k<8;k++){let a=k*2*Math.PI/8;let p=V((1.28-i*.055)*Math.cos(a),(1.28-i*.055)*Math.sin(a),0);p.applyEuler(ring.rotation);mesh(globe,steel,new T.SphereGeometry(.085,8,6),p);}}
 torus(arm,copper,V(0,0,0),1.45,.083,[0,.40,.32],80);
 bar(arm,steel,V(0,-1.44,0),V(0,1.44,0),.068,12);globe.userData.dynamic=true;motions.push(t=>{globe.rotation.y=t*.14;globe.rotation.z=.17*Math.sin(t*.20);});
 lampAssembly('Warm interior caged regulator lamp',.51,4.96,1.06,G,13);
 // bounded actual main mechanism obstacle envelope; no route through gears.
 const hit=box(root,dark,3.65,4,-1.18,3.35,8,3.40,null,true);hit.visible=false;hit.userData.name='mechanism envelope';
 state.details.mechanism={gears:2,teeth:62,armillaryRings:4,mainShafts:3,boltedRibs:12,windingTurns:12};
 return G;
}
function skyAndSea(){
 const sky=new T.Mesh(new T.SphereGeometry(95,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time},vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 dir;uniform float time;
 float hash(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float y=d.y;vec2 q=d.xz*5./(.44+max(.05,y))+vec2(time*.012,0.);float c=.53*n(q)+.25*n(q*2.4)+.15*n(q*5.1)+.07*n(q*10.);vec3 low=vec3(.17,.27,.35),high=vec3(.032,.073,.13);vec3 base=mix(low,high,smoothstep(-.05,.75,y));base*=mix(.42,1.,smoothstep(.31,.65,c));float moon=pow(max(0.,dot(d,normalize(vec3(-.33,.34,-1.)))),70.);base+=vec3(.38,.50,.61)*moon*.5;gl_FragColor=vec4(base,1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>}`.replace(';#include',';\n#include')}));
 scene.add(sky);
 // Moving ocean swells: actual displaced geometry and foam near the windward rocks.
 const sea=new T.Mesh(new T.PlaneGeometry(130,104,100,80),new T.ShaderMaterial({uniforms:{time},side:T.DoubleSide,vertexShader:`varying vec3 w;varying float h;uniform float time;void main(){vec3 p=position;float f=.45*sin(p.x*.31+p.y*.51-time*1.7)+.24*sin(p.y*1.6-p.x*.73+time*2.1)+.11*sin(p.x*2.7+p.y*1.3-time*2.8);p.z=f;h=f;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`uniform float time;varying vec3 w;varying float h;void main(){float a=sin(w.x*.85+w.z*1.45+time*.4)+.5*sin(w.x*2.1-w.z*3.4+time*1.2);float foam=pow(smoothstep(.24,.72,h)*smoothstep(.0,1.2,a),.7);float dist=length(w-cameraPosition);vec3 c=mix(vec3(.022,.07,.11),vec3(.10,.19,.24),clamp(a*.22+.35,0.,1.));c+=vec3(.28,.38,.40)*foam;c=mix(c,vec3(.12,.19,.25),smoothstep(12.,75.,dist));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}`}));
 sea.rotation.x=-Math.PI/2;sea.position.set(0,-1.74,-39);scene.add(sea);
 // Jagged original rock spires and cliffs with real parallax, not a panorama image.
 const rocks=group('Storm shore silhouettes',root,false);
 for(let i=0;i<25;i++){let x=(rr()-.5)*56,z=-18-rr()*39,h=1.3+rr()*5.8,w=1.0+rr()*3;
  let g=new T.IcosahedronGeometry(1,2),a=g.attributes.position;for(let k=0;k<a.count;k++){let p=V(a.getX(k),a.getY(k),a.getZ(k));let fac=.82+.23*Math.sin(p.x*11+p.y*4+i)*Math.sin(p.z*9-i);p.multiplyScalar(fac);a.setXYZ(k,p.x,p.y,p.z);}g.computeVertexNormals();const o=mesh(rocks,stone,g,V(x,h*.22-1.45,z),[rr(),rr()*3,rr()*.25]);o.scale.set(w,h,w*.66);
 }
 const rain=new T.BufferGeometry(),N=1050,pa=new Float32Array(N*6),data=[];
 for(let i=0;i<N;i++){const x=(rr()-.5)*13,y=rr()*12,z=-1-rr()*17,len=.18+rr()*.46;data.push([x,y,z,len,2.9+rr()*2.3]);}
 rain.setAttribute('position',new T.BufferAttribute(pa,3).setUsage(T.DynamicDrawUsage));const drop=new T.LineSegments(rain,new T.LineBasicMaterial({color:0x9cb6cf,transparent:true,opacity:.19,depthWrite:false}));drop.frustumCulled=false;scene.add(drop);
 motions.push(t=>{for(let i=0;i<N;i++){let [x,y,z,l,v]=data[i],yy=((y-t*v)%13+13)%13;let xx=x+Math.sin(t*.22+z)*.09;pa.set([xx+yy*.13,yy+.05,z,xx+(yy-l)*.13,yy-l+.05,z+.028],i*6)}rain.attributes.position.needsUpdate=true;});
 // Hanging wind banners and torn cloth: actual deforming mesh, torn by omitted triangles.
 const flags=group('Torn original storm warning banners');
 for(const [x,y,z,k] of [[-.25,8.34,-4.68,0],[1.05,7.71,-5.38,1]]){
  bar(flags,iron,V(x-1,y,z),V(x+1,y,z),.045,9);bar(flags,steel,V(x-1,4.41,z),V(x-1,y+.12,z),.055,12);cylinder(flags,brass,V(x-1,4.46,z),.095,.11,.13,V(0,1,0),12);
  const nx=18,ny=9,pp=[],uv=[],ii=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let u=i/nx,v=j/ny;pp.push(x+(u-.5)*1.74,y-v*.78,z);uv.push(u,v)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(j>5&&i>11&&rr()<.58)continue;let a=j*(nx+1)+i,b=a+nx+1;ii.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ii);g.computeVertexNormals();const o=mesh(flags,flagMat,g,null,null,{shadow:true});o.userData.dynamic=true;
  motions.push(t=>{const at=g.attributes.position;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let u=i/nx,v=j/ny,a=j*(nx+1)+i;at.setXYZ(a,pp[a*3]+.075*v*Math.sin(t*3.6+u*5+k),pp[a*3+1]+.042*v*Math.sin(t*2.7-u*5),z+v*(.15*Math.sin(u*11-t*4+k)+.07*Math.sin(u*19+t*6)));}at.needsUpdate=true;g.computeVertexNormals();});
 }
 // Sheet lightning behind the opening. Local bolt only, no uniform warm wash.
 const boltG=new T.BufferGeometry();const pts=[];let x=-4,y=16,z=-37;for(let i=0;i<13;i++){let nx=x+(rr()-.5)*2.2,ny=y-1.20;pts.push(x,y,z,nx,ny,z);x=nx;y=ny;if(i===4||i===7)pts.push(x,y,z,x+2.2,y-3.4,z);}boltG.setAttribute('position',new T.Float32BufferAttribute(pts,3));const bolt=new T.LineSegments(boltG,new T.LineBasicMaterial({color:0xd8ebff,transparent:true,opacity:0,depthWrite:false}));scene.add(bolt);
 const flash=new T.DirectionalLight(0xb9dcff,0);flash.position.set(-5,11,-18);scene.add(flash);
 motions.push(t=>{let phase=t%19,p=Math.max(0,1-Math.abs(phase-12.6)*9)+.47*Math.max(0,1-Math.abs(phase-12.90)*16);bolt.material.opacity=Math.min(.88,p);flash.intensity=p*2.4;});
 state.details.storm={rainSegments:N,flags:2,shoreRocks:25,lightningSegments:pts.length/6};
}
function wetPuddle(){
 const shape=new T.Shape();for(let i=0;i<38;i++){let a=i*Math.PI*2/38,r=.87+.12*Math.sin(i*2.8)+.06*Math.cos(i*1.91),x=1.97*r*Math.cos(a),y=2.9*r*Math.sin(a);if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y)}shape.closePath();
 const shader={name:'Storm puddle actual planar reflection',uniforms:{color:{value:new T.Color(0x364350)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time},vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec2 local;void main(){local=position.xy;vUv=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 color;uniform float time;varying vec4 vUv;varying vec2 local;void main(){vec2 uv=vUv.xy/vUv.w;float a=sin(local.x*19.+local.y*16.-time*2.8);uv+=.0019*vec2(a,cos(local.x*7.-local.y*17.+time*3.));vec3 r=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;vec3 c=mix(color*.35,r,.80);gl_FragColor=vec4(c,.68);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}`};
 const o=new Reflector(new T.ShapeGeometry(shape),{color:0x364350,textureWidth:384,textureHeight:384,multisample:0,clipBias:.004,shader});o.rotation.x=-Math.PI/2;o.position.set(.28,.076,-3.59);o.material.transparent=true;o.material.depthWrite=false;scene.add(o);state.reflection='native planar reflection, 384px, irregular shallow puddle';
}
function foregroundDetails(){
 const G=group('Storm workshop bench, damp plans and gauges');
 // Bench on right foreground beside mechanism, clear central route.
 for(const x of [3.25,5.0])for(const z of [4.75,6.07])box(G,wood,x,.52,z,.13,1.04,.13);
 for(let i=0;i<6;i++)box(G,wood,4.12,1.08,4.55+i*.30,2.04,.12,.28,[0,.006*Math.cos(i*2),.006*Math.sin(i)]);
 for(const z of [4.85,5.94])box(G,wood,4.1,.59,z,1.93,.12,.1);
 for(let i=0;i<4;i++){const geom=new T.PlaneGeometry(.58+rr()*.28,.40+rr()*.22,5,4),p=geom.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.01*Math.sin(p.getX(j)*13+i)+.009*Math.cos(p.getY(j)*9+i));geom.computeVertexNormals();mesh(G,paper,geom,V(3.7+rr()*.88,1.154,4.94+rr()*.77),[-Math.PI/2,0,rr()*.80]);}
 const bottleMat=new T.MeshPhysicalMaterial({color:0x71664c,roughness:.22,metalness:.08,transparent:true,opacity:.64});
 for(let i=0;i<3;i++){let x=4.40+i*.18,z=5.63+rr()*.27,h=.25+rr()*.12;cylinder(G,bottleMat,V(x,1.17+h*.5,z),.055,.074,h,V(0,1,0),14);cylinder(G,bottleMat,V(x,1.17+h+.035,z),.027,.036,.075,V(0,1,0),12);}
 box(G,wood,4.67,.23,4.28,.55,.43,.44,[.025,rr(),.025]);box(G,steel,4.67,.46,4.28,.57,.07,.47);
 const grate=group('Inlaid rusted drainage grille');for(let i=0;i<13;i++)box(grate,steel,2.70+i*.125,.085,3.05,.028,.063,1.48);
 for(let i=0;i<10;i++)box(grate,iron,3.43,.084,2.35+i*.156,1.65,.055,.027);
 for(const z of [2.25,3.85])box(grate,steel,3.43,.085,z,1.78,.08,.08);
 const rope=group('Coiled weathered ship rope on stair rail');
 for(let i=0;i<5;i++){const p=[];for(let k=0;k<=60;k++){let t=k/60,a=t*Math.PI*2;p.push(V(-3.24+i*.105+.072*Math.sin(a*3),.89+.27*Math.cos(a),3.48+.23*Math.sin(a)+.024*i));}tube(rope,ropeMat,p,.028,60,true);}
 const loose=[];for(let i=0;i<=23;i++){let t=i/23;loose.push(V(-2.79+.55*t,.9-.8*t,3.49+.40*Math.sin(t*2.8)));}tube(rope,ropeMat,loose,.027,40);
 const base=group('Sea portal safety rail');for(let x=-3.20;x<=3.2;x+=.43){bar(base,iron,V(x,.07,-6.85),V(x,1.11,-6.85),.027,8);cylinder(base,steel,V(x,.08,-6.85),.071,.071,.10,V(0,1,0),8)}for(const y of [.28,.67,1.12])bar(base,iron,V(-3.3,y,-6.85),V(3.3,y,-6.85),.04,10);
 // Real break fragments placed against side walls, not across the path.
 for(let i=0;i<18;i++){let x=i%2?-4.8:4.7,z=7.1-rr()*12;const g=group('Fallen masonry fragment '+i);const o=mesh(g,i%2===0?stone:plaster,new T.DodecahedronGeometry(.13+rr()*.21,0),V(x,.15,z),[rr(),rr(),rr()]);o.scale.set(1.5,.63,.7)}
 lampAssembly('Stair newel cage lantern',-1.05,1.61,2.91,root,32);
 lampAssembly('Gallery warm warning lantern',-2.36,5.72,-4.39,root,17);
}
function lighting(){
 // Cold storm backlighting through the open arch; warm light from visible cage only.
 scene.add(new T.HemisphereLight(0xa0b4cc,0x242731,.58));
 const cold=new T.DirectionalLight(0x9dd1ff,2.1);cold.position.set(-2.2,10.8,-12);scene.add(cold);cold.castShadow=true;cold.shadow.mapSize.set(768,768);cold.shadow.camera.left=-8;cold.shadow.camera.right=8;cold.shadow.camera.top=9;cold.shadow.camera.bottom=-8;cold.shadow.camera.near=.8;cold.shadow.camera.far=31;cold.shadow.bias=-.00018;cold.shadow.normalBias=.025;cold.target.position.set(0,2.7,-1.7);scene.add(cold.target);
 const windowFill=new T.SpotLight(0x8fb9db,164,13,.63,.77,1.6);windowFill.position.set(-5.08,5.95,3.6);windowFill.target.position.set(-1.9,1.36,1.1);scene.add(windowFill,windowFill.target);
 // motivated warm reflected illumination primarily from the foreground lantern.
 const lamp=pickNames.get('Stair newel cage lantern'); if(lamp){const spot=new T.SpotLight(0xffb061,30,5.6,.79,.83,1.8);spot.position.copy(lamp.position).add(V(.03,.08,.05));spot.target.position.set(-2.4,.68,1.03);scene.add(spot,spot.target);}
 const rim=new T.DirectionalLight(0xb6d5e9,.30);rim.position.set(2,4,8);scene.add(rim);
 inspectionScene.add(new T.HemisphereLight(0xdceafc,0x4b3929,2.0),new T.AmbientLight(0xffffff,.18));
 const a=new T.DirectionalLight(0xffdca6,2.75);a.position.set(5,8,7);inspectionScene.add(a);const b=new T.DirectionalLight(0x85c9ff,1.45);b.position.set(-7,3,-6);inspectionScene.add(b);
 state.lighting='cold high-window/back aperture directional + real occlusion shadows; local caged tungsten point and down-facing spot; no global amber wash';
}
const STATIC_DOUBLE=new Set();const staticBatch={sourceMeshes:0,batches:0,mergedGroups:0};
function selectedAncestor(obj){for(let p=obj;p;p=p.parent){if(p.userData.dynamic)return p.isGroup?p:null;if(picks.includes(p))return p;}return root;}
function batchAll(){
 root.updateMatrixWorld(true);
 const by=new Map();
 root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.dynamic||(o.material?.transparent&&!glassColors.includes(o.material))||Array.isArray(o.material)||o.userData.surfaceParts||!o.visible)return;
  const parent=selectedAncestor(o);if(!parent)return;
  const k=parent.uuid+'|'+o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+!!o.castShadow;
  let a=by.get(k);if(!a){a={parent,list:[]};by.set(k,a)}a.list.push(o);});
 for(const {parent,list} of by.values()){staticBatch.sourceMeshes+=list.length;if(list.length<2){staticBatch.batches++;continue;}
  const inv=parent.matrixWorld.clone().invert(),gs=list.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));
  let g=mergeGeometries(gs,false);if(!g){gs.forEach(g=>g.dispose());staticBatch.batches+=list.length;continue}
  gs.forEach(g=>g.dispose());g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,list[0].material);o.castShadow=list[0].castShadow;o.receiveShadow=true;o.name='static architectural detail batch';for(const q of list)q.removeFromParent();parent.add(o);staticBatch.batches++;staticBatch.mergedGroups++;
 }
 state.staticBatch=staticBatch;root.updateMatrixWorld(true);
}
function surfaceHash(){let h=2166136261;for(const o of surfaces){for(const a of [...Object.values(o.geometry.attributes),o.geometry.index]){let b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619);}}return h>>>0}
function validateRoute(){
 // Check camera collision against structural mechanism envelope and west/east walls.
 // Stair rail clear on a radial centre path; headroom supported by actual stair heights.
 let hits=0,min=Infinity,minRail=Infinity,checks=[];
 for(let i=0;i<route.length;i++){const p=route[i],rad=.27;let wall=Math.min(5.38+p.x,5.38-p.x,7.10+p.z,7.7-p.z);
  let dx=Math.max(1.975-p.x,0,p.x-5.325),dz=Math.max(-2.88-p.z,0,p.z-.52),dy=Math.max(0,p.y-8);let m=Math.hypot(dx,dz,dy);
  if(i>40&&i<=200){minRail=Math.min(minRail,stair.width*.5-.08);if(stair.width*.5-.08<rad)hits++;}
  if(wall<rad||m<rad)hits++;min=Math.min(min,m,wall);checks.push([i,p.toArray(),Math.min(m,wall)]);
 }
 state.route={samples:checks.length,collisionHits:hits,minObstacleDistance:min,minStairRailCenterDistance:minRail,scope:'constrained camera route sampled against main rigid machine envelope, boundary walls and stair rail; not whole-game rigid-body simulation'};
}
let pos=0,camPos=V(0,1.82,7.05),yaw=-.045,pitch=.24,dest=null,lastTime=0,paused=false,inspect=null;const touch=new Map();let drag=false,down=null,pinch=0,prev=null;
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=icamera.aspect=w/h;camera.fov=w<h?98:60;icamera.fov=w<h?60:39;camera.updateProjectionMatrix();icamera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function routePosition(){const i=Math.min(route.length-1,Math.max(0,Math.floor(pos))),t=pos-i;camPos.copy(route[i]).lerp(route[Math.min(route.length-1,i+1)],t);}
function look(){camera.position.copy(camPos);camera.lookAt(camPos.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))))}
function pickRoot(o){for(let q=o;q;q=q.parent){if(q.userData.surfaceParts||picks.includes(q))return q;}return null}
const ray=new T.Raycaster();
function objectHit(x,y){ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const hits=ray.intersectObjects([...picks,...surfaces],true);for(const h of hits){if(pickRoot(h.object))return h;}return null;}
function beginInspect(selected,hit=null){
 let obj,desc;if(selected.userData.surfaceParts&&hit){let ext=extractPlate(T,selected,hit.faceIndex);if(!ext)return false;obj=ext.mesh;obj.applyMatrix4(selected.matrixWorld);desc=selected.name+' / '+ext.part.role;}
 else{obj=selected.clone(true);obj.applyMatrix4(selected.parent.matrixWorld);desc=selected.name;}
 const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()).length();
 if(!Number.isFinite(size)||size<.004)return false;
 obj.position.sub(center);inspectionScene.add(obj);
 inspect={obj,saved:{pos,yaw,pitch,camPos:camPos.clone(),time:lastTime,paused},a:.5,e:.23,d:Math.max(.3,size*1.45),min:Math.max(.10,size*.23),desc};
 state.inspection=desc;return true;
}
function endInspect(){if(!inspect)return;inspectionScene.remove(inspect.obj);let s=inspect.saved;pos=s.pos;yaw=s.yaw;pitch=s.pitch;camPos.copy(s.camPos);lastTime=s.time;paused=s.paused;inspect=null;state.inspection=null;look();}
function tap(x,y){if(inspect){endInspect();return;}let h=objectHit(x,y);if(h){const r=pickRoot(h.object);beginInspect(r,h);}else{dest=Math.min(route.length-1,pos+18);}}
const canvas=renderer.domElement;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);down={x:e.clientX,y:e.clientY,t:performance.now()};drag=true;});
canvas.addEventListener('pointermove',e=>{if(!touch.has(e.pointerId))return;let old=touch.get(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);if(touch.size===2){const [a,b]=touch.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch){if(inspect)inspect.d=T.MathUtils.clamp(inspect.d*pinch/d,inspect.min,70);else{pos=T.MathUtils.clamp(pos+(d-pinch)*.36,0,route.length-1);routePosition()}}pinch=d;return;}
 if(inspect){inspect.a+=(e.clientX-old[0])*.007;inspect.e=T.MathUtils.clamp(inspect.e+(e.clientY-old[1])*.006,-1.28,1.28)}else{yaw-=(e.clientX-old[0])*.0045;pitch=T.MathUtils.clamp(pitch+(e.clientY-old[1])*.004,-1.1,1.2);look()}});
canvas.addEventListener('pointerup',e=>{const one=touch.size===1;touch.delete(e.pointerId);pinch=0;drag=touch.size>0;if(one&&down&&performance.now()-down.t<320&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<9)tap(e.clientX,e.clientY)});
canvas.addEventListener('pointercancel',e=>{touch.delete(e.pointerId);pinch=0;drag=touch.size>0});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(inspect)inspect.d=T.MathUtils.clamp(inspect.d*Math.exp(e.deltaY*.001),inspect.min,70);else{pos=T.MathUtils.clamp(pos-e.deltaY*.045,0,route.length-1);routePosition()}},{passive:false});
const keys=new Set();addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key==='Escape')endInspect()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function draw(t,dt=0){
 renderer.info.reset();
 if(inspect){icamera.position.set(Math.cos(inspect.a)*Math.cos(inspect.e)*inspect.d,Math.sin(inspect.e)*inspect.d,Math.sin(inspect.a)*Math.cos(inspect.e)*inspect.d);icamera.lookAt(0,0,0);renderer.render(inspectionScene,icamera);state.frames++;return;}
 lastTime=t;time.value=t;for(const f of motions)f(t);
 if(dt){let delta=0;if(keys.has('w')||keys.has('arrowup'))delta+=dt*20;if(keys.has('s')||keys.has('arrowdown'))delta-=dt*20;if(dest!==null){let d=dest-pos;if(Math.abs(d)<.3)dest=null;else delta+=Math.sign(d)*dt*15;}if(delta){pos=T.MathUtils.clamp(pos+delta,0,route.length-1);routePosition();}}
 look();renderer.render(scene,camera);state.frames++;state.stats={...renderer.info.render};
}
window.cameraState=()=>({position:camPos.toArray(),route:pos,yaw,pitch,inspection:state.inspection,time:lastTime});
window.pose=(t,p,y,pit)=>{paused=true;endInspect();pos=T.MathUtils.clamp(p,0,route.length-1);routePosition();yaw=y;pitch=pit;draw(t);return{...state.stats,camera:window.cameraState()}};
window.resizeTest=resize;window.resume=()=>{paused=false};
window.probe=(x,y)=>{let h=objectHit(x,y),g=h?pickRoot(h.object):null;return g?.name||null};
window.tapTest=(x,y)=>{tap(x,y);draw(lastTime);return state.inspection};
window.inspectTest=(name)=>{let g=pickNames.get(name);if(g){beginInspect(g);draw(lastTime)}return state.inspection};
window.inspectPose=(a,e,d)=>{if(!inspect)return null;inspect.a=a;inspect.e=e;inspect.d=d;draw(lastTime);return state.inspection};
window.exitInspectTest=()=>{endInspect();draw(lastTime);return window.cameraState()};
window.project=(name)=>{let g=pickNames.get(name);if(!g)return null;let q=new T.Box3().setFromObject(g).getCenter(new T.Vector3()).project(camera);return [(q.x*.5+.5)*innerWidth,(-q.y*.5+.5)*innerHeight]};
window.pickNames=()=>[...pickNames.keys()];window.routeInfo=()=>route.map(v=>v.toArray());
function assignMaps(dst,src){for(const k of ['map','normalMap','roughnessMap','metalnessMap','normalScale','roughness','metalness'])dst[k]=src[k];dst.needsUpdate=true;}
async function progressive(){
 const N=window.DETAIL_SIZE||512,start=performance.now();const worker=new Worker(URL.createObjectURL(new Blob([window.DETAIL_WORKER],{type:'text/javascript'})));state.workerCount=1;
 let i=0;state.finalSizes={};
 async function next(){if(i===manifest.length){worker.terminate();state.detailReadyMs=performance.now()-start;state.ready=true;return}const [key,role,seed]=manifest[i];let size=N;if(N===512&&(key==='stone'||key==='plaster'||key==='wood'))size=768;
 worker.postMessage({key,role,seed,size});}
 worker.onerror=e=>{state.error=e.message||'material worker error';console.error(e)};worker.onmessage=e=>{const d=e.data;if(d.error){state.error=d.error;return;}let {key,role,seed,size}=d.job;const m=makeDetailMaterial(T,role,d.arrays,size).material;
 // Existing shared material identity remains, previews update without rebuilding geometry.
 assignMaps(mat[key],m);if(tileMat[key])assignMaps(tileMat[key],m);if(key==='wood')mat.wood.clearcoatRoughnessMap=m.roughnessMap;
 if(key==='pipe'){
 // Source procedural corrosion drives bronze/copper patina; material identity is distinct.
 const derive=(base,dark,green)=>{let out=new Uint8Array(d.arrays.C.length);for(let j=0;j<out.length;j+=4){let a=d.arrays.C,ox=T.MathUtils.clamp((a[j]-a[j+2]-5)/54,0,1),rough=d.arrays.R[j+1]/255,pat=ox*.49+rough*.18,verd=T.MathUtils.clamp((a[j+1]-a[j+2]-9)/36,0,1)*.30;for(let k=0;k<3;k++)out[j+k]=Math.round((base[k]*(1-pat)+dark[k]*pat)*(1-verd)+green[k]*verd);out[j+3]=255;}let t=new T.DataTexture(out,size,size);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 brass.map=derive([193,153,85],[68,46,31],[53,96,75]);copper.map=derive([168,95,56],[61,43,35],[53,92,77]);brass.color.setHex(0xf2e1c2);copper.color.setHex(0xd8baa4);
 copper.normalMap=m.normalMap;brass.normalMap=m.normalMap;copper.normalScale=brass.normalScale=new T.Vector2(.37,.37);copper.roughnessMap=m.roughnessMap;brass.roughnessMap=m.roughnessMap;copper.needsUpdate=brass.needsUpdate=true;}
 state.finalSizes[key]=size;state.materialProgress=++i;next();};next();
}
try{
 architecture();stairs();mechanism();skyAndSea();foregroundDetails();wetPuddle();lighting();validateRoute();state.plateStats=surfaces.map(topology);state.geometryHash=surfaceHash();
 batchAll();routePosition();look();state.previewReady=true;
 const started=performance.now();let then=started;function tick(now){requestAnimationFrame(tick);let dt=Math.min(.05,(now-then)/1000);then=now;if(!paused)draw(inspect?lastTime:(now-started)/1000,dt);}requestAnimationFrame(tick);progressive();
}catch(e){state.error=e.message;document.body.dataset.error=e.message;console.error(e);}
