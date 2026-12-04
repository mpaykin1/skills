// Reversible world-space Points adapter. Existing emitter owns positions and lifetime.
const glyphs={rain:'|/!',snow:'*+.',fire:'^*:',smoke:'~:.'};
export function createParticleAdapter(THREE,{kind='rain',onUnsupported=()=>{}}={}){
 if(!Object.hasOwn(glyphs,kind))throw new Error('Unknown particle kind');
 const records=new Map();let enabled=true;
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=64;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,192,64);ctx.font='48px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
 [...glyphs[kind]].forEach((g,i)=>ctx.fillText(g,32+i*64,32));
 const atlas=new THREE.CanvasTexture(canvas);atlas.generateMipmaps=false;atlas.minFilter=atlas.magFilter=THREE.LinearFilter;
 function attach(o){if(records.has(o))return true;const m=o.material;
 if(!o.isPoints||!m?.isPointsMaterial||m.map||m.alphaMap||m.userData?.asciiSkip||o.userData?.asciiSkip||m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile){onUnsupported(o);return false;}
 const copy=m.clone();copy.onBeforeCompile=s=>{const v='#include <begin_vertex>',f='#include <map_particle_fragment>';if(!s.vertexShader.includes(v)||!s.fragmentShader.includes(f)){onUnsupported(o);return;}
 s.uniforms.asciiAtlas={value:atlas};s.vertexShader='varying float asciiIndex;\n'+s.vertexShader.replace(v,v+'\nasciiIndex=0.0;');
 // Constant glyph per emitter, avoiding unstable hashes of moving particle positions.
 s.fragmentShader='uniform sampler2D asciiAtlas; varying float asciiIndex;\n'+s.fragmentShader.replace(f,f+'\ndiffuseColor.a*=texture2D(asciiAtlas,vec2((asciiIndex+clamp(gl_PointCoord.x,.02,.98))/3.0,1.0-gl_PointCoord.y)).a;');};
 copy.customProgramCacheKey=()=>`ascii-points-v1-${kind}`;records.set(o,{m,copy});if(enabled)o.material=copy;return true;}
 function setEnabled(v){enabled=!!v;for(const [o,{m,copy}] of records)if(o.material===m||o.material===copy)o.material=enabled?copy:m;}
 function dispose(){setEnabled(false);for(const {copy} of records.values())copy.dispose();records.clear();atlas.dispose();}
 return {attach,setEnabled,dispose};
}
