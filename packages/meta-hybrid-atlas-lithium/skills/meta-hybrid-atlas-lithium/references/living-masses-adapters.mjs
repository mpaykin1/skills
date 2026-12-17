import {MOTION,LOOK,COMMON,causticAtlas,waveAtlas,create} from './living-masses-core.mjs';
export {MOTION,LOOK,causticAtlas,waveAtlas,create as createNativeReference};
const names=['grass','flag','river','lamp','hull','sail','bird','rope','fish','mill','torch','sea','banner','fire','web','rock','jelly','kelp','butterfly'];
export const supported=Object.freeze(names);
const wind=COMMON.slice(COMMON.indexOf('float raHash('),COMMON.indexOf('// Поверхность воды:')).replace(/\bra(Hash|Noise|Wind|Bend)\b/g,'lm$1');
if(!wind.includes('vec3 lmBend('))throw Error('Missing reference wind');
export const GLSL=(wind+(
'uniform float lmTime,lmMode,lmStrength,lmSeed,lmBase,lmSpan; uniform vec3 lmAxis; uniform vec4 lmWind,lmHero; uniform vec2 lmLocalWind;\n'+
'mat2 lmRot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}\n'+
'vec3 lmDeform(vec3 p,vec3 anchor){float T=lmTime,s=fract(lmSeed+lmHash(anchor.xz)),m=lmMode,k=lmStrength; float h=clamp((dot(p,lmAxis)-lmBase)/max(lmSpan,.0001),0.,1.); vec3 w=lmWindFn(anchor.xz,T,lmWind.xy,lmWind.z,lmWind.w); w.xy=lmLocalWind*w.z; vec2 d=anchor.xz-lmHero.xy; float near_=exp(-dot(d,d)*lmHero.z)*lmHero.w; float f=sin(anchor.x*.6+anchor.z*.7+T*1.65+s*6.28),g=sin(anchor.z*1.9-anchor.x*.48+T*2.7+s*10.); vec3 v=p;\n'+
'if(m==1.){v=lmBend(p,w,h,k*2.2,.55+s*.8);v.xz+=h*h*k*.10*vec2(f,g);v.xz+=lmLocalWind*near_*h*h*k*1.1;v.y=mix(v.y,lmBase,near_*.65*h);}\n'+
'if(m==2.){v.z+=k*(h*(.13+w.z*.28)*sin(T*3.5-p.x*3.8+s*6.28)+h*h*w.y*.65);v.y+=k*h*.07*sin(T*2.8-p.x*2.5);}\n'+
'if(m==3.||m==18.){vec2 q=p.xz+anchor.xz;v.y+=k*(.065*sin(q.x*2.1+q.y*.9-T*1.7)+.035*sin(q.y*4.3-q.x*.8+T*2.3));}\n'+
'if(m==4.){v.xy=lmRot(k*(.12*sin(T*1.9+s*6.28)+w.x*.22))*v.xy;v.yz=lmRot(k*.10*sin(T*1.5+s*5.))*v.yz;}\n'+
'if(m==5.||m==6.){if(m==6.)v.z+=k*(h*(.12+w.z*.18)*sin(T*2.8+p.y*2.1+p.x*2.5)+h*h*.15);v.yz=lmRot(k*.08*sin(T*1.7+s*9.))*v.yz;v.xy=lmRot(k*.045*sin(T*1.3+s*7.))*v.xy;}\n'+
'if(m==8.||m==49.)v.y+=k*abs(v.x)*(m==49.?(.3+sin(T*11.+s*40.))*1.1:sin(T*8.+s*6.28)*.8);\n'+
'if(m==10.){v.y+=k*h*sin(T*2.2+p.x*2.5)*.09;v.z+=k*h*w.y*.35;}\n'+
'if(m==13.){v.y+=k*h*(.12+w.z*.22)*sin(T*3.+s*8.);v.x+=k*h*.13*sin(T*2.1+s*6.);}\n'+
'if(m==16.)v.xy=lmRot(T*.58*k+.12*sin(T*.7)+w.z*.15+s*6.)*v.xy;\n'+
'if(m==17.){v.xz+=k*h*.08*vec2(sin(T*7.+p.y*8.+s*9.),cos(T*6.+p.y*7.));v.y+=k*h*.12*sin(T*8.+s*5.);}\n'+
'if(m==19.)v.z+=k*h*(.20*f+.07*g+w.y*.4);\n'+
'if(m==20.){v.x+=k*h*.17*sin(T*5.+p.y*3.+s*9.);v.z+=k*h*.12*cos(T*4.+p.y*2.+s*5.);}\n'+
'if(m==21.)v.z+=k*h*.11*sin(T*2.4+p.x*3.+s*6.);\n'+
'if(m==22.){v.xy=lmRot(k*.045*sin(T*1.4+s*6.))*v.xy;v.yz=lmRot(k*.025*cos(T*1.8+s*6.))*v.yz;}\n'+
'if(m==44.){float q=T*1.6+s*30.;v.xz*=1.+k*.22*sin(q-h*2.5);v.y+=k*h*.2*sin(q-h*3.);v.xz+=k*h*h*.35*vec2(sin(q*.5-h*4.),cos(q*.4-h*3.));}\n'+
'if(m==46.){v.xz+=k*h*.16*vec2(sin(T*1.1-h*5.+s*6.+anchor.x*.3),cos(T*.9-h*4.+s*9.+anchor.z*.3));v.xz+=w.xy*h*h*k*.5;}return v;}\n'+
'vec3 lmNormal(vec3 p,vec3 n,vec3 a){vec3 u=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0)));vec3 v=cross(n,u);float e=max(.0005,lmSpan*.001);vec3 q=lmDeform(p,a);vec3 z=cross(lmDeform(p+u*e,a)-q,lmDeform(p+v*e,a)-q);return dot(z,z)>1e-18?normalize(z):n;}\n'
)).replace(/\blmWind\(/g,'lmWindFn(');
export function createClock(){return {lmTime:{value:0},lmWind:{value:[1,0,.12,.25]},lmHero:{value:[0,0,.12,0]}};}
export function updateClock(clock,time,{wind,hero}={}){if(!Number.isFinite(time))throw Error('Invalid clock');clock.lmTime.value=time;if(wind)clock.lmWind.value=wind;if(hero)clock.lmHero.value=hero;}
export function uniforms(clock,cfg){if(!names.includes(cfg.family))throw Error('Unsupported family; use native reference or custom adapter');if(!Number.isFinite(cfg.span)||cfg.span<=0||!Number.isFinite(cfg.base))throw Error('Explicit attachment bounds required');return {...clock,lmMode:{value:MOTION[cfg.family]},lmStrength:{value:cfg.strength??1},lmSeed:{value:cfg.seed??0},lmAxis:{value:cfg.axis??[0,1,0]},lmBase:{value:cfg.base},lmSpan:{value:cfg.span},lmLocalWind:{value:cfg.localWind??[1,0]}};}
const replaceOnce=(s,key,value)=>{if(s.split(key).length!==2)throw Error('Expected exactly one shader marker: '+key);return s.replace(key,value);};
export function patchNative(vertex,{header='/*LM_HEADER*/',motion='/*LM_MOTION*/',position='position',anchor='worldAnchor',normal=null,normalMarker='/*LM_NORMAL*/'}={}){let s=replaceOnce(vertex,header,GLSL);if(normal)s=replaceOnce(s,normalMarker,normal+'=lmNormal('+position+','+normal+','+anchor+');');return replaceOnce(s,motion,position+'=lmDeform('+position+','+anchor+');');}
const anchorGLSL='vec3 lmAnchor(){vec4 a=vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;\n#endif\nreturn (modelMatrix*a).xyz;}\n';
function patchMaterial(original,u,normal){const mat=original.clone();const before=original.onBeforeCompile,key=original.customProgramCacheKey.call(original);mat.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);Object.assign(shader.uniforms,u);let s=GLSL+anchorGLSL+shader.vertexShader;if(normal)s=replaceOnce(s,'#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=lmNormal(position,objectNormal,lmAnchor());');shader.vertexShader=replaceOnce(s,'#include <begin_vertex>','#include <begin_vertex>\ntransformed=lmDeform(transformed,lmAnchor());');};mat.customProgramCacheKey=()=>key+'|living-masses-1|'+normal;mat.needsUpdate=true;return mat;}
export function attachThree(THREE,mesh,clock,cfg){
 if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.isBatchedMesh||mesh.morphTargetInfluences||mesh.userData?.livingMassesActive)throw Error('Protected or already animated mesh');
 if(!mesh.geometry?.attributes?.position||!mesh.geometry?.attributes?.normal)throw Error('Position and normal required');
 if(mesh.castShadow&&(!mesh.customDepthMaterial||!mesh.customDistanceMaterial))throw Error('Supply compatible original depth and distance materials before attaching shadow caster');
 const old=mesh.material,arr=Array.isArray(old)?old:[old],depth=mesh.customDepthMaterial,distance=mesh.customDistanceMaterial;
 const all=[...arr,...[depth,distance].filter(Boolean)];
 if(all.some(m=>m.isShaderMaterial||m.isRawShaderMaterial||m.displacementMap||m.isNodeMaterial))throw Error('Custom shader requires explicit marker adapter');
 const u=uniforms(clock,cfg),made=[];let next,nd,nf;
 try{next=arr.map(m=>{const x=patchMaterial(m,u,cfg.normals!==false&&!m.isMeshBasicMaterial);made.push(x);return x;});if(depth){nd=patchMaterial(depth,u,false);made.push(nd);}if(distance){nf=patchMaterial(distance,u,false);made.push(nf);}}catch(e){made.forEach(x=>x.dispose());throw e;}
 mesh.material=Array.isArray(old)?next:next[0];if(nd)mesh.customDepthMaterial=nd;if(nf)mesh.customDistanceMaterial=nf;
 // Geometry bounds must include displacement; conservative opt-in rather than corrupt shared geometry.
 const culled=mesh.frustumCulled;if(cfg.disableCulling===true)mesh.frustumCulled=false;
 mesh.userData.livingMassesActive=cfg.family;let live=true;
 return {uniforms:u,dispose(){if(!live)return;live=false;mesh.material=old;mesh.customDepthMaterial=depth;mesh.customDistanceMaterial=distance;mesh.frustumCulled=culled;delete mesh.userData.livingMassesActive;made.forEach(x=>x.dispose());}};
}
export function installTaggedThree(THREE,scene,clock){const installed=[],skipped=[];scene.traverse(o=>{const c=o.userData?.livingMasses;if(!c)return;try{installed.push(attachThree(THREE,o,clock,c));}catch(e){skipped.push({name:o.name,reason:e.message});}});return {installed,skipped,dispose(){installed.forEach(x=>x.dispose());}};}
export const attachASCII3D=attachThree; // Deform the real geometry before glyph conversion, not screen glyphs.
export function patchSpriteStack(vertex,options){return patchNative(vertex,options);} // Existing 3D slice geometry only.
export function adaptiveQuality({onChange,minDensity=.35,minScale=.6}={}){let density=1,scale=1,avg=16.7,n=0;return {sample(ms){if(!Number.isFinite(ms)||ms<=0||ms>250)return;if((++n)===1)avg=ms;else avg+=.05*(ms-avg);if(n%90)return;const oldD=density,oldS=scale;if(avg>24){density=Math.max(minDensity,density*.82);scale=Math.max(minScale,scale*.92);}else if(avg<17.5){density=Math.min(1,density*1.06);scale=Math.min(1,scale*1.03);}if(oldD!==density||oldS!==scale)onChange?.({density,scale});},get state(){return {density,scale,avg};}};}
export function setDecorativeDensity(mesh,fullCount,density){if(!mesh.isInstancedMesh||mesh.userData?.decorativeStableOrder!==true)throw Error('Only stable, explicitly decorative batches may be reduced');if(!Number.isInteger(fullCount)||fullCount<0||fullCount>mesh.instanceMatrix.count||!Number.isFinite(density))throw Error('Invalid count');mesh.count=Math.floor(fullCount*Math.min(1,Math.max(0,density)));}

