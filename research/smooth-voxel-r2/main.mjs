import * as T from 'three';
import {Terrain,STEP,SIZE} from './terrain.mjs';
import {TerrainLOD,ready} from './lod.mjs';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const status=document.getElementById('status'),loader=document.getElementById('loader');
async function main(){
  status.textContent='Building signed terrain and collision…';await new Promise(r=>setTimeout(r,20));
  const scene=new T.Scene();scene.background=new T.Color(0x9babac);scene.fog=new T.FogExp2(0x9babac,.009);
  const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.1,350);
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  document.body.prepend(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.4,0);controls.enableDamping=true;controls.minDistance=12;controls.maxDistance=100;controls.maxPolarAngle=Math.PI*.54;
  function framing(){controls.target.set(0,1.4,0);camera.position.set(innerWidth<innerHeight?42:35,innerWidth<innerHeight?29:23,innerWidth<innerHeight?56:37);camera.lookAt(controls.target);controls.update();}
  framing();
  const hemi=new T.HemisphereLight(0xc7e8ee,0x4c4938,1.72);scene.add(hemi);
  const sun=new T.DirectionalLight(0xffd2a0,3.15);sun.position.set(-23,39,19);sun.target.position.set(0,0,0);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:100});sun.shadow.normalBias=.09;sun.shadow.bias=-.00025;scene.add(sun,sun.target);
  const fill=new T.DirectionalLight(0xadcfff,.58);fill.position.set(16,10,-25);scene.add(fill);
  let lodReady=true;try{await ready();}catch(e){lodReady=false;}
  const terrain=new Terrain().init(),lod=new TerrainLOD(terrain),group=new T.Group(),byKey=new Map();scene.add(group);
  let lodMode='hq';lod.setLevels(()=>0);
  function selection(start){if(!lodReady||lodMode==='hq')return 0;if(lodMode==='mid')return 1;if(lodMode==='far')return 2;if(lodMode==='mix')return Math.abs(Math.floor(start[0]/SIZE)+Math.floor(start[1]/SIZE)*2+Math.floor(start[2]/SIZE)*3)%3;
    const center=new T.Vector3(...start.map(x=>(x+SIZE*.5)*STEP)),d=center.distanceTo(camera.position);return d<24?0:d<45?1:2;}

  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTerrainWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTerrainWorld=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vTerrainWorld;
