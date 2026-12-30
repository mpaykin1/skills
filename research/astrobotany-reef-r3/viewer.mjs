import {build} from './coral.mjs';
import {cleanMesh} from './clean-mesh.mjs';
import {parseGLB,seat} from './substrate.mjs';
import {GLSL} from './motion.mjs';
const T=globalThis.THREE;
(async()=>{
 const canvas=document.querySelector('canvas'),status=document.querySelector('#status'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 if(!renderer.capabilities.isWebGL2)throw Error('Для живого коралла нужен WebGL2.');
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.025,40);
 scene.background=new T.Color(0x06222d);scene.fog=new T.FogExp2(0x082833,.083);
 scene.add(new T.HemisphereLight(0xa8e7e7,0x1f1530,1.65));
 const key=new T.DirectionalLight(0xffddc0,2.8);key.position.set(-3.2,6.2,2.6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.05,far:16});key.shadow.normalBias=.012;key.shadow.bias=-.0001;key.target.position.set(-.65,1.5,0);scene.add(key,key.target);
 const rim=new T.DirectionalLight(0x57e5fc,3.5);rim.position.set(2.4,3,-4);scene.add(rim);
 const ground=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:0x17282b,roughness:.98}));ground.rotation.x=-Math.PI/2;ground.position.y=-.023;ground.receiveShadow=true;scene.add(ground);
 const source=Uint8Array.from(atob(globalThis.__REEF_OWNER_GLB),c=>c.charCodeAt(0));if(source.length!==586320)throw Error('Wrong owner substrate');
 const parsed=parseGLB(source),foot=seat(parsed,.055);if(parsed.triangles!==12516||foot.samples!==97)throw Error('Source geometry mismatch');
 const time={value:0},seedU={value:17};
 function caustic(m){m.onBeforeCompile=s=>{s.uniforms.uReefTime=time;s.vertexShader='varying vec3 vReefWorld;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvReefWorld=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='varying vec3 vReefWorld;uniform float uReefTime;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 reefUV=vReefWorld.xz*2.8;float reefWave=.5+.5*sin(reefUV.x*2.+sin(reefUV.y*2.2+uReefTime*.4)+uReefTime*.7);float reefCaustic=pow(reefWave,10.)*pow(max(0.,.5+.5*sin(reefUV.y*2.9+sin(reefUV.x*2.-uReefTime*.45))),4.);totalEmissiveRadiance+=vec3(.025,.08,.065)*reefCaustic;')};m.customProgramCacheKey=()=> 'original-bone-caustic-r3';return m}
 caustic(ground.material);
 const images=await Promise.all(parsed.images.map((b,i)=>new Promise((resolve,reject)=>{let u=URL.createObjectURL(new Blob([b],{type:parsed.metadata.images[i].mimeType})),img=new Image();img.onload=()=>{URL.revokeObjectURL(u);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(u);reject(Error('original embedded texture '+i))};img.src=u})));
 const mapCache=new Map();
 function tex(i){if(mapCache.has(i))return mapCache.get(i);let a=parsed.metadata.textures[i],s=parsed.metadata.samplers[a.sampler??0]??{},t=new T.Texture(images[a.source]);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=s.wrapS===33071?T.ClampToEdgeWrapping:s.wrapS===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;t.wrapT=s.wrapT===33071?T.ClampToEdgeWrapping:s.wrapT===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;const fl={9728:T.NearestFilter,9729:T.LinearFilter,9984:T.NearestMipmapNearestFilter,9985:T.LinearMipmapNearestFilter,9986:T.NearestMipmapLinearFilter,9987:T.LinearMipmapLinearFilter};t.minFilter=fl[s.minFilter]??T.LinearMipmapLinearFilter;t.magFilter=fl[s.magFilter]??T.LinearFilter;t.needsUpdate=true;mapCache.set(i,t);return t}
 const ownerMeshes=[];const mats=parsed.metadata.materials.map(q=>{let p=q.pbrMetallicRoughness??{},m=new T.MeshStandardMaterial({color:new T.Color(...(p.baseColorFactor??[1,1,1])),roughness:p.roughnessFactor??1,metalness:p.metallicFactor??0,map:p.baseColorTexture?tex(p.baseColorTexture.index):null,emissive:new T.Color(...(q.emissiveFactor??[0,0,0])),emissiveMap:q.emissiveTexture?tex(q.emissiveTexture.index):null,emissiveIntensity:q.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});return caustic(m)});
 for(let p of parsed.meshes){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.position,3));g.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2));g.setIndex(p.index);g.computeVertexNormals();let o=new T.Mesh(g,mats[p.material]);o.castShadow=o.receiveShadow=true;scene.add(o);ownerMeshes.push(o);}
 // A bounded particulate current; no audio and no foreign assets.
 let dustP=[],dust0=[];for(let i=0;i<160;i++){let x=Math.sin(i*127.1)*5,y=.3+((i*47)%183)/50,z=Math.cos(i*83.7)*4;dustP.push(x,y,z);dust0.push(x,y,z)}
 let dustG=new T.BufferGeometry();dustG.setAttribute('position',new T.Float32BufferAttribute(dustP,3));let dust=new T.Points(dustG,new T.PointsMaterial({color:0x78d7e7,size:.017,transparent:true,opacity:.34,depthWrite:false}));scene.add(dust);
 let seed=17,variant=0,lod=1,clock=0,frames=0,paused=false,angle=.28,elev=.28,dist=2.75,target=new T.Vector3(foot.point[0],foot.point[1]+.44,foot.point[2]),drag=new Map(),pinch=0,last=performance.now(),dirty=true,coral=null,data=null,model=null;
 const mat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.47,metalness:0,clearcoat:.3,clearcoatRoughness:.45,emissive:new T.Color(0x2a0810),emissiveIntensity:.05,side:T.FrontSide});
 function inject(s,depth=false){s.uniforms.uReefTime=time;s.uniforms.uReefSeed=seedU;s.vertexShader=GLSL+'\n'+s.vertexShader;if(!depth)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=reefNormal(objectNormal,position);');
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=reefBend(reefPulse(position));vReefGlow=ownGlow;');
  if(!depth){s.fragmentShader='varying vec4 vReefGlow;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vReefGlow.rgb*vReefGlow.a*.55;')}}
 mat.onBeforeCompile=s=>inject(s);mat.customProgramCacheKey=()=> 'softree-physical-r3';
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=s=>inject(s,true);depth.customProgramCacheKey=()=> 'softree-depth-r3';
 function rebuild(){
  let old=coral;if(old){scene.remove(old);old.geometry.dispose();}
  model=build(seed,variant,lod);data=cleanMesh(model.m);let g=new T.BufferGeometry(),n=data.position.length/3,anchor=new Float32Array(n*4),phase=new Float32Array(n);
  for(let i=0;i<n;i++){anchor.set(data.motion.subarray(i*5,i*5+4),i*4);phase[i]=data.motion[i*5+4];}
  g.setAttribute('position',new T.BufferAttribute(data.position,3));g.setAttribute('normal',new T.BufferAttribute(data.normal,3));g.setAttribute('color',new T.BufferAttribute(data.color,3));g.setAttribute('ownGlow',new T.BufferAttribute(data.glow,4));g.setAttribute('anchor',new T.BufferAttribute(anchor,4));g.setAttribute('phase',new T.BufferAttribute(phase,1));g.setIndex(new T.BufferAttribute(n<=65535?Uint16Array.from(data.index):data.index,1));g.computeBoundingSphere();g.boundingSphere.radius+=.20;
  coral=new T.Mesh(g,mat);coral.position.set(...foot.point);coral.castShadow=coral.receiveShadow=true;coral.customDepthMaterial=depth;scene.add(coral);seedU.value=seed;dirty=true;
  status.textContent=(variant?'Веерный коралл':'Коралл-гвоздика')+' · '+seed+' · '+data.stats.triangles.toLocaleString('ru-RU')+' Δ';
  document.querySelectorAll('[data-lod]').forEach(b=>b.classList.toggle('active',+b.dataset.lod===lod));document.querySelectorAll('[data-variant]').forEach(b=>b.classList.toggle('active',+b.dataset.variant===variant));
 }
 function cam(){camera.position.set(target.x+dist*Math.cos(elev)*Math.sin(angle),target.y+dist*Math.sin(elev),target.z+dist*Math.cos(elev)*Math.cos(angle));camera.lookAt(target);dirty=true}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?Math.max(46,Math.min(68,35/camera.aspect)):43;camera.updateProjectionMatrix();cam()}window.addEventListener('resize',resize);resize();
 let auto=false,debounce=0,building=false;
 function choose(v,s,l){if(building)return;variant=v;seed=s;lod=l;building=true;status.textContent='Генерация коралла…';requestAnimationFrame(()=>setTimeout(()=>{try{rebuild();}catch(e){fail(e)}finally{building=false}},0));}
 function autoLOD(){if(!auto)return;clearTimeout(debounce);debounce=setTimeout(()=>{let d=dist<2.2?0:dist>4.1?2:1;if(lod!==d)choose(variant,seed,d)},220)}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){let [a,b]=drag.values();pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
 canvas.addEventListener('pointermove',e=>{let p=drag.get(e.pointerId);if(!p)return;if(drag.size===1){angle-=(e.clientX-p.x)*.007;elev=T.MathUtils.clamp(elev+(e.clientY-p.y)*.006,.02,1.25)}drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){let [a,b]=drag.values(),d=Math.hypot(a.x-b.x,a.y-b.y);dist=T.MathUtils.clamp(dist*pinch/Math.max(d,1),1.05,8);pinch=d;autoLOD()}cam()});
 for(let e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,e=>drag.delete(e.pointerId));
 canvas.addEventListener('wheel',e=>{e.preventDefault();dist=T.MathUtils.clamp(dist*Math.exp(e.deltaY*.001),1.05,8);cam();autoLOD()},{passive:false});
 document.querySelector('#seed').onclick=()=>choose(variant,seed===17?27:seed===27?83:17,lod);
 document.querySelector('#pulse').onclick=()=>{clock+=.57;dirty=true};document.querySelector('#reset').onclick=()=>{angle=.28;elev=.28;dist=2.75;cam()};document.querySelector('#pause').onclick=e=>{paused=!paused;e.currentTarget.textContent=paused?'▶':'Ⅱ';dirty=true};
 document.querySelectorAll('[data-lod]').forEach(b=>b.onclick=()=>{auto=false;document.querySelector('#auto').classList.remove('active');choose(variant,seed,+b.dataset.lod)});
 document.querySelectorAll('[data-variant]').forEach(b=>b.onclick=()=>choose(+b.dataset.variant,seed,lod));
 document.querySelector('#auto').onclick=e=>{auto=!auto;e.currentTarget.classList.toggle('active',auto);autoLOD()};
 function stage(t){time.value=t;let p=dustG.attributes.position;for(let i=0;i<p.count;i++){p.setXYZ(i,dust0[i*3]+.21*Math.sin(t*.55+i*.37),dust0[i*3+1]+.045*Math.sin(t*.8+i),dust0[i*3+2]+.1*Math.cos(t*.43+i*.75))}p.needsUpdate=true}
 function snap(){let g=coral.geometry;return {seed,variant,lod,clock,frames,sourceTriangles:parsed.triangles,sourceMeshes:parsed.meshes.length,sourceSeatSamples:foot.samples,sourceLimbs:model.sk.limbs.length,heads:model.nheads,triangles:data.stats.triangles,closedParts:data.stats.closedParts,bodyTriangles:data.parts[0].indexCount/3,vertices:data.stats.vertices,gpuBytes:Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)+g.index.array.byteLength,indexBytes:g.index.array.BYTES_PER_ELEMENT,angle,elev,dist,gl:renderer.getContext().getError(),building,auto}}
 function draw(){stage(clock);renderer.render(scene,camera);dirty=false;window.__frames=++frames;}
 function fail(e){window.__multiFailure=String(e.stack||e);let err=document.querySelector('#error');err.textContent=String(e.message||e);err.style.display='grid'}
 rebuild();draw();
 window.__astro={snapshot:snap,sample:(v,s,l,t)=>{paused=true;if(variant!==v||seed!==s||lod!==l){variant=v;seed=s;lod=l;rebuild()}clock=t;draw();return snap()},isolate:v=>{for(let o of ownerMeshes)o.visible=!v;ground.visible=dust.visible=!v;key.castShadow=!v;draw();return snap()},camera:(a,e,d)=>{angle=a;elev=e;dist=d;cam();draw();return snap()},gl:()=>renderer.getContext().getError()};
 document.querySelector('#controls').style.display='flex';window.__multiReady=true;
 function frame(now){requestAnimationFrame(frame);if(building||paused&&!dirty||!paused&&now-last<30)return;let dt=Math.min(.05,(now-last)/1000);last=now;if(!paused)clock+=dt;try{draw()}catch(e){fail(e)}}
 requestAnimationFrame(frame);
})().catch(e=>{window.__multiFailure=String(e.stack||e);let err=document.querySelector('#error');err.textContent=String(e.message||e);err.style.display='grid'});
