// GLSL ES 3.00 include. Palette and sampled baseColor are linear RGB.
// Call from material stage before lighting. Local UVs are relative to one texture region.
uniform vec3 pixelPalette[32];
uniform int pixelPaletteSize;
uniform float pixelDither;
const int bayer4[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
vec4 pixelBaseColor(sampler2D tex, vec2 localUV, vec2 cellCount, vec4 region) {
  vec2 cells=max(cellCount,vec2(1.0));
  vec2 ij=floor(clamp(localUV,vec2(0.),vec2(0.999999))*cells);
  vec2 uv=region.xy+((ij+0.5)/cells)*region.zw;
  vec4 src=texture(tex,uv);
  if(src.a==0.0 || pixelPaletteSize<=0) return src;
  ivec2 j=ivec2(ij)%4;
  float d=(float(bayer4[j.y*4+j.x])+0.5)/16.0-0.5;
  vec3 c=clamp(src.rgb+vec3(d*pixelDither),0.0,1.0);
  vec3 best=src.rgb;
  float score=1e10;
  for(int k=0;k<32;k++){
    if(k>=pixelPaletteSize)break;
    vec3 e=c-pixelPalette[k];
    float dist=dot(e*e,vec3(0.2126,0.7152,0.0722));
    if(dist<score){score=dist;best=pixelPalette[k];}
  }
  return vec4(best,src.a);
}
