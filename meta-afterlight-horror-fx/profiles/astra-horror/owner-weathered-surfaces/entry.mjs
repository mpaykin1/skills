import * as T from '../../monster-atlas-owner-source/qa/three/build/three.module.js';
import {families,bakeMaps,relief,cylindricalRelief} from './weathered-materials.mjs';
const scene=new T.Scene();scene.background=new T.Color('#343436'); const camera=new T.PerspectiveCamera(39,1,.03,30);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;document.body.appendChild(renderer.domElement);
const hemi=new T.HemisphereLight(0xe4eaff,0x73695f,2.0);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe5cc,3.0);sun.position.set(-2,3,2);scene.add(sun);
const fill=new T.DirectionalLight(0xbccce3,1.1);fill.position.set(1,-.7,2);scene.add(fill);
const panels=[], data=[], N=location.search.includes('hq')?768:512;
function create(i,name,seed){
 const group=new T.Group();group.position.x=i*1.63;scene.add(group);panels.push(group);
 const b=bakeMaps(T,name,seed,N); const g=relief(T,name,seed,144); const p=new T.Mesh(g,b.material);group.add(p);
 const pale=new T.MeshStandardMaterial({color:0x343331,roughness:.96});const backing=new T.Mesh(new T.BoxGeometry(1.25,1.25,.065),pale);backing.position.z=-.060;group.add(backing);
 if(name==='rust-pipe'||name==='bark'||name==='aged-grille'){
  const w=bakeMaps(T,name,seed+919,N), count=name==='bark'?3:name==='rust-pipe'?2:4;
  for(let j=0;j<count;j++){
   let r=name==='bark'?(j===0?.125:.045):name==='rust-pipe'?.075:.027;
   const mesh=new T.Mesh(cylindricalRelief(T,name,seed+919+j,r,1.19,80,108),w.material);
   mesh.position.set(name==='bark'?(j===0?-.1:j===1?.14:-.29):-.43+j*(count===2?.50:.28),0,.16);
   if(name==='bark')mesh.rotation.z=j===0?-.49:j===1?-.9:.55;
   if(name==='aged-grille'&&j===3){mesh.rotation.z=Math.PI*.29;mesh.position.x=0;}
   group.add(mesh);
  }
  if(name==='rust-pipe'){
    // Original clustered ivy-like leaves at damp seam, not photographic decals.
    const leafGeom=new T.BufferGeometry(),pts=new Float32Array([0,-.04,0,-.027,0,0,-.023,.024,0,0,.042,.008,.023,.024,0,.027,0,0,0,0,.017]);
    leafGeom.setAttribute('position',new T.BufferAttribute(pts,3));leafGeom.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);leafGeom.computeVertexNormals();
    const leaves=new T.InstancedMesh(leafGeom,new T.MeshStandardMaterial({color:0xffffff,roughness:.8,side:T.DoubleSide}),96),o=new T.Object3D();
    for(let j=0;j<96;j++){let a=Math.sin((j+1)*173.17)*43758.5453;a-=Math.floor(a);let q=Math.sin((j+1)*29.87)*91734.7;q-=Math.floor(q);o.position.set(-.55+a*.40,-.58+q*.65,.13+Math.sin(j*9)*.025);o.rotation.set(Math.sin(j*3)*.5,Math.sin(j*13)*.45,j*2.39);o.scale.setScalar(.65+a*.72);o.updateMatrix();leaves.setMatrixAt(j,o.matrix);leaves.setColorAt(j,new T.Color().setHSL(.23+a*.12,.39+q*.18,.23+a*.16));}group.add(leaves);
  }
 }
 data.push({name,vertices:g.attributes.position.count,triangles:g.index.count/3,depth:g.boundingBox.max.z-g.boundingBox.min.z,textureSize:N});
}
for(let i=0;i<families.length;i++)create(i,families[i],7861+i*1007);
let W,H,locked=false,chosen=0,angle=0,tilt=.13,zoom=2.23,epoch=performance.now(),manual=false,last=0,pointers=new Map(),dragged=false,saved=null; 
function resize(){W=innerWidth;H=innerHeight;renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()}resize();addEventListener('resize',resize);
function view(i,a=.1,e=.10,z=2.23){chosen=i;angle=a;tilt=e;zoom=z;let g=panels[i];camera.position.set(g.position.x+Math.sin(a)*z*Math.cos(e),Math.sin(e)*z,Math.cos(a)*z*Math.cos(e));camera.lookAt(g.position.x,0,0);sun.position.set(g.position.x-2,3,2);fill.position.set(g.position.x+1,-.7,2);renderer.render(scene,camera)}
function frame(now){if(!manual){let t=Math.max(0,(now-epoch)/1000);let i=Math.floor(t/9)%families.length;view(i,Math.sin(t*.37)*.32,.12+Math.sin(t*.3)*.08,H>W?2.75:2.30)}else view(chosen,angle,tilt,zoom);requestAnimationFrame(frame)}
const dom=renderer.domElement;
dom.addEventListener('pointerdown',e=>{dom.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);dragged=false;});
dom.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let old=pointers.get(e.pointerId),dx=e.clientX-old[0],dy=e.clientY-old[1];if(Math.abs(dx)+Math.abs(dy)>2){manual=true;dragged=true; if(pointers.size===2){let q=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];zoom=Math.max(.65,Math.min(5,zoom*Math.hypot(old[0]-q[0],old[1]-q[1])/Math.max(1,Math.hypot(e.clientX-q[0],e.clientY-q[1]))))}else{angle-=dx*.007;tilt=Math.max(-1.25,Math.min(1.25,tilt+dy*.006))}}pointers.set(e.pointerId,[e.clientX,e.clientY]);});
dom.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);if(!dragged){if(locked){locked=false;if(saved){chosen=saved.chosen;angle=saved.angle;tilt=saved.tilt;zoom=saved.zoom;manual=saved.manual;epoch=performance.now()-saved.phase;saved=null;}}else{let rc=new T.Raycaster();rc.setFromCamera({x:e.clientX/W*2-1,y:1-e.clientY/H*2},camera);let hits=rc.intersectObjects(panels,true);if(hits.length){let obj=hits[0].object;while(obj.parent&&obj.parent!==scene)obj=obj.parent;saved={chosen,angle,tilt,zoom,manual,phase:performance.now()-epoch};chosen=panels.indexOf(obj);manual=true;locked=true;zoom=H>W?1.8:1.35;}}}});
dom.addEventListener('wheel',e=>{manual=true;zoom=Math.max(.65,Math.min(5,zoom*Math.exp(e.deltaY*.001)));},{passive:true});
window.testState={ready:true,data};window.pose=(i,a,e,z)=>{manual=true;view(i,a,e,z);return {i,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}};window.inspectState=()=>({chosen,locked,zoom,angle,tilt});
view(0,.16,.12,H>W?2.75:2.3);requestAnimationFrame(frame);