/** Native WebGL2: cache locations once, use the game's active program/RAF, no GL state ownership. */
export function bindNative(gl,program,u){
 const layout={lmTime:1,lmMode:1,lmStrength:1,lmSeed:1,lmBase:1,lmSpan:1,lmAxis:3,lmWind:4,lmHero:4,lmLocalWind:2};
 const entries=Object.entries(layout).map(([key,n])=>({loc:gl.getUniformLocation(program,key),n,ref:u[key]})).filter(e=>e.loc!==null);
 return function upload(){for(const {loc,n,ref} of entries){const v=ref.value;if(n===1)gl.uniform1f(loc,v);else if(n===2)gl.uniform2fv(loc,v);else if(n===3)gl.uniform3fv(loc,v);else gl.uniform4fv(loc,v);}};
}
/** Explicitly decorative, identical static siblings only. Original meshes are hidden, not deleted. */
export function batchStaticThree(THREE,objects){
 if(objects.length<2||new Set(objects).size!==objects.length)throw Error('Distinct siblings required');
 const first=objects[0],parent=first.parent,geo=first.geometry,mat=first.material;
 if(!parent||Array.isArray(mat)||objects.some(o=>!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||o.morphTargetInfluences||o.children.length||o.parent!==parent||o.geometry!==geo||o.material!==mat||o.customDepthMaterial||o.customDistanceMaterial||o.userData?.decorativeBatchSafe!==true||o.userData?.livingMassesActive||!o.visible||o.castShadow!==first.castShadow||o.receiveShadow!==first.receiveShadow||o.layers.mask!==first.layers.mask||o.renderOrder!==first.renderOrder||o.scale.x*o.scale.y*o.scale.z<=0))throw Error('Incompatible or unapproved objects');
 const batch=new THREE.InstancedMesh(geo,mat,objects.length);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.layers.mask=first.layers.mask;batch.renderOrder=first.renderOrder;
 objects.forEach((o,i)=>{if(o.matrixAutoUpdate)o.updateMatrix();batch.setMatrixAt(i,o.matrix);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.userData.decorativeStableOrder=true;parent.add(batch);objects.forEach(o=>{o.visible=false;});
 let live=true;return {mesh:batch,dispose(){if(!live)return;live=false;parent.remove(batch);batch.dispose();objects.forEach(o=>{o.visible=true;});}};
}
