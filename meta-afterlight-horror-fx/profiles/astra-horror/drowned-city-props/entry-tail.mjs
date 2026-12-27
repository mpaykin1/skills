const V=(x,y,z)=>new T.Vector3(x,y,z),scene=new T.Scene(),inspectScene=new T.Scene();
scene.background=new T.Color(0x052332);scene.fog=new T.FogExp2(0x10323d,.047);inspectScene.background=new T.Color(0x14232d);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false;document.body.appendChild(renderer.domElement);
const camera=new T.PerspectiveCamera(67,1,.06,100),icamera=new T.PerspectiveCamera(38,1,.01,100);
const root=new T.Group();root.name='Original submerged maintenance terminal';scene.add(root);let surf=[],pickRoots=[],colliders=[],timeUniform={value:0},motionObjects=[];
const art=METAWorldKit.library(),clock=new T.Clock();
const state=window.testState={ready:false,error:null,frames:0,inspect:false,selected:null,depth:'Beer-Lambert spectral attenuation approximation',reflection:'native planar reflection at ceiling opening',sourceProof:'PR343 original art-kit source'};
const textureLoader=new T.TextureLoader();
async function loadMap(name,k,srgb){const url=window.SURFACE_MAPS[name][k],t=await textureLoader.loadAsync(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t}
function caustic(mat){
 if(mat.userData.caustic)return;mat.userData.caustic=true;
 mat.onBeforeCompile=s=>{s.uniforms.metaWaterTime=timeUniform;s.vertexShader='varying vec3 metaWorld;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 metaP=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nmetaP=instanceMatrix*metaP;\n#endif\nmetaWorld=(modelMatrix*metaP).xyz;');s.fragmentShader=`varying vec3 metaWorld;uniform float metaWaterTime;
 float causticField(vec2 p){vec2 q=p+vec2(.17*sin(p.y*2.3+metaWaterTime*.8),.15*cos(p.x*2.-metaWaterTime*.72));float a=sin(q.x*4.6+sin(q.y*2.8+metaWaterTime*.7));float b=sin(q.y*5.4+cos(q.x*2.2-metaWaterTime*.6));float c=sin((q.x+q.y)*6.+metaWaterTime*.4);return pow(clamp((a*b*.68+c*.32)*.5+.5,0.,1.),6.);}
 `+s.fragmentShader.replace('#include <opaque_fragment>',`float depth=max(0.,8.2-metaWorld.y);float skyPath=exp(-.083*depth);vec2 cw=metaWorld.xz+metaWorld.y*vec2(.24,.18);float access=exp(-.035*pow(metaWorld.x+1.5,2.))*smoothstep(-26.,-19.,metaWorld.z)*smoothstep(8.,3.,metaWorld.z);float c=causticField(cw);outgoingLight*=exp(-vec3(.037,.022,.013)*depth);outgoingLight+=diffuseColor.rgb*vec3(.18,.72,.83)*c*skyPath*access*.80;\n#include <opaque_fragment>`);};mat.customProgramCacheKey=()=>'meta-water-caustic-v1';
}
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
 box(root,back,0,-.25,-8,12.24,.5,32,'solid foundation',false);
 for(let zi=0;zi<4;zi++){const o=V(-6.08,0,8-8*zi),a=batch({origin:o,u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Broken flooded paving sector '+zi,mat);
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
 const shader={name:'Real reflected underwater surface',uniforms:{color:{value:new T.Color(0x1b788c)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time:{value:0}},vertexShader:`uniform mat4 textureMatrix;uniform float time;varying vec4 vUv;varying vec2 p;void main(){p=position.xy;vec3 q=position;q.z+=.027*sin(q.x*3.5+time*.8)+.018*sin(q.y*5.1-time*1.1);vUv=textureMatrix*vec4(q,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);}`,fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;uniform float time;varying vec4 vUv;varying vec2 p;void main(){vec2 uv=vUv.xy/vUv.w;uv+=.005*vec2(sin(p.x*5.+p.y*2.+time),cos(p.y*5.-p.x*2.5-time*.9));vec3 reflected=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;float wave=pow(.5+.5*sin(p.x*4.+p.y*3.+time*.9+sin(p.y*5.))*cos(p.y*2.1-p.x*.3+time*.45),5.);vec3 c=mix(color,reflected,.56)+vec3(.045,.16,.20)*wave;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`};
 const o=new Reflector(new T.PlaneGeometry(22,37,40,60),{color:0x13758b,textureWidth:384,textureHeight:384,multisample:0,clipBias:.004,shader});o.name='water surface planar reflection';o.rotation.x=Math.PI/2;o.position.set(0,8.2,-9);scene.add(o);return o;
}
function shaft(x,z,targetX,targetZ){
 const start=V(x,8.1,z),end=V(targetX,-.1,targetZ),d=end.clone().sub(start),len=d.length();
 const l=new T.SpotLight(0x8ddaf4,2900,32,.53,.66,1.8);l.position.copy(start);l.target.position.copy(end);l.castShadow=true;l.shadow.mapSize.set(768,768);l.shadow.camera.near=.3;l.shadow.camera.far=25;l.shadow.bias=-.00015;l.shadow.normalBias=.035;scene.add(l,l.target);
 // soft perspective-dependent participating-media volume, bounded by actual roof aperture.
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:timeUniform},vertexShader:`varying vec3 p;varying vec3 w;varying vec3 nw;void main(){p=position;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;nw=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*a;}`,fragmentShader:`varying vec3 p;varying vec3 w;varying vec3 nw;uniform float time;void main(){float f=pow(abs(dot(normalize(nw),normalize(cameraPosition-w))),2.7);float range=smoothstep(-5.,-3.3,p.y)*smoothstep(5.,3.,p.y);float noise=.75+.25*sin(w.x*2.+w.z*1.8+time*.17);gl_FragColor=vec4(.12,.40,.54,f*range*noise*.07);}`});
 const beam=new T.Mesh(new T.CylinderGeometry(.42,2.35,len,40,1,true),mat);beam.position.copy(start).addScaledVector(d,.5);beam.quaternion.setFromUnitVectors(V(0,1,0),d.normalize().negate());scene.add(beam);return l
}
function kelp(root,x,y,z,seed){const r=rng(seed),g=new T.Group();g.position.set(x,y,z);root.add(g);let mat=new T.MeshStandardMaterial({color:0x254a32,side:T.DoubleSide,roughness:.75});caustic(mat);let parts=[];for(let i=0;i<4;i++){const len=.6+r()*1.4,geo=new T.PlaneGeometry(.18+r()*.20,len,5,16),p=geo.attributes.position;for(let j=0;j<p.count;j++){let yy=p.getY(j)+len*.5,x=p.getX(j);p.setXYZ(j,x*(1-.8*yy/len)+.13*Math.sin(yy*4+i),yy,.1*Math.sin(yy*3.3+i))}geo.computeVertexNormals();let o=new T.Mesh(geo,mat);o.rotation.y=i*1.79;g.add(o);parts.push(o)}motionObjects.push({update(t){for(let i=0;i<parts.length;i++)parts[i].rotation.z=.16*Math.sin(t*.64+i+seed*.13)}});return g}
let water,dust;let staticBatch={before:0,after:0,groups:0};const camPos=V(.05,2.03,6.25);let yaw=.025,pitch=.02,goal=null,lastTime=0,frozen=false,inspect=null,drag=false,pinch=0,down=null,prev=null;const touches=new Map();
function look(){const forward=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));camera.position.copy(camPos);camera.lookAt(camPos.clone().add(forward))}
function collision(p){if(p.x<-1.12||p.x>1.12||p.z<-21.3||p.z>7||p.y<1.12||p.y>3.0)return true;for(const b of colliders){const a=b.userData.aabb;if(!a)continue;if(p.x+.24>a.min.x&&p.x-.24<a.max.x&&p.z+.24>a.min.z&&p.z-.24<a.max.z&&p.y+.23>a.min.y&&p.y-.82<a.max.y)return true}return false}
function mergeStaticRoot(group){
 if(group.isMesh)return;group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),bins=new Map();group.traverse(o=>{if(!o.isMesh||o.userData.flexible||o.isInstancedMesh||o.material?.transparent||Array.isArray(o.material)||o.isSkinnedMesh||o.morphTargetInfluences||o.userData.surfaceParts)return;staticBatch.before++;const k=o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+!!o.castShadow+'|'+!!o.receiveShadow;const a=bins.get(k)||[];a.push(o);bins.set(k,a)});for(const arr of bins.values()){if(arr.length<2){staticBatch.after+=arr.length;continue}const gs=arr.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));let g=mergeGeometries(gs,false);if(!g){gs.forEach(g=>g.dispose());staticBatch.after+=arr.length;continue}gs.forEach(g=>g.dispose());g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,arr[0].material);o.name=group.name+' / static region batch';o.castShadow=arr[0].castShadow;o.receiveShadow=arr[0].receiveShadow;for(const x of arr)x.removeFromParent();group.add(o);staticBatch.after++;staticBatch.groups++}
}
function surfaceDigest(){let h=2166136261;for(const o of surf){for(const a of [...Object.values(o.geometry.attributes),o.geometry.index]){let b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619)}}return h>>>0}
function sampleRoute(){let hit=0,min=Infinity;for(let i=0;i<=550;i++){const p=V(0,2.03,6.25-i*.05);if(collision(p))hit++;for(const o of colliders){const b=o.userData.aabb;if(!b||p.y+.23<b.min.y||p.y-.82>b.max.y)continue;const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);min=Math.min(min,Math.hypot(dx,dz))}}return{samples:551,collisionHits:hit,minCenterDistance:min,scope:'camera cylinder vs conservative world AABBs, not complete mesh physics'}}
function pickRoot(o){let q=o;while(q){if(pickRoots.includes(q)||q.userData.surfaceParts)return q;q=q.parent}return null}
function startInspect(hit){let selected=pickRoot(hit.object);if(!selected)return false;let obj,desc;if(selected.userData.surfaceParts){const ext=extractPlate(T,selected,hit.faceIndex);if(!ext)return false;obj=ext.mesh;obj.applyMatrix4(selected.matrixWorld);desc=selected.name+' / '+ext.part.role}else{obj=selected.clone(true);obj.applyMatrix4(selected.parent.matrixWorld);desc=selected.name}
 const saved={pos:camPos.clone(),yaw,pitch,goal:goal?.clone()??null,time:lastTime},bbox=new T.Box3().setFromObject(obj),center=bbox.getCenter(new T.Vector3()),size=bbox.getSize(new T.Vector3()).length();obj.position.sub(center);inspectScene.add(obj);inspect={obj,saved,angle:.6,el:.28,dist:Math.max(.48,size*1.65),min:Math.max(.12,size*.32),desc};state.inspect=true;state.selected=desc;return true}
function exitInspect(){if(!inspect)return;inspectScene.remove(inspect.obj);camPos.copy(inspect.saved.pos);yaw=inspect.saved.yaw;pitch=inspect.saved.pitch;goal=inspect.saved.goal;lastTime=inspect.saved.time;inspect=null;state.inspect=false;state.selected=null;look()}
const ray=new T.Raycaster();function tap(x,y){if(inspect){exitInspect();return}ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const hits=ray.intersectObjects([...surf,...pickRoots],true);if(hits.length&&startInspect(hits[0]))return;const ground=new T.Plane(V(0,1,0),-.08),p=new T.Vector3();if(ray.ray.intersectPlane(ground,p)){p.x=T.MathUtils.clamp(p.x,-.95,.95);p.z=T.MathUtils.clamp(p.z,-21.2,6.8);p.y=camPos.y;goal=p}}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=icamera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?75:60;camera.updateProjectionMatrix();icamera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const canvas=renderer.domElement;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);down={x:e.clientX,y:e.clientY,t:performance.now()};prev=[e.clientX,e.clientY];drag=true});
canvas.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;let old=touches.get(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const [a,b]=touches.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&inspect)inspect.dist=T.MathUtils.clamp(inspect.dist*pinch/d,inspect.min,50);else if(!inspect){const f=V(Math.sin(yaw),0,-Math.cos(yaw));const test=camPos.clone().addScaledVector(f,-(e.clientY-old[1])*.015).addScaledVector(V(-f.z,0,f.x),(e.clientX-old[0])*.008);if(!collision(test))camPos.copy(test)}pinch=d;return}
 if(inspect){inspect.angle+=(e.clientX-old[0])*.008;inspect.el=T.MathUtils.clamp(inspect.el+(e.clientY-old[1])*.006,-1.25,1.25)}else{yaw-=(e.clientX-old[0])*.0048;pitch=T.MathUtils.clamp(pitch+(e.clientY-old[1])*.0036,-1.2,1.2);look()}});
canvas.addEventListener('pointerup',e=>{const single=touches.size===1;touches.delete(e.pointerId);pinch=0;drag=touches.size>0;if(single&&down&&performance.now()-down.t<280&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8)tap(e.clientX,e.clientY)});
canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);pinch=0;drag=touches.size>0});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(inspect)inspect.dist=T.MathUtils.clamp(inspect.dist*Math.exp(e.deltaY*.001),inspect.min,50);else{let n=camPos.clone().addScaledVector(V(Math.sin(yaw),0,-Math.cos(yaw)),e.deltaY*.004);if(!collision(n))camPos.copy(n)}},{passive:false});
const keys=new Set();addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key==='Escape')exitInspect()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function draw(t,dt=0){renderer.info.reset();if(inspect){icamera.position.set(Math.cos(inspect.angle)*Math.cos(inspect.el)*inspect.dist,Math.sin(inspect.el)*inspect.dist,Math.sin(inspect.angle)*Math.cos(inspect.el)*inspect.dist);icamera.lookAt(0,0,0);renderer.render(inspectScene,icamera);state.frames++;return}
 lastTime=t;timeUniform.value=t;water.material.uniforms.time.value=t;for(const o of motionObjects)o.update(t);dust.position.set(.13*Math.sin(t*.17),.15*Math.sin(t*.13),.21*Math.sin(t*.12));if(dt){let delta=V(0,0,0);if(goal){let a=goal.clone().sub(camPos);if(a.length()<.05)goal=null;else delta.add(a.normalize().multiplyScalar(dt*1.4))}const f=V(Math.sin(yaw),0,-Math.cos(yaw));if(keys.has('w')||keys.has('arrowup'))delta.addScaledVector(f,dt*2.6);if(keys.has('s')||keys.has('arrowdown'))delta.addScaledVector(f,-dt*2.6);if(keys.has('a'))delta.addScaledVector(V(-f.z,0,f.x),-dt*1.8);if(keys.has('d'))delta.addScaledVector(V(-f.z,0,f.x),dt*1.8);const trial=camPos.clone().add(delta);if(!collision(trial))camPos.copy(trial);else goal=null}
 look();renderer.render(scene,camera);state.frames++;
}
const amb=new T.HemisphereLight(0xb7e5f2,0x282d28,.86);scene.add(amb);
inspectScene.add(new T.HemisphereLight(0xd8ecff,0x4a3430,2));const il=new T.DirectionalLight(0xffdfb1,3);il.position.set(5,7,6);inspectScene.add(il);const bl=new T.DirectionalLight(0x67c9ff,1.3);bl.position.set(-5,2,-5);inspectScene.add(bl);
async function main(){
 const N=window.DETAIL_SIZE||512,materials={},replacements={};const manifest=[['stone','masonry-face',997],['slab','pavement',341],['metal','painted-steel',1087],['plaster','flaking-plaster',472],['back','mortar',278],['deep','deep-plaster',183],['pipe','rust-pipe',726],['grille','aged-grille',811],['wood','wood-fibre',412],['tram','tram-steel',219],['barkwood','barkwood-detail',841]];
 const initial=performance.now();for(const [key,role,seed] of manifest){materials[key]=bakeDetail(T,role,seed,128).material;caustic(materials[key]);}
 const {stone,slab,metal,plaster,back}=materials;for(const k of ['tram','barkwood','pipe'])materials[k].vertexColors=false;
 function transfer(dst,src){for(const k of ['map','normalMap','roughnessMap','metalnessMap','normalScale','roughness','metalness'])dst[k]=src[k];dst.bumpMap=null;dst.bumpScale=0;dst.needsUpdate=true;dst.name=src.name;}
 // Original prop materials retain identity and geometry, only replace weathering maps.
 for(const [key,kind] of Object.entries({stone:'stone',metal:'grille',wood:'wood',paint:'metal',rail:'pipe',plaster:'deep'})){transfer(art[key],materials[kind]);replacements[key]=kind}
 art.paint.color.setHex(0xe7e7db);art.wood.color.setHex(0x9f9688);
 for(const o of Object.values(art))if(o.isMeshStandardMaterial||o.isMeshPhysicalMaterial)caustic(o);
 state.detail={N,previewSize:128,finalSizes:{},progress:0,roles:manifest.map(x=>x[1]),replacements,readyMs:performance.now()-initial,mode:'procedural-only; no video pixels or photographic maps'};
 floor(slab,back);
 // openings occupy non-overlapping wall intervals; real windows between lower/upper masonry.
 for(const side of [-1,1])for(const [za,zb,opening,seed] of [[-24,-20,false,401],[-20,-16,true,402],[-16,-9,false,403],[-9,-5,true,404],[-5,1,false,405],[1,8,true,406]]){
   if(opening){wall(side,za,zb,0,1.18,seed+side*43,stone,plaster,back);wall(side,za,zb,4.55,6.04,seed+side*43+80,stone,plaster,back);
    for(const z of [za+.14,zb-.14])box(root,art.metal,side*6.02,2.86,z,.28,3.37,.16,'window flange',true);
    box(root,art.metal,side*6.02,4.46,(za+zb)/2,.29,.20,zb-za,'broken window top frame',true);box(root,art.metal,side*6.02,1.24,(za+zb)/2,.29,.20,zb-za,'broken window sill',true);
    // actual transparent broken triangular panes leave real openings
    for(let k=0;k<2;k++){let s=new T.Shape();s.moveTo(0,0);s.lineTo(.25+Math.abs(Math.sin(seed))*.35,0);s.lineTo(0,1.2+k*.68);s.closePath();let pane=new T.Mesh(new T.ShapeGeometry(s),art.glass);pane.position.set(side*6.03,k?1.36:4.38,k?za+.23:zb-.23);pane.rotation.y=side>0?-Math.PI/2:Math.PI/2;if(!k)pane.rotation.z=Math.PI;root.add(pane);pickRoots.push(pane)}
   }else wall(side,za,zb,0,6.04,seed+side*43,stone,plaster,back);
 }
 roof(metal,materials.deep,back);
 const arch1=METAWorldKit.arch(root,art,{z:3,span:8.5,pier:1.8,depth:.42,seed:321}),arch2=METAWorldKit.arch(root,art,{z:-19.7,span:8.5,pier:1.8,depth:.42,seed:322});addProp(arch1);addProp(arch2);
 const tram=METAWorldKit.railcar(root,art,{x:3.5,z:-9.7,length:8.6,windows:5,seed:19});const td=dressTram(T,tram,materials,art,timeUniform,caustic,119);addProp(tram);
 const kiosk=METAWorldKit.kiosk(root,art,-3.7,-3.6);addProp(kiosk);const fallenClock=METAWorldKit.clock(root,art,-4.5,.44,-.5);fallenClock.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===0x9b9880){o.material=o.material.clone();o.material.map=art.plaster.map;o.material.color.setHex(0xb1ab86);o.material.roughness=.87;caustic(o.material)}});const cd=dressClock(T,fallenClock,materials.barkwood,art,281);const kd=dressKiosk(T,kiosk,materials.barkwood,art,357);addProp(fallenClock);state.propDetails={tram:{plates:td.plates,rivets:td.rivets,stems:td.stems,leaves:td.leaves,leafTriangles:td.leafTriangles},clock:cd,kiosk:kd};
 // Existing original lantern assembly reused as environmental prop.
 const lamp=kiosk.getObjectByName('caged amber lamp');if(lamp){for(const [z,y] of [[2.4,3.25],[-10.8,3.2],[-18,3.25]]){let l=lamp.clone(true);l.position.set(-5.7,y,z);l.scale.setScalar(1.04);l.traverse(x=>{if(x.isPointLight){x.intensity=62;x.distance=9;x.decay=1.4;motionObjects.push({update(t){x.intensity=62*(.93+.07*Math.sin(t*1.17+z))}})}});root.add(l);addProp(l,false)}}
 // Background original architecture outside windows provides true parallax, not a painted view.
 let rr=rng(120);for(let i=0;i<9;i++){let x=(i%2?1:-1)*(10+rr()*6),z=-2-i*3.6,y=-.2;const a=METAWorldKit.arch(root,art,{x,z,span:2.4+rr()*1.4,pier:3+rr()*1.2,seed:600+i});a.position.y=y;a.rotation.y=Math.PI/2;addProp(a,false)}
 for(let i=0;i<27;i++){let side=i%2?1:-1,z=7-rr()*31,x=side*(4.85+rr()*1.02);kelp(root,x,.05,z,400+i)}
 // Surface recipe for real fallen closed slabs, outside the walking corridor.
 let debris=batch({origin:V(-5.8,.10,6),u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Irregular rubble fragments',slab);
 for(let i=0;i<38;i++){let x=i%2?9.8+rr()*1.1:rr()*1.15,y=rr()*29,w=.18+rr()*.55,h=.14+rr()*.42;debris.plate({x,y,w,h,z:rr()*.08,depth:.08,relief:.08+rr()*.13,wear:.12,seed:807+i,role:'rubble',color:[.60,.65,.52],bevel:.20})}add(debris.finish())
 const s1=shaft(-1.3,-7,-2.1,-9.4),s2=shaft(.65,-14,1.9,-16.0);motionObjects.push({update(t){s1.intensity=2900*(.90+.10*Math.sin(t*.62));s2.intensity=2500*(.92+.08*Math.sin(t*.53+1.4))}});
 const tramLight=new T.SpotLight(0x99daef,900,18,.63,.72,1.65);tramLight.position.set(.8,5.5,-4.5);tramLight.target.position.set(3.8,1.4,-9);scene.add(tramLight,tramLight.target);const warmRim=new T.PointLight(0xffbb79,21,9,1.5);warmRim.position.set(5.3,3.6,-6.2);scene.add(warmRim);const sun=new T.DirectionalLight(0xa9ecff,1.75);sun.position.set(-3,12,-6);scene.add(sun);const fill=new T.PointLight(0x247da1,80,20,1.65);fill.position.set(0,4,-23);scene.add(fill);
 for(let i=0;i<9;i++){const x=i%2?-2.9:2.8,z=-3-i*1.65,a=new T.Group();a.name='Hanging irregular roof cable '+i;a.position.set(x,6.03,z);root.add(a);const path=new T.CatmullRomCurve3([V(0,0,0),V(-.18*i%1,-.25,0),V(.10*Math.sin(i),-.8-i%3*.15,.19),V(.24*Math.cos(i),-1.04-i%2*.24,.42)]);const c=new T.Mesh(new T.TubeGeometry(path,14,.035+i%3*.008,7,false),art.metal);a.add(c);pickRoots.push(a);motionObjects.push({update(t){a.rotation.x=.045*Math.sin(t*.43+i*.53);a.rotation.z=.028*Math.cos(t*.56+i)}})}
const arr=new Float32Array(1800*3);for(let i=0;i<arr.length;i+=3){arr[i]=(rr()-.5)*28;arr[i+1]=rr()*8;arr[i+2]=8-rr()*36}const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(arr,3));dust=new T.Points(dg,new T.PointsMaterial({color:0xbfebeb,size:.037,transparent:true,opacity:.39,depthWrite:false}));scene.add(dust);
 water=makeWater();root.updateMatrixWorld(true);for(const x of colliders)x.userData.aabb=new T.Box3().setFromObject(x);state.route=sampleRoute();state.plateStats=surf.map(topology);state.surfaceDigest=surfaceDigest();state.materials=11;state.materialUse={};root.traverse(o=>{if(o.isMesh){const name=o.material?.name||'protected original (glass/brass/special)';state.materialUse[name]=(state.materialUse[name]||0)+1}});if(!new URLSearchParams(location.search).has('unbatched')){for(const o of pickRoots)if(!o.name.startsWith('Hanging'))mergeStaticRoot(o)}state.staticBatch=staticBatch;state.previewReady=true;look();
 let then=performance.now(),t0=then;function tick(now){requestAnimationFrame(tick);let dt=Math.min(.05,(now-then)/1000);then=now;if(!frozen)draw(inspect?lastTime:(now-t0)/1000,dt)}requestAnimationFrame(tick)
 window.pose=(t,xyz,angles)=>{frozen=true;exitInspect();camPos.set(...xyz);yaw=angles[0];pitch=angles[1];draw(t,0);return{stats:{...renderer.info.render},selected:state.selected,colliding:collision(camPos)}};
 window.resume=()=>{frozen=false;};window.resizeTest=resize;window.cameraState=()=>({pos:camPos.toArray(),yaw,pitch,inspect:state.inspect,selected:state.selected,dist:inspect?.dist??null});
 window.findPlate=role=>{for(const m of surf){const p=m.userData.surfaceParts.find(x=>x.role===role);if(p){let center=new T.Vector3(...p.center);center.project(camera);return{screen:[(center.x*.5+.5)*innerWidth,(-center.y*.5+.5)*innerHeight],center:p.center,part:p.role}}}return null};
 window.pickTest=(role)=>{for(const m of surf){const p=m.userData.surfaceParts.find(x=>x.role===role);if(p){startInspect({object:m,faceIndex:p.first});draw(lastTime);return state.selected}}return null};
 window.inspectPose=(a,e,d)=>{if(!inspect)return null;inspect.angle=a;inspect.el=e;inspect.dist=d;draw(lastTime);return state.selected};
 window.pickPropTest=(name)=>{const q=pickRoots.find(x=>x.name===name);if(!q)return null;let hit; q.traverse(o=>{if(!hit&&o.isMesh)hit=o});if(!hit)return null;startInspect({object:hit,faceIndex:0});draw(lastTime);return state.selected};
 window.exitInspectTest=()=>{exitInspect();draw(lastTime);return window.cameraState()};

 window.routeProbe=(p)=>collision(V(...p));window.tapPoint=tap;window.probeTap=(x,y)=>{ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);const h=ray.intersectObjects([...surf,...pickRoots],true);return h.length?pickRoot(h[0].object)?.name:null};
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
