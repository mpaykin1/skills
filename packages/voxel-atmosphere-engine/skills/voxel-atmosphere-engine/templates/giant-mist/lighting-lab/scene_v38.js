import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGiantMist} from './giant_mist_wake.js';
import {createAtmosphereFX} from './atmosphere_fx_v31.js';
import terrainData from './terrain_eroded.json';
import solarPalette from './sun_palette.json';
import robeBake from './robe_xpbd.json';
import skyLut from './takram_sky_lut.json';
import skyIrradiance from './takram_irradiance.json';
import cycleLut from './takram_cycle_lut.json';
import {liveSkyGLSL,createLiveAerialPerspective} from './live_atmosphere.js';
const params=new URLSearchParams(location.search);
const surfaceOn=params.get('surface')!=='0', wakeOn=params.get('wake')!=='0';
let wakeBones=[];
import mmMaps from './mm_surface_maps.json';
const materialMaps={};
function getSurfaceMap(kind){
 if(materialMaps[kind])return materialMaps[kind];
 const raw=atob(mmMaps[kind]),data=new Uint8Array(raw.length);
 for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
 const tex=new T.DataTexture(data,mmMaps.size,mmMaps.size,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;return materialMaps[kind]=tex;
}
function enhanceSurface(mat,kind){
 if(!surfaceOn||!mat?.isMeshStandardMaterial||mat.userData.gmSurface)return;
 mat.userData.gmSurface=true;
 const claw=kind==='claw',old=mat.onBeforeCompile,bump=claw?'.032':'.080';
 mat.onBeforeCompile=sh=>{
   old.call(mat,sh);
   sh.uniforms.gmSurfaceMap={value:getSurfaceMap(kind)};
   sh.vertexShader='varying vec3 vRestSurface; varying vec3 vRestNormal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRestSurface=position;vRestNormal=normal;');
   sh.fragmentShader='varying vec3 vRestSurface; varying vec3 vRestNormal; uniform sampler2D gmSurfaceMap;\n'+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 gp=vRestSurface*`+(claw?'vec3(.78,.27,.78)':'vec3(.37)')+`;
   vec3 gw=pow(abs(normalize(vRestNormal)),vec3(4.));gw/=max(.0001,gw.x+gw.y+gw.z);
   vec3 gm=texture2D(gmSurfaceMap,gp.yz).rgb*gw.x+texture2D(gmSurfaceMap,gp.xz).rgb*gw.y+texture2D(gmSurfaceMap,gp.xy).rgb*gw.z;
   diffuseColor.rgb*=mix(.75,1.14,gm.r);
   `);
   sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(mix(roughnessFactor,gm.b,.72),.19,1.);
   `);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 rx=cross(sy,normal),ry=cross(normal,sx);float det=dot(sx,rx);
   if(abs(det)>1e-7) normal=normalize(normal-sign(det)*`+bump+`*(rx*dFdx(gm.g)+ry*dFdy(gm.g))/max(abs(det),1e-5));
   `);
 };
 mat.customProgramCacheKey=()=> 'giant-baked-surface-v38-'+kind;
 mat.needsUpdate=true;
}
const canvas=document.querySelector('canvas'), status=document.querySelector('#status');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,160);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1,760/Math.max(innerWidth,innerHeight)));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
scene.background=new T.Color(0x86b7ad);scene.fog=new T.FogExp2(0x86b7ad,.020);
const livePhysical=params.get('physical')==='1';
const cycle=params.get('cycle')==='1'||livePhysical;
const aerial=livePhysical?createLiveAerialPerspective():null;
const physicalSky=params.get('atmos')==='1'||cycle;
const skyBytes=Uint8Array.from(atob(skyLut.data),c=>c.charCodeAt(0));
const skyTexture=new T.DataTexture(skyBytes,skyLut.width,skyLut.height,T.RGBAFormat);
skyTexture.wrapS=T.RepeatWrapping;skyTexture.minFilter=skyTexture.magFilter=T.LinearFilter;skyTexture.needsUpdate=true;
const cycleTexture=new T.DataTexture(Uint8Array.from(atob(cycleLut.data),c=>c.charCodeAt(0)),128,192,T.RGBAFormat);cycleTexture.wrapS=T.RepeatWrapping;cycleTexture.minFilter=cycleTexture.magFilter=T.LinearFilter;cycleTexture.needsUpdate=true;
const sky=new T.Mesh(new T.SphereGeometry(80,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{physicalSky:{value:physicalSky?1.:0.},skyLut:{value:skyTexture},cycleLut:{value:cycleTexture},cycleOn:{value:cycle?1:0},elevation:{value:2},skyTurn:{value:0},daylight:{value:0},dawn:{value:0},liveScatter:{value:livePhysical?1:0},physicalSun:{value:new T.Vector3(0,1,0)}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p;uniform float physicalSky;uniform sampler2D skyLut;uniform sampler2D cycleLut;uniform float cycleOn,elevation,skyTurn,daylight,dawn;
${liveSkyGLSL}
void main(){vec3 d=normalize(p);float r=length(vec2(d.x*.85,(d.y-.19)*1.5));float halo=exp(-2.8*r*r);vec3 c=mix(vec3(.045,.115,.13),vec3(.28,.53,.46),halo);
vec2 uv=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
vec3 physical=texture2D(skyLut,uv).rgb;
float radiance=dot(physical,vec3(.2126,.7152,.0722));
vec3 art=vec3(.23,.43,.40)*(0.76+0.55*radiance);
c=mix(c,art,physicalSky*.38);
if(cycleOn>.5){
 float k=elevation<20.?(elevation-2.)/18.:1.+(elevation-20.)/45.;
 float i=floor(clamp(k,0.,2.)),j=min(i+1.,2.);
 vec2 u=vec2(fract(uv.x-skyTurn),clamp(uv.y,.5/64.,63.5/64.));
 vec3 a=texture2D(cycleLut,vec2(u.x,(u.y+i)/3.)).rgb,b=texture2D(cycleLut,vec2(u.x,(u.y+j)/3.)).rgb;
 vec3 rad=mix(a,b,fract(k));float r=dot(rad,vec3(.2126,.7152,.0722));
 vec3 night=vec3(.038,.095,.135),day=vec3(.23,.39,.41);
 vec3 grade=mix(night,day,daylight)+dawn*vec3(.12,.055,.005);
 c=grade*(.69+.78*r)+vec3(.025,.035,.04)*halo*(.3+daylight);
 if(liveScatter>.5){
 vec3 live=integrateSky(d,physicalSun);
 vec3 tone=vec3(1.)-exp(-max(live,vec3(0.))*1.6);
 float energy=dot(tone,vec3(.2126,.7152,.0722));
 vec3 tint=mix(grade,grade*vec3(1.25,1.08,.90),dawn*.6);
 c=tint*(.76+.72*energy)+tone*.10+vec3(.018,.025,.03)*halo;
 }

}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));sky.renderOrder=-100;scene.add(sky);
const hemi=new T.HemisphereLight(0x92b8c9,0x0b181c,.85);scene.add(hemi);
let skyProbe=null;
if(physicalSky){
 const sh=new T.SphericalHarmonics3();skyIrradiance.coefficients.forEach((v,i)=>sh.coefficients[i].fromArray(v));
 const probe=new T.LightProbe(sh,.55);skyProbe=probe;scene.add(probe);hemi.intensity=.80;
}
const moon=new T.DirectionalLight(0xa9dfd5,2.0);moon.position.set(-9,22,-16);scene.add(moon);if(params.get('solar')==='1'){const c=solarPalette.samples[4].relativeRGB;moon.color.setRGB(...c);}
const rim=new T.DirectionalLight(0x83aab9,1.25);rim.position.set(10,7,4);scene.add(rim);
let seed=214;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function bakedHeight(x,z){
 const n=terrainData.size,u=T.MathUtils.clamp((x+75)/150*(n-1),0,n-1),v=T.MathUtils.clamp((z+75)/150*(n-1),0,n-1),i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v)),a=u-i,b=v-j,H=terrainData.height;
 return T.MathUtils.lerp(T.MathUtils.lerp(H[j*n+i],H[j*n+i+1],a),T.MathUtils.lerp(H[(j+1)*n+i],H[(j+1)*n+i+1],a),b);
}
let terrainMode=params.get('terrain')==='1';
function h(x,z){const base=.22*Math.sin(x*.31+z*.18)+.16*Math.cos(z*.49)+.08*Math.sin(x*1.28+z*.84)+Math.max(0,Math.abs(x)-7)*.085;return base+(terrainMode?1.2*bakedHeight(x,z):0);}
const terrain=new T.PlaneGeometry(150,150,130,130);terrain.rotateX(-Math.PI/2);const a=terrain.attributes.position,colors=[];
for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,h(x,z)-.32);const q=.6+rnd()*.65;colors.push(.009*q,.018*q,.024*q);}
terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));
function rockGeo(){const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.12*Math.sin(8*x+3*z)*Math.cos(9*y-4*z);p.setXYZ(i,x*r,y*r,z*r)}g.computeVertexNormals();return g;}
const rockMat=new T.MeshStandardMaterial({color:0x101c22,roughness:1,flatShading:true}),rocks=new T.InstancedMesh(rockGeo(),rockMat,480),dummy=new T.Object3D();
for(let i=0;i<480;i++){const x=(rnd()-.5)*95,z=(rnd()-.5)*78-10,s=.08+Math.pow(rnd(),4)*1.15;dummy.position.set(x,h(x,z)-.42,z);dummy.scale.set(s*(.8+rnd()),s*(.18+rnd()*.50),s*(.7+rnd()));dummy.rotation.set(rnd()*.5,rnd()*6.28,rnd()*.5);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);}
scene.add(rocks);
for(let i=0;i<21;i++){const x=(rnd()-.5)*135,z=-42-rnd()*30,s=1.1+rnd()*2.8;const m=new T.Mesh(rockGeo(),rockMat);m.position.set(x,s*.22-1,z);m.scale.set(s*(1.9+rnd()),s*.65,s*.7);m.rotation.y=rnd()*6;scene.add(m)}
// Only the monk is revised. Source mesh is authored in Blender and embedded at build time.
const monk=new T.Group();scene.add(monk);monk.scale.setScalar(1.33);
import monkMesh from './monk_mesh_v27.json';
const robeGeometry=new T.BufferGeometry();
robeGeometry.setAttribute('position',new T.Float32BufferAttribute(monkMesh.position,3));
robeGeometry.setIndex(monkMesh.index);robeGeometry.computeVertexNormals();
const cloth=new T.MeshStandardMaterial({color:0x223637,roughness:1,metalness:0,transparent:true,opacity:.83,depthWrite:true,alphaTest:.035,side:T.FrontSide});
cloth.onBeforeCompile=shader=>{
 shader.vertexShader='varying float vRobeHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRobeHeight=position.y;');
 shader.fragmentShader='varying float vRobeHeight;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a *= smoothstep(-.025,.30,vRobeHeight);\n#include <alphatest_fragment>');
};
const cloak=new T.Mesh(robeGeometry,cloth);cloak.name='MONK_CONTINUOUS_ROBE';monk.add(cloak);
const cloakRest=robeGeometry.attributes.position.array.slice();
const bakedCloth=params.get('cloth')==='1';
const robeDelta=bakedCloth?Int8Array.from(atob(robeBake.data),c=>c.charCodeAt(0)):null;
if(robeDelta&&robeDelta.length!==robeBake.vertices*3*robeBake.frames)throw Error('Bad robe cache');
let heroZ=-12.0,heroX=.60,drag=0,dragY=0,down=false,prevX=0,prevY=0,keys=new Set();
window.addEventListener('keydown',e=>{keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
let touchMove=null,touchCamera=null,touchX=0,touchY=0;
const stick=document.createElement('div'),knob=document.createElement('div');
stick.style.cssText='display:none;position:fixed;width:92px;height:92px;border:1px solid #b8d3ce55;border-radius:50%;pointer-events:none;z-index:2;transform:translate(-50%,-50%);';
knob.style.cssText='position:absolute;left:30px;top:30px;width:30px;height:30px;border-radius:50%;background:#b8d3ce55;';stick.append(knob);document.body.append(stick);
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&e.clientX<innerWidth*.48&&e.clientY>innerHeight*.45&&touchMove===null){touchMove={id:e.pointerId,x:e.clientX,y:e.clientY};stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';stick.style.display='block';}
 else if(touchCamera===null){touchCamera=e.pointerId;prevX=e.clientX;prevY=e.clientY;}
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(touchMove?.id===e.pointerId){let x=e.clientX-touchMove.x,y=e.clientY-touchMove.y,r=Math.hypot(x,y),k=Math.min(1,46/Math.max(1,r));x*=k;y*=k;touchX=x/46;touchY=y/46;knob.style.transform='translate('+x+'px,'+y+'px)';}
 else if(touchCamera===e.pointerId){drag=T.MathUtils.clamp(drag+(e.clientX-prevX)*.025,-7,7);dragY=T.MathUtils.clamp(dragY+(e.clientY-prevY)*.018,-2,4);prevX=e.clientX;prevY=e.clientY;}
});
function clearTouch(e){if(touchMove?.id===e.pointerId){touchMove=null;touchX=touchY=0;stick.style.display='none';knob.style.transform='';}if(touchCamera===e.pointerId)touchCamera=null;}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,clearTouch);
window.addEventListener('blur',()=>{touchMove=null;touchCamera=null;touchX=touchY=0;stick.style.display='none';});

let mixer,hand,loaded=false;const loader=new GLTFLoader();
const raw=atob(document.querySelector('#model').textContent.trim());const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
loader.parse(bytes.buffer,'',g=>{hand=g.scene;hand.scale.setScalar(1.25);hand.position.set(.35,12.1,-35);scene.add(hand);hand.traverse(o=>{if(o.isMesh){enhanceSurface(o.material,o.name.includes('CLAW')?'claw':'skin');}if(o.isBone&&/^(thumb|index|middle|ring|little)2$/.test(o.name))wakeBones.push(o);});aerial?.attachScene(hand);if(fx)shadowObjects();mixer=new T.AnimationMixer(hand);if(g.animations.length)mixer.clipAction(g.animations[0]).play();loaded=true;status.textContent='';},e=>{status.textContent='GLB: '+e.message;});
let mist,rt;try{mist=createGiantMist({origin:new T.Vector3(-36,-1,-50),size:new T.Vector3(72,32,78),steps:24,density:.014,color:0x8abdb4,lightStrength:.30});scene.add(mist.mesh);rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});}catch(e){console.warn(e);}
let fx=null;let fxSlow=0;
const fxMode=params.get('fx');const fxRequested=fxMode==='1'||fxMode==='2';
if(fxRequested){try{fx=createAtmosphereFX(renderer,scene,camera,moon);if(fxMode==='1')fx.setTier(1);}catch(e){console.warn('FX initialization fallback',e);renderer.shadowMap.enabled=false;moon.castShadow=false;}}
function shadowObjects(){scene.traverse(o=>{if(o.isMesh&&o!==sky&&o!==cloak&&o!==mist?.mesh){o.castShadow=true;o.receiveShadow=true;}});}
shadowObjects();
aerial?.attachScene(scene);
window.addEventListener('keydown',e=>{const n={Digit1:0,Digit2:1,Digit3:2}[e.code];if(n===undefined)return;try{if(!fx&&n){fx=createAtmosphereFX(renderer,scene,camera,moon);fx.resize(innerWidth,innerHeight);shadowObjects();}fx?.setTier(n);}catch(err){console.warn('FX fallback',err);fx?.dispose();fx=null;}});
let w=0,hg=0;function resize(){if(w===innerWidth&&hg===innerHeight)return;w=innerWidth;hg=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1,760/Math.max(w,hg))*qualityScale);renderer.setSize(w,hg,false);camera.aspect=w/hg;camera.fov=camera.aspect<.52?2*Math.atan(Math.tan(22*Math.PI/180)*.52/camera.aspect)*180/Math.PI:44;camera.updateProjectionMatrix();fx?.resize(w,hg);if(rt){const s=renderer.getDrawingBufferSize(new T.Vector2());rt.setSize(s.x,s.y);}}
let prev=performance.now(),time=0,slow=0,level=24,avgFrame=1/60,overBudget=0,qualityScale=1,lastNormal=-1;
const locked=params.get('quality')==='locked';
const phaseOverride=params.get('dayPhase');let cycleClock=0,lastAtmos=-1;
const nightFog=new T.Color(0x577f97),dayFog=new T.Color(0x91bcb9),dawnFog=new T.Color(0xc2a18a);
const daySun=new T.Color(0xdce8d9),nightSun=new T.Color(0x7cadd4),dawnSun=new T.Color(0xffbb88),fogTint=new T.Color();
function updateAtmosphere(elapsed){
 if(!cycle)return;
 cycleClock+=Math.min(.20,Math.max(0,elapsed));const phase=phaseOverride===null?(.25+cycleClock/100)%1:((Number(phaseOverride)||0)%1+1)%1;
 const sun=Math.sin(2*Math.PI*(phase-.25)),day=T.MathUtils.smoothstep(sun,-.18,.55);
 const twilight=Math.exp(-Math.pow(sun/.23,2))*.8,elevation=2+63*Math.max(0,sun);
 const az=(phase-.5)*Math.PI*.95,angle=elevation*Math.PI/180;
 const u=sky.material.uniforms;u.elevation.value=elevation;u.daylight.value=day;u.dawn.value=twilight;u.skyTurn.value=az/(2*Math.PI);
 const actualElevation=(sun>=0?2+63*sun:2+18*sun)*Math.PI/180;
 u.physicalSun.value.set(Math.sin(az-.355)*Math.cos(actualElevation),Math.sin(actualElevation),-Math.cos(az-.355)*Math.cos(actualElevation));
 moon.position.set(Math.sin(az-.355)*Math.cos(angle),Math.sin(angle),-Math.cos(az-.355)*Math.cos(angle)).multiplyScalar(30);
 moon.color.copy(nightSun).lerp(daySun,day).lerp(dawnSun,twilight*.55);moon.intensity=.72+1.38*day+.45*twilight;
 hemi.intensity=.32+.48*day;rim.intensity=.65+.60*day;if(skyProbe)skyProbe.intensity=.22+.33*day;
 fogTint.copy(nightFog).lerp(dayFog,day).lerp(dawnFog,twilight*.42);scene.fog.color.copy(fogTint);scene.background.copy(fogTint);scene.fog.density=.019-.002*day;aerial?.update(u.physicalSun.value,fogTint,day);
 if(mist?.mesh?.uniforms){const m=mist.mesh.uniforms;m.mistSunDirection.value.copy(moon.position).normalize();m.mistSunColor.value.copy(moon.color);m.extinctionMultiplier.value=.013-.001*day;
 const tick=Math.floor(cycleClock*12);if(tick!==lastAtmos){lastAtmos=tick;const tex=m.palette.value,a=tex.image.data;for(let i=0;i<a.length;i+=4){a[i]=Math.round(255*fogTint.r);a[i+1]=Math.round(255*fogTint.g);a[i+2]=Math.round(255*fogTint.b);}tex.needsUpdate=true;}}
 document.body.dataset.dayPhase=phase.toFixed(3);
}

function frame(now){requestAnimationFrame(frame);const elapsed=(now-prev)/1000,dt=Math.min(.05,Math.max(0,elapsed));prev=now;time+=dt;resize();updateAtmosphere(elapsed);
 if(!locked&&elapsed>0&&elapsed<.5&&!document.hidden){avgFrame+=.07*(elapsed-avgFrame);overBudget=avgFrame>1/30?overBudget+elapsed:Math.max(0,overBudget-elapsed*2);
 if(overBudget>2.5){overBudget=0;if(fx?.tier>0)fx.setTier(fx.tier-1);else if(sky.material.uniforms.liveScatter.value>.5){sky.material.uniforms.liveScatter.value=0;aerial?.setEnabled(false);}else if(mist&&level===24){level=16;mist.setSteps(16);}else if(qualityScale>.71){qualityScale=Math.max(.70,qualityScale-.15);renderer.setPixelRatio(Math.min(devicePixelRatio,1,760/Math.max(innerWidth,innerHeight))*qualityScale);w=0;resize();}}}
 document.body.dataset.frameMs=(avgFrame*1000).toFixed(1);document.body.dataset.renderScale=String(qualityScale);

 let mov=(keys.has('KeyW')||keys.has('ArrowUp')?-1:0)+(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+touchY;let side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)+(keys.has('KeyA')||keys.has('ArrowLeft')?-1:0)+touchX;const magnitude=Math.hypot(mov,side);if(magnitude>1){mov/=magnitude;side/=magnitude;}if(magnitude<.08){mov=side=0;}
 heroZ=T.MathUtils.clamp(heroZ+mov*dt*2.5,-18,4);heroX=T.MathUtils.clamp(heroX+side*dt*2.5,-5,5);monk.position.set(heroX,h(heroX,heroZ)-.22,heroZ);if(params.has('debug'))document.body.dataset.hero=heroX.toFixed(3)+','+heroZ.toFixed(3);if(mov||side)monk.rotation.y=Math.atan2(-side,-mov);else monk.rotation.y=0;
 // Cloth breathes gently; stride motion is visible only on user input. No exposed head or boots.
 const mp=new URLSearchParams(location.search).get('monkPhase');const clothTime=mp===null?time:Math.max(0,Number(mp)||0);
 const cp=cloak.geometry.attributes.position;
 const cf=(clothTime*robeBake.fps)%robeBake.frames,ci=Math.floor(cf),cj=(ci+1)%robeBake.frames,ct=cf-ci;
 const offset=(k)=>robeDelta?T.MathUtils.lerp(robeDelta[ci*cloakRest.length+k],robeDelta[cj*cloakRest.length+k],ct)*robeBake.unit:0;

 for(let i=0;i<cp.count;i++){
  const k=i*3,x=cloakRest[k],y=cloakRest[k+1],z=cloakRest[k+2],u=T.MathUtils.clamp(y/1.735,0,1),hem=(1-u)**2,shoulder=Math.sin(Math.PI*u)**2;
  const stride=(mov||side)?Math.sin(time*8):0;
  const breath=.012*Math.sin(clothTime*1.65)*shoulder;
  if(bakedCloth)cp.setXYZ(i,x+offset(k)+hem*.028*stride,y+offset(k+1),z+offset(k+2)+hem*.045*stride);
  else cp.setXYZ(i,x*(1+breath)+hem*(.023*Math.sin(clothTime*1.5+z*8)+.028*stride),y+shoulder*.006*Math.sin(clothTime*1.65),z*(1+breath)+hem*(.025*Math.sin(clothTime*1.9+x*8)+.045*stride));
 }
 cp.needsUpdate=true;if(bakedCloth&&Math.floor(clothTime*robeBake.fps)!==lastNormal){lastNormal=Math.floor(clothTime*robeBake.fps);cloak.geometry.computeVertexNormals();}
 mixer?.update(dt);if(hand){const phase=new URLSearchParams(location.search).get("phase");const motionT=phase===null?time%14:T.MathUtils.clamp(Number(phase)||0,0,13.9);const u=T.MathUtils.smoothstep(motionT,0,6);const leave=T.MathUtils.smoothstep(motionT,10,14);const reach=u*(1-leave);hand.position.y=13.0+.3*Math.sin(time*.65);hand.position.z=-26+22*reach;hand.rotation.z=-.075+.018*Math.sin(time*.62);}
 if(mist&&wakeOn&&hand&&wakeBones.length){hand.updateMatrixWorld(true);const u=mist.mesh.uniforms;u.wakeEnabled.value=level>=24?1:0;wakeBones.slice(0,5).forEach((bone,i)=>bone.getWorldPosition(u.wakeCenters.value[i]));}
 const narrow=camera.aspect<.8;const dist=narrow?34:31;camera.position.set(drag,2.5+dragY,dist);camera.lookAt(.15,10.0,-5);sky.position.copy(camera.position);
 if(mist){try{if(mist){mist.mesh.visible=false;renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);mist.update(time,rt.depthTexture,camera);}}catch(e){console.warn('mist fallback',e);renderer.setRenderTarget(null);mist?.dispose();rt?.dispose();mist=null;}}
 if(fx&&fx.tier>0){try{fx.render(dt);}catch(e){console.warn('FX runtime fallback',e);fx.dispose();fx=null;renderer.setRenderTarget(null);renderer.render(scene,camera);}}else renderer.render(scene,camera);
 document.body.dataset.physical=String(sky.material.uniforms.liveScatter.value);document.body.dataset.fx=String(fx?.tier??0);if(loaded)document.body.dataset.ready='true';}
requestAnimationFrame(frame);
