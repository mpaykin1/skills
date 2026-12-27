const V=(x,y,z)=>new T.Vector3(x,y,z),scene=new T.Scene(),inspectScene=new T.Scene();
scene.background=new T.Color(0x182936);scene.fog=new T.FogExp2(0x263b4c,.024);inspectScene.background=new T.Color(0x14232d);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false;document.body.appendChild(renderer.domElement);
const camera=new T.PerspectiveCamera(67,1,.06,160),icamera=new T.PerspectiveCamera(38,1,.01,100);
const root=new T.Group();root.name='Original rain-flooded arcaded tram terminal';scene.add(root);let surf=[],pickRoots=[],colliders=[],timeUniform={value:0},motionObjects=[],cityBatchMeta=new WeakMap();
const art=METAWorldKit.library(),clock=new T.Clock();
const state=window.testState={ready:false,error:null,frames:0,inspect:false,selected:null,depth:'real 3D terraced city with aerial fog',reflection:'native planar floodwater reflection',sourceProof:'PR343 original art-kit source'};
const textureLoader=new T.TextureLoader();
async function loadMap(name,k,srgb){const url=window.SURFACE_MAPS[name][k],t=await textureLoader.loadAsync(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t}
function caustic(mat){if(mat.userData.caustic)return;mat.userData.caustic=true;mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=>'meta-rain-wet-material-v1';}
async function pbr(name,rough,metal=0,color=0xffffff){let [map,nor,rr]=await Promise.all([loadMap(name,'diff',true),loadMap(name,'nor_gl',false),loadMap(name,'rough',false)]);const m=new T.MeshStandardMaterial({name,map,normalMap:nor,roughnessMap:rr,roughness:rough,metalness:metal,color,vertexColors:true,normalScale:new T.Vector2(.70,.70),side:T.FrontSide});if(window.SURFACE_MAPS[name].metal)m.metalnessMap=await loadMap(name,'metal',false);caustic(m);return m}
function box(parent,mat,x,y,z,w,h,d,name='structural backing',collider=false){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);if(collider)colliders.push(o);return o}
function batch(frame,name,mat){return makeRegion(T,root,mat,frame,name)}
function add(m){if(m)surf.push(m);return m}
function addProp(o,collision=true){pickRoots.push(o);if(collision)o.traverse(x=>{if(x.isMesh&&!x.userData.flexible)colliders.push(x)});return o}
function wall(side,zmin,zmax,ymin,ymax,seed,ma,pl,back){
 const x=side*6.14,n=V(-side,0,0),u=V(0,0,side),v=V(0,1,0),o=V(x,ymin,side>0?zmin:zmax),W=zmax-zmin,H=ymax-ymin;
 box(root,back,x+side*.18,(ymin+ymax)/2,(zmin+zmax)/2,.36,H,W,'solid wall section',true);
 const a=batch({origin:o,u,v,n},'Masonry '+side+' '+seed,ma),b=batch({origin:o,u,v,n},'Delaminated plaster '+side+' '+seed,pl);tiles(a,b,{W,H,seed,role:'masonry',row:[.34,.62],width:[.63,1.27],gap:.025,wear:.07,relief:[.025,.105],depth:.12,plasterChance:.34,color:[.73,.78,.65]});add(a.finish());add(b.finish());
}
function floor(mat,back){
 box(root,back,0,-.25,-4,12.24,.5,40,'solid foundation',false);
 for(let zi=0;zi<5;zi++){const o=V(-6.08,0,16-8*zi),a=batch({origin:o,u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Broken flooded paving sector '+zi,mat);
  tiles(a,null,{W:12.16,H:8,seed:201+zi*31,role:'floor',row:[.55,1.46],width:[.65,2.05],gap:.035,relief:[.018,.087],depth:.14,wear:.065,color:[.82,.91,.85]});add(a.finish())}
}
function roof(metal,plaster,back){
 // Physically open skylight: no backing and no panel over the 5.9m-wide central aperture z [-17,-3].
 for(const [x0,x1,z0,z1,seed] of [[-6.1,-3.0,-24,8,301],[2.8,6.1,-24,8,302],[-3.0,2.8,-24,-17,303],[-3.0,2.8,-3,8,304]]){
  const W=x1-x0,H=z1-z0,origin=V(x0,6.12,z0),frame={origin,u:V(1,0,0),v:V(0,0,1),n:V(0,-1,0)};box(root,back,(x0+x1)/2,6.35,(z0+z1)/2,W,.44,H,'roof structural backing',true);
  const a=batch(frame,'Patinated ceiling plating '+seed,metal),b=batch(frame,'Loose roof plaster '+seed,plaster);
  tiles(a,b,{W,H,seed,role:'ceiling',row:[.7,1.42],width:[.65,1.42],gap:.035,relief:[.035,.12],depth:.10,wear:.10,color:[.72,.81,.75],plasterChance:.21});add(a.finish());add(b.finish());
 }
 for(let z=-24;z<=8;z+=4){const q=box(root,art.metal,0,5.97,z,12.25,.27,.36,'exposed overhead steel girder',true);q.rotation.z=.006*Math.sin(z*.73)}
}
function makeWater(){
 const shader={name:'Real shallow reflective floodwater',uniforms:{color:{value:new T.Color(0x28414a)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time:{value:0}},vertexShader:`uniform mat4 textureMatrix;uniform float time;varying vec4 vUv;varying vec2 p;varying vec3 wp;void main(){p=position.xy;vec3 q=position;q.z+=.008*sin(q.x*4.4+time*.85)+.005*sin(q.y*5.8-time*.9);wp=(modelMatrix*vec4(q,1.)).xyz;vUv=textureMatrix*vec4(q,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);}`,fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;uniform float time;varying vec4 vUv;varying vec2 p;varying vec3 wp;
 float wave(vec2 q){return sin(q.x*6.+q.y*1.9+time*.9)+.48*cos(q.y*8.3-q.x*2.1-time*1.15)+.34*sin(q.x*13.1+q.y*10.3-time*1.62);}
 void main(){vec2 uv=vUv.xy/vUv.w;float a=wave(p),bx=wave(p+vec2(.05,0.))-a,by=wave(p+vec2(0.,.05))-a;uv+=vec2(bx,by)*.0038;vec3 reflected=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
 float fresnel=pow(1.-clamp(normalize(cameraPosition-wp).y,0.,1.),3.2);float r=pow(max(0.,.5+.5*sin(p.x*15.2+p.y*3.1+time*2.7)),18.0)*.026;vec3 c=mix(.38*color,reflected*.99,.58+.40*fresnel)+vec3(.09,.15,.18)*r;float ripple=pow(max(0.,sin(p.x*24.0+p.y*14.8+time*3.3+sin(p.y*9.))),22.0);c+=vec3(.13,.18,.20)*ripple*.036;gl_FragColor=vec4(c,.59+.31*fresnel);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`};
 const o=new Reflector(new T.PlaneGeometry(60,98,60,100),{color:0x425e69,textureWidth:640,textureHeight:640,multisample:0,clipBias:.005,shader});o.name='shallow floodwater planar reflection';o.rotation.x=-Math.PI/2;o.position.set(0,.145,-28);o.material.transparent=true;o.material.depthWrite=false;o.renderOrder=8;scene.add(o);return o;
}
function shaft(x,z,targetX,targetZ){
 const start=V(x,8.1,z),end=V(targetX,-.1,targetZ),d=end.clone().sub(start),len=d.length();
 const l=new T.SpotLight(0x8ddaf4,2900,32,.53,.66,1.8);l.position.copy(start);l.target.position.copy(end);l.castShadow=true;l.shadow.mapSize.set(768,768);l.shadow.camera.near=.3;l.shadow.camera.far=25;l.shadow.bias=-.00015;l.shadow.normalBias=.035;scene.add(l,l.target);
 // soft perspective-dependent participating-media volume, bounded by actual roof aperture.
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:timeUniform},vertexShader:`varying vec3 p;varying vec3 w;varying vec3 nw;void main(){p=position;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;nw=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*a;}`,fragmentShader:`varying vec3 p;varying vec3 w;varying vec3 nw;uniform float time;void main(){float f=pow(abs(dot(normalize(nw),normalize(cameraPosition-w))),2.7);float range=smoothstep(-5.,-3.3,p.y)*smoothstep(5.,3.,p.y);float noise=.75+.25*sin(w.x*2.+w.z*1.8+time*.17);gl_FragColor=vec4(.12,.40,.54,f*range*noise*.07);}`});
 const beam=new T.Mesh(new T.CylinderGeometry(.42,2.35,len,40,1,true),mat);beam.position.copy(start).addScaledVector(d,.5);beam.quaternion.setFromUnitVectors(V(0,1,0),d.normalize().negate());scene.add(beam);return l
}
function kelp(root,x,y,z,seed){const r=rng(seed),g=new T.Group();g.position.set(x,y,z);root.add(g);let mat=new T.MeshStandardMaterial({color:0x254a32,side:T.DoubleSide,roughness:.75});caustic(mat);let parts=[];for(let i=0;i<4;i++){const len=.6+r()*1.4,geo=new T.PlaneGeometry(.18+r()*.20,len,5,16),p=geo.attributes.position;for(let j=0;j<p.count;j++){let yy=p.getY(j)+len*.5,x=p.getX(j);p.setXYZ(j,x*(1-.8*yy/len)+.13*Math.sin(yy*4+i),yy,.1*Math.sin(yy*3.3+i))}geo.computeVertexNormals();let o=new T.Mesh(geo,mat);o.rotation.y=i*1.79;g.add(o);parts.push(o)}motionObjects.push({update(t){for(let i=0;i<parts.length;i++)parts[i].rotation.z=.16*Math.sin(t*.64+i+seed*.13)}});return g}
let water,dust;let staticBatch={before:0,after:0,groups:0};const portraitStart=innerHeight>innerWidth;const camPos=V(.1,2.16,portraitStart?10.8:7.85);let yaw=portraitStart?-.02:-.035,pitch=portraitStart?.055:.07,goal=null,lastTime=0,frozen=false,inspect=null,drag=false,pinch=0,down=null,prev=null;const touches=new Map();
function look(){const forward=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));camera.position.copy(camPos);camera.lookAt(camPos.clone().add(forward))}
function collision(p){if(p.x<-1.12||p.x>1.12||p.z<-21.3||p.z>11.3||p.y<1.12||p.y>3.0)return true;for(const b of colliders){const a=b.userData.aabb;if(!a)continue;if(p.x+.24>a.min.x&&p.x-.24<a.max.x&&p.z+.24>a.min.z&&p.z-.24<a.max.z&&p.y+.23>a.min.y&&p.y-.82<a.max.y)return true}return false}
function mergeStaticRoot(group){
 if(group.isMesh)return;group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),bins=new Map();group.traverse(o=>{if(!o.isMesh||o.userData.flexible||o.isInstancedMesh||(o.material?.transparent&&o.material.name!=='weathered transparent canopy panes')||Array.isArray(o.material)||o.isSkinnedMesh||o.morphTargetInfluences||o.userData.surfaceParts)return;staticBatch.before++;const k=o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+!!o.castShadow+'|'+!!o.receiveShadow;const a=bins.get(k)||[];a.push(o);bins.set(k,a)});for(const arr of bins.values()){if(arr.length<2){staticBatch.after+=arr.length;continue}const gs=arr.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));let g=mergeGeometries(gs,false);if(!g){gs.forEach(g=>g.dispose());staticBatch.after+=arr.length;continue}gs.forEach(g=>g.dispose());g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,arr[0].material);o.name=group.name+' / static region batch';o.castShadow=arr[0].castShadow;o.receiveShadow=arr[0].receiveShadow;for(const x of arr)x.removeFromParent();group.add(o);staticBatch.after++;staticBatch.groups++}
}
function batchDistantCity(){const city=pickRoots.filter(o=>/^(terraced city house|hillside terrace|cypress silhouette|hilltop civic dome|distant waterfront masonry colonnade)/.test(o.name)),bins=new Map(),receipt={objects:city.length,before:0,after:0,triangles:0};root.updateMatrixWorld(true);
 for(const owner of city){owner.traverse(o=>{if(!o.isMesh||o.material?.transparent||o.isInstancedMesh)return;let key=o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',');let a=bins.get(key)||[];a.push({owner,o});bins.set(key,a);receipt.before++;})}
 let generated=[];for(const arr of bins.values()){let spans=[],tris=0,gs=arr.map(({owner,o})=>{const g=o.geometry.clone().applyMatrix4(o.matrixWorld),n=g.index?g.index.count/3:g.attributes.position.count/3;spans.push({start:tris,end:tris+n,owner});tris+=n;return g});const g=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!g)throw Error('distant city merge unexpectedly failed');let m=new T.Mesh(g,arr[0].o.material);m.name='distant city projected batch';m.castShadow=false;m.receiveShadow=true;root.add(m);generated.push(m);cityBatchMeta.set(m,spans);receipt.after++;receipt.triangles+=tris;}
 for(const owner of city){owner.visible=false;}pickRoots=pickRoots.filter(o=>!city.includes(o)).concat(generated);return receipt;
}
function cityOwner(m,face){return cityBatchMeta.get(m)?.find(s=>face>=s.start&&face<s.end)?.owner??null}
function surfaceDigest(){let h=2166136261;for(const o of surf){for(const a of [...Object.values(o.geometry.attributes),o.geometry.index]){let b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619)}}return h>>>0}
function sampleRoute(){let hit=0,min=Infinity;for(let i=0;i<=550;i++){const p=V(0,2.16,7.20-i*.05);if(collision(p))hit++;for(const o of colliders){const b=o.userData.aabb;if(!b||p.y+.23<b.min.y||p.y-.82>b.max.y)continue;const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);min=Math.min(min,Math.hypot(dx,dz))}}return{samples:551,collisionHits:hit,minCenterDistance:min,scope:'camera cylinder vs conservative world AABBs, not complete mesh physics'}}
function pickRoot(o){let q=o;while(q){if(pickRoots.includes(q)||q.userData.surfaceParts)return q;q=q.parent}return null}
function startInspect(hit){let selected=pickRoot(hit.object);if(!selected)return false;let obj,desc;const owner=cityOwner(selected,hit.faceIndex);if(owner){obj=owner.clone(true);obj.visible=true;obj.applyMatrix4(owner.parent.matrixWorld);desc=owner.name}else if(selected.userData.surfaceParts){const ext=extractPlate(T,selected,hit.faceIndex);if(!ext)return false;obj=ext.mesh;obj.applyMatrix4(selected.matrixWorld);desc=selected.name+' / '+ext.part.role}else{obj=selected.clone(true);obj.applyMatrix4(selected.parent.matrixWorld);desc=selected.name}
 const saved={pos:camPos.clone(),yaw,pitch,goal:goal?.clone()??null,time:lastTime},bbox=new T.Box3().setFromObject(obj),center=bbox.getCenter(new T.Vector3()),size=bbox.getSize(new T.Vector3()).length();obj.position.sub(center);inspectScene.add(obj);inspect={obj,saved,angle:.6,el:.28,dist:Math.max(.48,size*1.65),min:Math.max(.12,size*.32),desc};state.inspect=true;state.selected=desc;return true}
function exitInspect(){if(!inspect)return;inspectScene.remove(inspect.obj);camPos.copy(inspect.saved.pos);yaw=inspect.saved.yaw;pitch=inspect.saved.pitch;goal=inspect.saved.goal;lastTime=inspect.saved.time;inspect=null;state.inspect=false;state.selected=null;look()}
const ray=new T.Raycaster();function tap(x,y){if(inspect){exitInspect();return}ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const hits=ray.intersectObjects([...surf,...pickRoots],true);if(hits.length&&startInspect(hits[0]))return;const ground=new T.Plane(V(0,1,0),-.08),p=new T.Vector3();if(ray.ray.intersectPlane(ground,p)){p.x=T.MathUtils.clamp(p.x,-.95,.95);p.z=T.MathUtils.clamp(p.z,-21.2,11.0);p.y=camPos.y;goal=p}}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=icamera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?83:59;camera.updateProjectionMatrix();icamera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const canvas=renderer.domElement;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);down={x:e.clientX,y:e.clientY,t:performance.now()};prev=[e.clientX,e.clientY];drag=true});
canvas.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;let old=touches.get(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const [a,b]=touches.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&inspect)inspect.dist=T.MathUtils.clamp(inspect.dist*pinch/d,inspect.min,50);else if(!inspect){const f=V(Math.sin(yaw),0,-Math.cos(yaw));const test=camPos.clone().addScaledVector(f,-(e.clientY-old[1])*.015).addScaledVector(V(-f.z,0,f.x),(e.clientX-old[0])*.008);if(!collision(test))camPos.copy(test)}pinch=d;return}
 if(inspect){inspect.angle+=(e.clientX-old[0])*.008;inspect.el=T.MathUtils.clamp(inspect.el+(e.clientY-old[1])*.006,-1.25,1.25)}else{yaw-=(e.clientX-old[0])*.0048;pitch=T.MathUtils.clamp(pitch+(e.clientY-old[1])*.0036,-1.2,1.2);look()}});
canvas.addEventListener('pointerup',e=>{const single=touches.size===1;touches.delete(e.pointerId);pinch=0;drag=touches.size>0;if(single&&down&&performance.now()-down.t<280&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8)tap(e.clientX,e.clientY)});
canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);pinch=0;drag=touches.size>0});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(inspect)inspect.dist=T.MathUtils.clamp(inspect.dist*Math.exp(e.deltaY*.001),inspect.min,50);else{let n=camPos.clone().addScaledVector(V(Math.sin(yaw),0,-Math.cos(yaw)),e.deltaY*.004);if(!collision(n))camPos.copy(n)}},{passive:false});
const keys=new Set();addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key==='Escape')exitInspect()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function draw(t,dt=0){renderer.info.reset();if(inspect){icamera.position.set(Math.cos(inspect.angle)*Math.cos(inspect.el)*inspect.dist,Math.sin(inspect.el)*inspect.dist,Math.sin(inspect.angle)*Math.cos(inspect.el)*inspect.dist);icamera.lookAt(0,0,0);renderer.render(inspectScene,icamera);state.frames++;return}
 lastTime=t;timeUniform.value=t;water.material.uniforms.time.value=t;for(const o of motionObjects)o.update(t);if(dust)dust.position.set(.13*Math.sin(t*.17),.15*Math.sin(t*.13),.21*Math.sin(t*.12));if(dt){let delta=V(0,0,0);if(goal){let a=goal.clone().sub(camPos);if(a.length()<.05)goal=null;else delta.add(a.normalize().multiplyScalar(dt*1.4))}const f=V(Math.sin(yaw),0,-Math.cos(yaw));if(keys.has('w')||keys.has('arrowup'))delta.addScaledVector(f,dt*2.6);if(keys.has('s')||keys.has('arrowdown'))delta.addScaledVector(f,-dt*2.6);if(keys.has('a'))delta.addScaledVector(V(-f.z,0,f.x),-dt*1.8);if(keys.has('d'))delta.addScaledVector(V(-f.z,0,f.x),dt*1.8);const trial=camPos.clone().add(delta);if(!collision(trial))camPos.copy(trial);else goal=null}
 look();renderer.render(scene,camera);state.frames++;
}
const amb=new T.HemisphereLight(0xb4c8e2,0x303431,.89);scene.add(amb);
inspectScene.add(new T.HemisphereLight(0xd8ecff,0x4a3430,2));const il=new T.DirectionalLight(0xffdfb1,3);il.position.set(5,7,6);inspectScene.add(il);const bl=new T.DirectionalLight(0x67c9ff,1.3);bl.position.set(-5,2,-5);inspectScene.add(bl);
async function main(){
 const N=window.DETAIL_SIZE||512,materials={},replacements={};const manifest=[['stone','masonry-face',997],['slab','pavement',341],['metal','painted-steel',1087],['plaster','flaking-plaster',472],['back','mortar',278],['deep','deep-plaster',183],['pipe','rust-pipe',726],['grille','aged-grille',811],['wood','wood-fibre',412],['tram','tram-steel',219],['barkwood','barkwood-detail',841]];
 const initial=performance.now();for(const [key,role,seed] of manifest){materials[key]=bakeDetail(T,role,seed,128).material;caustic(materials[key]);}
 const {stone,slab,metal,plaster,back}=materials;for(const k of ['tram','barkwood','pipe'])materials[k].vertexColors=false;materials.tram.color.setHex(0xaaa19a);
 function transfer(dst,src){for(const k of ['map','normalMap','roughnessMap','metalnessMap','normalScale','roughness','metalness'])dst[k]=src[k];dst.bumpMap=null;dst.bumpScale=0;dst.needsUpdate=true;dst.name=src.name;}
 // Original prop materials retain identity and geometry, only replace weathering maps.
 for(const [key,kind] of Object.entries({stone:'stone',metal:'grille',wood:'wood',paint:'metal',rail:'pipe',plaster:'deep'})){transfer(art[key],materials[kind]);replacements[key]=kind}
 art.paint.color.setHex(0xe7e7db);art.wood.color.setHex(0x9f9688);
 for(const o of Object.values(art))if(o.isMeshStandardMaterial||o.isMeshPhysicalMaterial)caustic(o);
 state.detail={N,previewSize:128,finalSizes:{},progress:0,roles:manifest.map(x=>x[1]),replacements,readyMs:performance.now()-initial,mode:'procedural-only; no video pixels or photographic maps'};
 floor(slab,back);const basin=new T.MeshStandardMaterial({color:0x14232a,roughness:.9});box(root,basin,0,-.45,-29,58,.40,92,'continuous submerged riverbed',false);
 state.architecture=buildCityArchitecture(T,root,scene,art,materials,{addProp,colliders,motionObjects,rng,box,V});
 const tram=METAWorldKit.railcar(root,art,{x:4.34,z:-8.4,length:8.6,windows:5,seed:19});tram.rotation.y=.49;tram.rotation.z=-.19;tram.position.y=.30;const td=dressTram(T,tram,materials,art,timeUniform,caustic,119);addProp(tram);
 const kiosk=METAWorldKit.kiosk(root,art,-3.6,-.22);kiosk.scale.setScalar(1.31);addProp(kiosk);const fallenClock=METAWorldKit.clock(root,art,-2.62,.53,2.55);fallenClock.scale.setScalar(1.18);fallenClock.rotation.set(-.53,.14,-.24);fallenClock.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===0x9b9880){o.material=o.material.clone();o.material.map=art.plaster.map;o.material.color.setHex(0xb1ab86);o.material.roughness=.87;caustic(o.material)}});const cd=dressClock(T,fallenClock,materials.barkwood,art,281);const kd=dressKiosk(T,kiosk,materials.barkwood,art,357);addProp(fallenClock);state.propDetails={tram:{plates:td.plates,rivets:td.rivets,stems:td.stems,leaves:td.leaves,leafTriangles:td.leafTriangles},clock:cd,kiosk:kd};
 // Kiosk amber light, preserved donor lamp, reflected by actual floodwater.
 const interior=new T.Group();interior.name='original station ledger desk and ticket drawers';kiosk.add(interior);
 const paper=new T.MeshStandardMaterial({color:0x8c8779,roughness:.98}),leather=new T.MeshStandardMaterial({color:0x524030,roughness:.91}),ceramic=new T.MeshStandardMaterial({color:0x776e62,roughness:.54});
 for(let i=0;i<5;i++){let o=box(interior,i%2?paper:leather,.31+.018*i,1.085+.029*i,.23,.32-.011*i,.028,.24+.012*i,'weathered station ledger');o.rotation.y=-.12+i*.028;}
 box(interior,art.wood,-.23,1.19,-.13,.40,.24,.34,'ticket storage box');box(interior,art.brass,-.23,1.20,.055,.09,.028,.015,'ticket box clasp');
 const mug=new T.Mesh(new T.CylinderGeometry(.07,.055,.125,14),ceramic);mug.position.set(.03,1.126,-.26);interior.add(mug);const handle=new T.Mesh(new T.TorusGeometry(.047,.012,6,12),ceramic);handle.position.copy(mug.position);handle.position.x+=.078;interior.add(handle);
 const lamp=kiosk.getObjectByName('caged amber lamp');if(lamp){lamp.traverse(x=>{if(x.isPointLight){x.intensity=38;x.distance=7;x.decay=1.62;motionObjects.push({update(t){x.intensity=38*(.96+.04*Math.sin(t*1.43));}})}});}
 const glow=new T.PointLight(0xffb86d,9,7,1.65);glow.position.set(-3.45,1.9,1.1);scene.add(glow);
 let rr=rng(120);
 // Fallen closed debris out of the central walking corridor.
 const debris=batch({origin:V(-5.8,.06,7.8),u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Irregular wet rubble fragments',slab);
 for(let i=0;i<48;i++){let x=i%2?10+rr()*1.1:rr()*1.15,y=rr()*30,w=.15+rr()*.68,h=.18+rr()*.48;debris.plate({x,y,w,h,z:rr()*.14,depth:.08,relief:.05+rr()*.24,wear:.15,seed:880+i,role:'rubble',color:[.63,.66,.61],bevel:.20});}add(debris.finish());
 // A real sky dome with original procedural cloud fields and moon disc.
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{time:timeUniform},vertexShader:`varying vec3 w;void main(){w=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 w;uniform float time;float f(vec3 p){return sin(p.x*15.+sin(p.z*12.0)+p.y*13.1)*sin(p.z*17.0+p.y*15.0)+.4*sin(p.x*41.+p.y*27.0)*cos(p.z*36.); }void main(){vec3 p=normalize(w);vec3 dir=normalize(vec3(.27,.36,-1.));float d=length(p-dir);float cloud=.5+.22*f(p+vec3(time*.002,0.,time*.001));vec3 c=mix(vec3(.105,.16,.20),vec3(.024,.041,.065),smoothstep(-.1,.7,p.y));c*=.70+.68*cloud;c+=vec3(.12,.18,.22)*exp(-d*16.);c+=vec3(.95,1.02,1.07)*(1.-smoothstep(.021,.028,d))*1.65;c+=vec3(.12,.17,.21)*exp(-d*4.0)*.3*cloud;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const sky=new T.Mesh(new T.SphereGeometry(145,32,18),skyMat);sky.position.set(0,0,-8);sky.renderOrder=-100;scene.add(sky);
 // World-space distant moon, with a soft physically located halo, not a pasted background.
 const moonPos=V(39.2,28.4,-105.5);
 const moonMat=new T.ShaderMaterial({fog:false,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){float d=length(v);if(d>1.)discard;float p=.9+.06*sin(v.x*15.+sin(v.y*17.))*cos(v.y*13.)+.04*sin(v.x*29.+v.y*37.);float l=sqrt(max(0.,1.-d*d));gl_FragColor=vec4(vec3(.83,.91,1.)*(.82+.18*l)*p,1.);}`});
 const moon=new T.Mesh(new T.PlaneGeometry(4.1,4.1),moonMat);moon.position.copy(moonPos);moon.name='luminous moon disc';scene.add(moon);
 const haloMat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){float d=length(v);float a=exp(-d*8.5)*.8*(1.-smoothstep(.65,1.,d));gl_FragColor=vec4(.42,.66,.82,a);}`});
 const halo=new T.Mesh(new T.PlaneGeometry(31,31),haloMat);halo.position.copy(moonPos).add(V(0,0,-.12));scene.add(halo);
 // Thin ground mist between the station opening and true city geometry. Time-varying opacity.
 for(const [z,h,offset] of [[-25,2.9,2.],[ -36,3.2,4.7]]){const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:timeUniform,offset:{value:offset}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float time;uniform float offset;void main(){float a=(.18+.09*sin(v.x*20.+sin(v.y*11.)+time*.21+offset))*(1.-smoothstep(.08,.95,v.y))*smoothstep(0.,.12,v.x)*smoothstep(1.,.86,v.x);gl_FragColor=vec4(.32,.47,.58,a);}`});const fog=new T.Mesh(new T.PlaneGeometry(50,h),mat);fog.position.set(0,h*.5,z);scene.add(fog);} 

 // Moonlit reflected water, illuminated rust and warm local contrast.
 const sun=new T.DirectionalLight(0xb6d7ed,1.85);sun.position.set(13,28,-42);sun.castShadow=true;sun.shadow.mapSize.set(768,768);sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;sun.shadow.camera.near=.2;sun.shadow.camera.far=60;sun.shadow.bias=-.00020;sun.shadow.normalBias=.045;sun.target.position.set(0,0,-8);scene.add(sun,sun.target);
 const tramLight=new T.SpotLight(0xb3dced,180,23,.67,.66,1.75);tramLight.position.set(3.6,8.6,-.9);tramLight.target.position.set(3.75,1.55,-8);scene.add(tramLight,tramLight.target);
 const fill=new T.PointLight(0x83a9bc,51,26,1.65);fill.position.set(-1.4,6.8,-15);scene.add(fill);
 const warm=new T.PointLight(0xffbc81,9,7,1.7);warm.position.set(-3.4,3.05,-1.0);scene.add(warm);const cool=new T.DirectionalLight(0x7195b7,.52);cool.position.set(1,5,11);scene.add(cool);const clockLight=new T.SpotLight(0xe6d5b6,31,9,.64,.8,1.7);clockLight.position.set(-.5,4.2,5.0);clockLight.target.position.set(-2.62,.65,2.55);scene.add(clockLight,clockLight.target);
 water=makeWater();root.updateMatrixWorld(true);for(const x of colliders)x.userData.aabb=new T.Box3().setFromObject(x);state.route=sampleRoute();state.plateStats=surf.map(topology);state.surfaceDigest=surfaceDigest();state.materials=11;state.materialUse={};root.traverse(o=>{if(o.isMesh){const name=o.material?.name||'protected original (glass/brass/special)';state.materialUse[name]=(state.materialUse[name]||0)+1}});if(!new URLSearchParams(location.search).has('unbatched')){for(const o of pickRoots)if(!o.name.startsWith('Hanging'))mergeStaticRoot(o)}if(!new URLSearchParams(location.search).has('city-unbatched'))state.cityBatch=batchDistantCity();else state.cityBatch={objects:0,before:0,after:0,triangles:0};state.staticBatch=staticBatch;state.previewReady=true;look();
 let then=performance.now(),t0=then;function tick(now){requestAnimationFrame(tick);let dt=Math.min(.05,(now-then)/1000);then=now;if(!frozen)draw(inspect?lastTime:(now-t0)/1000,dt)}requestAnimationFrame(tick)
 window.pose=(t,xyz,angles)=>{frozen=true;exitInspect();camPos.set(...xyz);yaw=angles[0];pitch=angles[1];draw(t,0);return{stats:{...renderer.info.render},selected:state.selected,colliding:collision(camPos)}};
 window.resume=()=>{frozen=false;};window.resizeTest=resize;window.cameraState=()=>({pos:camPos.toArray(),yaw,pitch,inspect:state.inspect,selected:state.selected,dist:inspect?.dist??null});
 window.findPlate=role=>{for(const m of surf){const p=m.userData.surfaceParts.find(x=>x.role===role);if(p){let center=new T.Vector3(...p.center);center.project(camera);return{screen:[(center.x*.5+.5)*innerWidth,(-center.y*.5+.5)*innerHeight],center:p.center,part:p.role}}}return null};
 window.pickTest=(role)=>{for(const m of surf){const p=m.userData.surfaceParts.find(x=>x.role===role);if(p){startInspect({object:m,faceIndex:p.first});draw(lastTime);return state.selected}}return null};
 window.inspectPose=(a,e,d)=>{if(!inspect)return null;inspect.angle=a;inspect.el=e;inspect.dist=d;draw(lastTime);return state.selected};
 window.pickPropTest=(name)=>{const q=pickRoots.find(x=>x.name===name);if(!q)return null;let hit; q.traverse(o=>{if(!hit&&o.isMesh)hit=o});if(!hit)return null;startInspect({object:hit,faceIndex:0});draw(lastTime);return state.selected};
 window.exitInspectTest=()=>{exitInspect();draw(lastTime);return window.cameraState()};

 window.routeProbe=(p)=>collision(V(...p));window.tapPoint=tap;window.probeTap=(x,y)=>{ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const h=ray.intersectObjects([...surf,...pickRoots],true);return h.length?(cityOwner(h[0].object,h[0].faceIndex)?.name||pickRoot(h[0].object)?.name):null};
 // Procedural material bake runs outside the main renderer. Preserve preview scene and
 // continue animation; install shared source textures together on every compatible mesh.
 const jobOrder=manifest.map(([key,role,seed])=>({key,role,seed,size:N===768?768:((key==='stone'||key==='plaster'||key==='tram'||key==='barkwood')?768:512)}));
 let completed=0;
 function install(job,arrays){
  const next=makeDetailMaterial(T,job.role,arrays,job.size).material,baseMat=materials[job.key],oldMaps=[baseMat.map,baseMat.normalMap,baseMat.roughnessMap];
  transfer(baseMat,next);if(baseMat.isMeshPhysicalMaterial){baseMat.clearcoatRoughnessMap=next.clearcoatRoughnessMap;}
  for(const [artKey,kind] of Object.entries(replacements))if(kind===job.key)transfer(art[artKey],next);
  if(job.key==='deep'){fallenClock.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===0xb1ab86){o.material.map=next.map;o.material.needsUpdate=true}})}
  for(const old of new Set(oldMaps))old?.dispose();next.dispose();
  state.detail.finalSizes[job.key]=job.size;state.detail.progress=++completed;
  if(completed===jobOrder.length){state.detail.readyMs=performance.now()-initial;state.ready=true;}
 }
 let worker;
 function fallback(i){if(i>=jobOrder.length)return;const job=jobOrder[i];try{const done=bakeDetail(T,job.role,job.seed,job.size);install(job,done.arrays);done.material.dispose();setTimeout(()=>fallback(i+1),15)}catch(e){state.error=e.message;console.error(e)}}
 try{worker=new Worker(URL.createObjectURL(new Blob([window.DETAIL_WORKER],{type:'text/javascript'})));worker.onmessage=e=>{if(e.data.error){worker.terminate();fallback(completed);return}try{install(e.data.job,e.data.arrays);if(completed===jobOrder.length)worker.terminate();else worker.postMessage(jobOrder[completed])}catch(error){state.error=error.message;console.error(error);worker.terminate()}};worker.onerror=()=>{worker.terminate();fallback(completed)};worker.postMessage(jobOrder[0]);}catch(e){fallback(0)}

}
main().catch(e=>{state.error=e.message;console.error(e);document.body.dataset.error=e.message});
