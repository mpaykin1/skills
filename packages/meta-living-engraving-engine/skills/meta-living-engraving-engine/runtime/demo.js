// Original test world: Wind Abbey on a dry ochre ridge. No borrowed game geometry, marks or music.
(function(){
'use strict';
const T=THREE,R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.appendChild(R.domElement);
const S=new T.Scene();S.background=new T.Color(0x313c48);
const C=new T.PerspectiveCamera(46,1,.08,130),look=new T.Vector3(),up=new T.Vector3(0,1,0);
const mat=(paper,ink,density,seed,shade=0)=>METAEngraving.make(T,{paper,ink,density,seed,shade,air:0x3e4954,fog:.008});
const stone=mat(0xc9b6a2,0x171b26,8,1),dark=mat(0x746b61,0x17191f,10,2,.05),gold=mat(0xd5b26b,0x382323,9,3),wood=mat(0x996349,0x201b25,10,4,.08),leaf=mat(0x73896c,0x172c29,10,5),sand=mat(0xa98e6d,0x2c2b29,7,7),copper=mat(0xa86540,0x291c23,14,8);
const rockMaterials=[mat(0x9a9589,0x20232c,32,21),mat(0xbc9b78,0x382820,35,22),mat(0x8c9a95,0x232d30,39,23)];
const masonryMaterials={stone,stoneDark:mat(0x99816e,0x282027,16,35),stonePale:mat(0xd6c6ac,0x3a2823,15,36),mortar:mat(0x60554a,0x231f26,11,37,.06),copper,roofDark:mat(0x38484f,0x171e26,12,38),roofPale:mat(0x7c938d,0x1c2930,22,39),roof:mat(0x5c7774,0x18262a,18,40)};
const forgeColors={stoneWarm:0xb5a98f,stonePale:0xc2b8a1,stoneCool:0xa7afaa,stoneDark:0x9b9285,mortar:0x5c5b58,roofSlate:0x617e90,roofRust:0x876759,roofLichen:0x64796d,roofPale:0x8192a0,wood:0x9b6a43,iron:0x42454b,brass:0xb49b62,moss:0x687b42};
const forgeMaterials={};for(const [k,c] of Object.entries(forgeColors)){const m=mat(c,0x27303a,k.startsWith('roof')?19:13,91+Object.keys(forgeMaterials).length,-.075);m.uniforms.uMasonry.value=k==='wood'||k==='iron'?0:1;m.uniforms.uWood.value=k==='wood'?1:0;m.uniforms.uIron.value=k==='iron'?1:0;m.uniforms.uHatch.value=.38;forgeMaterials[k]=m;}
const materials=[stone,dark,gold,wood,leaf,sand,copper,...rockMaterials,...Object.values(masonryMaterials).filter(m=>![stone,copper].includes(m)),...Object.values(forgeMaterials)];leaf.uniforms.uLeaf.value=1;
for(let m of rockMaterials)m.uniforms.uRock.value=1;
// GPU projected depth map; real world-space blockers, one reusable target. Refresh only by phase.
const N=768,sun=new T.Vector3(-1,1.6,.6).normalize();
const shadowCamera=new T.OrthographicCamera(-24,24,24,-24,.1,100);shadowCamera.position.copy(sun).multiplyScalar(42);shadowCamera.lookAt(0,0,0);shadowCamera.updateMatrixWorld(true);
const shadowRT=new T.WebGLRenderTarget(N,N,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true});
shadowRT.depthTexture=new T.DepthTexture(N,N,T.UnsignedIntType);shadowRT.depthTexture.minFilter=T.NearestFilter;shadowRT.depthTexture.magFilter=T.NearestFilter;
const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
const shadowMatrix=bias.clone().multiply(shadowCamera.projectionMatrix).multiply(shadowCamera.matrixWorldInverse);
const depthOnly=new T.MeshDepthMaterial();let lastShadow=-99,shadowOn=true,shadowPasses=0,shadowCalls=0,shadowTris=0;
for(let m of materials){m.uniforms.uShadowMap.value=shadowRT.depthTexture;m.uniforms.uShadowMatrix.value.copy(shadowMatrix);m.uniforms.uShadowTexel.value=1/N;m.uniforms.uShadowOn.value=1}
function renderShadow(u){if(!shadowOn||Math.abs(u-lastShadow)<.12)return;
 const prev=R.getRenderTarget(),previous=S.overrideMaterial,bg=S.background;
 S.overrideMaterial=depthOnly;S.background=null;R.setRenderTarget(shadowRT);R.clear(true,true,true);if(shadowBatchEnabled&&!(inspect&&(inspect.g.userData.treeDetail||inspect.g.userData.rockDetail||inspect.g.userData.forgeDetail))){updateDepthBatches();R.render(shadowScene,shadowCamera);}else R.render(S,shadowCamera);
 shadowCalls=R.info.render.calls;shadowTris=R.info.render.triangles;R.setRenderTarget(prev);S.overrideMaterial=previous;S.background=bg;lastShadow=u;shadowPasses++;
}

const sceneObjects=[],animated=[],solids=[],shadowMovers=[],seed=27;
function rnd(i){let x=Math.sin(i*91.37+seed*44.21)*45387.11;return x-Math.floor(x)}
function group(name,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);g.userData.pickName=name;S.add(g);sceneObjects.push(g);return g;}
function mesh(p,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;}
function box(p,w,h,d,m,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(p,r1,r2,h,m,x,y,z,n=12){return mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function rod(p,a,b,r,m){let A=new T.Vector3(...a),B=new T.Vector3(...b),q=mesh(p,new T.CylinderGeometry(r*.82,r,A.distanceTo(B),7),m);q.position.copy(A).lerp(B,.5);q.quaternion.setFromUnitVectors(up,B.sub(A).normalize());return q;}
function H(x,z){return METAErodedStone.height(x,z)}
let ground=group('Рельеф: охристый перевал'),geo=new T.PlaneGeometry(52,52,112,112);geo.rotateX(-Math.PI/2);let a=geo.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,H(a.getX(i),a.getZ(i)));geo.computeVertexNormals();mesh(ground,geo,sand);
function foundation(p,x,z,w,d,h){box(p,w,h,d,dark,x,h*.5-.8,z)}
function column(p,x,z,h){let b=cyl(p,.34,.42,h,stone,x,h*.5,z,10);b.rotation.y=.38;cyl(p,.56,.56,.22,dark,x,.11,z,10);cyl(p,.58,.43,.32,gold,x,h-.15,z,10);}
let tower=group('Ветровая обсерватория',0,0,0);
const masonry=METAAbbeyMasonry.build(T,seed);
const masonryMeshes={};for(const [k,g] of Object.entries(masonry.geometry))masonryMeshes[k]=mesh(tower,g,masonryMaterials[k]);
let rotor=new T.Group();rotor.position.set(0,5.5,2.05);tower.add(rotor);shadowMovers.push(rotor);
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
const treeStats=[];
for(let i=0;i<28;i++){
 let x=(rnd(i+15)-.5)*35,z=(rnd(i+71)-.5)*29;
 if(Math.hypot(x,z)<6|| (z>2&&z<7&&x<1&&x>-13))continue;
 let g=group('Ветвистое дерево',x,H(x,z),z),h=2.2+rnd(i+90)*2;
 const tree=METAOrganicEngravingTree.build(T,i,h);mesh(g,tree.bark,wood);let foliageMesh=mesh(g,tree.leaves,leaf);g.userData.treeDetail={seed:i,h,foliageMesh,low:tree.leaves,high:null};treeStats.push({...tree.stats,x,z,h,i});
 shadowMovers.push(g);animated.push(t=>g.rotation.z=.017*Math.sin(t*.83+i*.53));
}
const rockStats=[];
for(let i=0;i<29;i++){
 let x,z,r=.28+rnd(i+421)*.85;let valid=false;
 for(let a=0;a<30;a++){x=(rnd(i+229+a*91)-.5)*36;z=(rnd(i+313+a*151)-.5)*34;
  if(Math.hypot(x,z)<5.4+r||(z>2.0-r&&z<7+r&&x<1+r&&x>-13-r)||Math.hypot(x-7,z+4)<2+r||treeStats.some(q=>Math.hypot(x-q.x,z-q.z)<r+.7)||rockStats.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.r+.3))continue;
  valid=true;break;
 }
 if(!valid)continue;
 let g=group('Выветренная порода',x,H(x,z),z),rock=METAErODED(T,i,r);
 let o=mesh(g,rock.geometry,rockMaterials[i%3],0,r*.18,0);o.rotation.y=i*1.3;g.userData.rockDetail={seed:i,r,rockMesh:o,low:rock.geometry,high:null};rockStats.push({...rock.stats,x,z});
}
function METAErODED(T,i,r){return METAErodedStone.build(T,i,r,false)}
let satellite=group('Ветровой маяк',7,H(7,-4),-4);cyl(satellite,.50,.9,2.8,stone,0,1.4,0,8);cyl(satellite,.90,.90,.16,gold,0,2.72,0,8);cyl(satellite,.05,.74,1.0,copper,0,3.42,0,8);
// Original seeded architecture district: only place complete prototypes in deterministic vacant terrain.
const forgeGroups=[],forgeStats=[];
S.updateMatrixWorld(true);
const occupied=sceneObjects.filter(g=>g!==ground).map(g=>new T.Box3().setFromObject(g));const sites=[['chapel',27,-8,-9],['cottage',3,8,9],['gatehouse',11,-9,10],['workshop',3,10,-10],['twin-tower',11,-20,-17],['raised-gallery',27,20,-19],['corner-inn',3,20,18],['ruined-abbey',7,-20,19]];
for(let [family,seed,ax,az] of sites){
 let low=METAArchitectureForge.build(T,family,seed);const expanded=METAArchitectureForge.newFamilies.includes(family),scale=expanded?.72:1,rot=az>0?Math.PI:0,sign=az>0?-1:1;
 let bounds=low.bounds, candidates=[];for(let x=expanded?-23:-20;x<=(expanded?23:20);x++)for(let z=expanded?-23:-20;z<=(expanded?23:20);z++){if(Math.hypot(x,z)<6.5||Math.hypot(x,z)>(expanded?31:21)||x*ax<0||z*az<0)continue;candidates.push({x,z,dist:Math.hypot(x-ax,z-az)});}candidates.sort((a,b)=>a.dist-b.dist);
 let found=null;
 for(const c of candidates){let lx=c.x+scale*(sign>0?bounds.lo[0]:-bounds.hi[0]),hx=c.x+scale*(sign>0?bounds.hi[0]:-bounds.lo[0]),lz=c.z+scale*(sign>0?bounds.lo[2]:-bounds.hi[2]),hz=c.z+scale*(sign>0?bounds.hi[2]:-bounds.lo[2]);if(expanded&&(lx< -25.3||hx>25.3||lz< -25.3||hz>25.3))continue;
  let clear=Infinity;for(let B of occupied)clear=Math.min(clear,Math.max(B.min.x-hx,lx-B.max.x,B.min.z-hz,lz-B.max.z));if(clear<.38)continue;
  let min=Infinity,max=-Infinity;for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){let h=H(lx+(hx-lx)*i/8,lz+(hz-lz)*j/8);min=Math.min(min,h);max=Math.max(max,h);}if(max-min>(expanded?1.55:1.65))continue;found={...c,lx,hx,lz,hz,y:max+.015,min,max,clear};break;
 }
 if(!found)throw Error('no collision-free architecture site for '+family);
 const g=group('Кузница: '+family,found.x,found.y,found.z);g.rotation.y=rot;g.scale.setScalar(scale);
 // Real buried footing bridges uneven terrain without floating or moving older objects.
 const footing=Math.max(0,(found.max-found.min+.09)/scale-.48);if(footing>.015){for(const g of Object.values(low.geometry))g.dispose();low=METAArchitectureForge.build(T,family,seed,{footing});}
 const meshes={};for(let [k,m] of Object.entries(forgeMaterials)){let o=mesh(g,low.geometry[k]||new T.BufferGeometry(),m);o.visible=!!low.geometry[k];meshes[k]=o;}
 g.userData.forgeDetail={family,seed,low,meshes,high:null,footing};forgeGroups.push(g);g.updateMatrixWorld(true);occupied.push(new T.Box3().setFromObject(g));forgeStats.push({family,seed,plan:low.plan,stats:low.stats,site:found,rotation:rot,bounds:low.bounds,footing,scale,connections:low.connections||[],supports:low.support||[],contract:low.contract});
}
// Camera destinations avoid obstructing foreground trees without moving existing objects.
S.updateMatrixWorld(true);let viewBoxes=sceneObjects.filter(g=>g!==ground).map(g=>[g,new T.Box3().setFromObject(g)]);
for(let g of forgeGroups){let z=g.userData.forgeDetail.low.bounds,center=new T.Vector3(g.position.x,g.position.y+g.scale.y*z.hi[1]*.47,g.position.z),best=null,span=Math.max(z.hi[0]-z.lo[0],z.hi[2]-z.lo[2])*g.scale.x,expanded=METAArchitectureForge.newFamilies.includes(g.userData.forgeDetail.family),radii=expanded?[Math.max(6.0,span*1.22),Math.max(7.2,span*2.38)]:[6.0,7.2];g.userData.forgeViewRadii=radii;
 for(let a0 of [.58,-.58,.90,-.90,1.45,-1.45,2.30,-2.30,3.14]){let score=0,near=0;for(let r of radii)for(let delta of [-.23,0,.23]){let a=g.rotation.y+a0+delta,p=new T.Vector3(center.x+r*Math.sin(a),center.y+2,center.z+r*Math.cos(a));for(let o of [new T.Vector3(0,0,0),new T.Vector3(.65,.55,0),new T.Vector3(-.65,.55,0),new T.Vector3(0,-.60,0)]){let t=center.clone().add(o),dir=t.clone().sub(p),L=dir.length();let ray=new T.Ray(p,dir.normalize()),hit=false;for(let [other,B] of viewBoxes){if(other===g||(!METAArchitectureForge.newFamilies.includes(g.userData.forgeDetail.family)&&other.userData.forgeDetail&&METAArchitectureForge.newFamilies.includes(other.userData.forgeDetail.family)))continue;let X=ray.intersectBox(B,new T.Vector3());if(X&&X.distanceTo(p)<L-.20){hit=true;break;}}if(!hit)score++;}}
  let weighted=score-Math.abs(a0)*.28;if(!best||weighted>best.weighted)best={a0,score,weighted};
 }g.userData.forgeView=best;forgeStats.find(x=>x.family===g.userData.forgeDetail.family).cameraClearRays=best.score;
}
// Exact depth-only batch of static vertices plus independently transformed animated subtrees.
const shadowScene=new T.Scene(),movingSet=new Set(shadowMovers),shadowBatches=[];
function bakeDepthBatch(nodes,root){
 const pos=[],idx=[],inv=root?root.matrixWorld.clone().invert():new T.Matrix4(),v=new T.Vector3(),m=new T.Matrix4();
 for(let o of nodes){
  let attr=o.geometry.attributes.position,index=o.geometry.index,base=pos.length/3;
  m.multiplyMatrices(inv,o.matrixWorld);if(m.determinant()<=0)throw Error('unsupported mirrored depth geometry');
  for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(m);pos.push(v.x,v.y,v.z)}
  if(index)for(let i=0;i<index.count;i++)idx.push(base+index.getX(i));else for(let i=0;i<attr.count;i++)idx.push(base+i);
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeBoundingSphere();
 let o=new T.Mesh(geo,depthOnly);o.matrixAutoUpdate=false;shadowScene.add(o);if(root)shadowBatches.push([root,o]);return {vertices:pos.length/3,triangles:idx.length/3};
}
S.updateMatrixWorld(true);const statics=[],perMover=new Map(shadowMovers.map(g=>[g,[]]));
S.traverse(o=>{if(!o.isMesh||!o.visible)return;let q=o.parent;while(q&&q!==S&&!movingSet.has(q))q=q.parent;if(movingSet.has(q))perMover.get(q).push(o);else statics.push(o)});
const staticProof=bakeDepthBatch(statics,null),dynamicProof=shadowMovers.map(g=>bakeDepthBatch(perMover.get(g),g));
let shadowBatchEnabled=true,masonryRaw=null;
function updateDepthBatches(){S.updateMatrixWorld(true);for(let [original,proxy] of shadowBatches){proxy.matrix.copy(original.matrixWorld);proxy.matrixWorldNeedsUpdate=true}}
let t=0,last=0,seek=false,inspect=null,down=null,az=.5,el=.36,rad=6,picked=0,frames=0;
const rc=new T.Raycaster();
function resize(){C.aspect=innerWidth/Math.max(1,innerHeight);C.updateProjectionMatrix();R.setSize(innerWidth,innerHeight,false);}
addEventListener('resize',resize);resize();
function selectTreeDetail(g){let f=g.userData.forgeDetail;if(f){if(!f.high)f.high=METAArchitectureForge.build(T,f.family,f.seed,{high:true,footing:f.footing});for(let [k,o] of Object.entries(f.meshes)){if(f.high.geometry[k]){o.geometry=f.high.geometry[k];o.visible=true}else{o.visible=false;}}lastShadow=-99;}let q=g.userData.rockDetail;if(q){if(!q.high)q.high=METAErodedStone.build(T,q.seed,q.r,true).geometry;q.rockMesh.geometry=q.high;lastShadow=-99;}let d=g.userData.treeDetail;if(!d)return;if(!d.high){let hi=METAOrganicEngravingTree.build(T,d.seed,d.h,true);d.high=hi.leaves;hi.bark.dispose();}d.foliageMesh.geometry=d.high;lastShadow=-99;}
function clearInspect(){if(inspect?.hidden){for(let [g,v] of inspect.hidden)g.visible=v;}if(inspect&&inspect.g.userData.forgeDetail){let f=inspect.g.userData.forgeDetail;for(let [k,o] of Object.entries(f.meshes)){if(f.low.geometry[k]){o.geometry=f.low.geometry[k];o.visible=true}else{o.visible=false;}}if(f.high){for(let g of Object.values(f.high.geometry))g.dispose();f.high=null;}if(f.raw){for(let g of Object.values(f.raw.geometry))g.dispose();f.raw=null;}lastShadow=-99;}if(inspect&&inspect.g.userData.rockDetail){let d=inspect.g.userData.rockDetail;d.rockMesh.geometry=d.low;lastShadow=-99;}if(inspect&&inspect.g.userData.treeDetail){let d=inspect.g.userData.treeDetail;d.foliageMesh.geometry=d.low;lastShadow=-99;}inspect=null;}
function inspectTarget(g){selectTreeDetail(g);const bb=new T.Box3().setFromObject(g);if(bb.isEmpty())return;const size=bb.getSize(new T.Vector3());let center=bb.getCenter(new T.Vector3()),max=Math.max(size.x,size.y,size.z);inspect={g,center,phase:t};if(g.userData.forgeDetail){inspect.hidden=sceneObjects.filter(o=>o!==g).map(o=>[o,o.visible]);for(let [o] of inspect.hidden)o.visible=false;az=g.rotation.y+.55;el=.35;rad=Math.max(.8,max*1.72);lastShadow=-99;}else{az=.5;el=.4;rad=Math.max(.8,max*2.0)}picked++}
const pointers=new Map();let pinch=null;
function pointerGap(){let a=[...pointers.values()];return a.length===2?Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y):0}
R.domElement.addEventListener('pointerdown',e=>{
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});R.domElement.setPointerCapture(e.pointerId);
 if(pointers.size===2&&inspect){pinch={gap:Math.max(12,pointerGap()),rad};down=null;return;}
 if(pointers.size!==1)return;down={id:e.pointerId,x:e.clientX,y:e.clientY,az,el};
});
R.domElement.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&inspect){if(pointers.size===2)rad=Math.max(.50,Math.min(60,pinch.rad*pinch.gap/Math.max(12,pointerGap())));return;}
 if(!down||down.id!==e.pointerId||!inspect)return;az=down.az-(e.clientX-down.x)*.009;el=Math.max(inspect.g.userData.forgeDetail?-1.52:-.15,Math.min(inspect.g.userData.forgeDetail?1.52:1.25,down.el+(e.clientY-down.y)*.007));
});
R.domElement.addEventListener('pointerup',e=>{
 pointers.delete(e.pointerId);if(pinch){if(!pointers.size)pinch=null;return;}
 if(!down||down.id!==e.pointerId)return;let drag=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(drag>7)return;
 if(inspect){clearInspect();return;}rc.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),C);let hits=rc.intersectObjects(sceneObjects,true);for(let h of hits){let p=h.object;while(p.parent&&p.parent!==S)p=p.parent;if(p!==ground&&p.userData.pickName){inspectTarget(p);break}}
});
R.domElement.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(!pointers.size)pinch=null;if(down?.id===e.pointerId)down=null});
R.domElement.addEventListener('wheel',e=>{if(inspect){rad=Math.max(.5,Math.min(60,rad*Math.exp(e.deltaY*.001)));e.preventDefault()}},{passive:false});
function frame(u){
 for(let f of animated)f(u);
 renderShadow(u);
 if(inspect){let q=inspect.center;C.position.set(q.x+rad*Math.cos(el)*Math.sin(az),q.y+rad*Math.sin(el),q.z+rad*Math.cos(el)*Math.cos(az));look.copy(q)}
 else{
  let tt=u%124;const original=(t)=>{let a=t*.14+.43,r=C.aspect<1?17.2:13.8;return {p:new T.Vector3(r*Math.sin(a),5.8+Math.sin(t*.13)*1.1,r*Math.cos(a)),l:new T.Vector3(0,2.4,0)}};
  const at=(i,local)=>{let g=forgeGroups[i],z=g.userData.forgeDetail.low.bounds,center=new T.Vector3(g.position.x,g.position.y+g.scale.y*z.hi[1]*.47,g.position.z),a=g.rotation.y+g.userData.forgeView.a0+(local-4.5)*.045,r=g.userData.forgeViewRadii[C.aspect<1?1:0];return {p:new T.Vector3(center.x+r*Math.sin(a),center.y+2.0,center.z+r*Math.cos(a)),l:center}};
  let k;if(tt<45)k=original(tt);else if(tt<84&&tt>=81){let a=at(3,9),b=original(0),f=(tt-81)/3;k={p:a.p.lerp(b.p,f*f*(3-2*f)),l:a.l.lerp(b.l,f*f*(3-2*f))};}
  else if(tt>=120){let a=at(7,9),b=original(0),f=(tt-120)/4;k={p:a.p.lerp(b.p,f*f*(3-2*f)),l:a.l.lerp(b.l,f*f*(3-2*f))};}
  else {let later=tt>=84,start=later?84:45,base=later?4:0,i=base+Math.min(3,Math.floor((tt-start)/9)),local=(tt-start)-(i-base)*9,b=at(i,local);if(local<2.3){let a=i===base?original(later?0:45):at(i-1,9),f=local/2.3;f=f*f*(3-2*f);k={p:a.p.lerp(b.p,f),l:a.l.lerp(b.l,f)}}else k=b;}
  C.position.copy(k.p);look.copy(k.l);
 }
 C.lookAt(look);R.render(S,C);frames++;
}
function tick(now){if(!last)last=now;let dt=Math.min(.05,(now-last)/1000);last=now;if(!seek&&!inspect)t+=dt;frame(t);requestAnimationFrame(tick)}
window.__engraving={forgeInspectView:(a,e,r)=>{if(!inspect?.g.userData.forgeDetail||![a,e,r].every(Number.isFinite)||r<=0||r>80||Math.abs(e)>1.55)throw Error('invalid inspection');az=a;el=e;rad=r;frame(t);},forgeInspectRaw:(v)=>{const f=inspect?.g.userData.forgeDetail;if(!f||!f.high)throw Error('no inspected model');if(v&&!f.raw)f.raw=METAArchitectureForge.build(T,f.family,f.seed,{high:true,footing:f.footing,unindexed:true});let m=v?f.raw:f.high;for(let [k,o] of Object.entries(f.meshes)){if(m.geometry[k]){o.geometry=m.geometry[k];o.visible=true}else{o.visible=false}}lastShadow=-99;frame(t);},buildingPoints:()=>forgeGroups.map(g=>{const p=new T.Box3().setFromObject(g).getCenter(new T.Vector3()).project(C);return {family:g.userData.forgeDetail.family,x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,z:p.z};}),forgeStats:()=>forgeStats,forgeDetailStats:()=>inspect?.g.userData.forgeDetail?.high?{...inspect.g.userData.forgeDetail.high.stats,contract:inspect.g.userData.forgeDetail.high.contract}:null,setMasonryRaw:(v)=>{if(v&&!masonryRaw)masonryRaw=METAAbbeyMasonry.build(T,seed,{unindexed:true});for(const [k,o] of Object.entries(masonryMeshes))o.geometry=(v?masonryRaw:masonry).geometry[k];lastShadow=-99;frame(t);},masonryAudit:()=>{
 rotor.updateWorldMatrix(true,true);const inv=rotor.matrixWorld.clone().invert(),v=new T.Vector3(),m=new T.Matrix4();let envelope=[];rotor.traverse(o=>{if(!o.isMesh)return;let a=o.geometry.attributes.position,r=0,z0=Infinity,z1=-Infinity;m.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);r=Math.max(r,Math.hypot(v.x,v.y));z0=Math.min(z0,v.z+rotor.position.z);z1=Math.max(z1,v.z+rotor.position.z);}envelope.push({r,z0,z1});});
 let clear=Infinity,pairs=0;for(let a of masonry.parts)for(let v of envelope){let radial=Math.hypot(Math.max(a.lo[0],-a.hi[0],0),Math.max(a.lo[1]-rotor.position.y,rotor.position.y-a.hi[1],0))-v.r,axial=Math.max(a.lo[2]-v.z1,v.z0-a.hi[2]);clear=Math.min(clear,Math.max(radial,axial));pairs++;}
 const ray=new T.Raycaster(),witness=[];for(let a of masonry.voids){let theta=a.side*Math.PI*.5,c=Math.cos(theta),s=Math.sin(theta),dir=new T.Vector3(-s,0,-c);
  for(let [u,y] of [[a.radius*.38,a.base+(a.center-a.base)*.46],[-a.radius*.38,a.center+a.radius*.44]]){let d=a.half+.3,origin=new T.Vector3(u*c+d*s,y,-u*s+d*c);ray.set(origin,dir);let hits=ray.intersectObjects(Object.values(masonryMeshes),false);let nearest=hits[0]?.distance??Infinity;witness.push({side:a.side,level:a.level,u,y,nearest,clear:nearest>.64});}}
 return {stats:masonry.stats,parts:masonry.parts,voids:masonry.voids,rotorEnvelope:envelope,rotorPairs:pairs,rotorClearanceLowerBound:clear,openingWitnesses:witness};
},rockPoints:()=>sceneObjects.filter(g=>g.userData.rockDetail).map(g=>{const q=new T.Box3().setFromObject(g).getCenter(new T.Vector3()).project(C);return {x:(q.x+1)*innerWidth/2,y:(1-q.y)*innerHeight/2,z:q.z,seed:g.userData.rockDetail.seed}}).filter(q=>q.z<1&&q.z>-1&&q.x>=0&&q.x<=innerWidth&&q.y>=0&&q.y<=innerHeight),seek:(u)=>{seek=true;t=u;clearInspect();frame(t);return window.__engraving.state()},resume:()=>{seek=false;last=0},state:()=>({version:METAEngraving.version,phase:t,objects:sceneObjects.length,animated:animated.length,triangles:R.info.render.triangles,calls:R.info.render.calls,renderer:R.capabilities.isWebGL2?'WebGL2':'WebGL1',frames,picked,shadowPasses,shadowCalls,shadowTris,shadowOn,treeStats,rockStats,forgeStats,masonryStats:masonry.stats,shadowBatchEnabled,rockDetailTriangles:inspect?.g.userData.rockDetail?.rockMesh?.geometry?.index?.count/3||0,detailTriangles:inspect?.g.userData.treeDetail?.foliageMesh?.geometry?.index?.count/3||0,shadowBatchCount:shadowBatches.length+1,shadowBatchVertices:staticProof.vertices+dynamicProof.reduce((a,b)=>a+b.vertices,0),inspect:inspect?.g.userData.pickName??null,inspectionRadius:inspect?rad:null,forgeDetailTriangles:inspect?.g.userData.forgeDetail?.high?.stats.triangles??0,rotor:rotor.rotation.z}),setHatch:(v)=>{for(let m of materials)m.uniforms.uHatch.value=v;frame(t);},setShadow:(v)=>{shadowOn=!!v;for(let m of materials)m.uniforms.uShadowOn.value=shadowOn?1:0;lastShadow=-99;frame(t);},setShadowBatch:(v)=>{shadowBatchEnabled=!!v;lastShadow=-99;frame(t);}};
requestAnimationFrame(tick);
})();
