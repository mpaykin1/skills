export const common = `

uniform float phase;
uniform vec2 resolution;
uniform vec3 bg0,bg1,bg2,bg3;
uniform vec2 pointer;
uniform float energy;
uniform float uSpan;
uniform sampler2D frames;
const float PI=3.14159265,TAU=6.28318531;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float hash(vec3 p3){
 p3=fract(p3*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec3 hash3(vec3 p){
 p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
float noise(vec3 p) {
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 e=vec2(1,0);
 return mix(
 mix(mix(hash(i),hash(i+e.xyy),f.x),mix(hash(i+e.yxy),hash(i+e.xxy),f.x),f.y),
 mix(mix(hash(i+e.yyx),hash(i+e.xyx),f.x),mix(hash(i+e.yxx),hash(i+e.xxx),f.x),f.y),f.z);
}
float fbm(vec3 p) {
 return noise(p)*.52+noise(p*2.06+11.7)*.28+noise(p*4.22)*.14+noise(p*8.36)*.06;
}
float band(float a,float b,float e,float t) {
 return smoothstep(a-e,a+e,t)*(1.-smoothstep(b-e,b+e,t));
}
mat2 turn(float a) {float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 safeUnit(vec3 a){return a*inversesqrt(max(1e-10,dot(a,a)));}
`
export const space = `
vec3 samplePath(float u,int row){
  float v=fract(u)*1024.;
  int i=int(floor(v))%1024,j=(i+1)%1024;
  #if STUDY==4
   if (i==511) j=0;
   if (i==1023) j=512;
  #endif
  return mix(texelFetch(frames,ivec2(i,row),0).xyz,texelFetch(frames,ivec2(j,row),0).xyz,fract(v));
}
float follow(float u){
  #if STUDY==4
   return u<.5 ? .5*fract(u*2.+phase) : .5+.5*fract((u-.5)*2.-phase);
  #else
   return fract(u+phase);
  #endif
}
struct Axis{vec3 origin; vec3 tangent; vec3 n; vec3 b;};
Axis frame(float s,float u){
  vec3 o=samplePath(s,0);
  vec3 t=normalize(samplePath(s,1)),n=normalize(samplePath(s,2)),b=normalize(samplePath(s,3));
  float z=s*TAU;
  #if STUDY==1
   o.y+=.21*sin(3.*z-phase*TAU*2.);
  #elif STUDY==2
   float twist=u*TAU*1.5+phase*TAU;
   vec3 nn=n*cos(twist)+b*sin(twist);
   b=normalize(cross(t,nn));n=nn;
  #elif STUDY==3
   o*=1.+.042*sin(z*3.+phase*TAU*2.);
  #elif STUDY==4
   float a=(s<.5 ? 1.:-1.)*.31*sin(phase*TAU);
   o.yz=turn(a)*o.yz; n.yz=turn(a)*n.yz; b.yz=turn(a)*b.yz; t.yz=turn(a)*t.yz;
  #else
   o*=1.+.016*sin(z*3.+phase*TAU*2.);
  #endif
  return Axis(o,t,n,b);
}
float radius(float s){
  #if STUDY==0
   return .547+.026*cos(s*TAU*6.);
  #elif STUDY==1
   return .396+.099*sin(s*TAU*4.+phase*TAU*3.);
  #elif STUDY==2
   return .81+.12*cos(s*TAU*3.-phase*TAU);
  #elif STUDY==3
   return .353+.082*sin(s*TAU);
  #else
   return .367+.041*sin(s*TAU*6.-phase*TAU*2.);
  #endif
}
float flowerZone(float t){
 #if STUDY==0
  return band(.496,.754,.039,t);
 #elif STUDY==1
  return band(.06,.4,.06,t)+band(.626,.85,.07,t);
 #elif STUDY==2
  return band(.29,.57,.06,t)+band(.78,.93,.035,t);
 #elif STUDY==3
  return band(.055,.466,.054,t)+band(.625,.853,.038,t);
 #else
  return band(.047,.302,.045,t)+band(.635,.872,.057,t);
 #endif
}
vec3 axisDir(Axis f,float angle){
 return cos(angle)*f.n+sin(angle)*f.b;
}
float bodyScale(float u){
 #if STUDY==0
  return 1.-.421*flowerZone(u);
 #elif STUDY==3
  return 1.-.21*flowerZone(u);
 #else
  return 1.;
 #endif
}
vec3 radial(Axis f,float s,float u,float a){
 #if STUDY==2
   return radius(s)*(cos(a)*f.n+.23*sin(a)*f.b);
 #else
   return radius(s)*bodyScale(u)*axisDir(f,a);
 #endif
}
float tension(vec3 pt) {
 vec4 clip=projectionMatrix * modelViewMatrix * vec4(pt,1.);
 vec2 d=clip.xy/clip.w-pointer;
 d.x*=resolution.x/resolution.y;
 return energy*exp(-dot(d,d)*10.);
}
`

// An analytic photography studio. Broad paper sweeps, dark flags, and
// narrow rectangular strip lights reflected in the curved metal and ice.
export const studio = `
vec3 key=vec3(-.53,.724,.44);
vec3 studio(vec3 r){
  vec3 wall=mix(bg1,bg3,sat(-r.y*.84+.54));
  vec3 light=vec3(1.,.954,.92);
  #if STUDY==1
   light=vec3(.56,.96,1.);
  #endif
  vec3 col=mix(wall*.61,wall*1.15+.12,smoothstep(.04,.52,r.y));
  col*=1.-.78*band(-.21,.11,.061,r.y-.1*r.x);
  col*=1.-.71*band(-.15,.14,.045,r.x+.24)*smoothstep(.2,.75,r.z);
  col*=.55+.45*smoothstep(-.17,.24,sin(r.x*9.+r.z*4.+r.y*3.));
  col+=wall*.62*smoothstep(.2,.89,-r.y);
  col+=light*(.85*band(.56,.706,.024,r.y+.21*r.x)+
    1.58*band(-.44,-.39,.013,r.y+.22*r.x)*smoothstep(-.21,.14,r.x)+
    2.2*band(-.81,-.75,.022,r.x-.18*r.y)*band(-.49,.41,.04,r.y)+
    .84*band(.84,.93,.014,r.x+.3*r.y));
  col+=light*pow(max(dot(r,normalize(vec3(-.6,.75,.36))),0.),40.)*2.2;
  col+=vec3(1.,.89,.79)*pow(max(0.,dot(r,normalize(vec3(.24,-.47,.86)))),42.)*.83;
  col+=vec3(.86,.91,1.)*pow(max(0.,dot(r,normalize(vec3(.33,.77,-.47)))),83.)*2.42;
  #if STUDY==0
  col+=vec3(.045,.027,.055)+.34*vec3(.86,.748,1.)*smoothstep(.56,.95,-r.z);
  col+=vec3(.26,.127,.06)*smoothstep(.62,.98,r.z);
  #endif
  return col;
}
vec3 highlights(vec3 n){
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 return vec3(1.,.93,.9)*pow(max(0.,dot(r,normalize(key))),124.)*2.15
  +vec3(.93,.95,1.)*pow(sat(dot(r,normalize(vec3(.92,.33,-.3)))),240.)*2.8;
}
`
