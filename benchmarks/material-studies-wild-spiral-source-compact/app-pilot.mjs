import {stage} from './upstream/src/stage-pilot.js'
// Single author-licensed study, direct graphics only. No audio, downloaded media or menu.
const canvas=document.getElementById('scene'),engine=stage(canvas),selectedStudy=3;
engine.choose(selectedStudy);
let view={x:0,y:0,zoom:1},elapsed=0,last=performance.now(),manual=matchMedia("(prefers-reduced-motion: reduce)").matches,selection=null,saved=null;
const defaultView=()=>({x:0,y:0,zoom:1});
const qaDPR=new URLSearchParams(location.search).get('qa')==='1'?1:undefined;
function resize(){engine.resize(innerWidth,innerHeight,qaDPR,{});paint()}
function paint(){engine.render(elapsed,view.x,view.y,0,view.zoom,false)}
function tick(t){if(!manual&&!selection&&!document.hidden){elapsed=(elapsed+Math.max(0,(t-last)/1000))%30;paint()}last=t;requestAnimationFrame(tick)}
function select(hit){if(!hit)return false;saved={elapsed,view:{...view}};selection=hit;engine.setInspect(hit);view={...view,zoom:Math.max(view.zoom,3.4)};paint();return true}
function leave(){if(!selection)return false;engine.setInspect(null);selection=null;elapsed=saved.elapsed;view={...saved.view};saved=null;last=performance.now();paint();return true}
function pickPublic(u,v){let hit=engine.pickAt(u,v);return hit?{id:hit.id,type:hit.type,instance:hit.instance,root:hit.root,traits:hit.traits,depth16:hit.depth16}:null}
let points=new Map(),start=null,dragged=false,pinch=null;
canvas.addEventListener('pointerdown',e=>{points.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);if(points.size===1){start=[e.clientX,e.clientY];dragged=false}else{let [a,b]=points.values();pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);dragged=true}});
canvas.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;let old=points.get(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);
 if(points.size===2){let [a,b]=points.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)view.zoom=Math.min(8,Math.max(.65,view.zoom*d/pinch));pinch=d;dragged=true;paint()}
 else if(points.size===1){if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)dragged=true;if(dragged){view.x+=(e.clientX-old[0])*.008;view.y+=(e.clientY-old[1])*.008;paint()}}
});
function end(e){if(!points.has(e.pointerId))return;let tap=!dragged&&points.size===1;points.delete(e.pointerId);if(points.size<2)pinch=null;if(tap){if(selection)leave();else {let r=canvas.getBoundingClientRect();select(engine.pickAt((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height))}}if(!points.size)start=null}
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',e=>{points.delete(e.pointerId);dragged=true;pinch=null})
canvas.addEventListener('wheel',e=>{e.preventDefault();view.zoom=Math.min(8,Math.max(.65,view.zoom*Math.exp(-e.deltaY*.001)));paint()},{passive:false});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!leave()){view=defaultView();paint()}}});
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{last=performance.now()});
window.qa={setTime(t){if(!Number.isFinite(t))throw Error('time');manual=true;elapsed=((t%30)+30)%30;paint();return this.state()},view(x,y,zoom){manual=true;view={x,y,zoom};paint();return this.state()},state(){return {elapsed,view:{...view},selection:selection?pickPublicInfo(selection):null,saved:saved?{elapsed:saved.elapsed,view:{...saved.view}}:null,source:engine.diagnostics(),actualFrame:{...engine.renderer.info.render},manual}},pick:pickPublic,leave,play(){manual=false;last=performance.now()},pause(){manual=true;return this.state()}};
function pickPublicInfo(hit){return {id:hit.id,type:hit.type,instance:hit.instance,root:hit.root,traits:hit.traits,depth16:hit.depth16}}
resize();document.body.dataset.ready='true';requestAnimationFrame(tick)
