// Real ASCII Converter — original geometry/material lighting, reversible surface glyphs.
// Pass the game's existing THREE namespace. No new renderer, loop or physics.
const DICT={stone:' .:#/%',wood:' -=|/',water:' .:-~',foliage:" .,v^'",metal:' .:+#',fabric:' .:/',skin:' .:o',glass:' .:+',default:' .:;+=#'};
export function createAsciiConverter(THREE,{density=12,ink=1.15,paper=.16,resolve=(m,o)=>o.userData?.asciiMaterial||m.userData?.asciiMaterial||'default',resolveShader=()=>null,onUnsupported=()=>{}}={}){
 if(!Number.isFinite(density)||density<=0||density>1000)throw Error('Invalid density');
 const originals=new Map(), cache=new Map(), atlas=new Map();let enabled=true;
 function glyphAtlas(kind){if(atlas.has(kind))return atlas.get(kind);const chars=DICT[kind]||DICT.default, c=document.createElement('canvas');c.width=8*64;c.height=64;const g=c.getContext('2d');g.fillStyle='black';g.fillRect(0,0,c.width,64);g.font='bold 52px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';Array.from(chars).forEach((ch,i)=>g.fillText(ch,i*64+32,32));const texture=new THREE.CanvasTexture(c);texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=true;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;const out={texture,count:chars.length};atlas.set(kind,out);return out;}
 function supported(m,o){
  return (m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.isMeshPhongMaterial||
   m.isMeshLambertMaterial||m.isMeshBasicMaterial||m.isMeshToonMaterial)&&!m.wireframe&&o.geometry?.attributes?.normal;
 }
 const vertexVaryings='varying vec3 raPosition; varying vec3 raNormal;\n';
 function surfaceGLSL(){
  return vertexVaryings+`
 uniform sampler2D raAtlas;
 uniform float raCount, raDensity, raInk, raPaper;
 float raGlyph(vec2 p) {
   vec2 dx=dFdx(p), dy=dFdy(p);
   float footprint=max(length(dx),length(dy));
   float visible=1.0-smoothstep(0.12,0.5,footprint);
   vec2 tile=mod(floor(p),251.0);
   float idx=mod(dot(tile,vec2(13.0,29.0)),raCount-1.0)+1.0;
   vec2 f=clamp(fract(p),vec2(0.02),vec2(0.98));
   vec2 uv=vec2((idx+f.x)/8.0,f.y);
   float coverage=texture2DGradEXT(raAtlas,uv,dx/vec2(8.0,1.0),dy/vec2(8.0,1.0)).r;
   return mix((1.0-raPaper)/max(raInk-raPaper,0.001),coverage,visible);
 }
 float raTone() {
   vec3 n=abs(raNormal);
   vec3 w=pow(n/max(max(n.x,n.y),max(n.z,0.0001)),vec3(12.0));
   w/=max(dot(w,vec3(1.0)),0.0001);
   vec3 p=raPosition*raDensity;
   float glyph=raGlyph(p.yz)*w.x+raGlyph(p.xz)*w.y+raGlyph(p.xy)*w.z;
   return mix(raPaper,raInk,glyph);
 }
 `;
 }
 function material(m,o){
  if(!m||o.userData?.asciiSkip||m.userData?.asciiSkip) return m;
  const rule=m.isShaderMaterial ? resolveShader(m,o) : null;
  if(!rule&&!supported(m,o)){onUnsupported(m,o);return m;}
  const kind=resolve(m,o)||'default';
  let group=cache.get(m);
  if(!group)cache.set(m,group=new Map());
  const key=JSON.stringify([kind,rule]);
  if(group.has(key))return group.get(key);
  const a=glyphAtlas(kind);
  const uniforms={
   raAtlas:{value:a.texture},raCount:{value:a.count},raDensity:{value:density},
   raInk:{value:ink},raPaper:{value:paper}
  };
  const copy=m.clone();
  if(rule){
   const {vertexAnchor,fragmentAnchor,position='position',normal='normal',color='gl_FragColor.rgb',point=false}=rule;
   if((!point&&(!vertexAnchor||!m.vertexShader.includes(vertexAnchor)))||!fragmentAnchor||!m.fragmentShader.includes(fragmentAnchor)){
    onUnsupported(m,o,'missing custom shader anchor');
    return m;
   }
   copy.uniforms={...m.uniforms,...uniforms};
   if(!point)copy.vertexShader=vertexVaryings+m.vertexShader.replace(vertexAnchor,
     `${vertexAnchor}\nraPosition = ${position}; raNormal = ${normal};\n`);
   const pointGLSL=`uniform sampler2D raAtlas;
     float raPoint() {
       float size=1.0/max(fwidth(gl_PointCoord.x),0.001);
       vec2 uv=vec2((4.0+gl_PointCoord.x)/8.0,1.0-gl_PointCoord.y);
       return mix(1.0,mix(0.7,1.2,texture2D(raAtlas,uv).r),smoothstep(4.0,10.0,size));
     }\n`;
   copy.fragmentShader=(point?pointGLSL:surfaceGLSL())+m.fragmentShader.replace(fragmentAnchor,
     `${fragmentAnchor}\n${color} *= ${point?'raPoint()':'raTone()'};\n`);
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
   shader.fragmentShader=surfaceGLSL()+shader.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\ndiffuseColor.rgb *= raTone();');
  };
  copy.customProgramCacheKey=()=>`${priorKey}|real-ascii-v2|${key}`;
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
 const api={scan,setEnabled,dispose,get enabled(){return enabled;}};return api;
}
