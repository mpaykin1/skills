import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {placeSource,fitCamera,VIEWS,DEFAULT_VIEW} from './camera-fit.mjs';
const canvas=document.querySelector('canvas'),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
r.outputColorSpace=T.SRGBColorSpace;r.setPixelRatio(Math.min(1.5,devicePixelRatio));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const scene=new T.Scene();scene.background=new T.Color(0x252a31);
const key=new T.DirectionalLight(0xffead2,2.4);key.position.set(3,5,4);scene.add(key,new T.HemisphereLight(0xe6efff,0x756d62,1.2));const fill=new T.DirectionalLight(0xc7ddff,.7);fill.position.set(-3,2,-4);scene.add(fill);
// Procedural neutral environment from licensed Three source, not an external
// HDRI. Material remains exactly the source KHR_materials_specular property.
const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(r),env=pmrem.fromScene(room,.035,.1,100,{size:128});scene.environment=env.texture;scene.environmentIntensity=.88;room.dispose();pmrem.dispose();
const cam=new T.PerspectiveCamera(35,1,.01,100),holder=new T.Group();scene.add(holder);
let [yaw,pitch,zoom]=DEFAULT_VIEW,compact,frame;
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
function place(gl){frame=placeSource(holder,gl);return frame}
function draw(){
 if(!frame)return;
 fitCamera(cam,frame.half,yaw,pitch,zoom);r.render(scene,cam);
 const err=r.getContext().getError();if(err)throw Error('WebGL '+err);
 window.__assetFrames=(window.__assetFrames||0)+1;
}
function resize(){
 const w=Math.max(1,Math.round(canvas.clientWidth)),h=Math.max(1,Math.round(canvas.clientHeight));
 r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(compact)draw();
}
function pixels(){
 draw();const gl=r.getContext(),p=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
 gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,p);
 if(gl.getError())throw Error('readPixels');return p;
}
function counts(){return{frames:window.__assetFrames,triangles:r.info.render.triangles,calls:r.info.render.calls,width:r.getContext().drawingBufferWidth,height:r.getContext().drawingBufferHeight,environment:!!scene.environment}}
function disposal(gl,keep){
 const protectedItems=new Set();keep.scene.traverse(n=>{if(n.isMesh){protectedItems.add(n.geometry);for(const m of [n.material].flat()){protectedItems.add(m);if(m.map)protectedItems.add(m.map)}}});
 const items=new Set();gl.scene.traverse(n=>{if(n.isMesh){items.add(n.geometry);for(const m of [n.material].flat()){items.add(m);if(m.map)items.add(m.map)}}});
 for(const x of items)if(!protectedItems.has(x))x.dispose();
}
window.__assetQA={
 async compare(originalB64){
  if(!compact)throw Error('not ready');const origin=await loader.parseAsync(unpack(originalB64),''),old=[yaw,pitch,zoom],records=[];
  try{
   for(const [name,a,b,z]of VIEWS){
    yaw=a;pitch=b;zoom=z;
    const aa=place(origin);holder.visible=false;const bg=pixels();holder.visible=true;const ap=pixels(),ac=counts();
    const ba=place(compact),bp=pixels(),bc=counts();let different=0,max=0,visibleA=0,visibleB=0,colors=new Set();
    for(let i=0;i<ap.length;i+=4){
     let va=false,vb=false;for(let k=0;k<4;k++){const d=Math.abs(ap[i+k]-bp[i+k]);if(d)different++;max=Math.max(max,d);if(ap[i+k]!==bg[i+k])va=true;if(bp[i+k]!==bg[i+k])vb=true;}
     if(va){visibleA++;if(colors.size<2048)colors.add((ap[i]<<16)|(ap[i+1]<<8)|ap[i+2])}if(vb)visibleB++;
    }
    records.push({name,pose:[a,b,z],bytes:ap.length,different,max,transformExact:JSON.stringify(aa)===JSON.stringify(ba),visibleA,visibleB,visibleColorsAtLeast:colors.size,sourceCount:[ac.triangles,ac.calls],compactCount:[bc.triangles,bc.calls],gl:r.getContext().getError()});
   }
  }finally{holder.visible=true;[yaw,pitch,zoom]=old;place(compact);draw();disposal(origin,compact)}
  return records;
 },
 set:(a,b,z)=>{yaw=a;pitch=b;zoom=z;draw()},state:()=>[yaw,pitch,zoom],counts
};
const touch=new Map();let lastDist=0;const pd=()=>{const a=[...touch.values()];return a.length===2?Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]):0};
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);lastDist=pd()});
canvas.addEventListener('pointermove',e=>{const old=touch.get(e.pointerId);if(!old||!compact)return;touch.set(e.pointerId,[e.clientX,e.clientY]);if(touch.size===1){yaw-=(e.clientX-old[0])*.009;pitch=Math.max(-1.4,Math.min(1.4,pitch+(e.clientY-old[1])*.008))}else if(touch.size===2){const d=pd();if(lastDist>0&&d>0)zoom=Math.max(.48,Math.min(2.1,zoom*lastDist/d));lastDist=d}draw()});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{touch.delete(e.pointerId);lastDist=pd()});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.48,Math.min(2.1,zoom*Math.exp(e.deltaY*.001)));if(compact)draw()},{passive:false});
document.querySelector('#reset').onclick=()=>{[yaw,pitch,zoom]=DEFAULT_VIEW;if(compact)draw()};
document.querySelector('#near').onclick=()=>{zoom=.57;if(compact)draw()};
document.querySelector('#far').onclick=()=>{zoom=1.42;if(compact)draw()};
window.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);resize();
const assetBytes=window.__assetBytes;delete window.__assetBytes;if(!(assetBytes instanceof ArrayBuffer))throw Error('asset buffer missing');if(assetBytes.byteLength!==ASSET.bytes||window.__assetCRC(new Uint8Array(assetBytes))!==ASSET.crc)throw Error('asset CRC integrity');
loader.parseAsync(assetBytes,'').then(gl=>{
 compact=gl;if(gl.animations.length!==0)throw Error('unexpected animations in static source');
 place(gl);const c=ASSET.credit;document.querySelector('#credit').textContent=c.title+' · '+c.author.split(' (')[0]+' · CC BY 4.0';
 document.querySelector('#source').href=c.source;document.querySelector('#author').href='https://sketchfab.com/bhagathartworks';
 draw();window.__assetReady=true;document.querySelector('#boot').style.display='none';
}).catch(e=>{window.__assetError=String(e);document.querySelector('#boot').textContent='Ошибка: '+e});
