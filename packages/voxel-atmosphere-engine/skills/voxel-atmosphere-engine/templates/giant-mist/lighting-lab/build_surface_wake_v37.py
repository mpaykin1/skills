from pathlib import Path
import subprocess, zipfile
root=Path(__file__).parent
def rep(s,a,b):
 assert a in s,a
 return s.replace(a,b,1)
v=(root/'vendor/VolumeRenderer.js').read_text(encoding='utf-8')
v=rep(v,'uniform highp sampler3D mistNoise;','uniform highp sampler3D mistNoise;\nuniform vec3 wakeCenters[5];\nuniform float wakeEnabled;')
v=rep(v,'mistNoise:','wakeCenters: { value: Array.from({length:5},()=>new THREE.Vector3(999,999,999)) },\n        wakeEnabled: { value: 0 },\n        mistNoise:')
v=rep(v,'uniforms.mistNoise = this.uniforms.mistNoise;','uniforms.mistNoise = this.uniforms.mistNoise;\n        uniforms.wakeCenters = this.uniforms.wakeCenters;\n        uniforms.wakeEnabled = this.uniforms.wakeEnabled;')
(root/'vendor/VolumeRenderer_wake.js').write_text(v,encoding='utf-8')
m=(root/'giant_mist.js').read_text(encoding='utf-8').replace('./vendor/VolumeRenderer.js','./vendor/VolumeRenderer_wake.js')
m=rep(m,'vec3 drift=','float wake=0.;\n    if(wakeEnabled>.5){\n      vec3 world=vec3(x,y,z)+volumeOrigin;\n      for(int i=0;i<5;i++){\n        vec3 q=world-wakeCenters[i];\n        float d2=dot(q,q);float w=exp(-d2*.16);\n        float angle=atan(q.z,q.x+1e-5)+t*.55;\n        wake+=w*(.18+.30*sin(angle*3.+sqrt(d2)*1.8-t*.9));\n        uv.xz+=w*.022*vec2(-q.z,q.x);\n      }\n    }\n    vec3 drift=')
m=rep(m,'*h*edge,0.,.98)','*h*edge+wake*edge,0.,.98)')
(root/'giant_mist_wake.js').write_text(m,encoding='utf-8')
s=(root/'scene_v36.js').read_text(encoding='utf-8').replace('./giant_mist.js','./giant_mist_wake.js')
s=rep(s,'const params=new URLSearchParams(location.search);',r'''const params=new URLSearchParams(location.search);
const surfaceOn=params.get('surface')!=='0', wakeOn=params.get('wake')!=='0';
let wakeBones=[];
const surfaceCode=BACKTICK
varying vec3 vRestSurface;
float gmHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float gmNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(gmHash(i),gmHash(i+vec3(1,0,0)),f.x),mix(gmHash(i+vec3(0,1,0)),gmHash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(gmHash(i+vec3(0,0,1)),gmHash(i+vec3(1,0,1)),f.x),mix(gmHash(i+vec3(0,1,1)),gmHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
BACKTICK;
function enhanceSurface(mat,kind){
 if(!surfaceOn||!mat?.isMeshStandardMaterial||mat.userData.gmSurface)return;
 mat.userData.gmSurface=true;
 const claw=kind==='claw',scale=claw?'vec3(7.,2.,7.)':'vec3(3.2,3.2,3.2)',bump=claw?'.035':'.085',old=mat.onBeforeCompile;
 mat.onBeforeCompile=sh=>{
   old.call(mat,sh);
   sh.vertexShader='varying vec3 vRestSurface;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRestSurface=position;');
   sh.fragmentShader=surfaceCode+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',BACKTICK#include <color_fragment>
   vec3 sp=vRestSurface*BACKTICK+scale+BACKTICK;
   float gn=gmNoise(sp),gn2=gmNoise(sp*4.1);
   float fissure=1.-smoothstep(.025,.11,abs(gn-.48));
   float relief=gn*.65+gn2*.35-fissure*.20;
   diffuseColor.rgb*=mix(.76,1.20,gn)*mix(1.,.74,fissure*.7);
   BACKTICK);
   sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',BACKTICK#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor*mix(.63,1.10,gn2),.19,1.);
   BACKTICK);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',BACKTICK#include <normal_fragment_maps>
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 rx=cross(sy,normal),ry=cross(normal,sx);
   float det=dot(sx,rx);
   if(abs(det)>1e-7) normal=normalize(normal-sign(det)*BACKTICK+bump+BACKTICK*(rx*dFdx(relief)+ry*dFdy(relief))/max(abs(det),1e-5));
   BACKTICK);
 };
 mat.customProgramCacheKey=()=> 'giant-surface-v37-'+kind;
 mat.needsUpdate=true;
}
'''.replace('BACKTICK',chr(96)))
s=rep(s,'scene.add(hand);aerial?.attachScene(hand);','''scene.add(hand);hand.traverse(o=>{if(o.isMesh){enhanceSurface(o.material,o.name.includes('CLAW')?'claw':'skin');}if(o.isBone&&/^(thumb|index|middle|ring|little)2$/.test(o.name))wakeBones.push(o);});aerial?.attachScene(hand);''')
s=rep(s,'const narrow=camera.aspect<.8;','''if(mist&&wakeOn&&hand&&wakeBones.length){hand.updateMatrixWorld(true);const u=mist.mesh.uniforms;u.wakeEnabled.value=level>=24?1:0;wakeBones.slice(0,5).forEach((bone,i)=>bone.getWorldPosition(u.wakeCenters.value[i]));}
 const narrow=camera.aspect<.8;''')
(root/'scene_v37.js').write_text(s,encoding='utf-8')
subprocess.run(['node',str(root/'node_modules/esbuild/bin/esbuild'),'scene_v37.js','--bundle','--minify','--outfile=bundle_v37.js'],cwd=root,check=True)
pack=(root/'pack_html_v35.py').read_text(encoding='utf-8').replace('v35','v37')
(root/'pack_html_v37.py').write_text(pack,encoding='utf-8')
subprocess.run(['python',str(root/'pack_html_v37.py')],cwd=root,check=True)
with zipfile.ZipFile(root/'GiantMist_v37.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:z.write(root/'GiantMist_v37.html','GiantMist_v37.html')
print('OUTPUT', (root/'GiantMist_v37.html').stat().st_size,(root/'GiantMist_v37.zip').stat().st_size)
