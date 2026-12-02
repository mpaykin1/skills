// Real ASCII Converter — original geometry/material lighting, reversible surface glyphs.
// Pass the game's existing THREE namespace. No new renderer, loop or physics.
import { materials } from './surface.mjs';
export { inventory } from './surface.mjs';
const DICT = { ...materials, foliage: { ...materials.foliage, glyphs: " .,v^'" },
  weather: { glyphs: ' .:*|', density: 12 },
  default: { glyphs: ' .:;+=#', density: 12 } };
const monochromeGLSL = `uniform float raMono;
 vec3 raGray(vec3 color) {
   return mix(color, vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), raMono);
 }`;

export function createAsciiConverter(THREE,{density=12,ink=1.15,paper=.16,monochrome=false,semanticDensity=false,lightDrivenGlyphs=false,resolve=(m,o)=>o.userData?.asciiMaterial||m.userData?.asciiMaterial||'default',resolveShader=()=>null,onUnsupported=()=>{}}={}){
 if(!Number.isFinite(density)||density<=0||density>1000)throw Error('Invalid density');
 const originals=new Map(), cache=new Map(), atlas=new Map();let enabled=true;
 const time = { value: 0 }, spacing = { value: density }, mono = { value: monochrome ? 1 : 0 };
 function glyphAtlas(kind){if(atlas.has(kind))return atlas.get(kind);const chars=DICT[kind].glyphs, c=document.createElement('canvas');c.width=8*64;c.height=64;const g=c.getContext('2d');g.fillStyle='black';g.fillRect(0,0,c.width,64);g.font='bold 52px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';Array.from(chars).forEach((ch,i)=>g.fillText(ch,i*64+32,32));const texture=new THREE.CanvasTexture(c);texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=true;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;const out={texture,count:chars.length};atlas.set(kind,out);return out;}
 function supported(m,o){
  return (m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.isMeshPhongMaterial||
   m.isMeshLambertMaterial||m.isMeshBasicMaterial||m.isMeshToonMaterial)&&!m.wireframe&&o.geometry?.attributes?.normal;
 }
 const vertexVaryings='varying vec3 raPosition; varying vec3 raNormal;\n';
 function surfaceGLSL(){
  return vertexVaryings+`
 uniform sampler2D raAtlas;
 uniform float raCount, raDensity, raInk, raPaper, raTime, raProfileDensity;
 uniform vec2 raFlow;
 float raGlyph(vec2 p, float level) {
   p += raFlow * raTime;
   vec2 dx=dFdx(p), dy=dFdy(p);
   float footprint=max(length(dx),length(dy));
   float visible=1.0-smoothstep(0.12,0.5,footprint);
   vec2 tile=mod(floor(p),251.0);
   float key=mod(dot(tile,vec2(13.0,29.0)),raCount-1.0);
   float idx=key+1.0;
   if(level >= 0.0) {
     float variation=key/max(1.0,raCount-1.0)-0.5;
     idx=floor(clamp(level+variation*0.36,0.0,0.999)*raCount);
   }
   vec2 f=clamp(fract(p),vec2(0.02),vec2(0.98));
   vec2 uv=vec2((idx+f.x)/8.0,f.y);
   float coverage=texture2DGradEXT(raAtlas,uv,dx/vec2(8.0,1.0),dy/vec2(8.0,1.0)).r;
   return mix((1.0-raPaper)/max(raInk-raPaper,0.001),coverage,visible);
 }
 float raTone(float level) {
   vec3 n=abs(raNormal);
   vec3 w=pow(n/max(max(n.x,n.y),max(n.z,0.0001)),vec3(12.0));
   w/=max(dot(w,vec3(1.0)),0.0001);
   vec3 p=raPosition * (raDensity * raProfileDensity);
   float glyph=raGlyph(p.yz,level)*w.x+raGlyph(p.xz,level)*w.y+raGlyph(p.xy,level)*w.z;
   return mix(raPaper,raInk,glyph);
 }
 `;
 }
 function material(m,o){
  if(!m||o.userData?.asciiSkip||m.userData?.asciiSkip) return m;
  const rule=m.isShaderMaterial ? resolveShader(m,o) : null;
  if(!rule&&!supported(m,o)){onUnsupported(m,o);return m;}
  const choice = resolve(m,o);
  const kind = Object.hasOwn(DICT, choice) ? choice : 'default';
  const profile = DICT[kind];
  let group=cache.get(m);
  if(!group)cache.set(m,group=new Map());
  const key=JSON.stringify([kind,rule]);
  if(group.has(key))return group.get(key);
  const a=glyphAtlas(kind);
  const uniforms={
   raAtlas:{value:a.texture},raCount:{value:a.count},raDensity: spacing, raMono: mono,
   raTime: time, raProfileDensity: { value: semanticDensity ? profile.density / 12 : 1 }, raFlow: { value: new THREE.Vector2(...(profile.flow ?? [0, 0])) },
   raInk:{value:ink},raPaper:{value:paper}
  };
  const copy = rule?.copyAsShaderMaterial ? new THREE.ShaderMaterial().copy(m) : m.clone();
  if(rule){
   const {vertexAnchor,fragmentAnchor,position='position',normal='normal',color='gl_FragColor.rgb',glyphOpacity=false,point=false,glyphIndex='min(4.0, raCount - 1.0)'}=rule;
   if((!point&&(!vertexAnchor||!m.vertexShader.includes(vertexAnchor)))||!fragmentAnchor||!m.fragmentShader.includes(fragmentAnchor)){
    onUnsupported(m,o,'missing custom shader anchor');
    return m;
   }
   copy.uniforms={...m.uniforms,...uniforms};
   if(!point)copy.vertexShader=vertexVaryings+m.vertexShader.replace(vertexAnchor,
     `${vertexAnchor}\nraPosition = ${position}; raNormal = ${normal};\n`);
   const pointGLSL=`uniform sampler2D raAtlas;
     uniform float raCount;
     float raPoint(float index) {
       float size=1.0/max(fwidth(gl_PointCoord.x),0.001);
       vec2 uv=vec2((index+gl_PointCoord.x)/8.0,1.0-gl_PointCoord.y);
       return mix(1.0,mix(0.7,1.2,texture2D(raAtlas,uv).r),smoothstep(4.0,10.0,size));
     }\n`;
   const level = lightDrivenGlyphs ? `smoothstep(0.0,1.0,dot(${color},vec3(0.2126,0.7152,0.0722)))` : '-1.0';
   const tone = point ? `raPoint(${glyphIndex})` : `raTone(${level})`;
   const applyTone = glyphOpacity ? `gl_FragColor.a *= min(1.0,${tone});` : `${color} *= ${tone};`;
   copy.fragmentShader=monochromeGLSL+(point?pointGLSL:surfaceGLSL())+m.fragmentShader.replace(fragmentAnchor,
     `${fragmentAnchor}\n${applyTone}\n${color} = raGray(${color});\n`);
  }
  const priorKey=m.customProgramCacheKey.call(m);
  copy.onBeforeCompile=function(shader,renderer){
   m.onBeforeCompile(shader,renderer);
   if(rule)return;
   if(!shader.vertexShader.includes('#include <begin_vertex>')||!shader.fragmentShader.includes('#include <map_fragment>')){
    onUnsupported(m,o,'incompatible shader chunks');
    return;
   }
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=vertexVaryings+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nraPosition = position; raNormal = normal;');
   if(lightDrivenGlyphs && shader.fragmentShader.includes('#include <opaque_fragment>')) {
     shader.fragmentShader=surfaceGLSL()+shader.fragmentShader.replace('#include <opaque_fragment>',
       'float raLight=smoothstep(0.0,1.0,dot(outgoingLight,vec3(0.2126,0.7152,0.0722)));\n'+
       'outgoingLight *= raTone(raLight);\n#include <opaque_fragment>');
   } else {
     shader.fragmentShader=surfaceGLSL()+shader.fragmentShader.replace('#include <map_fragment>',
       '#include <map_fragment>\ndiffuseColor.rgb *= raTone(-1.0);');
   }
   shader.fragmentShader = monochromeGLSL + shader.fragmentShader.replace(
     '#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = raGray(gl_FragColor.rgb);');
  };
  copy.customProgramCacheKey=()=>`${priorKey}|real-ascii-v4|${lightDrivenGlyphs}|${key}`;
  group.set(key,copy);
  return copy;
 }
 function scan(root){
  const seen=new Set();
  root.traverse(o=>{
   if((!o.isMesh&&!o.isPoints)||!o.material)return;
   seen.add(o);
   const previous=originals.get(o);
   if(previous&&(o.material===previous.original||o.material===previous.converted))return;
   const original=o.material;
   const converted=Array.isArray(original)?original.map(m=>material(m,o)):material(original,o);
   originals.set(o,{original,converted});
   if(enabled)o.material=converted;
  });
  for(const [o,r] of originals) {
   if(seen.has(o))continue;
   if(o.material===r.converted)o.material=r.original;
   originals.delete(o);
  }
  return api;
 }
 function setEnabled(value){enabled=!!value;for(const [o,r] of originals){if(o.material===r.original||o.material===r.converted)o.material=enabled?r.converted:r.original;}return api;}
 function dispose(){setEnabled(false);for(const group of cache.values())for(const m of group.values())m.dispose();for(const a of atlas.values())a.texture.dispose();cache.clear();atlas.clear();originals.clear();}
 const api = {
  scan, setEnabled, dispose,
  update(seconds) { if (Number.isFinite(seconds)) time.value = seconds; },
  setDensity(value) { if (Number.isFinite(value) && value > 0 && value <= 1000) spacing.value = value; },
  setMonochrome(value) { mono.value = value ? 1 : 0; },
  get enabled() { return enabled; },
 };return api;
}
