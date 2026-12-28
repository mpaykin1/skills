"""Use the actual native scout finding: inclined cleavage faces, opposed mineral seams, wet edge breakup and readable channel rim. No exposure, fog, sky, room, clock or water changes."""
from pathlib import Path as P
p=P(__file__).resolve().parent;t=p.parent/'a02-astra-ground-shell-repair';target=t/'axis-ground-runtime.mjs'
s=target.read_text()
if 'subcropping cleavage' in s:raise SystemExit('already applied')
old='geo.ix=tri;geo.height=Math.max(...ps.filter((_,i)=>i%3===1));return geo;'
new="""geo.ix=tri;
 // Two intersecting subcropping cleavage planes in a fallen masonry fragment. Transform the real top and battered shoulders; the original footprint and sole remain exactly in place.
 // The bounded map never expands any stone or invents a new obstruction; only surface erosion. Small wave-worn pebbles remain flatter and are not forced into block silhouettes.
 const phi=(seed*.61803398875)%6.28318,ax=cos(phi),az=sin(phi),weight=geo.kind==='fallstone'?1.:geo.kind==='flag'?.76:geo.kind==='wedge'?.70:.52;
 for(let j=0;j<ps.length;j+=3){let x=ps[j],y=ps[j+1],z=ps[j+2];if(y<1e-9)continue;const u=(x*ax+z*az)/scale,v=(-x*az+z*ax)/scale,cleave=clamp(.35+u*1.10+.16*Math.abs(v+.10),0,1),scar=clamp((u-v*.46+.17)*2.4,0,1);ps[j+1]=y*(1.-weight*(.38*cleave+.12*scar));}
 geo.height=Math.max(...ps.filter((_,i)=>i%3===1));return geo;"""
assert s.count(old)==1;s=s.replace(old,new)
old="m.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 shorePos;"
new="m.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 shorePos;"
# Lithic weathering only on actual added stone, not existing scenery.
oldshade="diffuseColor.rgb=diffuseColor.rgb*(1.12+face*.18+fleck*.052)+vec3(.048,.049,.041)*vein+.009*vec3(.86,.9,.87)*(1.+face);"
newshade="""float patch=.5+.5*sin(ss.x*8.95+ss.y*6.13+ss.z*5.57+1.1*sin(ss.x*3.1-ss.z*4.7)),seam2=smoothstep(.91-aa,.994+aa,sin((ss.x*.66+ss.y*.31-ss.z*.59+warp*.54)*119.));
 float edgeLight=clamp(.32+.78*face,0.,1.);vec3 warmSalt=vec3(.103,.087,.058),quartz=vec3(.16,.177,.17);
 diffuseColor.rgb=diffuseColor.rgb*(.95+face*.30+fleck*.07+.23*patch)+mix(warmSalt,quartz,patch)*vein*(.48+.58*edgeLight)+.047*seam2*edgeLight*vec3(.70,.77,.74);
 """
assert oldshade in s;s=s.replace(oldshade,newshade)
oldclose=");};m.customProgramCacheKey=()=> 'a02-local-stratified-shore-v2';}}"
newclose=""").replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 cf=cross(dFdx(vViewPosition),dFdy(vViewPosition));float cf2=dot(cf,cf);if(cf2>1.e-14){cf*=inversesqrt(cf2);if(dot(cf,normal)<0.)cf=-cf;normal=normalize(mix(normal,cf,.48));}`);};m.customProgramCacheKey=()=> 'a02-fractured-shore-v3';}
 if(k==='iron'){m.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 scrapStock;\\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nscrapStock=position;');sh.fragmentShader='varying vec3 scrapStock;\\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 scr=scrapStock;float p=.5+.5*sin(17.*scr.z+12.*scr.x+.73*sin(43.*scr.x-21.*scr.z)),dry=smoothstep(.17,.28,scr.y);
 float rim=smoothstep(.44,.64,vColor.g)*(.32+.68*p)*(.34+.66*dry);
 diffuseColor.rgb=diffuseColor.rgb*(1.05+.19*p)+vec3(.16,.12,.073)*rim+vec3(.040,.015,.006)*p*dry;`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(clamp(roughnessFactor+.10*(1.-p),.22,.85),.25,rim*.69);`);};m.customProgramCacheKey=()=> 'a02-weathered-scrap-edge-v1';}}
 """
assert oldclose in s;s=s.replace(oldclose,newclose)
# Real rail head keeps its true local material/shader, but replaces continuous mirror-like strips with intermittent worn vs pitted iron.
old="m.onBeforeCompile=original.onBeforeCompile;m.vertexColors=true;"
new="""m.onBeforeCompile=sh=>{original.onBeforeCompile(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 float oxidePatch=.5+.5*sin(vStd08Rest.z*3.87+vStd08Rest.x*1.63+1.52*sin(vStd08Rest.z*6.89)),headMetal=smoothstep(.34,.68,vColor.g);
 float pits=(1.-headMetal)*(.66+.22*oxidePatch)+headMetal*(.18+.37*oxidePatch);
 metalnessFactor*=1.-.59*pits;roughnessFactor=clamp(roughnessFactor+.18*pits-.06*headMetal*(1.-oxidePatch),.18,.91);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.24,.77,.52)+vec3(.032,.009,.003),pits*.58);`);};m.customProgramCacheKey=()=>original.customProgramCacheKey()+'-cut-iron-breakup-v1';m.vertexColors=true;"""
assert old in s;s=s.replace(old,new);target.write_text(s)
