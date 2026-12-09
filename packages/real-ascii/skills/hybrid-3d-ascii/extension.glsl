// GLSL ES 3.00. Call in real material/vertex shader with shared seconds.
// Both ends remain anchored. axis must be supplied in object/world coordinates as appropriate.
vec3 hybridPinnedSag(vec3 p, float u, vec3 axis, float seconds, float phase, float amplitude){
 u=clamp(u,0.,1.); float w=4.*u*(1.-u); return p+axis*w*amplitude*sin(seconds*1.7+phase+u*3.14159);
}
vec3 hybridClothWave(vec3 p,float anchorWeight,vec3 axis,float seconds,float phase,float amp){
 float h=clamp(anchorWeight,0.,1.); return p+axis*(h*h*amp*(.7*sin(seconds*2.1-p.x*4.+phase)+.3*sin(seconds*3.8+p.y*7.)));
}
vec2 hybridDriftUV(vec2 p,float seconds,vec2 wind,float scale,float turbulence){
 vec2 q=p*scale-wind*seconds; return q+turbulence*vec2(sin(q.y*2.7+seconds*.31),cos(q.x*3.1-seconds*.27));
}
float hybridDriftMask(vec2 p,float seconds,vec2 wind,float scale,float amount){
 vec2 q=hybridDriftUV(p,seconds,wind,scale,.17); return clamp(amount,0.,1.)*smoothstep(.55,.92,.5+.25*sin(q.x+q.y*.7)+.25*sin(q.y*2.4-q.x*.31));
}
float hybridImpactWave(vec2 p,vec2 impact,float age,float speed,float strength){
 if(age<0.||age>5.)return 0.; float d=length(p-impact)-speed*age; return strength*exp(-age*1.2-d*d*22.)*sin(d*18.);
}