float hashT(vec3 p){p=fract(p*.3183099+vec3(.11,.25,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noiseT(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hashT(i),hashT(i+vec3(1,0,0)),f.x),mix(hashT(i+vec3(0,1,0)),hashT(i+vec3(1,1,0)),f.x),f.y),mix(mix(hashT(i+vec3(0,0,1)),hashT(i+vec3(1,0,1)),f.x),mix(hashT(i+vec3(0,1,1)),hashT(i+vec3(1,1,1)),f.x),f.y),f.z);}`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 q=vTerrainWorld;
float n=noiseT(q*2.8)*.56+noiseT(q*7.1)*.29+noiseT(q*18.)*.15;
float strata=sin(q.y*7.9+noiseT(q*.77)*3.0+q.x*.13+q.z*.17);
float fissure=smoothstep(.74,.96,strata)*smoothstep(.39,.69,noiseT(q*1.3));
diffuseColor.rgb*=.70+0.45*n;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.61,fissure*.54);`);
  };
  const materialWire=new T.MeshBasicMaterial({wireframe:true,vertexColors:true});let wire=false;
  function mount(key){const c=lod.active.get(key),old=byKey.get(key);if(old){group.remove(old);old.geometry.dispose();byKey.delete(key);}if(!c.g.index.count)return;const m=new T.Mesh(c.g,wire?materialWire:material);m.castShadow=m.receiveShadow=true;group.add(m);byKey.set(key,m);}
  for(const k of lod.active.keys())mount(k);
  const waterMat=new T.MeshStandardMaterial({color:0x325e62,roughness:.21,metalness:.47,transparent:false});
  const waterUniform={value:0};waterMat.onBeforeCompile=s=>{
    s.uniforms.uTime=waterUniform;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWater;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWater=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWater; uniform float uTime;').replace('#include <color_fragment>',`#include <color_fragment>
float wave=sin(vWater.x*1.6+vWater.z*2.2+uTime*.5+sin(vWater.z*.64))+sin(vWater.z*3.4-vWater.x*.75-uTime*.39);
diffuseColor.rgb*=.83+.09*wave;`);
  };
  const water=new T.Mesh(new T.PlaneGeometry(280,280),waterMat);water.rotation.x=-Math.PI/2;water.position.y=-3.05;water.receiveShadow=true;scene.add(water);
  let fixed=null,mode='overview',changed=[],last='';
  function updateInfo(){let nt=0;for(const c of lod.active.values())nt+=c.g.index.count/3;status.textContent=`${nt.toLocaleString()} triangles • ${lod.active.size} chunks • ${lodMode.toUpperCase()} • ${last||'locked seams'}`;}
  function applyBrush(){if(terrain.edits.length)return;try{changed=terrain.brush([0,10,8],5.5,5);for(const k of lod.setLevels(selection))mount(k);last=`${changed.length} chunks rebuilt`;updateInfo();}catch(e){last=e.message;updateInfo();}}
  function undo(){changed=terrain.undo();for(const k of lod.setLevels(selection))mount(k);last='exact source restored';updateInfo();}
  function view(which){mode=which;if(which==='cave'){controls.target.set(-2.5,1.5,3);camera.position.set(-7.2,4.4,20.4);}else if(which==='terrace'){controls.target.set(0,5.5,4.8);camera.position.set(12,14,19);}else framing();controls.update();if(lodMode==='auto')setLOD('auto');}
  document.getElementById('edit').onclick=applyBrush;document.getElementById('undo').onclick=undo;
  function setLOD(next){if(!lodReady&&next!=='hq'){last='WASM unavailable; HQ retained';updateInfo();return;}lodMode=next;const dirty=lod.setLevels(selection);for(const k of dirty)mount(k);last=`${dirty.length} switched`;updateInfo();}
  for(const id of ['hq','mid','far','mix','auto'])document.getElementById(id).onclick=()=>setLOD(id);
  document.getElementById('wire').onclick=()=>{wire=!wire;for(const m of byKey.values())m.material=wire?materialWire:material;};
  document.getElementById('cave').onclick=()=>view('cave');document.getElementById('terrace').onclick=()=>view('terrace');document.getElementById('overview').onclick=()=>view('overview');
  let lastLOD=-1e9;
  function render(t){controls.update();if(lodMode==='auto'&&t-lastLOD>300){lastLOD=t;const dirty=lod.setLevels(selection);if(dirty.length){for(const k of dirty)mount(k);updateInfo();}}waterUniform.value=fixed??(t*.001);renderer.render(scene,camera);}
  let resized=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);};addEventListener('resize',resized);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();loader.style.display='grid';status.textContent='WebGL context lost. Reopen the file.';});
  render(0);loader.remove();document.body.dataset.ready='1';updateInfo();const start=performance.now();
  renderer.setAnimationLoop(t=>render(t-start));
  window.__META={setLOD,snapshot(){render(0);return renderer.domElement.toDataURL('image/png');},view,applyBrush,undo,freeze(t=0){fixed=t;renderer.setAnimationLoop(null);render(0);},probeRay(o,d){const hit=lod.ray(new T.Ray(new T.Vector3(...o),new T.Vector3(...d).normalize()));return hit?{distance:hit.distance,chunk:hit.chunk,seamFallback:!!hit.seamFallback}:null;},state(){return {mode,lodMode,lodReady,triangles:[...lod.active.values()].reduce((a,c)=>a+c.g.index.count/3,0),levels:[...lod.active.values()].reduce((a,c)=>(a[c.actualLevel]++,a),[0,0,0]),fallbacks:[...lod.active.values()].filter(c=>c.fallbackReason).length,chunks:terrain.chunks.size,draws:renderer.info.render.calls,meshTriangles:renderer.info.render.triangles,edit:terrain.edits.length,changed,gl:renderer.getContext().getError(),renderer:renderer.capabilities.isWebGL2?'WebGL2':'WebGL1',camera:camera.position.toArray()}}};
}
main().catch(e=>{document.getElementById('loader').textContent='Terrain startup failed: '+e.message;document.body.dataset.error=e.message;console.error(e)});
