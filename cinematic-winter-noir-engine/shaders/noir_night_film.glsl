// NIGHT FILM — before unchanged NOIR SOFT OPTICS, not an extra pass.
vec3 nightFilm(vec3 c,vec2 uv,float t){
 c=max(c,vec3(0.)); c=c/(1.+c);
 float l=dot(c,vec3(.2126,.7152,.0722));
 vec3 mono=mix(c,vec3(l),.75);
 mono*=mix(vec3(.90,.93,1.08),vec3(1.),smoothstep(.05,.35,l));
 // Preserve strongly colored light accents; not a semantic emissive mask yet.
 float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 float accent=smoothstep(.10,.25,chroma)*smoothstep(.10,.25,l);
 mono+=.75*accent*(c-vec3(l));
 mono=.065+mono*.935;
 // Spatially fixed grain: no temporally flickering surface detail.
 float grain=fract(sin(dot(floor(uv*res),vec2(12.9,78.2)))*43758.5)-.5;
 return clamp(mono+grain*.018,0.,1.);
}
