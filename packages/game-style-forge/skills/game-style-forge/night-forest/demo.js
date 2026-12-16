import * as THREE from 'three';
import {createNightFog,createSeededTree,updateNightTrees} from './atmosphere.js';
import {verts,L,h} from './geometry.js';
import {vertexShader,fragmentShader} from './shaders.js';

let active=true,renderer;
const loadingPreview=document.getElementById('loading-preview');
const hint=document.getElementById('hint');
function fallback(reason){
  if(!active)return;
  active=false;console.warn(reason);
  renderer?.dispose();
  renderer?.domElement?.remove();
  if(loadingPreview){if(loadingPreview.getAttribute('src')==='about:blank')loadingPreview.src='./preview.html';loadingPreview.style.display='block';}else{const frame=document.createElement('iframe');frame.src='./preview.html';frame.title='Автономный резервный режим';frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0';document.body.replaceChildren(frame);}
}
try {
  renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.2)*.85);
  renderer.setSize(innerWidth,innerHeight);
  renderer.setClearColor(0x0c202b);
  document.body.prepend(renderer.domElement);
  let shaderFailed=false;
  renderer.debug.onShaderError=()=>{shaderFailed=true;};
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(59,innerWidth/innerHeight,.12,125);
  const lantern=new THREE.Vector3(...L);
  const count=verts.length/10;
  const positions=new Float32Array(count*3),normals=new Int16Array(count*3),colors=new Uint8Array(count*3),mats=new Uint8Array(count);
  for(let i=0;i<count;i++){
    const k=i*10;
    for(let j=0;j<3;j++){
      positions[i*3+j]=verts[k+j];
      normals[i*3+j]=Math.round(THREE.MathUtils.clamp(verts[k+3+j],-1,1)*32767);
      colors[i*3+j]=Math.round(THREE.MathUtils.clamp(verts[k+6+j],0,1)*255);
    }
    mats[i]=verts[k+9];
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3,true));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
  geometry.setAttribute('matId',new THREE.BufferAttribute(mats,1));
  geometry.computeBoundingSphere();
  const uniforms={time:{value:0},eye:{value:camera.position},lightPos:{value:lantern},fallbackFog:{value:0}};
  const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,vertexColors:true,side:THREE.DoubleSide,uniforms});
  scene.add(new THREE.Mesh(geometry,mat));
  const ambient=new THREE.HemisphereLight(0x557888,0x17252b,1.4);
  scene.add(ambient);
  const light=new THREE.PointLight(0xffca76,12,12,2);light.position.copy(lantern);scene.add(light);
  const trees=[];
  for(const [i,x,z,scale] of [[0,-8,-18,.58],[1,9,-24,.68],[2,-11,-35,.79],[3,14,-44,.82]]){
    try{trees.push(createSeededTree(scene,20261216+i,new THREE.Vector3(x,h(x,z),z),scale));}
    catch(error){console.warn('EZ-Tree unavailable; original geometry retained',error);}
  }
  const fog=createNightFog(renderer,scene,camera,{steps:32,depthScale:1,lantern});
  let yaw=0,zoom=0,targetYaw=0,targetZoom=0,drag=null,quality=32,scale=.85,last=performance.now(),sum=0,samples=0;
  const keys=new Set(),canvas=renderer.domElement;
  function resize(){
    renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;
    camera.fov=innerHeight>innerWidth?59:52;camera.updateProjectionMatrix();
  }
  addEventListener('resize',resize);
  addEventListener('keydown',e=>keys.add(e.key.toLowerCase()));
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>{keys.clear();drag=null});
  canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);hint.style.opacity=0;});
  canvas.addEventListener('pointermove',e=>{if(drag){targetYaw+=(e.clientX-drag[0])*.003;targetZoom+=(e.clientY-drag[1])*.011;drag=[e.clientX,e.clientY];}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
  canvas.addEventListener('wheel',e=>targetZoom-=e.deltaY*.004,{passive:true});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('WebGL context lost');});
  let start=last,frames=0,volumetric=true;
  function frame(now){
    if(!active)return;
    try {
      const raw=(now-last)/1000,dt=Math.min(.05,raw),time=(now-start)/1000;last=now;
      if(keys.has('arrowleft')||keys.has('a'))targetYaw-=dt*.4;
      if(keys.has('arrowright')||keys.has('d'))targetYaw+=dt*.4;
      if(keys.has('arrowup')||keys.has('w'))targetZoom+=dt;
      if(keys.has('arrowdown')||keys.has('s'))targetZoom-=dt;
      targetYaw=THREE.MathUtils.clamp(targetYaw,-.65,.65);targetZoom=THREE.MathUtils.clamp(targetZoom,-2,2);
      const k=1-Math.exp(-dt*5);yaw+=(targetYaw-yaw)*k;zoom+=(targetZoom-zoom)*k;
      camera.position.set(Math.sin(yaw)*3,2.25+Math.sin(time*.33)*.025,6.8-zoom);
      camera.lookAt(Math.sin(yaw)*6.2,2.85,-14);
      camera.updateMatrixWorld();uniforms.time.value=time;
      light.intensity=12+Math.sin(time*3.1)*1.5;
      updateNightTrees(trees,time);
      if(volumetric)fog.capture(time);
      renderer.render(scene,camera);
      if(shaderFailed){
        if(volumetric){volumetric=false;fog.setEnabled(false);uniforms.fallbackFog.value=1;shaderFailed=false;hint.textContent='↔ ОБЗОР · резервный туман';}
        else {fallback('Shader compilation failed');return;}
      }
      if(raw>0){samples++;sum+=Math.min(raw,.5);}
      if(samples>=45){
        const fps=samples/sum;
        if(fps<30){scale=Math.max(.48,scale*.88);quality=Math.max(16,quality-4);}
        else if(fps>56){scale=Math.min(.85,scale*1.05);quality=Math.min(32,quality+4);}
        renderer.setPixelRatio(Math.min(devicePixelRatio,1.2)*scale);
        if(volumetric)fog.setQuality(quality,scale<.7?.75:1);
        samples=0;sum=0;
      }
      if(frames<2){
        const gl=renderer.getContext(),size=renderer.getDrawingBufferSize(new THREE.Vector2()),px=new Uint8Array(4);
        let lo=255,hi=0,energy=0;
        for(const y of [.2,.5,.8])for(const x of [.15,.5,.85]){
          gl.readPixels(Math.floor(x*size.x),Math.floor(y*size.y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
          const v=(px[0]+px[1]+px[2])/3;lo=Math.min(lo,v);hi=Math.max(hi,v);energy+=v;
        }
        if(shaderFailed||gl.getError()!==gl.NO_ERROR||energy<9||hi-lo<1)throw Error('Empty or invalid GPU frame');
        if(frames===1&&loadingPreview){loadingPreview.style.display='none';loadingPreview.src='about:blank';}
      }
      window.renderInfo={mode:volumetric?'Donitzo volume + Three.js':'Three.js exponential fallback',frames:++frames,trees:trees.length,triangles:renderer.info.render.triangles,steps:quality};
      requestAnimationFrame(frame);
    }catch(error){fallback(error);}
  }
  resize();requestAnimationFrame(frame);
} catch(error){fallback(error);}
