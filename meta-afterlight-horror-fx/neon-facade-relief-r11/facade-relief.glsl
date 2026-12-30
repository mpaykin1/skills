// Original facade relief, masks baked with exact MIT Material Maker / Inigo Quilez Voronoi
// and Material Maker Sobel normal source. Shared RGB8 atlas, 4 protected weather bands.
// Geometry, basecolor textures, emissive sign geometry and inherited material remain unchanged.
vec3 facadeSample(sampler2D a,vec2 q,float band){
 return texture(a,vec2((2.+fract(q.x)*124.)/128.,(band*128.+2.+fract(q.y)*124.)/512.)).rgb;
}
float facadeWeight(vec3 geomN,float d){return (1.-smoothstep(40.,69.,d))*smoothstep(.28,.80,1.-abs(geomN.y));}
void applyFacadeRelief(sampler2D atlas,vec3 p,vec3 geomN,float d,vec4 masks,inout vec3 n,inout vec3 base,inout float rough,inout float metal){
 float fade=facadeWeight(geomN,d);if(fade<.002)return;
 // Choose a dominant world projection; fade at diagonals to avoid discontinuous plane switches.
 float axis=abs(geomN.x)-abs(geomN.z),seam=smoothstep(.0,.21,abs(axis));
 vec3 T=axis>0.?vec3(0.,0.,-sign(geomN.x)):vec3(sign(geomN.z),0.,0.);
 vec3 B=normalize(cross(geomN,T));T=normalize(cross(B,geomN));
 vec2 q=vec2(axis>0.?-sign(geomN.x)*p.z:sign(geomN.z)*p.x,p.y);
 vec4 w=smoothstep(vec4(.09),vec4(.80),masks)*fade*seam;
 // Two layers share the same atlas and mask; each has its own metric repetition.
 vec3 rust=facadeSample(atlas,q*vec2(.62,.58),0.);
 vec3 moss=facadeSample(atlas,q*vec2(.78,.90)+vec2(.25,.60),1.);
 vec3 streak=facadeSample(atlas,q*vec2(.41,.27),2.);
 vec3 chip=facadeSample(atlas,q*vec2(.72,.68)+vec2(.41,.12),3.);
 vec4 c=vec4(rust.b,moss.b,streak.b,chip.b)*w;
 // Remain motivated by original paint: only local patina, not global tint.
 base=mix(base,base*.55+vec3(.11,.036,.012),c.x*.62);
 base=mix(base,base*.52+vec3(.058,.083,.026),c.y*.78);
 base*=1.-c.z*.53;
 base=mix(base,base*.30+vec3(.12,.092,.068),c.w*.66);
 rough=mix(rough,.87,c.x*.45);rough=mix(rough,.91,c.y*.45);
 rough=mix(rough,.43,c.z*.47);rough=mix(rough,.94,c.w*.55);metal*=1.-max(c.x*.40,c.y*.65);
 vec2 grad=((rust.rg-.5)*2.)*w.x*.64+((moss.rg-.5)*2.)*w.y*.70+((streak.rg-.5)*2.)*w.z*.40+((chip.rg-.5)*2.)*w.w*.92;
 n=normalize(n+T*grad.x+B*grad.y);
}
