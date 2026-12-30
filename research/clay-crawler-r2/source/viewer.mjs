import {createCreature,original,T,kit,printsControl,finishControl} from './creator.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z);
const cv=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.debug.onShaderError=(gl,pr,vs,fs)=>{throw Error('shader '+gl.getShaderInfoLog(fs))};
const scene=new T.Scene();scene.background=new T.Color(0x201d23);scene.fog=new T.FogExp2(0x201d23,.09);const cam=new T.PerspectiveCamera(38,1,.02,40);
let hemi=new T.HemisphereLight(0xe2d8d1,0x75647a,2.1);scene.add(hemi);
const key=new T.DirectionalLight(0xffe5cc,3.2);key.position.set(-2,3.6,2.7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=2;key.shadow.camera.bottom=-2;key.shadow.normalBias=.006;scene.add(key);
const rim=new T.DirectionalLight(0xd0dcff,2.3);rim.position.set(2,1.75,-2);scene.add(rim);
const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:0x403941,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new T.GridHelper(30,120,0x65545e,0x504650);grid.position.y=.001;scene.add(grid);
const models=new Map(),root=original.root;root.scale.setScalar(.38);scene.add(root);
let count=4,big=false,action='walk',time=0,last=0,paused=false,frame=0,yaw=.84,pitch=.38,zoom=2.75,raw=false,lastStates=[];
function getModel(){let id=count+'-'+Number(big);if(!models.has(id)){
 if(models.size>=2){for(let [k,v] of models){scene.remove(v.root);for(const x of v.instances)x.im.dispose();models.delete(k);break}}
 let m=createCreature(count,big);scene.add(m.root);models.set(id,m);
 }return models.get(id)}
function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(paused&&frame)draw()}
function draw(){
 let tall=innerHeight>innerWidth,d=zoom*(tall?1.24:1);let target=V(0,count===2?.70:.43,0);cam.position.set(Math.sin(yaw)*Math.cos(pitch)*d,target.y+Math.sin(pitch)*d,Math.cos(yaw)*Math.cos(pitch)*d);cam.lookAt(target);
 root.visible=false;for(let m of models.values())m.root.visible=false;
 if(count===2){original.pose(Math.floor(time*12)/12,action==='run'?'walk':action==='attack'?'guard':action);lastStates=[];grid.position.z=0}
 else {let m=getModel();m.root.visible=true;m.rig.visible=raw;for(const v of m.instances)v.im.visible=!raw;lastStates=m.pose(time,action);grid.position.z=-(lastStates[0].rootZ*.38%0.25)}
 kit.boil(Math.floor(time*12));renderer.render(scene,cam);frame++;window.__frames=frame;
}
function choose(c,b,a){if(!['idle','walk','run','attack','jump'].includes(a))throw Error('invalid action');count=c===6?6:4;big=false;action=a;time=0;document.querySelectorAll('[data-count]').forEach(x=>x.classList.toggle('active',+x.dataset.count===c));document.querySelectorAll('[data-action]').forEach(x=>x.classList.toggle('active',x.dataset.action===a));if(paused)draw()}
document.querySelectorAll('[data-count]').forEach(x=>x.onclick=()=>choose(+x.dataset.count,big,action));document.querySelectorAll('[data-action]').forEach(x=>x.onclick=()=>choose(count,big,x.dataset.action));

document.querySelector('#pause').onclick=()=>{paused=!paused;document.querySelector('#pause').textContent=paused?'▶':'Ⅱ'};
document.querySelector('#reset').onclick=()=>{yaw=.84;pitch=.38;zoom=2.75;if(paused)draw()};
document.querySelector('#prints').onclick=()=>{printsControl.value=printsControl.value?0:1;document.querySelector('#prints').classList.toggle('active',!!printsControl.value);if(paused)draw()};
let active=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY])});
cv.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;const prev=active.get(e.pointerId);if(active.size===2){let other=[...active].find(([k])=>k!==e.pointerId)[1];let old=Math.hypot(prev[0]-other[0],prev[1]-other[1]),now=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(now>0)zoom=T.MathUtils.clamp(zoom*old/now,.65,5)}else{yaw-=(e.clientX-prev[0])*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-prev[1])*.008,-.1,1.2)}active.set(e.pointerId,[e.clientX,e.clientY]);if(paused)draw()});
for(let ev of ['pointerup','pointercancel'])cv.addEventListener(ev,e=>active.delete(e.pointerId));
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.65,5);if(paused)draw()},{passive:false});
window.addEventListener('resize',resize);resize();
window.__multi={set(c,b,a,t=0,yy=.84,pp=.38,zz=2.75,rr=false){paused=true;count=c===6?6:4;big=false;action=a;time=t;yaw=yy;pitch=pp;zoom=zz;raw=rr;draw();return this.probe()},probe(){const m=count===2?null:getModel();return {count,big,action,time,states:lastStates,feet:m?m.auditFeet():[],sourcePieces:m?.sourcePieces,sourceTotal:m?.sourceCount,instanceCount:m?.visibleInstances,actualTriangles:renderer.info.render.triangles,calls:renderer.info.render.calls,gl:renderer.getContext().getError(),raw,camera:{yaw,pitch,zoom}}},get ready(){return window.__multiReady}};
window.__multiReady=true;document.getElementById('controls').style.display='flex';draw();
function loop(t){try{if(last&&!paused)time+=Math.min(.10,(t-last)/1000);last=t;if(!paused)draw();requestAnimationFrame(loop)}catch(e){window.__multiFailure=String(e);throw e}}requestAnimationFrame(loop);
