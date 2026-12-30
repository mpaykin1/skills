import {stage} from './upstream/src/stage.js'
const canvas=document.getElementById('scene'),engine=stage(canvas);engine.choose(3);
let elapsed=0,view={x:0,y:0,zoom:1},manual=true;
const qaDPR=new URLSearchParams(location.search).get('qa')==='1'?1:undefined;
function draw(){engine.render(elapsed,view.x,view.y,0,view.zoom,false)}
function resize(){engine.resize(innerWidth,innerHeight,qaDPR,{});draw()}
window.addEventListener('resize',resize);
window.qa={setTime(t){elapsed=((t%30)+30)%30;draw()},view(x,y,z){view={x,y,zoom:z};draw()},state(){return {elapsed,view,actualFrame:{...engine.renderer.info.render}}}};
resize();document.body.dataset.ready='true';
