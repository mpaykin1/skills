/* One deterministic shared procedural weather atlas, no external image.
 * RGBA: mineral color, moisture/roughness, fine pores, lichen patch.
 * World-triplanar two-scale warped sampling avoids visible repeated tiling. */
function QAtlasBytes(S=128){
 let data=new Uint8Array(S*S*4);
 function hash(i,j,k){let n=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2246822519))>>>0;n=Math.imul(n^(n>>>13),1274126177)>>>0;return ((n^(n>>>16))>>>0)/4294967295}
 function noise(x,y,n,k){x=x*n;y=y*n;let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let wrap=a=>(a%n+n)%n;let a=hash(wrap(i),wrap(j),k),b=hash(wrap(i+1),wrap(j),k),c=hash(wrap(i),wrap(j+1),k),d=hash(wrap(i+1),wrap(j+1),k);return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v}
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){let x=(i+.5)/S,y=(j+.5)/S,a=noise(x,y,4,79),b=noise(x,y,11,121),c=noise(x,y,25,183),d=noise(x,y,47,241);let pore=Math.min(1,Math.abs(c-.5)*2+.38*d);let k=(j*S+i)*4;data[k]=Math.round(255*(.46*a+.34*b+.20*c));data[k+1]=Math.round(255*(.56*noise(x,y,5,373)+.29*b+.15*d));data[k+2]=Math.round(255*pore);data[k+3]=Math.round(255*(.70*noise(x,y,7,481)+.30*c))}
 return data
}
const qAtlasData=QAtlasBytes(),qWeatherAtlas=new T.DataTexture(qAtlasData,128,128,T.RGBAFormat);qWeatherAtlas.wrapS=qWeatherAtlas.wrapT=T.RepeatWrapping;qWeatherAtlas.minFilter=T.LinearMipmapLinearFilter;qWeatherAtlas.magFilter=T.LinearFilter;qWeatherAtlas.generateMipmaps=true;qWeatherAtlas.needsUpdate=true;
const qWeatherStats={atlasWidth:128,atlasHeight:128,baseBytes:qAtlasData.byteLength,sharedTextureCount:1,buildings:{},materialKinds:0};
const qAtlasGLSL=`
uniform sampler2D qWeatherAtlas;
float qHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float qNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(qHash(i),qHash(i+vec3(1,0,0)),f.x),mix(qHash(i+vec3(0,1,0)),qHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(qHash(i+vec3(0,0,1)),qHash(i+vec3(1,0,1)),f.x),mix(qHash(i+vec3(0,1,1)),qHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec4 qTri(vec3 p,vec3 w,float s,vec2 off){return texture2D(qWeatherAtlas,p.yz*s+off)*w.x+texture2D(qWeatherAtlas,p.xz*s+off)*w.y+texture2D(qWeatherAtlas,p.xy*s+off)*w.z;}
vec4 qMaterialSample(vec3 p){vec3 nn=abs(normalize(cross(dFdx(p),dFdy(p))));nn=pow(nn,vec3(4.));nn/=max(.001,nn.x+nn.y+nn.z);vec3 warp=vec3(qNoise(p*.31+vec3(3,8,1)),qNoise(p*.37+vec3(8,2,11)),qNoise(p*.29+vec3(13,1,7)))-.5;p+=warp*.73;vec4 a=qTri(p,nn,.42,vec2(.17,.39));vec4 b=qTri(p.yzx,nn.yzx,1.173,vec2(.63,.21));return mix(a,b,.32+.24*qNoise(p*.58));}
`;
function QWeatherMaterial(mat){
 const prev=mat.onBeforeCompile;mat.onBeforeCompile=shader=>{
  prev(shader);shader.uniforms.qWeatherAtlas={value:qWeatherAtlas};shader.fragmentShader=qAtlasGLSL+'\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec4 qW=qMaterialSample(engravingWorld);float qCoarse=qNoise(engravingWorld*.72+vec3(7.,0.,9.));float qStreak=qNoise(engravingWorld*vec3(1.53,.29,1.53)+vec3(2.,9.,5.));float qWet=smoothstep(.52,.82,.58*qW.g+.42*qStreak);float qChalk=smoothstep(.56,.83,.57*qW.r+.43*qCoarse)*(1.-qWet);float qLichen=smoothstep(.62,.84,.63*qW.a+.37*qNoise(engravingWorld*.91))*(1.-.65*qWet);float qPore=smoothstep(.64,.87,qW.b);diffuseColor.rgb*=.69+.44*qCoarse+.14*qW.r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.58,.62,.67),qWet*.67);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.77,.91,.66),qLichen*.53);diffuseColor.rgb+=vec3(.028,.025,.021)*qChalk;diffuseColor.rgb*=1.-qPore*.14;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor*(.94+.12*qW.b-.37*qWet),.44,.99);');
 };mat.customProgramCacheKey=()=> 'unified-violet-original-masonry-atlas-Q';qWeatherStats.materialKinds++;return mat;
}
