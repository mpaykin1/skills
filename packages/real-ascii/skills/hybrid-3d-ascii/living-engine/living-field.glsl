// Shared world-space potential: one clock, one prevailing direction.
vec3 hybridField(vec2 worldXZ,float seconds){
 vec2 dir=normalize(vec2(1.,.38));
 vec2 grad;
 float n=psrdnoise(worldXZ*.23-dir*seconds*.65,vec2(0.),seconds*.14,grad);
 vec2 curl=vec2(grad.y,-grad.x);
 return vec3(curl,clamp(.5+.5*n,0.,1.));
}
