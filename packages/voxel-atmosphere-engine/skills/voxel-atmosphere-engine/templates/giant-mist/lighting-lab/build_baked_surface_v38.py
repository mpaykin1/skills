from pathlib import Path
import numpy as np, json, base64, subprocess, zipfile
root=Path(__file__).parent
# CPU adaptation of the two-pass IQ Voronoi node in Material Maker 1.8 (MIT).
# Inigo Quilez, 2013; Rodolphe Suescun and contributors, 2018-present.
# Different deterministic cell hash; not a native Material Maker export.
def field(n, cells, stretch, seed):
 rng=np.random.default_rng(seed); jitter=rng.random((cells,cells,2)).astype(np.float32)*.87
 u,v=np.meshgrid((np.arange(n,dtype=np.float32)+.5)*cells/n,(np.arange(n,dtype=np.float32)+.5)*cells/n)
 nx,ny=np.floor(u).astype(int),np.floor(v).astype(int); fx,fy=u-nx,v-ny
 best=np.full_like(u,8.); gx=np.zeros_like(nx);gy=np.zeros_like(ny);rx=np.zeros_like(u);ry=np.zeros_like(v)
 def offset(i,j):
  o=jitter[(ny+j)%cells,(nx+i)%cells]
  return i+o[:,:,0]-fx,j+o[:,:,1]-fy
 for j in range(-1,2):
  for i in range(-1,2):
   x,y=offset(i,j);d=(x*stretch)**2+y*y;take=d<best
   best=np.where(take,d,best);gx=np.where(take,i,gx);gy=np.where(take,j,gy);rx=np.where(take,x,rx);ry=np.where(take,y,ry)
 edge=np.full_like(u,8.)
 for j in range(-2,3):
  for i in range(-2,3):
   x,y=offset(gx+i,gy+j);dx=(x-rx)*stretch;dy=y-ry;d=dx*dx+dy*dy
   b=(.5*(rx+x)*stretch*dx+.5*(ry+y)*dy)/np.sqrt(np.maximum(d,1e-8))
   edge=np.minimum(edge,np.where(d>1e-5,b,8.))
 return np.sqrt(best),np.maximum(edge,0)
def make(claw):
 n=256;dist,edge=field(n,24 if claw else 13,.34 if claw else .84,214 if claw else 187)
 fine,_=field(n,48,.85,509)
 groove=np.exp(-edge*(18 if claw else 14))
 height=np.clip(.61-.27*groove-.18*dist+.10*fine,0,1)
 albedo=np.clip(.86+.16*height-.16*groove+.045*fine,0,1)
 rough=np.clip((.29 if claw else .62)+.19*groove+.11*fine,0,1)
 rgba=np.stack([albedo,height,rough,np.ones_like(height)],axis=2)
 return base64.b64encode(np.round(rgba*255).astype(np.uint8).tobytes()).decode()
(root/'mm_surface_maps.json').write_text(json.dumps({'size':256,'skin':make(False),'claw':make(True)},separators=(',',':')),encoding='utf-8')
s=(root/'scene_v37.js').read_text(encoding='utf-8')
start=s.index('const surfaceCode=')
end=s.index('const canvas=',start)
src=r'''import mmMaps from './mm_surface_maps.json';
const materialMaps={};
function getSurfaceMap(kind){
 if(materialMaps[kind])return materialMaps[kind];
 const raw=atob(mmMaps[kind]),data=new Uint8Array(raw.length);
 for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
 const tex=new T.DataTexture(data,mmMaps.size,mmMaps.size,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;return materialMaps[kind]=tex;
}
function enhanceSurface(mat,kind){
 if(!surfaceOn||!mat?.isMeshStandardMaterial||mat.userData.gmSurface)return;
 mat.userData.gmSurface=true;
 const claw=kind==='claw',old=mat.onBeforeCompile,bump=claw?'.032':'.080';
 mat.onBeforeCompile=sh=>{
   old.call(mat,sh);
   sh.uniforms.gmSurfaceMap={value:getSurfaceMap(kind)};
   sh.vertexShader='varying vec3 vRestSurface; varying vec3 vRestNormal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRestSurface=position;vRestNormal=normal;');
   sh.fragmentShader='varying vec3 vRestSurface; varying vec3 vRestNormal; uniform sampler2D gmSurfaceMap;\n'+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',BACKTICK#include <color_fragment>
   vec3 gp=vRestSurface*BACKTICK+(claw?'vec3(.78,.27,.78)':'vec3(.37)')+BACKTICK;
   vec3 gw=pow(abs(normalize(vRestNormal)),vec3(4.));gw/=max(.0001,gw.x+gw.y+gw.z);
   vec3 gm=texture2D(gmSurfaceMap,gp.yz).rgb*gw.x+texture2D(gmSurfaceMap,gp.xz).rgb*gw.y+texture2D(gmSurfaceMap,gp.xy).rgb*gw.z;
   diffuseColor.rgb*=mix(.75,1.14,gm.r);
   BACKTICK);
   sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',BACKTICK#include <roughnessmap_fragment>
   roughnessFactor=clamp(mix(roughnessFactor,gm.b,.72),.19,1.);
   BACKTICK);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',BACKTICK#include <normal_fragment_maps>
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 rx=cross(sy,normal),ry=cross(normal,sx);float det=dot(sx,rx);
   if(abs(det)>1e-7) normal=normalize(normal-sign(det)*BACKTICK+bump+BACKTICK*(rx*dFdx(gm.g)+ry*dFdy(gm.g))/max(abs(det),1e-5));
   BACKTICK);
 };
 mat.customProgramCacheKey=()=> 'giant-baked-surface-v38-'+kind;
 mat.needsUpdate=true;
}
'''.replace('BACKTICK',chr(96))
s=s[:start]+src+s[end:]
(root/'scene_v38.js').write_text(s,encoding='utf-8')
subprocess.run(['node',str(root/'node_modules/esbuild/bin/esbuild'),'scene_v38.js','--bundle','--minify','--outfile=bundle_v38.js'],cwd=root,check=True)
pack=(root/'pack_html_v37.py').read_text(encoding='utf-8').replace('v37','v38')
pack=pack.replace("licenses+='\\n'+(root/'node_modules/three/LICENSE')","licenses+='\\n'+(root/'mm_license.txt').read_text(encoding='utf-8')+'\\nInigo Quilez, 2013, MIT (Voronoi node CPU adaptation)';licenses+='\\n'+(root/'node_modules/three/LICENSE')")
(root/'pack_html_v38.py').write_text(pack,encoding='utf-8')
subprocess.run(['python',str(root/'pack_html_v38.py')],cwd=root,check=True)
with zipfile.ZipFile(root/'GiantMist_v38.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:z.write(root/'GiantMist_v38.html','GiantMist_v38.html')
print('OUTPUT', (root/'GiantMist_v38.html').stat().st_size,(root/'GiantMist_v38.zip').stat().st_size)
