import {T,radiance} from './src/forge.js'
import {boss,knight,butler,poseBoss,poseKnight,poseButler,walk} from './src/actors.js'
import {choices} from './src/rules.js'
import {prepareKit} from './src/combat.js'
import {shadowPass} from './src/shadows.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));document.body.appendChild(renderer.domElement)
const scene=new T.Scene();scene.background=new T.Color(0x151721);const camera=new T.PerspectiveCamera(42,1,.1,80)
const configs=[prepareKit(choices()),prepareKit({...choices(),cape:2,crown:2,shoulder:2,span:.25,train:.25,wind:.18})]
const arms=configs.map((k,i)=>{let m=boss(scene);m.load(k.id,k);return {m,k,name:'armor-'+i,kind:'boss',x:i?3.8:-3.8,z:0}})
const k=knight(scene),b=butler(scene);let actors=[...arms,{m:k,name:'knight',kind:'knight',x:-1.2,z:2.2},{m:b,name:'valet',kind:'valet',x:1.2,z:2.2}]
const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshBasicMaterial({color:0x212330}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;scene.add(floor)
let selected=-1,yaw=.22,pitch=.12,dist=1,frozen=false,t=0,mode='idle',last=performance.now()
const shadow=shadowPass(scene,actors.map(a=>a.m));const tmp=new T.Vector3()
function state(a,time,kind){
 const m=a.m
 m.walk=0;m.phase=0
 let move=kind==='walk';for(let n=0;n<=Math.round(time*120);n++)walk(m,1/120,move,1)
 if(a.kind==='boss')poseBoss(m,time,{close:0,id:a.k.id,charge:kind==='charge'?Math.min(time,1):0,recover:0,hit:0,guard:kind==='guard',cast:kind==='cast'?Math.min(time,1):0,reach:a.k.dials[a.k.id],fake:0,wings:kind==='wings'?Math.min(time/1.3,1.5):0,unbound:false,laugh:0,outfit:a.k})
 else if(a.kind==='knight')poseKnight(m,time,{age:kind==='fall'?time:-1,cause:kind==='fall'?'wave':null,echo:0,n:1,attack:kind==='guard'?.5:0,bow:0,give:0,thrown:false,ladle:false})
 else poseButler(m,time,kind==='cast'?Math.min(time,1):0,kind==='guard'?.8:0,kind==='idle')
 m.root.position.set(selected<0?a.x:0,0,selected<0?a.z:0)
 m.root.visible=selected<0||a===actors[selected];m.root.updateMatrixWorld(true)
}
let viewW=0,viewH=0;function view(){let w=innerWidth,h=innerHeight;if(w!==viewW||h!==viewH){renderer.setSize(w,h,false);viewW=w;viewH=h}camera.aspect=w/h;camera.updateProjectionMatrix();let aim=selected<0?new T.Vector3(0,2,.5):new T.Vector3(0,actors[selected].kind==='boss'?2.65:1.15,0);let base=selected<0?Math.max(12.7,14.5/(w/h)):actors[selected].kind==='boss'?Math.max(10.4,9.3/(w/h)):Math.max(5.6,3.1/(w/h));let r=base*dist;camera.position.copy(aim).add(new T.Vector3(Math.sin(yaw)*r,Math.sin(pitch)*r+r*.14,Math.cos(yaw)*r));camera.lookAt(aim)}
function render(){for(const a of actors)state(a,t,mode);radiance.value.set(t,1,0);view();shadow(renderer);renderer.setRenderTarget(null);renderer.render(scene,camera)}
function inventory(){return actors.map(a=>{let meshes=0,tris=0,verts=0,groups=0,attrs=0;let unique=new Set();a.m.root.traverse(n=>{if(n.isGroup)groups++;if(n.isMesh){meshes++;if(n.geometry&&!unique.has(n.geometry)){unique.add(n.geometry);let g=n.geometry;verts+=g.attributes.position.count;tris+=(g.index?.count??g.attributes.position.count)/3;for(let v of Object.values(g.attributes))attrs+=v.array.byteLength;attrs+=g.index?.array.byteLength??0}}});return {name:a.name,meshes,groups,verts,tris,geometryBytes:attrs}})}
function snapshot(){return actors.map(a=>{let r=[];a.m.root.traverse(n=>{r.push([n.visible,...n.matrixWorld.elements]);if(n.material?.uniforms?.flow)r.push(n.material.uniforms.flow.value.toArray())});return r})}
let lastFrame=0;function frame(now){if(!frozen&&now-lastFrame>=65){const phase=Math.floor(now/3000)%5;t=(now%3000)/1000;mode=['idle','walk','wings','guard','cast'][phase];render();lastFrame=now}requestAnimationFrame(frame)}
let points=new Map(),delta=0,old=0;const cv=renderer.domElement;cv.style.touchAction='none'
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);delta=0;if(points.size===2){let a=[...points.values()];old=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);delta=20}})
cv.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;let prev=points.get(e.pointerId),dx=e.clientX-prev[0],dy=e.clientY-prev[1];points.set(e.pointerId,[e.clientX,e.clientY]);delta+=Math.hypot(dx,dy);if(points.size===1){yaw+=dx*.01;pitch=T.MathUtils.clamp(pitch+dy*.01,-1.2,1.2)}else if(points.size===2){let a=[...points.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);dist=T.MathUtils.clamp(dist*old/Math.max(d,1),.42,2.2);old=d}if(frozen)render()})
cv.addEventListener('pointerup',e=>{points.delete(e.pointerId);if(points.size||delta>8)return;if(selected>=0){selected=-1;dist=1;yaw=.22;pitch=.12}else{const p=new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),ray=new T.Raycaster();ray.setFromCamera(p,camera);let hits=ray.intersectObjects(actors.map(a=>a.m.root),true).filter(h=>!h.object.material?.transparent&&h.object.isMesh);if(hits.length){let o=hits[0].object;while(o&&!actors.some(a=>a.m.root===o))o=o.parent;selected=actors.findIndex(a=>a.m.root===o);dist=1;yaw=.2;pitch=.12}}if(frozen)render()})
cv.addEventListener('wheel',e=>{e.preventDefault();dist=T.MathUtils.clamp(dist*Math.exp(e.deltaY*.001),.42,2.2);if(frozen)render()},{passive:false})
window.__test={set(x){frozen=true;({selected=-1,t=0,mode='idle',yaw=.2,pitch=.12,dist=1}=x);render();return {selected,t,mode,inventory:inventory(),gl:renderer.getContext().getError()}},snapshot({time,m}){frozen=true;t=time;mode=m;for(let a of actors)state(a,t,mode);return snapshot()},get(){return {selected,inventory:inventory(),t,mode,draws:renderer.info.render.calls,points:actors.map(a=>{let v=new T.Vector3(a.x,a.kind==='boss'?2:1,a.z).project(camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]})}},start(){frozen=false}}
render();window.__ready=true;requestAnimationFrame(frame)
