
uniform sampler2D fxAtlas;
uniform float fxCount;
uniform vec2 fxAtlasSize;
vec4 structuralImage(vec2 uv){
 vec2 px=uv*resolution,idx=floor(px/uCellSize),local=fract(px/uCellSize);
 vec4 m=texture2D(morphMemory,(idx+.5)/morphGrid);
 float glyph=clamp(floor(m.b*255.+.5),0.,fxCount-1.);
 vec2 tile=vec2(fxAtlasSize.x/fxCount,fxAtlasSize.y);
 vec2 texel=vec2(glyph*tile.x,0.)+clamp(vec2(local.x,1.-local.y)*tile,vec2(.5),tile-.5);
 float ink=texture2D(fxAtlas,texel/fxAtlasSize).r;
 float tone=pow(max(l(uv),0.),.48);
 float range=m.a-m.g;
 float visible=smoothstep(.06,.27,m.r+range*.32);
 float base=tone*.62;
 float light=max(base,.38+m.a*.78);
 float shade=mix(base,light,ink*visible);
 return vec4(vec3(shade),1.);
}
