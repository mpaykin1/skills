// META ARCHITECTURE SYSTEM — glow point sprites (GLSL ES 3.00), MIT. Draw with additive blending
// (ONE, ONE), depth test on, depth write off. aG = Int16 x,y,z (x512) + seed (x32767) from ArchSys.packPoints.
// @@VS
#version 300 es
precision highp float;layout(location=0)in vec4 aG;uniform mat4 uVP;uniform float uT,uH,uLife;uniform vec3 uEye;out vec4 vC;out float vF;
float gh(float x){return fract(sin(x*127.1+311.7)*43758.5453);}
vec3 gpal(float h){return h<.2?vec3(1.,.55,.08):h<.4?vec3(1.,.12,.3):h<.6?vec3(.1,.7,1.):h<.8?vec3(.15,1.,.55):vec3(.6,.2,1.);}
void main(){vec3 p=aG.xyz/512.;float s=aG.w/32767.;vec4 cp=uVP*vec4(p,1.);gl_Position=cp;float d=length(p-uEye);
 if(s<0.){s=-s;vF=1.;// spire tip flare: crystal colours, a very slow breath, seen from far away
  float br=.7+.3*sin(uT*(.11+.2*s)+s*63.);gl_PointSize=clamp(uH*1.05/max(cp.w,.5),9.,64.);// big enough to read as a lit tip from across the lake
  vec3 tc=s<.35?vec3(1.,.25,.85):s<.65?vec3(.3,.9,1.):vec3(.7,.38,1.);vC=vec4(tc,br*(1.-smoothstep(130.,210.,d))*smoothstep(1.5,5.,d)*uLife);return;}
 vF=0.;float tempo=s<.3?.22:s<.6?.55:s<.85?1.3:2.9;// four life tempos
 float tw=.3+.7*pow(.5+.5*sin(uT*tempo+s*91.),3.);
 gl_PointSize=clamp(uH*.05/max(cp.w,.5),1.5,7.);
 vC=vec4(gpal(gh(s*57.)),tw*(1.-smoothstep(55.,130.,d))*smoothstep(1.2,4.,d)*uLife);}
// @@FS
#version 300 es
precision mediump float;in vec4 vC;in float vF;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;
 if(vF>.5){vec2 a=abs(q);float ray=(exp(-a.x*38.)*exp(-a.y*6.)+exp(-a.y*38.)*exp(-a.x*6.))*.55;o=vec4((vec3(1.,.97,.95)*exp(-r*30.)*2.2+vC.rgb*(exp(-r*9.)*1.4+exp(-r*2.5)*.45+ray*1.6))*vC.a,1.);return;}
 o=vec4((vec3(1.,.96,.9)*exp(-r*22.)+vC.rgb*exp(-r*4.)*.45)*vC.a,1.);}
