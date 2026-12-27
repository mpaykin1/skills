const V=(x,y,z)=>new T.Vector3(x,y,z),scene=new T.Scene(),inspectScene=new T.Scene();
scene.background=new T.Color(0x111b24);scene.fog=new T.FogExp2(0x263745,.013);inspectScene.background=new T.Color(0x14232d);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.035;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false;document.body.appendChild(renderer.domElement);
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
 const shader={name:'Real shallow reflective floodwater',uniforms:{color:{value:new T.Color(0x071b20)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time:{value:0}},vertexShader:`uniform mat4 textureMatrix;uniform float time;varying vec4 vUv;varying vec2 p;varying vec3 wp;void main(){p=position.xy;vec3 q=position;q.z+=.008*sin(q.x*4.4+time*.85)+.005*sin(q.y*5.8-time*.9);wp=(modelMatrix*vec4(q,1.)).xyz;vUv=textureMatrix*vec4(q,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);}`,fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;uniform float time;varying vec4 vUv;varying vec2 p;varying vec3 wp;
 float wave(vec2 q){return sin(q.x*6.+q.y*1.9+time*.9)+.48*cos(q.y*8.3-q.x*2.1-time*1.15)+.34*sin(q.x*13.1+q.y*10.3-time*1.62);}
 void main(){vec2 uv=vUv.xy/vUv.w;float a=wave(p),bx=wave(p+vec2(.05,0.))-a,by=wave(p+vec2(0.,.05))-a;uv+=vec2(bx,by)*.013;vec3 reflected=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb*.48;
 reflected+=texture2D(tDiffuse,clamp(uv+vec2(.0038,.006),.001,.999)).rgb*.22;
 reflected+=texture2D(tDiffuse,clamp(uv-vec2(.004,.008),.001,.999)).rgb*.18;
 reflected+=texture2D(tDiffuse,clamp(uv+vec2(.001,-.012),.001,.999)).rgb*.12;
 float fresnel=pow(1.-clamp(normalize(cameraPosition-wp).y,0.,1.),3.2);float wetPatch=.45+.25*sin(p.x*1.7+p.y*2.1+sin(p.x*4.))+.15*cos(p.y*3.7+p.x*2.9);wetPatch*=.67+.33*sin(p.x*4.1+sin(p.y*5.1));float roughness=.22+.55*wetPatch;float r=pow(max(0.,.5+.5*sin(p.x*15.2+p.y*3.1+time*2.7)),18.0)*.026;vec3 c=mix(.22*color,reflected*(.66+.48*wetPatch),.38+.54*fresnel)+vec3(.06,.12,.15)*r;
 float ripple=pow(max(0.,sin(p.x*24.0+p.y*14.8+time*3.3+sin(p.y*9.))),22.0);
 float pathMoon=exp(-abs(wp.x-2.65-.18*(wp.z+2.))*.57);float waveHit=pow(max(0.,cos(p.y*17.3+p.x*3.4+time*3.1+sin(p.x*8.1)+.6*cos(p.x*13.1+p.y*5.))),22.)*(.35+.65*max(0.,sin(p.x*8.7+p.y*3.1)));
 c+=vec3(.40,.51,.62)*waveHit*pathMoon*.62*wetPatch; c+=vec3(.12,.18,.20)*ripple*.04;
 float warmPath=exp(-abs(wp.x+3.5+.06*(wp.z-1.4))*1.55)*exp(-abs(wp.z-1.4)*.16); c+=vec3(.45,.19,.047)*warmPath*waveHit*.21;gl_FragColor=vec4(c,.79+.16*fresnel-roughness*.07);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`};
 const o=new Reflector(new T.PlaneGeometry(60,98,60,100),{color:0x425e69,textureWidth:640,textureHeight:640,multisample:0,clipBias:.005,shader});o.name='shallow floodwater planar reflection';o.rotation.x=-Math.PI/2;o.position.set(0,.225,-28);o.material.transparent=true;o.material.depthWrite=false;o.renderOrder=8;scene.add(o);return o;
}
function shaft(x,z,targetX,targetZ){
 const start=V(x,8.1,z),end=V(targetX,-.1,targetZ),d=end.clone().sub(start),len=d.length();
 const l=new T.SpotLight(0x8ddaf4,2900,32,.53,.66,1.8);l.position.copy(start);l.target.position.copy(end);l.castShadow=true;l.shadow.mapSize.set(768,768);l.shadow.camera.near=.3;l.shadow.camera.far=25;l.shadow.bias=-.00015;l.shadow.normalBias=.035;scene.add(l,l.target);
 // soft perspective-dependent participating-media volume, bounded by actual roof aperture.
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:timeUniform},vertexShader:`varying vec3 p;varying vec3 w;varying vec3 nw;void main(){p=position;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;nw=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*a;}`,fragmentShader:`varying vec3 p;varying vec3 w;varying vec3 nw;uniform float time;void main(){float f=pow(abs(dot(normalize(nw),normalize(cameraPosition-w))),2.7);float range=smoothstep(-5.,-3.3,p.y)*smoothstep(5.,3.,p.y);float noise=.75+.25*sin(w.x*2.+w.z*1.8+time*.17);gl_FragColor=vec4(.12,.40,.54,f*range*noise*.07);}`});
 const beam=new T.Mesh(new T.CylinderGeometry(.42,2.35,len,40,1,true),mat);beam.position.copy(start).addScaledVector(d,.5);beam.quaternion.setFromUnitVectors(V(0,1,0),d.normalize().negate());scene.add(beam);return l
}
function kelp(root,x,y,z,seed){const r=rng(seed),g=new T.Group();g.position.set(x,y,z);root.add(g);let mat=new T.MeshStandardMaterial({color:0x254a32,side:T.DoubleSide,roughness:.75});caustic(mat);let parts=[];for(let i=0;i<4;i++){const len=.6+r()*1.4,geo=new T.PlaneGeometry(.18+r()*.20,len,5,16),p=geo.attributes.position;for(let j=0;j<p.count;j++){let yy=p.getY(j)+len*.5,x=p.getX(j);p.setXYZ(j,x*(1-.8*yy/len)+.13*Math.sin(yy*4+i),yy,.1*Math.sin(yy*3.3+i))}geo.computeVertexNormals();let o=new T.Mesh(geo,mat);o.rotation.y=i*1.79;g.add(o);parts.push(o)}motionObjects.push({update(t){for(let i=0;i<parts.length;i++)parts[i].rotation.z=.16*Math.sin(t*.64+i+seed*.13)}});return g}
let water,dust;let staticBatch={before:0,after:0,groups:0};const portraitStart=innerHeight>innerWidth;const camPos=V(-.1,1.52,portraitStart?10.8:8.35);let yaw=portraitStart?.07:.025,pitch=portraitStart?.025:.065,goal=null,lastTime=0,frozen=false,inspect=null,drag=false,pinch=0,down=null,prev=null;const touches=new Map();
function look(){const forward=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));camera.position.copy(camPos);camera.lookAt(camPos.clone().add(forward))}
function collision(p){if(p.x<-1.12||p.x>1.12||p.z<-21.3||p.z>11.3||p.y<1.12||p.y>3.0)return true;for(const b of colliders){const a=b.userData.aabb;if(!a)continue;if(p.x+.24>a.min.x&&p.x-.24<a.max.x&&p.z+.24>a.min.z&&p.z-.24<a.max.z&&p.y+.23>a.min.y&&p.y-.82<a.max.y)return true}return false}
function mergeStaticRoot(group){
 if(group.isMesh)return;group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),bins=new Map();group.traverse(o=>{if(!o.isMesh||o.userData.flexible||o.isInstancedMesh||(o.material?.transparent&&o.material.name!=='weathered transparent canopy panes')||Array.isArray(o.material)||o.isSkinnedMesh||o.morphTargetInfluences||o.userData.surfaceParts)return;staticBatch.before++;const k=o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+!!o.castShadow+'|'+!!o.receiveShadow;const a=bins.get(k)||[];a.push(o);bins.set(k,a)});for(const arr of bins.values()){if(arr.length<2){staticBatch.after+=arr.length;continue}const gs=arr.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));let g=mergeGeometries(gs,false);if(!g){gs.forEach(g=>g.dispose());staticBatch.after+=arr.length;continue}gs.forEach(g=>g.dispose());g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,arr[0].material);o.name=group.name+' / static region batch';o.castShadow=arr[0].castShadow;o.receiveShadow=arr[0].receiveShadow;for(const x of arr)x.removeFromParent();group.add(o);staticBatch.after++;staticBatch.groups++}
}
function batchDistantCity(){const isDistant=o=>/^(terraced city house|hillside terrace|cypress silhouette|hilltop civic dome|distant waterfront masonry colonnade)/.test(o.name);
 const nearBatch=!new URLSearchParams(location.search).has('near-unbatched');
 const city=pickRoots.filter(o=>isDistant(o)||(nearBatch&&/^(arcade pier|open stone arcade bay|cast iron canopy column|near floodgate right eroded stone pier)/.test(o.name))),bins=new Map(),receipt={objects:city.length,before:0,after:0,triangles:0,nearObjects:city.filter(o=>!isDistant(o)).length};root.updateMatrixWorld(true);
 for(const owner of city){owner.traverse(o=>{if(!o.isMesh||o.material?.transparent||o.isInstancedMesh)return;let casts=!isDistant(owner)&&o.castShadow;let key=o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+casts+'|'+o.receiveShadow;let a=bins.get(key)||[];a.push({owner,o,casts});bins.set(key,a);receipt.before++;})}
 let generated=[];for(const arr of bins.values()){let spans=[],tris=0,gs=arr.map(({owner,o})=>{const g=o.geometry.clone().applyMatrix4(o.matrixWorld),n=g.index?g.index.count/3:g.attributes.position.count/3;spans.push({start:tris,end:tris+n,owner});tris+=n;return g});const g=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!g)throw Error('distant city merge unexpectedly failed');let m=new T.Mesh(g,arr[0].o.material);m.name='distant city projected batch';m.castShadow=arr[0].casts;m.receiveShadow=arr[0].o.receiveShadow;root.add(m);generated.push(m);cityBatchMeta.set(m,spans);receipt.after++;receipt.triangles+=tris;}
 for(const owner of city){owner.visible=false;}pickRoots=pickRoots.filter(o=>!city.includes(o)).concat(generated);return receipt;
}
function cityOwner(m,face){return cityBatchMeta.get(m)?.find(s=>face>=s.start&&face<s.end)?.owner??null}
function surfaceDigest(){let h=2166136261;for(const o of surf){for(const a of [...Object.values(o.geometry.attributes),o.geometry.index]){let b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619)}}return h>>>0}
function sampleRoute(){let hit=0,min=Infinity;for(let i=0;i<=550;i++){const p=V(-.10,1.52,7.20-i*.05);if(collision(p))hit++;for(const o of colliders){const b=o.userData.aabb;if(!b||p.y+.23<b.min.y||p.y-.82>b.max.y)continue;const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);min=Math.min(min,Math.hypot(dx,dz))}}return{samples:551,collisionHits:hit,minCenterDistance:min,scope:'camera cylinder vs conservative world AABBs, not complete mesh physics'}}
function pickRoot(o){let q=o;while(q){if(pickRoots.includes(q)||q.userData.surfaceParts)return q;q=q.parent}return null}
function startInspect(hit){let selected=pickRoot(hit.object);if(!selected)return false;let obj,desc;const owner=cityOwner(selected,hit.faceIndex);if(owner){obj=owner.clone(true);obj.visible=true;obj.applyMatrix4(owner.parent.matrixWorld);desc=owner.name}else if(selected.userData.surfaceParts){const ext=extractPlate(T,selected,hit.faceIndex);if(!ext)return false;obj=ext.mesh;obj.applyMatrix4(selected.matrixWorld);desc=selected.name+' / '+ext.part.role}else{obj=selected.clone(true);obj.applyMatrix4(selected.parent.matrixWorld);desc=selected.name}
 const saved={pos:camPos.clone(),yaw,pitch,goal:goal?.clone()??null,time:lastTime},bbox=new T.Box3().setFromObject(obj),center=bbox.getCenter(new T.Vector3()),size=bbox.getSize(new T.Vector3()).length();obj.position.sub(center);inspectScene.add(obj);inspect={obj,saved,angle:.6,el:.28,dist:Math.max(.48,size*1.65),min:Math.max(.12,size*.32),desc};state.inspect=true;state.selected=desc;return true}
function exitInspect(){if(!inspect)return;inspectScene.remove(inspect.obj);camPos.copy(inspect.saved.pos);yaw=inspect.saved.yaw;pitch=inspect.saved.pitch;goal=inspect.saved.goal;lastTime=inspect.saved.time;inspect=null;state.inspect=false;state.selected=null;look()}
const ray=new T.Raycaster();function tap(x,y){if(inspect){exitInspect();return}ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const hits=ray.intersectObjects([...surf,...pickRoots],true);if(hits.length&&startInspect(hits[0]))return;const ground=new T.Plane(V(0,1,0),-.08),p=new T.Vector3();if(ray.ray.intersectPlane(ground,p)){p.x=T.MathUtils.clamp(p.x,-.95,.95);p.z=T.MathUtils.clamp(p.z,-21.2,11.0);p.y=camPos.y;goal=p}}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=icamera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?96:59;camera.updateProjectionMatrix();icamera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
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
const amb=new T.HemisphereLight(0xb3bbc4,0x4b4940,.90);scene.add(amb);
inspectScene.add(new T.HemisphereLight(0xd8ecff,0x4a3430,2));const il=new T.DirectionalLight(0xffdfb1,3);il.position.set(5,7,6);inspectScene.add(il);const bl=new T.DirectionalLight(0x67c9ff,1.3);bl.position.set(-5,2,-5);inspectScene.add(bl);
async function main(){
 const N=window.DETAIL_SIZE||512,materials={},replacements={};const manifest=[['stone','masonry-face',997],['slab','pavement',341],['metal','painted-steel',1087],['plaster','flaking-plaster',472],['back','mortar',278],['deep','deep-plaster',183],['pipe','rust-pipe',726],['grille','aged-grille',811],['wood','wood-fibre',412],['tram','tram-steel',219],['barkwood','barkwood-detail',841]];
 const initial=performance.now();for(const [key,role,seed] of manifest){materials[key]=bakeDetail(T,role,seed,128).material;caustic(materials[key]);}
 const {stone,slab,metal,plaster,back}=materials;for(const k of ['tram','barkwood','pipe'])materials[k].vertexColors=false;materials.tram.color.setHex(0x878079);
 function transfer(dst,src){for(const k of ['map','normalMap','roughnessMap','metalnessMap','normalScale','roughness','metalness'])dst[k]=src[k];dst.bumpMap=null;dst.bumpScale=0;dst.needsUpdate=true;dst.name=src.name;}
 // Original prop materials retain identity and geometry, only replace weathering maps.
 for(const [key,kind] of Object.entries({stone:'stone',metal:'grille',wood:'wood',paint:'metal',rail:'pipe',plaster:'deep'})){transfer(art[key],materials[kind]);replacements[key]=kind}
 art.paint.color.setHex(0xb6b1a6);art.wood.color.setHex(0x82735c);
 for(const o of Object.values(art))if(o.isMeshStandardMaterial||o.isMeshPhysicalMaterial)caustic(o);
 state.detail={N,previewSize:128,finalSizes:{},progress:0,roles:manifest.map(x=>x[1]),replacements,readyMs:performance.now()-initial,mode:'procedural-only; no video pixels or photographic maps'};
 floor(slab,back);wall(-1,-8.60,14.1,0,8.8,7851,stone,plaster,back);const basin=new T.MeshStandardMaterial({color:0x14232a,roughness:.9});box(root,basin,0,-.45,-29,58,.40,92,'continuous submerged riverbed',false);
 state.architecture=buildCityArchitecture(T,root,scene,art,materials,{addProp,colliders,motionObjects,rng,box,V});
 const portalPier=new T.Group();portalPier.name='near floodgate right eroded stone pier';portalPier.position.set(7.13,0,2.25);root.add(portalPier);
 const pierMat=art.stone.clone();pierMat.color.setHex(0x8b908a);pierMat.vertexColors=false;
 const pierDark=art.plaster.clone();pierDark.color.setHex(0x555b59);pierDark.vertexColors=false;
 box(portalPier,pierDark,0,4.75,0,1.19,9.5,1.17,'solid pier core',true);
 for(let j=0;j<14;j++){let y=.38+j*.60,w=1.26+.09*Math.sin(j*3.7),d=1.28+.08*Math.cos(j*3.9),g=new T.BoxGeometry(w,.58,d,2,2,2),a=g.attributes.position;for(let k=0;k<a.count;k++){let x=a.getX(k),yy=a.getY(k),z=a.getZ(k),v=.019*Math.sin(x*23+yy*28+z*19+j*6);a.setXYZ(k,x+v,yy+v*.7,z+v*.7)}g.computeVertexNormals();let m=new T.Mesh(g,pierMat);m.position.y=y;m.castShadow=true;m.receiveShadow=true;portalPier.add(m);}
 for(const [y,w,h]of [[.23,1.76,.30],[.48,1.51,.18],[7.76,1.52,.21],[8.01,1.74,.22]])box(portalPier,pierMat,0,y,0,w,h,w,'chipped moulded pier band');
 addProp(portalPier,false);
 const tram=METAWorldKit.railcar(root,art,{x:5.35,z:-5.7,length:8.6,windows:5,seed:19});tram.rotation.set(-.11,.46,.18);tram.scale.setScalar(1.32);tram.position.y=.09;const td=dressTram(T,tram,materials,art,timeUniform,caustic,119);
 td.leafMesh.material.color.setHex(0x859171);tram.traverse(o=>{if(o.isMesh&&o.material===art.glass){o.material=art.glass.clone();o.material.color.setHex(0x5d7070);o.material.roughness=.42;o.material.opacity=.27;}});const tramExtra=new T.Group();tramExtra.name='weathered iron trim and partial broken glazings';tram.add(tramExtra);
 for(let j=0;j<6;j++){let z=-3.78+j*1.51;let curve=[];for(let k=0;k<=12;k++){let a=k*Math.PI/12;curve.push(V(1.33*Math.cos(a),2.09+.49*Math.sin(a),z));}
 let rr=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curve),20,.040,7,false),materials.pipe);tramExtra.add(rr);
 for(let side of [-1,1]){let zz=z+.23;let window=new T.Shape();window.moveTo(-.19,-.29);window.lineTo(.19,-.29);window.lineTo(.15,.10);window.lineTo(-.02,-.02);window.lineTo(-.19,.25);window.closePath();let m=new T.Mesh(new T.ShapeGeometry(window),new T.MeshPhysicalMaterial({color:0x87a5b1,roughness:.24,metalness:.20,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false}));m.position.set(side*1.373,1.49,zz);m.rotation.y=side*Math.PI/2;tramExtra.add(m);}
 }
 for(let side of [-1,1])for(let j=0;j<11;j++){let o=box(tramExtra,materials.pipe,side*1.457,.57,-4.0+j*.80,.035,.51,.034,'rivet-stained seam reinforcement');o.rotation.x=.06*Math.sin(j*3.5);}
 addProp(tram);
 const kiosk=METAWorldKit.kiosk(root,art,-3.55,1.40);kiosk.scale.setScalar(1.18);addProp(kiosk);const fallenClock=METAWorldKit.clock(root,art,-2.29,.53,4.42);fallenClock.scale.setScalar(1.10);fallenClock.rotation.set(-.77,.25,-.36);fallenClock.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===0x9b9880){o.material=o.material.clone();o.material.map=art.plaster.map;o.material.color.setHex(0x9c9d8e);o.material.roughness=.87;caustic(o.material)}});const cd=dressClock(T,fallenClock,materials.barkwood,art,281);const kd=dressKiosk(T,kiosk,materials.barkwood,art,357);// Original dial and hand silhouette remain. Actual Roman numeral strokes and weathered cracked region.
 const dialGroup=new T.Group();dialGroup.name='clock enamel Roman marks and fractures';fallenClock.add(dialGroup);
 const roman=new T.MeshStandardMaterial({color:0x202322,roughness:.86}),enamel=new T.MeshStandardMaterial({color:0x4e5350,roughness:.95});
 function stroke(p,a,b,w=.014,z=.207){const d=b.clone().sub(a);let o=box(p,roman,(a.x+b.x)*.5,(a.y+b.y)*.5,z,w,d.length(),.008,'clock Roman type stroke');o.rotation.z=-Math.atan2(d.x,d.y);return o}
 const chars={'I':[[0,0,0,1]],'V':[[-.4,1,0,0],[0,0,.4,1]],'X':[[-.4,0,.4,1],[.4,0,-.4,1]]},labels=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 for(let i=0;i<12;i++){let a=i*Math.PI/6,q=new T.Group();q.position.set(.57*Math.sin(a),.57*Math.cos(a),0);q.rotation.z=-a;dialGroup.add(q);for(let j=0;j<labels[i].length;j++)for(const path of chars[labels[i][j]]){let t=(j-(labels[i].length-1)/2)*.032;stroke(q,V(t+path[0]*.040,(path[1]-.5)*.078,0),V(t+path[2]*.040,(path[3]-.5)*.078,0),.009)}}
 const originalFace=fallenClock.children.find(o=>o.isMesh&&o.material?.color?.getHex()===0x9c9d8e);
 const holePts=[[.12,-.11],[.28,-.18],[.24,-.27],[.40,-.31],[.46,-.43],[.36,-.51],[.24,-.43],[.11,-.35],[.14,-.26]],hole=new T.Path();hole.moveTo(...holePts[0]);for(const xy of holePts.slice(1))hole.lineTo(...xy);hole.closePath();
 if(originalFace){const shape=new T.Shape();shape.absarc(0,0,.77,0,Math.PI*2,false);shape.holes.push(hole);const g=new T.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelSize:.005,bevelThickness:.003,bevelSegments:1,curveSegments:48}),uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)/1.54+.5,uv.getY(j)/1.54+.5);
 const damagedFace=new T.Mesh(g,[originalFace.material,enamel]);damagedFace.position.z=.113;damagedFace.name='genuine cut enamel dial with missing jagged polygon';damagedFace.castShadow=true;damagedFace.receiveShadow=true;fallenClock.remove(originalFace);fallenClock.add(damagedFace);
 const backing=new T.Mesh(new T.CircleGeometry(.76,72),new T.MeshStandardMaterial({color:0x151b1b,roughness:.92}));backing.position.z=.1115;backing.name='recess visible through dial aperture';fallenClock.add(backing);}
 for(const o of [...fallenClock.children])if(o.isMesh&&o.geometry?.type==='BoxGeometry'&&o.material===art.dark&&Math.hypot(o.position.x,o.position.y)>.61)fallenClock.remove(o);
 let rr2=rng(662);for(let j=0;j<13;j++){let a=.8+rr2()*3.15,x=.19,y=-.26;for(let k=0;k<3;k++){let nx=x+Math.cos(a)*(.025+rr2()*.08),ny=y+Math.sin(a)*(.025+rr2()*.08);stroke(dialGroup,V(x,y,0),V(nx,ny,0),.002+rr2()*.003,.205);x=nx;y=ny;a+=rr2()*.65-.325;}}
 addProp(fallenClock);state.propDetails={tram:{plates:td.plates,rivets:td.rivets,stems:td.stems,leaves:td.leaves,leafTriangles:td.leafTriangles},clock:cd,kiosk:kd};
 // Kiosk amber light, preserved donor lamp, reflected by actual floodwater.
 const kioskFrame=new T.Group();kioskFrame.name='curved roof ribs and wooden mullions';kiosk.add(kioskFrame);
 for(let j=0;j<8;j++){let a=j*Math.PI/4,x=Math.cos(a),z=Math.sin(a);
 for(let k of [-1,0,1]){let frame=box(kioskFrame,materials.barkwood,x*1.08+Math.sin(a)*k*.225,1.55,z*1.08-Math.cos(a)*k*.225,.052,.85,.054,'weathered vertical glazing mullion');frame.rotation.y=-a;}
 let b=box(kioskFrame,materials.barkwood,x*1.085,1.55,z*1.085,.84,.042,.035,'window midrail');b.rotation.y=Math.PI/2-a;
 let pts=[V(1.20*x,2.15,1.20*z),V(.93*x,2.43,.93*z),V(.63*x,2.64,.63*z),V(.19*x,2.75,.19*z)];
 let mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.038,7,false),materials.pipe);mesh.castShadow=true;kioskFrame.add(mesh);
 }
 const dome=new T.Mesh(new T.SphereGeometry(1.18,24,12,0,Math.PI*2,0,Math.PI/2),materials.pipe);dome.scale.y=.48;dome.position.y=2.1;dome.castShadow=true;kioskFrame.add(dome);
 const interior=new T.Group();interior.name='original station ledger desk and ticket drawers';kiosk.add(interior);
 const paper=new T.MeshStandardMaterial({color:0x8c8779,roughness:.98}),leather=new T.MeshStandardMaterial({color:0x524030,roughness:.91}),ceramic=new T.MeshStandardMaterial({color:0x776e62,roughness:.54});
 for(let i=0;i<5;i++){let o=box(interior,i%2?paper:leather,.31+.018*i,1.085+.029*i,.23,.32-.011*i,.028,.24+.012*i,'weathered station ledger');o.rotation.y=-.12+i*.028;}
 box(interior,art.wood,-.23,1.19,-.13,.40,.24,.34,'ticket storage box');box(interior,art.brass,-.23,1.20,.055,.09,.028,.015,'ticket box clasp');
 const mug=new T.Mesh(new T.CylinderGeometry(.07,.055,.125,14),ceramic);mug.position.set(.03,1.126,-.26);interior.add(mug);const handle=new T.Mesh(new T.TorusGeometry(.047,.012,6,12),ceramic);handle.position.copy(mug.position);handle.position.x+=.078;interior.add(handle);
 const lamp=kiosk.getObjectByName('caged amber lamp');if(lamp){lamp.scale.setScalar(.64);lamp.traverse(x=>{if(x.isPointLight){x.intensity=10;x.distance=2.25;x.decay=2.0;motionObjects.push({update(t){x.intensity=10*(.96+.04*Math.sin(t*1.43));}})}});}
 const glow=new T.PointLight(0xffb86d,1.0,1.9,2);glow.position.set(-3.55,1.69,1.65);scene.add(glow);
 let rr=rng(120);
 const rubbleMat=art.stone.clone();rubbleMat.color.setHex(0x65716d);rubbleMat.vertexColors=false;rubbleMat.roughness=.82;
 
 const rubbleRoot=new T.Group();rubbleRoot.name='partially submerged broken masonry around old clock';root.add(rubbleRoot);
 for(let i=0;i<17;i++){const geom=new T.DodecahedronGeometry(.22+rr()*.27,0);let a=geom.attributes.position;for(let k=0;k<a.count;k++){let x=a.getX(k),y=a.getY(k),z=a.getZ(k);a.setXYZ(k,x*(.8+rr()*.4),y*(.7+rr()*.4),z*(.8+rr()*.4))}geom.computeVertexNormals();const o=new T.Mesh(geom,rubbleMat);o.position.set(-3.0-rr()*1.65,.15+rr()*.33,4.4+rr()*3.3);o.scale.set(1.2,.75+rr()*.45,.8+rr()*.55);o.rotation.set(rr()*3,rr()*3,rr()*3);o.castShadow=true;o.receiveShadow=true;rubbleRoot.add(o);}addProp(rubbleRoot,false);
 
 // Fallen closed debris out of the central walking corridor.
 const debris=batch({origin:V(-5.8,.06,7.8),u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Irregular wet rubble fragments',slab);
 for(let i=0;i<48;i++){let x=i%2?10+rr()*1.1:rr()*2.65,y=i<30?rr()*6:rr()*30,w=.25+rr()*.88,h=.22+rr()*.69;debris.plate({x,y,w,h,z:rr()*.14,depth:.08,relief:.09+rr()*.43,wear:.15,seed:880+i,role:'rubble',color:[.63,.66,.61],bevel:.20});}add(debris.finish());
 // A real sky dome with original procedural cloud fields and moon disc.
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{time:timeUniform},vertexShader:`varying vec3 w;void main(){w=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 w;uniform float time;float f(vec3 p){return sin(p.x*15.+sin(p.z*12.0)+p.y*13.1)*sin(p.z*17.0+p.y*15.0)+.4*sin(p.x*41.+p.y*27.0)*cos(p.z*36.); }void main(){vec3 p=normalize(w);vec3 dir=normalize(vec3(.56,.51,-1.));float d=length(p-dir);float cloud=.5+.31*f(p+vec3(time*.002,0.,time*.001));vec3 c=mix(vec3(.075,.115,.146),vec3(.019,.035,.057),smoothstep(-.1,.7,p.y));c*=.70+.68*cloud;c+=vec3(.12,.18,.22)*exp(-d*16.);c+=vec3(.12,.17,.21)*exp(-d*4.0)*.3*cloud;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const sky=new T.Mesh(new T.SphereGeometry(145,48,22),skyMat);sky.position.set(0,0,-8);sky.renderOrder=-100;scene.add(sky);
 // World-space distant moon, with a soft physically located halo, not a pasted background.
 const moonPos=V(63.2,57.4,-105.5);
 const moonMat=new T.ShaderMaterial({fog:false,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){float d=length(v);if(d>1.)discard;float p=.9+.06*sin(v.x*15.+sin(v.y*17.))*cos(v.y*13.)+.04*sin(v.x*29.+v.y*37.);float l=sqrt(max(0.,1.-d*d));gl_FragColor=vec4(vec3(.83,.91,1.)*(.82+.18*l)*p,1.);}`});
 const moon=new T.Mesh(new T.PlaneGeometry(3.1,3.1),moonMat);moon.position.copy(moonPos);moon.name='luminous moon disc';scene.add(moon);
 const haloMat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){float d=length(v);float a=exp(-d*8.5)*.8*(1.-smoothstep(.65,1.,d));gl_FragColor=vec4(.42,.66,.82,a);}`});
 const halo=new T.Mesh(new T.PlaneGeometry(31,31),haloMat);halo.position.copy(moonPos).add(V(0,0,-.12));scene.add(halo);
 // Thin ground mist between the station opening and true city geometry. Time-varying opacity.
 for(const [z,h,offset] of [[-20,1.75,2.],[ -28,2.5,4.7],[-39,3.1,6.2]]){const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:timeUniform,offset:{value:offset}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float time;uniform float offset;void main(){float a=(.14+.07*sin(v.x*20.+sin(v.y*11.)+time*.21+offset))*(1.-smoothstep(.08,.95,v.y))*smoothstep(0.,.12,v.x)*smoothstep(1.,.86,v.x);gl_FragColor=vec4(.19,.32,.40,a);}`});const fog=new T.Mesh(new T.PlaneGeometry(50,h),mat);fog.position.set(0,h*.5,z);scene.add(fog);} 

 // Moonlit reflected water, illuminated rust and warm local contrast.
 const sun=new T.DirectionalLight(0xb6d7ed,1.45);sun.position.set(9,24,-32);sun.castShadow=true;sun.shadow.mapSize.set(768,768);sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;sun.shadow.camera.near=.2;sun.shadow.camera.far=60;sun.shadow.bias=-.00020;sun.shadow.normalBias=.045;sun.target.position.set(0,0,-8);scene.add(sun,sun.target);
 const tramLight=new T.SpotLight(0xb3dced,132,20,.70,.85,1.85);tramLight.position.set(-1.5,6.2,2.3);tramLight.target.position.set(5.35,1.55,-5.7);scene.add(tramLight,tramLight.target);
 const fill=new T.PointLight(0x83a9bc,10,16,1.9);fill.position.set(-1.4,6.8,-15);scene.add(fill);
 const warm=new T.PointLight(0xffbc81,0,3,2);warm.position.set(-3.55,1.6,1.4);scene.add(warm);const cool=new T.DirectionalLight(0x9fb0c0,.60);cool.position.set(1,5,11);scene.add(cool);const clockLight=new T.SpotLight(0xc1d4d7,24,8,.65,.86,1.9);clockLight.position.set(-.5,4.2,5.0);clockLight.target.position.set(-2.29,.53,4.42);scene.add(clockLight,clockLight.target);
 const weathered=new Set();root.traverse(o=>{let m=o.material;if(!m||Array.isArray(m)||weathered.has(m)||!m.map||!m.isMeshStandardMaterial)return;
 const key=m.name;if(!/masonry-face|flaking-plaster|deep-plaster|tram-steel|mortar/.test(key))return;weathered.add(m);
 const prior=m.onBeforeCompile;
 m.onBeforeCompile=sh=>{prior(sh);sh.vertexShader='varying vec3 vWeatherPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWeatherPos=(modelMatrix*vec4(transformed,1.)).xyz;');sh.fragmentShader='varying vec3 vWeatherPos;\nfloat whash(vec3 p){return fract(sin(dot(p,vec3(53.19,127.1,311.7)))*43758.5453);}float wnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(whash(i),whash(i+vec3(1,0,0)),f.x),mix(whash(i+vec3(0,1,0)),whash(i+vec3(1,1,0)),f.x),f.y),mix(mix(whash(i+vec3(0,0,1)),whash(i+vec3(1,0,1)),f.x),mix(whash(i+vec3(0,1,1)),whash(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float weatherMacro=wnoise(vWeatherPos*1.6)*.62+wnoise(vWeatherPos*6.)*.27+wnoise(vWeatherPos*24.)*.11;
 float trail=wnoise(vWeatherPos*vec3(8.2,.45,8.2))*wnoise(vWeatherPos*vec3(2.,1.4,2.));
 diffuseColor.rgb*=.70+.44*weatherMacro+.18*smoothstep(.23,.61,weatherMacro);
 diffuseColor.rgb*=1.-.21*smoothstep(.30,.61,trail);diffuseColor.rgb*=mix(.64,1.,smoothstep(.15,.70,vWeatherPos.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.91,.84),.16*smoothstep(.32,.58,trail));`);};
 m.customProgramCacheKey=()=> 'A02-R2-world-runoff-v1';m.needsUpdate=true;
 });
 state.worldWeatherMaterialCount=weathered.size;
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
  if(job.key==='deep'){fallenClock.traverse(o=>{if(o.isMesh){for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.color?.getHex()===0x9c9d8e){m.map=next.map;m.needsUpdate=true;}}})}
  root.traverse(o=>{const m=o.material;if(!m||Array.isArray(m))return;let changed=false;for(const [prop,idx] of [['map',0],['normalMap',1],['roughnessMap',2]])if(m[prop]===oldMaps[idx]&&oldMaps[idx]){m[prop]=next[prop];changed=true;}if(changed)m.needsUpdate=true;});for(const old of new Set(oldMaps))old?.dispose();next.dispose();
  state.detail.finalSizes[job.key]=job.size;state.detail.progress=++completed;
  if(completed===jobOrder.length){state.detail.readyMs=performance.now()-initial;state.ready=true;}
 }
 let worker;
 function fallback(i){if(i>=jobOrder.length)return;const job=jobOrder[i];try{const done=bakeDetail(T,job.role,job.seed,job.size);install(job,done.arrays);done.material.dispose();setTimeout(()=>fallback(i+1),15)}catch(e){state.error=e.message;console.error(e)}}
 try{worker=new Worker(URL.createObjectURL(new Blob([window.DETAIL_WORKER],{type:'text/javascript'})));worker.onmessage=e=>{if(e.data.error){worker.terminate();fallback(completed);return}try{install(e.data.job,e.data.arrays);if(completed===jobOrder.length)worker.terminate();else worker.postMessage(jobOrder[completed])}catch(error){state.error=error.message;console.error(error);worker.terminate()}};worker.onerror=()=>{worker.terminate();fallback(completed)};worker.postMessage(jobOrder[0]);}catch(e){fallback(0)}

}
main().catch(e=>{state.error=e.message;console.error(e);document.body.dataset.error=e.message});
