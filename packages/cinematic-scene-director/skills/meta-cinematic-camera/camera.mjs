// META CINEMATIC CAMERA 0.1 — original dependency-injected Three.js adapter.
const sat=x=>Math.max(0,Math.min(1,x));
function radical(i,b){let v=0,f=1/b;while(i){v+=(i%b)*f;i=Math.floor(i/b);f/=b}return v}
export function scoreRGB(data,w,h){
 let sum=0,sq=0,edge=0,central=0,clipped=0,n=w*h;
 const l=i=>(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),v=l(i);sum+=v;sq+=v*v;clipped+=+(v<.035||v>.97);
  if(x&&y){const e=Math.abs(v-l(i-4))+Math.abs(v-l(i-4*w));edge+=e;if(x>w*.18&&x<w*.82&&y>h*.18&&y<h*.82)central+=e}
 }
 return .34*sat(Math.sqrt(Math.max(0,sq/n-(sum/n)**2))/.23)+.27*sat(edge/n/.095)+.25*sat(central/(edge+1e-9)/.64)+.14*(1-clipped/n);
}
export async function analyzeCamera({THREE,scene,renderer,baseline,focus,target,occluders=[],isClear,pathClear,count=96,signal,top=5,minVisible=.75}){
 if(!baseline?.isPerspectiveCamera||!focus?.length||!target||typeof isClear!=='function'||typeof pathClear!=='function')throw Error('Perspective camera, focus and collision/path predicates required');
 if(!Number.isFinite(baseline.aspect)||baseline.aspect<=0)throw Error('Invalid aspect');
 scene.updateMatrixWorld(true);baseline.updateWorldMatrix(true,false);
 const origin=baseline.getWorldPosition(new THREE.Vector3()),rot=baseline.getWorldQuaternion(new THREE.Quaternion());
 const start=new THREE.Spherical().setFromVector3(origin.clone().sub(target));
 if(start.radius<1e-4)throw Error('Camera and target coincide');
 const camera=baseline.clone();camera.parent=null;const ray=new THREE.Raycaster(),p=new THREE.Vector3();
 const h=72,w=Math.max(24,Math.min(160,Math.round(h*baseline.aspect))),rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true});
 const buf=new Uint8Array(w*h*4),rank=[];let base=null;
 function inspect(shot,original=false){
  if(signal?.aborted)throw Error('Camera search aborted');
  camera.position.copy(shot.position);camera.fov=shot.fov;
  if(original)camera.quaternion.copy(rot);else camera.lookAt(target);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  if(!isClear(camera)||(!original&&!pathClear(origin,camera.position,camera)))return null;
  let visible=0,cx=0,cy=0,lo=Infinity,hi=-Infinity;
  for(const f of focus){
   p.copy(f).project(camera);if(Math.abs(p.x)>.94||Math.abs(p.y)>.94||p.z< -1||p.z>1)continue;
   const d=f.clone().sub(camera.position),length=d.length();if(length<1e-5)continue;
   ray.set(camera.position,d.normalize());ray.near=camera.near;ray.far=Math.max(ray.near,length-1e-3);
   if(ray.intersectObjects(occluders,true).length)continue;
   visible++;cx+=p.x;cy+=p.y;lo=Math.min(lo,p.y);hi=Math.max(hi,p.y);
  }
  const visibility=visible/focus.length;if(visibility<minVisible||!visible)return null;
  cx/=visible;cy/=visible;
  const thirds=1-sat(Math.hypot(Math.abs(cx)-1/3,Math.abs(cy)-1/3));
  const size=visible>1?1-sat(Math.abs((hi-lo)/2-.52)/.52):.5;
  const prev=renderer.getRenderTarget(),vp=renderer.getViewport(new THREE.Vector4()),sc=renderer.getScissor(new THREE.Vector4()),st=renderer.getScissorTest(),xr=renderer.xr.enabled;
  try{renderer.xr.enabled=false;renderer.setRenderTarget(rt);renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,w,h,buf)}
  finally{renderer.setRenderTarget(prev);renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(st);renderer.xr.enabled=xr}
  const rgb=scoreRGB(buf,w,h),score=.48*rgb+.28*visibility+.14*thirds+.10*size;
  return {position:camera.position.clone(),quaternion:camera.quaternion.clone(),fov:camera.fov,score,rgb,visibility,thirds,size};
 }
 function add(shot,original=false){const result=inspect(shot,original);if(result){rank.push(result);rank.sort((a,b)=>b.score-a.score);rank.length=Math.min(rank.length,Math.max(1,top));}return result}
 const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
 try{
  base=add({position:origin,fov:baseline.fov},true);
  for(let i=1;i<=Math.min(4096,Math.max(1,count));i++){
   const s=new THREE.Spherical(start.radius*(.75+.55*radical(i,5)),Math.max(.12,Math.min(Math.PI-.12,start.phi+(radical(i,3)-.5)*1.1)),start.theta+(radical(i,2)-.5)*Math.PI*1.5);
   add({position:new THREE.Vector3().setFromSpherical(s).add(target),fov:Math.max(25,Math.min(85,baseline.fov+(radical(i,7)-.5)*25))});await yieldFrame();
  }
  const seed=rank.slice(0,3);
  for(const k of seed)for(let j=1;j<=12;j++){
   const s=new THREE.Spherical().setFromVector3(k.position.clone().sub(target));
   s.theta+=(radical(j,2)-.5)*.28;s.phi=Math.max(.12,Math.min(Math.PI-.12,s.phi+(radical(j,3)-.5)*.22));s.radius*=.93+.14*radical(j,5);
   add({position:new THREE.Vector3().setFromSpherical(s).add(target),fov:Math.max(25,Math.min(85,k.fov+(radical(j,7)-.5)*8))});await yieldFrame();
  }
  const best=rank[0]||null;
  return {baseline:base,best:base&&best&&best.score<base.score+.01?base:best,ranked:rank,requiresLivePathValidation:true};
 }finally{rt.dispose()}
}
