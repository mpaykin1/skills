// Material Maker upstream trim-band routing + exact level adjust adapted for original raw WebGL2 renderer.
// Copyright (c) 2018-present Rodolphe Suescun and contributors, MIT; see source/LICENSE-MaterialMaker.md.
function createCityTrimAtlas(raw){
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,128,256,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from(atob(raw),c=>c.charCodeAt(0)));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return tex;
}
const clamp01=x=>Math.max(0,Math.min(1,x));
function weatherMask(x,y,z,ny,seed){
 let a=.5+.5*Math.sin(x*.38+Math.sin(z*.23+seed)*2.4+y*.18),b=.5+.5*Math.sin(x*.71+z*.42+Math.cos(y*.31+seed)*2.0),c=.5+.5*Math.sin(x*1.9+z*.72+y*.58+seed);
 let low=Math.exp(-Math.max(0,y)*.10),ledge=Math.max(0,ny),wall=1-Math.min(1,Math.abs(ny));
 return [clamp01((a*.68+b*.32-.31)*1.55)*wall,clamp01((b*.65+a*.35-.40)*1.65)*(.3+.7*low)*(.35+.65*ledge),clamp01((a*.38+c*.62-.45)*1.75)*(.5+.5*wall),clamp01((b*.48+c*.52-.37)*1.65)*(.45+.55*ledge)];
}
const MATERIAL_GLSL=`
vec4 hbl_adjust_levels(vec4 i, vec4 in_min, vec4 in_mid, vec4 in_max, vec4 out_min, vec4 out_max) {
 i = clamp((i-in_min)/(in_max-in_min), 0.0, 1.0);
 in_mid = (in_mid-in_min)/(in_max-in_min);
 vec4 dark = step(in_mid, i);
 i = 0.5*mix(i/(in_mid), 1.0+(i-in_mid)/(1.0-in_mid), dark);
 return out_min+i*(out_max-out_min);
}
vec4 trimSample(sampler2D atlas, vec2 q, float band){
 // 4 equal cumulative trim intervals; remap the source repeat to interior, isolated 2px gutters.
 return texture(atlas,vec2(fract(q.x),(band*64.+2.5+fract(q.y)*59.)/256.));
}
void applyWeather(sampler2D atlas,vec3 P,vec3 N,vec4 masks,inout vec3 base,inout float rough,inout float metal){
 vec2 q=vec2((P.x+P.z*.73)*.58,P.y*.32);vec4 w=hbl_adjust_levels(masks,vec4(0.),vec4(.45),vec4(1.),vec4(0.),vec4(1.));
 vec4 r=trimSample(atlas,q,0.),m=trimSample(atlas,q*vec2(1.6,2.1),1.),s=trimSample(atlas,q*vec2(1.35,.45),2.),c=trimSample(atlas,q*2.4,3.);
 // Bounded per-vertex masks preserve underlying source texture. No replacement.
 base=mix(base,base*0.36+pow(r.rgb,vec3(2.2))*.78,w.r*.69);
 base=mix(base,base*.48+pow(m.rgb,vec3(2.2))*.90,w.g*.58);
 base=mix(base,base*.57+pow(s.rgb,vec3(2.2))*.52,w.b*.46);
 base=mix(base,base*.68+pow(c.rgb,vec3(2.2))*.63,w.a*.42);
 rough=mix(rough,r.a,w.r*.29);rough=mix(rough,m.a,w.g*.24);rough=mix(rough,s.a,w.b*.22);rough=mix(rough,c.a,w.a*.18);
 metal*=1.-max(w.r*.45,w.g*.60);
}`;
