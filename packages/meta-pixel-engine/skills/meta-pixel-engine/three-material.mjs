// Native module for Three.js WebGLRenderer, MeshStandardMaterial / MeshPhysicalMaterial.
// Dependency injection: pass existing THREE, do not load a second engine.
const SHADER="// GLSL ES 3.00. Linear RGB palette and baseColor texture; material stage only.\n// Full-map path may use mipmaps; atlas path deliberately uses LOD0.\nuniform vec3 pixelPalette[32];\nuniform int pixelPaletteSize;\nuniform float pixelDither;\nconst int bayer4[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);\nvec4 pixelBaseColor(sampler2D tex, vec2 localUV, vec2 cellCount, vec4 region){\n vec2 cells=max(floor(cellCount),vec2(1.0));\n vec2 local=clamp(localUV,vec2(0.0),vec2(0.999999));\n vec2 ij=floor(local*cells);\n vec2 halfTexel=0.5/vec2(textureSize(tex,0));\n vec2 lo=region.xy+halfTexel,hi=max(lo,region.xy+region.zw-halfTexel);\n vec2 uv=clamp(region.xy+local*region.zw,lo,hi);\n vec2 snapped=clamp(region.xy+(ij+0.5)/cells*region.zw,lo,hi);\n bool full=all(equal(region,vec4(0.0,0.0,1.0,1.0)));\n vec2 dx=dFdx(localUV),dy=dFdy(localUV);\n vec4 raw=full?textureGrad(tex,uv,dx,dy):textureLod(tex,uv,0.0);\n vec4 cell=textureLod(tex,snapped,0.0);\n if(raw.a<=0.0||pixelPaletteSize<=0)return raw;\n ivec2 j=ivec2(ij)%4;\n float d=(float(bayer4[j.y*4+j.x])+0.5)/16.0-0.5;\n vec3 c=clamp((cell.a>0.0?cell.rgb:raw.rgb)+vec3(d*pixelDither),0.0,1.0);\n float score=1e10;\n vec3 best=raw.rgb;\n for(int k=0;k<32;k++){\n  if(k>=pixelPaletteSize)break;\n  vec3 e=c-pixelPalette[k];float s=dot(e*e,vec3(0.2126,0.7152,0.0722));\n  if(s<score){score=s;best=pixelPalette[k];}\n }\n vec2 footprint=max(abs(dx),abs(dy))*cells;\n float lod=smoothstep(0.7,1.5,max(footprint.x,footprint.y));\n return vec4(mix(best,raw.rgb,lod),raw.a);\n}\n";
export function attachMetaPixel(material, THREE, options={}) {
 if(!(material.isMeshStandardMaterial||material.isMeshPhysicalMaterial)||!material.map||material.map.isVideoTexture)throw Error('A static baseColor map on a standard/physical material is required');
 if(material.map.colorSpace!==THREE.SRGBColorSpace)throw Error('Expected an sRGB baseColor texture');
 const colors=options.palette;
 if(!Array.isArray(colors)||!colors.length||colors.length>32||colors.some(c=>!Array.isArray(c)||c.length!==3||c.some(v=>!Number.isFinite(v)||v<0||v>1)))throw Error('Use 1–32 linear RGB triples');
 const cells=options.cells??[64,64];
 if(!Array.isArray(cells)||cells.length!==2||cells.some(x=>!Number.isFinite(x)||x<1))throw Error('Invalid cell grid');
 const uniforms={pixelPalette:{value:Array.from({length:32},(_,i)=>new THREE.Vector3(...(colors[i]??[0,0,0])))},pixelPaletteSize:{value:colors.length},pixelDither:{value:Math.max(0,Math.min(.4,options.dither??.12))},pixelCellCount:{value:new THREE.Vector2(...cells)}};
 const before=material.onBeforeCompile,key=material.customProgramCacheKey;
 // full-region only: maps with wrapping/repeat are not compatible with clamped pixel UVs.
 if(material.map.wrapS!==THREE.ClampToEdgeWrapping||material.map.wrapT!==THREE.ClampToEdgeWrapping)throw Error('Use clamp wrapping or pre-bake repeated UVs');
 material.onBeforeCompile=function(s,renderer){
  before.call(this,s,renderer);
  if(!s.fragmentShader.includes('#include <map_fragment>'))throw Error('map_fragment missing; host shader not supported');
  Object.assign(s.uniforms,uniforms);
  s.fragmentShader='uniform vec2 pixelCellCount;\n'+SHADER+'\n'+s.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n diffuseColor *= pixelBaseColor(map,vMapUv,pixelCellCount,vec4(0.0,0.0,1.0,1.0));\n#endif');
 };
 material.customProgramCacheKey=function(){return key.call(this)+'|meta-pixel-0.2';};
 material.needsUpdate=true;
 return {uniforms,dispose(){material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;}};
}
