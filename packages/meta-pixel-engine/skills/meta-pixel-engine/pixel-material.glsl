// GLSL ES 3.00. Linear RGB palette and baseColor texture; material stage only.
// Full-map path may use mipmaps; atlas path deliberately uses LOD0.
uniform vec3 pixelPalette[32];
uniform int pixelPaletteSize;
uniform float pixelDither;
const int bayer4[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
vec4 pixelBaseColor(sampler2D tex, vec2 localUV, vec2 cellCount, vec4 region){
 vec2 cells=max(floor(cellCount),vec2(1.0));
 vec2 local=clamp(localUV,vec2(0.0),vec2(0.999999));
 vec2 ij=floor(local*cells);
 vec2 halfTexel=0.5/vec2(textureSize(tex,0));
 vec2 lo=region.xy+halfTexel,hi=max(lo,region.xy+region.zw-halfTexel);
 vec2 uv=clamp(region.xy+local*region.zw,lo,hi);
 vec2 snapped=clamp(region.xy+(ij+0.5)/cells*region.zw,lo,hi);
 bool full=all(equal(region,vec4(0.0,0.0,1.0,1.0)));
 vec2 dx=dFdx(localUV),dy=dFdy(localUV);
 vec4 raw=full?textureGrad(tex,uv,dx,dy):textureLod(tex,uv,0.0);
 vec4 cell=textureLod(tex,snapped,0.0);
 if(raw.a<=0.0||pixelPaletteSize<=0)return raw;
 ivec2 j=ivec2(ij)%4;
 float d=(float(bayer4[j.y*4+j.x])+0.5)/16.0-0.5;
 vec3 c=clamp((cell.a>0.0?cell.rgb:raw.rgb)+vec3(d*pixelDither),0.0,1.0);
 float score=1e10;
 vec3 best=raw.rgb;
 for(int k=0;k<32;k++){
  if(k>=pixelPaletteSize)break;
  vec3 e=c-pixelPalette[k];float s=dot(e*e,vec3(0.2126,0.7152,0.0722));
  if(s<score){score=s;best=pixelPalette[k];}
 }
 vec2 footprint=max(abs(dx),abs(dy))*cells;
 float lod=smoothstep(0.7,1.5,max(footprint.x,footprint.y));
 return vec4(mix(best,raw.rgb,lod),raw.a);
}
