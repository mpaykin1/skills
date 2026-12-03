// Real ASCII Converter 0.7 — reversible spatial glyph material adapter.
import { materials } from './surface.mjs';
export { inventory } from './surface.mjs';
const DICT = { ...materials, stone:{...materials.stone,glyphs:' .:+#@'}, skin:{...materials.skin,glyphs:' .:o#@'}, foliage:{...materials.foliage,glyphs:" .,v^'"}, weather:{glyphs:' .:*|',density:12}, sky:{glyphs:' .*',density:12}, default:{glyphs:' .:+=#@',density:12} };
const monoGLSL = `uniform float raMono;
float raLum(vec3 c){return dot(c,vec3(0.2126,0.7152,0.0722));}
vec3 raGray(vec3 c){return mix(c,vec3(raLum(c)),raMono);}`;
const vary='varying vec3 raPosition; varying vec3 raNormal;\n';
export function createAsciiConverter(THREE,{mode='replace',density=12,ink=1.15,paper=.16,monochrome=false,semanticDensity=false,lightDrivenGlyphs=false,resolve=(m,o)=>o.userData?.asciiMaterial||m.userData?.asciiMaterial||'default',resolveShader=()=>null,onUnsupported=()=>{}}={}){
 if(!['replace','modulate'].includes(mode)||!Number.isFinite(density)||density<=0||density>1000)throw Error('Invalid ASCII options');
 const replace=mode==='replace', originals=new Map(),cache=new Map(),atlas=new Map(); let enabled=true;
 const time={value:0},spacing={value:density},mono={value:monochrome?1:0};
 function glyphAtlas(kind){if(atlas.has(kind))return atlas.get(kind);const chars=(replace?DICT[kind].glyphs:({default:' .:;+=#',stone:materials.stone.glyphs,skin:materials.skin.glyphs}[kind]??DICT[kind].glyphs)),c=document.createElement('canvas');c.width=8*64;c.height=64;const g=c.getContext('2d');g.fillStyle='black';g.fillRect(0,0,c.width,64);g.font=replace?'bold 60px monospace':'bold 52px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';Array.from(chars).forEach((ch,i)=>g.fillText(ch,i*64+32,32));const texture=new THREE.CanvasTexture(c);texture.minFilter=replace?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=!replace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;const out={texture,count:chars.length};atlas.set(kind,out);return out;}
 const surfaceGLSL=()=>vary+`
 uniform sampler2D raAtlas;
 uniform float raCount,raDensity,raInk,raPaper,raTime,raProfileDensity,raCharacter;
 uniform vec2 raFlow;
 float raHash(vec2 p){return fract(sin(dot(mod(p,251.0),vec2(12.9898,78.233)))*43758.5453);}
 vec2 raPlane(vec3 p){vec3 n=abs(raNormal);return n.x>=n.y&&n.x>=n.z?p.yz:n.y>=n.z?p.xz:p.xy;}
 vec2 raGrid(){return raPlane(raPosition)*(raDensity*raProfileDensity);}
 float raFoot(vec2 p){return max(length(dFdx(p)),length(dFdy(p)));}
 float raLod(vec2 p){return clamp(log2(max(1.0,raFoot(p)*5.0)),0.0,2.0);}
 float raCell(vec2 p,float light){
   vec2 tile=floor(p),f=clamp(fract(p),vec2(.015),vec2(.985));
   float rnd=raHash(tile),idx;
   if(light<0.0){idx=1.0+floor(rnd*max(1.0,raCount-1.0));}
   else {idx=floor(clamp(light+(rnd-.5)*.16,0.0,.999)*raCount);}
   return smoothstep(.06,.68,texture2D(raAtlas,vec2((idx+f.x)/8.0,f.y)).r);
 }
 float raMask(vec2 p,float light){
   p+=raFlow*raTime;
   ${replace?`float lod=raLod(p)*(1.0-raCharacter),k=floor(lod),s=exp2(k);float a=raCell(p/s,light);float b=raCell(p/min(4.0,s*2.0),light);return mix(a,b,smoothstep(0.25,0.85,fract(lod)));`:`float vis=1.0-smoothstep(.12,.5,raFoot(p));vec2 tile=mod(floor(p),251.0);float key=mod(dot(tile,vec2(13.,29.)),raCount-1.0);float idx=key+1.0;if(light>=0.0)idx=floor(clamp(light+(key/max(1.,raCount-1.)-.5)*.36,0.,.999)*raCount);vec2 f=clamp(fract(p),vec2(.02),vec2(.98));float cov=texture2DGradEXT(raAtlas,vec2((idx+f.x)/8.,f.y),dFdx(p)/vec2(8.,1.),dFdy(p)/vec2(8.,1.)).r;return mix((1.0-raPaper)/max(raInk-raPaper,.001),cov,vis);`}
 }
 float raGlyph(float light){${replace?`return raMask(raGrid(),light);`:`vec3 n=abs(raNormal);vec3 w=pow(n/max(max(n.x,n.y),max(n.z,.0001)),vec3(12.0));w/=max(dot(w,vec3(1.0)),.0001);vec3 p=raPosition*(raDensity*raProfileDensity);return raMask(p.yz,light)*w.x+raMask(p.xz,light)*w.y+raMask(p.xy,light)*w.z;`}}
 float raLevel(vec3 c){float y=max(0.0,raLum(c));return ${replace?`clamp(max(.22+.78*pow(y/(y+.02),.55),raCharacter*.58),0.0,.999)`:`clamp(pow(y,.45)*.9,0.0,.999)`};}
 // Draw both cell tones from the same lit surface palette.
 vec3 raPaint(vec3 c,float light){float g=raGlyph(light);${replace?`vec3 rgb=max(c,vec3(0.0));vec3 bg=rgb*mix(.74,.62,raCharacter);vec3 fg=rgb*1.28+vec3(.012);return mix(bg,fg,g);`:`return c*mix(raPaper,raInk,g);`}}
 // Estimate UV change over a rest-space glyph cell, not over an arbitrary screen tile.
 // Four fixed samples approximate the cell's mean color; exact alpha is retained for cutouts.
 vec2 raUvOffset(vec2 uv,vec2 delta,vec2 p){vec2 x=dFdx(p),y=dFdy(p);float det=x.x*y.y-x.y*y.x;if(abs(det)<1e-8)return vec2(0.0);vec2 t=vec2(delta.x*y.y-delta.y*y.x,x.x*delta.y-x.y*delta.x)/det;return dFdx(uv)*t.x+dFdy(uv)*t.y;}
 vec4 raAverageAt(sampler2D tex,vec2 uv,vec2 p){
   float s=exp2(floor(raLod(p)+.5));vec2 d=(.5-fract(p/s))*s;
   vec2 center=uv+raUvOffset(uv,d,p),a=raUvOffset(uv,vec2(s*.23,0.),p),b=raUvOffset(uv,vec2(0.,s*.23),p);
   vec3 c=(texture2D(tex,center+a+b).rgb+texture2D(tex,center-a+b).rgb+texture2D(tex,center+a-b).rgb+texture2D(tex,center-a-b).rgb)*.25;
   return vec4(c,texture2D(tex,uv).a);
 }
 vec4 raAverage(sampler2D tex,vec2 uv){return raAverageAt(tex,uv,raGrid());}
 // Sample the current atlas frame alone. Keep exact alpha for the original silhouette.
 vec4 raAverageSkin(sampler2D tex,vec2 uv,mat3 transform){
   vec2 p=raGrid();
   vec2 center=uv+raUvOffset(uv,.5-fract(p),p);
   vec2 a=raUvOffset(uv,vec2(.23,0.),p),b=raUvOffset(uv,vec2(0.,.23),p);
   vec2 start=transform[2].xy,span=transform[0].xy+transform[1].xy;
   vec2 low=min(start,start+span)+.0001,high=max(start,start+span)-.0001;
   vec4 q0=texture2D(tex,clamp(center+a+b,low,high)),q1=texture2D(tex,clamp(center-a+b,low,high));
   vec4 q2=texture2D(tex,clamp(center+a-b,low,high)),q3=texture2D(tex,clamp(center-a-b,low,high));
   vec4 original=texture2D(tex,uv);float total=q0.a+q1.a+q2.a+q3.a;
   vec3 mean=(q0.rgb*q0.a+q1.rgb*q1.a+q2.rgb*q2.a+q3.rgb*q3.a)/max(total,.0001);
   return vec4(total>.0001?mean:original.rgb,original.a);
 }
 vec3 raSky(vec3 c){vec3 d=normalize(raPosition);vec2 p=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.0,1.0)))*24.0;float r=raHash(floor(p));float idx=r>.985?2.0:1.0;vec2 f=fract(p);float g=texture2D(raAtlas,vec2((idx+f.x)/8.0,f.y)).r*step(.92,r);return mix(c,c*1.28+vec3(.012),g);}
 `;
 const pointGLSL=`uniform sampler2D raAtlas;uniform float raCount;
 float raPoint(float idx){vec2 uv=vec2((idx+gl_PointCoord.x)/8.0,1.0-gl_PointCoord.y);float a=texture2D(raAtlas,uv).r;float px=1.0/max(fwidth(gl_PointCoord.x),.001);return mix(.23,a,smoothstep(1.5,6.0,px));}`;
 function supported(m,o){return (m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.isMeshPhongMaterial||m.isMeshLambertMaterial||m.isMeshBasicMaterial||m.isMeshToonMaterial||m.isSpriteMaterial)&&!m.wireframe&&(o.isSprite||o.geometry?.attributes?.normal);}
 function makeMaterial(m,o){
   if(!m||o.userData?.asciiSkip||m.userData?.asciiSkip)return m;
   const rule=m.isShaderMaterial?resolveShader(m,o):null;if(!rule&&!supported(m,o)){onUnsupported(m,o,'unsupported material');return m;}
   const selected=resolve(m,o),kind=Object.hasOwn(DICT,selected)?selected:'default',profile=DICT[kind];
   let group=cache.get(m);if(!group)cache.set(m,group=new Map());const key=JSON.stringify([kind,rule,!!o.isSprite]);if(group.has(key))return group.get(key);
   const a=glyphAtlas(kind),uniforms={raAtlas:{value:a.texture},raCount:{value:a.count},raDensity:spacing,raMono:mono,raTime:time,raCharacter:{value:kind==='skin'?1:0},raProfileDensity:{value:(semanticDensity?profile.density/12:1)*(rule?.densityScale??(replace&&kind==='skin' ? .9 : 1))},raFlow:{value:new THREE.Vector2(...(profile.flow??[0,0]))},raInk:{value:ink},raPaper:{value:paper}};
   const copy=rule?new THREE.ShaderMaterial().copy(m):m.clone();
   if(rule){
     const {vertexAnchor,fragmentAnchor,position='position',normal='normal',color='gl_FragColor.rgb',glyphOpacity=false,point=false,glyphIndex='min(4.0,raCount-1.0)',sky=false,average=[]}=rule;
     if((!point&&(!vertexAnchor||!m.vertexShader.includes(vertexAnchor)))||!fragmentAnchor||!m.fragmentShader.includes(fragmentAnchor)){copy.dispose();onUnsupported(m,o,'missing custom shader anchor');return m;}
     copy.uniforms={...m.uniforms,...uniforms};
     if(!point)copy.vertexShader=vary+m.vertexShader.replace(vertexAnchor,`${vertexAnchor}\nraPosition=${position}; raNormal=${normal};\n`);
     let f=m.fragmentShader;
     if(replace&&!point)for(const sampler of average){f=f.replace(new RegExp('texture2D\\(\\s*'+sampler+'\\s*,','g'),'raAverage('+sampler+',');}
     const level=replace||lightDrivenGlyphs?`raLevel(${color})`:'-1.0';
     let apply;
     if(point){apply=glyphOpacity||replace?`gl_FragColor.a*=raPoint(${glyphIndex});`:`${color}*=mix(.7,1.2,raPoint(${glyphIndex}));`;}
     else if(sky&&replace)apply=`${color}=raSky(${color});`;
     else if(glyphOpacity)apply=`gl_FragColor.a*=${replace?`raGlyph(${level})`:`mix(raPaper,raInk,raGlyph(${level}))`};`;
     else apply=`${color}=raPaint(${color},${level});`;
     f=f.replace(fragmentAnchor,`${fragmentAnchor}\n${apply}\n${color}=raGray(${color});\n`);
     copy.fragmentShader=monoGLSL+(point?pointGLSL:surfaceGLSL())+f;
   }
   const prior=m.customProgramCacheKey.call(m);
   copy.onBeforeCompile=function(shader,renderer){
     m.onBeforeCompile(shader,renderer);if(rule)return;
     const anchor=o.isSprite?'#include <uv_vertex>':'#include <begin_vertex>';
     if(!shader.vertexShader.includes(anchor)||!shader.fragmentShader.includes('#include <map_fragment>')||!shader.fragmentShader.includes('#include <opaque_fragment>')){onUnsupported(m,o,'incompatible shader chunks');return;}
     Object.assign(shader.uniforms,uniforms);
     shader.vertexShader=vary+shader.vertexShader.replace(anchor,anchor+`\nraPosition=position; raNormal=${o.isSprite?'vec3(0.0,0.0,1.0)':'normal'};`);
     let f=shader.fragmentShader;
     // Keep the exact current animated character frame: transparent neighbouring atlas cells must not contaminate glyph color.
     if(replace){
       for(const [chunk,sampler,uv,define] of [['map_fragment','map','vMapUv','USE_MAP'],['emissivemap_fragment','emissiveMap','vEmissiveMapUv','USE_EMISSIVEMAP']]){
         if(!f.includes('#include <'+chunk+'>'))continue;
         const original=THREE.ShaderChunk[chunk],transform=sampler+'Transform';
         const sample=kind==='skin'?`raAverageSkin(${sampler},${uv},${transform})`:`raAverage(${sampler},${uv})`;
         const source=original.replace(new RegExp('texture2D\\(\\s*'+sampler+'\\s*,\\s*'+uv+'\\s*\\)','g'),sample);
         f=f.replace('#include <'+chunk+'>',source);
         if(kind==='skin')f=`#ifdef ${define}\nuniform mat3 ${transform};\n#endif\n`+f;
       }
     }
     if(replace||lightDrivenGlyphs)f=f.replace('#include <opaque_fragment>','outgoingLight=raPaint(outgoingLight,raLevel(outgoingLight));\n#include <opaque_fragment>');else f=f.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=raPaint(diffuseColor.rgb,-1.0);');
     f=f.replace('#include <fog_fragment>', '#include <fog_fragment>'+'\n'+'gl_FragColor.rgb=raGray(gl_FragColor.rgb);');
     shader.fragmentShader=monoGLSL+surfaceGLSL()+f;
   };
   copy.customProgramCacheKey=()=>`${prior}|real-ascii-075|${mode}|${lightDrivenGlyphs}|${key}`;group.set(key,copy);return copy;
 }
 function sync(original,converted){if(original===converted||original.isShaderMaterial)return;if(Array.isArray(original)){original.forEach((m,i)=>sync(m,converted[i]));return;}for(const k of ['map','emissiveMap','alphaMap','normalMap','roughnessMap','metalnessMap','envMap'])if(k in original&&original[k]!==converted[k]){converted[k]=original[k];converted.needsUpdate=true;}for(const k of ['color','emissive'])if(original[k]?.isColor)converted[k].copy(original[k]);for(const k of ['emissiveIntensity','opacity','roughness','metalness','alphaTest'])if(k in original)converted[k]=original[k];}
 function scan(root){const seen=new Set();root.traverse(o=>{if((!o.isMesh&&!o.isPoints&&!o.isSprite)||!o.material)return;seen.add(o);const p=originals.get(o);if(p&&(o.material===p.original||o.material===p.converted)){sync(p.original,p.converted);return;}const original=o.material,converted=Array.isArray(original)?original.map(m=>makeMaterial(m,o)):makeMaterial(original,o);originals.set(o,{original,converted});if(enabled)o.material=converted;});for(const [o,r] of originals)if(!seen.has(o)){if(o.material===r.converted)o.material=r.original;originals.delete(o);}return api;}
 function setEnabled(value){enabled=!!value;for(const [o,r] of originals){if(o.material===r.original||o.material===r.converted){sync(r.original,r.converted);o.material=enabled?r.converted:r.original;}}return api;}
 function dispose(){setEnabled(false);for(const group of cache.values())for(const m of group.values())m.dispose();for(const a of atlas.values())a.texture.dispose();cache.clear();atlas.clear();originals.clear();}
 const api={scan,setEnabled,dispose,update(seconds){if(Number.isFinite(seconds))time.value=seconds;},setDensity(value){if(Number.isFinite(value)&&value>0&&value<=1000)spacing.value=value;},setMonochrome(value){mono.value=value?1:0;},get enabled(){return enabled;},mode};return api;
}
