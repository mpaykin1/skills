// WebGL2 / GLSL ES 3.00. Original deterministic value-noise wind.
float raHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float raNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(raHash(i),raHash(i+vec2(1,0)),f.x),
    mix(raHash(i+vec2(0,1)),raHash(i+vec2(1,1)),f.x),f.y);
}
// xz wind displacement (unit amplitude); z = gust for material lighting.
vec3 raWind(vec2 worldXZ, float seconds, vec2 direction, float scale, float speed) {
  vec2 dir=direction/max(length(direction),0.0001);
  vec2 p=worldXZ*max(scale,0.0001)-dir*seconds*speed;
  float n=0.5*(raNoise(p)+raNoise(p*2.0+vec2(17.3,9.1)));
  float g=smoothstep(0.15,0.95,n); g*=g;
  return vec3(dir*n*g,g);
}
// world-space displacement, anchored root, h normalized to original geometry.
vec3 raBend(vec3 p, vec3 wind, float h, float amplitude, float stiffness) {
  h=clamp(h,0.0,1.0);
  vec2 d=wind.xy*amplitude*h*h/max(stiffness,0.1);
  return p+vec3(d.x,0.0,d.y);
}

