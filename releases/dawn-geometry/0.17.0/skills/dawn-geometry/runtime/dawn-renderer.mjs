import {dawnColor,requireDawnColor} from './dawn-color.mjs';
// Dawn Geometry v0.2.0. Dependency injection: pass the real project THREE and postprocessing modules.
// All edge endpoints are in actor-local Y-up coordinates, evaluated at the same time as pose slices.
const VERT = `
attribute vec3 aStart; attribute vec3 aEnd;
attribute vec2 aCorner; attribute float aStrength; attribute vec2 aArc;
uniform vec2 uResolution; uniform float uWidth;
varying float vAcross; varying float vArc; varying float vStrength;
void main(){
 vec4 a=projectionMatrix*modelViewMatrix*vec4(aStart,1.0);
 vec4 b=projectionMatrix*modelViewMatrix*vec4(aEnd,1.0);
 // Clip against the near plane before computing screen coordinates.
 float da=a.z+a.w, db=b.z+b.w;
 if(da<0.0 && db<0.0){gl_Position=vec4(2.,2.,2.,1.);vStrength=0.;vAcross=0.;vArc=0.;return;}
 float ta=0.,tb=1.;
 if(da<0.){ta=da/(da-db);a=mix(a,b,ta);}
 else if(db<0.){tb=da/(da-db);b=mix(a,b,tb);}
 vec2 d=(b.xy/b.w-a.xy/a.w)*uResolution;
 float len=length(d); vec2 n=len>0.0001?vec2(-d.y,d.x)/len:vec2(0.,1.);
 vec4 p=mix(a,b,aCorner.x);
 p.xy+=n*aCorner.y*uWidth/uResolution*p.w;
 p.z-=0.0001*p.w;
 gl_Position=p;vAcross=aCorner.y;vArc=mix(aArc.x,aArc.y,mix(ta,tb,aCorner.x));vStrength=aStrength;
}`;
const FRAG = `
uniform vec3 uGold; uniform vec3 uRose; uniform vec3 uViolet;
uniform float uTime; uniform float uImpact; uniform float uReveal;
varying float vAcross; varying float vArc; varying float vStrength;
void main(){
 float core=1.0-smoothstep(0.23,1.0,abs(vAcross));
 float arc=clamp(vArc,0.,1.);
 vec3 color=mix(uGold,uRose,smoothstep(0.,0.64,arc));
 color=mix(color,uViolet,smoothstep(0.55,1.,arc));
 float phase=fract(arc-uTime*0.22+0.5)-0.5;
 float wave=exp(-64.0*phase*phase);
 float breath=0.95+0.05*sin(uTime*1.7);
 float reveal=1.0-smoothstep(uReveal-0.08,uReveal+0.08,arc);
 float power=vStrength*breath*(1.+0.25*wave+0.30*uImpact)*reveal;
 gl_FragColor=vec4(color*power*1.8,core);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const corners=[0,-1,1,-1,1,1,0,-1,1,1,0,1];
function finite3(v){return Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);}
export function createDawnEdges(THREE, capacity, {width=1.3,palette=null}={}){
 if(!Number.isInteger(capacity)||capacity<1)throw new Error('positive edge capacity required');
 const g=new THREE.BufferGeometry();
 const attrs={position:new Float32Array(capacity*18),aStart:new Float32Array(capacity*18),aEnd:new Float32Array(capacity*18),aCorner:new Float32Array(capacity*12),aStrength:new Float32Array(capacity*6),aArc:new Float32Array(capacity*12)};
 for(const [key,arr] of Object.entries(attrs))g.setAttribute(key,new THREE.BufferAttribute(arr,key==='aStrength'?1:key==='aCorner'||key==='aArc'?2:3).setUsage(THREE.DynamicDrawUsage));
 const u={uResolution:{value:new THREE.Vector2(1,1)},uWidth:{value:width},uTime:{value:0},uImpact:{value:0},uReveal:{value:1.1},uGold:{value:dawnColor(THREE,palette,'gold')},uRose:{value:dawnColor(THREE,palette,'rose')},uViolet:{value:dawnColor(THREE,palette,'violet')}};
 const material=new THREE.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false});
 const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=false;mesh.renderOrder=20;g.setDrawRange(0,0);
 return {mesh,colorProfileSha256:palette?.sha256, updateEdges(edges){
  if(edges.length>capacity)throw new Error('edge capacity exceeded');
  for(let i=0;i<edges.length;i++){
   const e=edges[i]; if(!finite3(e.a)||!finite3(e.b)||!Number.isFinite(e.strength??1)||!Number.isFinite(e.arc0??0)||!Number.isFinite(e.arc1??1))throw new Error('invalid edge');
   for(let k=0;k<6;k++){
    const n=i*6+k;attrs.aStart.set(e.a,n*3);attrs.aEnd.set(e.b,n*3);attrs.aCorner.set(corners.slice(k*2,k*2+2),n*2);
    attrs.aStrength[n]=Math.max(0,Math.min(1,e.strength??1));attrs.aArc.set([e.arc0??0,e.arc1??1],n*2);
   }
  }
  g.setDrawRange(0,edges.length*6);for(const key of Object.keys(attrs))g.attributes[key].needsUpdate=true;
 }, resize(w,h,dpr=1){u.uResolution.value.set(Math.max(1,w*dpr),Math.max(1,h*dpr));u.uWidth.value=width*dpr;},
 sample(t,{impact=0,reveal=1.1}={}){u.uTime.value=t;u.uImpact.value=Math.max(0,Math.min(1,impact));u.uReveal.value=reveal;},
 dispose(){g.dispose();material.dispose();}};
}
// Preserve the original geometry/rig, and give opaque depth proxy meshes this material only
// if the corresponding emissive surface is supposed to be occluded by the body.
export function createDepthMaterial(THREE){return new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,depthTest:true,side:THREE.FrontSide});}
// Atlas textures must be authored emissive RGBA slices, NOT stacked copies of a front view.
// Source atlas is top-left oriented with texture.flipY=false. Each page uses one texture.
export function createDawnStack(THREE,textures,maxSlices,{gain=0.12,palette=null}={}){
 if(palette){requireDawnColor(palette);if(!textures.every(t=>t?.isTexture&&t.colorSpace===THREE.SRGBColorSpace&&t.flipY===false))throw Error("Dawn color atlases require sRGB, flipY=false");}
 const group=new THREE.Group(),parts=[];
 for(let i=0;i<maxSlices;i++){
  const geometry=new THREE.PlaneGeometry(1,1);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial({transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,opacity:gain});
  const mesh=new THREE.Mesh(geometry,material);mesh.visible=false;mesh.renderOrder=10;group.add(mesh);parts.push(mesh);
 }
 return {group,colorProfileSha256:palette?.sha256,sample(frame,pages,{lod=1}={}){
  const slices=frame.slices; if(!Number.isInteger(lod)||lod<1)throw new Error('invalid stack LOD');
  const count=Math.ceil(slices.length/lod);if(count>maxSlices)throw new Error('stack capacity exceeded');
  for(let j=0;j<parts.length;j++){
   const m=parts[j];m.visible=j<count;if(!m.visible)continue;
   const i=j*lod,s=slices[i],p=pages[s.page],tex=textures[s.page];if(!p||!tex)throw new Error('missing atlas page');
   const [x,y,w,h]=s.rect,[x0,z0,x1,z1]=s.xzBounds;
   if(w<1||h<1||x<0||y<0||x+w>p.width||y+h>p.height||x1<=x0||z1<=z0)throw new Error('invalid atlas slice');
   if(tex.flipY!==false)throw new Error('atlas texture must use flipY=false');
   // Plane's first two vertices are at local -Z. Atlas row 0 corresponds to -Z (Blender +Y).
   const u0=(x+0.5)/p.width,u1=(x+w-0.5)/p.width,v0=(y+0.5)/p.height,v1=(y+h-0.5)/p.height;
   const uv=m.geometry.attributes.uv;uv.setXY(0,u0,v0);uv.setXY(1,u1,v0);uv.setXY(2,u0,v1);uv.setXY(3,u1,v1);uv.needsUpdate=true;
   m.position.set((x0+x1)/2,s.y,(z0+z1)/2);m.scale.set(x1-x0,1,z1-z0);
   if(m.material.map!==tex){m.material.map=tex;m.material.needsUpdate=true;}
   m.material.opacity=Math.min(1,gain*Math.min(lod,slices.length-i));
  }
 },dispose(){for(const m of parts){m.geometry.dispose();m.material.dispose();}}};
}
// Single clock: caller evaluates GLB pose and semantic edge endpoints from exactly this t.
export function sampleDawnPose(clip,elapsed,{applyRig,edgesAt,edges,stack,pages,impact=0,reveal=1.1,lod=1}={}){
 if(!Number.isFinite(elapsed)||!(clip.duration>0)||!clip.frames?.length)throw new Error('invalid animation clip');
 const t=clip.loop?((elapsed%clip.duration)+clip.duration)%clip.duration:Math.max(0,Math.min(elapsed,clip.duration));
 let lo=0,hi=clip.frames.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(clip.frames[mid].t<=t)lo=mid;else hi=mid-1;}
 // Frame-authored hybrid uses a single baked time for the rig and stack; avoids double silhouettes.
 const frame=clip.frames[lo];const poseTime=stack?frame.t:t;
 applyRig?.(poseTime,clip);if(edgesAt&&edges)edges.updateEdges(edgesAt(poseTime,clip));
 edges?.sample(t,{impact,reveal});stack?.sample(frame,pages,{lod});return {t,poseTime,frameIndex:lo};
}
// Actual pmndrs/postprocessing, passed from the host's pinned npm dependency; no mock library.
export function createDawnComposer(THREE,PP,renderer,scene,camera,emitters,{intensity=0.55,threshold=0.32}={}){
 const {EffectComposer,RenderPass,EffectPass,SelectiveBloomEffect}=PP;
 if(!EffectComposer||!SelectiveBloomEffect)throw new Error('real pmndrs/postprocessing module required');
 const composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType});
 const bloom=new SelectiveBloomEffect(scene,camera,{intensity,luminanceThreshold:threshold,luminanceSmoothing:0.15,mipmapBlur:true});
 bloom.ignoreBackground=true;for(const o of emitters)bloom.selection.add(o);
 composer.addPass(new RenderPass(scene,camera));composer.addPass(new EffectPass(camera,bloom));
 return {composer,bloom,resize(w,h){composer.setSize(w,h);},render(dt){composer.render(dt);},dispose(){composer.dispose();}};
}
