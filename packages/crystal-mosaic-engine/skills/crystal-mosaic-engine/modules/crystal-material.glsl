// GLSL ES 3.00 fragment helpers. Inputs: per-face stable seed (flat varying),
// per-corner barycentric coordinates, normalized view-space normal and view vector.
// All colors in linear space. Returns linear HDR RGB; tone map once in the host.
float cmHash(float x) { return fract(sin(x*127.1+311.7)*43758.5453); }
vec3 cmPalette(float h) {
  if(h<.19) return vec3(1.,.48,.035);
  if(h<.34) return vec3(1.,.035,.13);
  if(h<.51) return vec3(.025,.68,1.);
  if(h<.67) return vec3(.01,1.,.48);
  if(h<.84) return vec3(.42,.045,1.);
  return vec3(1.,.035,.68);
}
vec3 cmCrystal(vec3 bary, float seed, vec3 N, vec3 V, float t) {
  vec3 c=cmPalette(cmHash(seed+3.));
  float phase=cmHash(seed+7.)*6.2831853;
  float speed=mix(.35,1.1,cmHash(seed+8.));
  float pulse=.5+.5*sin(t*speed+phase);
  float active=smoothstep(.38,.76,pulse+mix(-.35,.20,cmHash(seed+9.)));
  float dark=step(.30,cmHash(seed+1.));
  float emission=active*dark;
  float ndv=clamp(abs(dot(normalize(N),normalize(V))),0.,1.);
  float fresnel=pow(1.-ndv,3.);
  vec3 w=max(fwidth(bary),vec3(.0001));
  vec3 dist=bary/w;
  float e=min(dist.x,min(dist.y,dist.z));
  float seam=1.-smoothstep(.45,1.5,e);
  float inner=exp(-.23*max(e-1.2,0.))*(1.-seam);
  vec3 p=vec3(cmHash(seed+13.),cmHash(seed+14.),cmHash(seed+15.))+.16;
  p/=p.x+p.y+p.z;
  float spot=exp(-85.*dot(bary-p,bary-p));
  float star=pow(max(0.,sin(t*1.3+phase)),12.)*spot;
  vec3 base=vec3(.007,.009,.016)+c*(.025+.11*fresnel);
  vec3 metal=mix(vec3(.13,.065,.028),vec3(.90,.59,.23),fresnel);
  vec3 lit=base+c*(.65*emission+.47*inner*emission+2.8*spot*emission);
  lit+=vec3(1.,.88,.65)*star*emission*.9;
  return mix(lit,metal+c*.42*emission,seam);
}
