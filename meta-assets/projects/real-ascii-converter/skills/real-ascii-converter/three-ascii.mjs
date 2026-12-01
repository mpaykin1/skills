// Real ASCII Converter — original geometry/material lighting, reversible surface glyphs.
// Pass the game's existing THREE namespace. No new renderer, loop or physics.
const DICT={stone:' .:#/%',wood:' -=|/',water:' .:-~',foliage:" .,v^'",metal:' .:+#',fabric:' .:/',skin:' .:o',glass:' .:+',default:' .:;+=#'};
export function createAsciiConverter(THREE,{density=12,ink=1.15,paper=.16,resolve=(m,o)=>o.userData?.asciiMaterial||m.userData?.asciiMaterial||'default',onUnsupported=()=>{}}={}){
 if(!Number.isFinite(density)||density<=0||density>1000)throw Error('Invalid density');
 const originals=new Map(), cache=new Map(), atlas=new Map();let enabled=true;
 function glyphAtlas(kind){if(atlas.has(kind))return atlas.get(kind);const chars=DICT[kind]||DICT.default, c=document.createElement('canvas');c.width=chars.length*64;c.height=64;const g=c.getContext('2d');g.fillStyle='black';g.fillRect(0,0,c.width,64);g.font='bold 52px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';Array.from(chars).forEach((ch,i)=>g.fillText(ch,i*64+32,32));const texture=new THREE.CanvasTexture(c);texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;const out={texture,count:chars.length};atlas.set(kind,out);return out;}
 function supported(m,o){return m&&(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.isMeshPhongMaterial||m.isMeshLambertMaterial||m.isMeshBasicMaterial||m.isMeshToonMaterial)&&!m.transparent&&!m.wireframe&&!o.userData?.asciiSkip&&m.userData?.asciiSkip!==true&&o.geometry?.attributes?.normal;}
 function material(m,o){if(!supported(m,o)){onUnsupported(m,o);return m;}const kind=resolve(m,o)||'default';let group=cache.get(m);if(!group)cache.set(m,group=new Map());if(group.has(kind))return group.get(kind);const a=glyphAtlas(kind),copy=m.clone(),prior=m.onBeforeCompile,priorKey=m.customProgramCacheKey.call(m);copy.onBeforeCompile=function(shader,renderer){prior.call(this,shader,renderer);if(!shader.vertexShader.includes('#include <begin_vertex>')||!shader.fragmentShader.includes('#include <map_fragment>')){onUnsupported(m,o,'incompatible shader chunks');return;}
 shader.uniforms.raAtlas={value:a.texture};shader.uniforms.raCount={value:a.count};shader.uniforms.raDensity={value:density};shader.uniforms.raInk={value:ink};shader.uniforms.raPaper={value:paper};
 shader.vertexShader='varying vec3 raPosition; varying vec3 raNormal;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nraPosition = position; raNormal = normal;');
 shader.fragmentShader=`varying vec3 raPosition; varying vec3 raNormal;
 uniform sampler2D raAtlas; uniform float raCount,raDensity,raInk,raPaper;
 float raGlyph(vec2 p){vec2 tile=floor(p);vec2 f=fract(p);float h=fract(sin(dot(tile,vec2(127.1,311.7)))*43758.5453);float idx=floor(h*raCount);vec2 uv=vec2((idx+clamp(f.x,.012,.988))/raCount,clamp(f.y,.012,.988));return texture2D(raAtlas,uv).r;}
 `+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 rn=abs(normalize(raNormal)); vec3 rw=pow(rn,vec3(12.0)); rw/=max(dot(rw,vec3(1.0)),0.0001);
 vec3 rp=raPosition*raDensity; float rg=raGlyph(rp.yz)*rw.x+raGlyph(rp.xz)*rw.y+raGlyph(rp.xy)*rw.z;
 diffuseColor.rgb*=mix(raPaper,raInk,rg);`);
 };copy.customProgramCacheKey=()=>`${priorKey}|real-ascii-v1|${kind}`;copy.needsUpdate=true;group.set(kind,copy);return copy;}
 function scan(root){root.traverse(o=>{if(!o.isMesh||originals.has(o)||!o.material)return;const original=o.material;const converted=Array.isArray(original)?original.map(m=>material(m,o)):material(original,o);originals.set(o,{original,converted});if(enabled)o.material=converted;});return api;}
 function setEnabled(value){enabled=!!value;for(const [o,r] of originals){if(o.material===r.original||o.material===r.converted)o.material=enabled?r.converted:r.original;}return api;}
 function dispose(){setEnabled(false);for(const group of cache.values())for(const m of group.values())m.dispose();for(const a of atlas.values())a.texture.dispose();cache.clear();atlas.clear();originals.clear();}
 const api={scan,setEnabled,dispose,get enabled(){return enabled;}};return api;
}
