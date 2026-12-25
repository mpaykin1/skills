// META Living Engraving, original surface-anchored NPR implementation.
// Compatible with Three.js r160 ShaderMaterial, WebGL2 preferred. No network or external image.
(function(g){
'use strict';
const vs=`
varying vec3 vLocal, vLocalN, vViewN;
varying float vDepth;
varying vec2 vLeafUV;
uniform mat4 uShadowMatrix;
varying vec4 vShadow;
void main(){
 vLocal=position; vLocalN=normalize(normal); vLeafUV=uv;
 vViewN=normalize(normalMatrix*normal);
 vec4 p=modelViewMatrix*vec4(position,1.);
 vDepth=-p.z; vShadow=uShadowMatrix*modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;
}`;
const fs=`
uniform vec3 uPaper, uInk, uSun, uAir;
uniform float uDensity,uShade,uSeed,uFog,uHatch,uShadowOn,uShadowTexel,uLeaf,uRock,uMasonry,uWood,uIron;
varying vec2 vLeafUV;
uniform sampler2D uShadowMap;
varying vec4 vShadow;
varying vec3 vLocal, vLocalN, vViewN;
varying float vDepth;
float hash(vec2 p){return fract(sin(dot(p,vec2(143.351,57.179))+uSeed*13.9)*43758.545);}
float gn(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float line(vec2 p,vec2 d,float spacing,float width){
 // Multiple stable warped bands, each tapered/segmented with deterministic grain.
 vec2 tangent=vec2(-d.y,d.x);
 float bend=(gn(p*1.2)-.5)*.32+(gn(p*4.2+17.)-.5)*.09;
 float phase=dot(p,d)*spacing+bend+.065*sin(dot(p,tangent)*5.3);
 float pix=max(fwidth(phase),.006);
 float dist=abs(fract(phase+.5)-.5);
 float strip=floor(phase+.5);
 float pressure=.68+.65*gn(vec2(strip*.13,dot(p,tangent)*2.9));
 float w=width*pressure;
 float ink=1.-smoothstep(w-pix*.55,w+pix*.55,dist);
 float broken=.66+.34*smoothstep(.19,.52,gn(vec2(strip*.7,dot(p,tangent)*12.3)));
 return mix(ink*broken,2.*w*.85,smoothstep(.31,.92,pix));
}
float plate(vec2 p,float s){
 float p0=line(p,normalize(vec2(.96,.29)),uDensity*1.34,.100);
 float p1=line(p,normalize(vec2(-.47,.88)),uDensity*1.12,.088)*smoothstep(.30,.69,s);
 float p2=line(p,normalize(vec2(.26,-.96)),uDensity*1.89,.064)*smoothstep(.68,.94,s);
 return (1.-(1.-p0*smoothstep(.03,.28,s))*(1.-p1)*(1.-p2));
}
float shadowTerm(){
 if(uShadowOn<.5)return 1.;
 vec3 q=vShadow.xyz/vShadow.w;
 if(q.x<.001||q.y<.001||q.x>.999||q.y>.999||q.z<0.||q.z>1.)return 1.;
 float lit=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  float z=texture2D(uShadowMap,q.xy+vec2(float(x),float(y))*uShadowTexel).r;
  lit+=step(q.z-.0018,z);
 }
 return lit/9.;
}
void main(){
 vec3 nv=normalize(vViewN),n=normalize(vLocalN),L=normalize((viewMatrix*vec4(uSun,0.)).xyz);
 float direct=max(0.,dot(nv,L));
 float visibility=shadowTerm();
 float light=clamp(.16+.84*direct*visibility,0.,1.);
 float rim=pow(1.-abs(nv.z),2.1);
 float shade=clamp((1.-light)*.94+rim*.18+uShade,0.,1.);
 vec3 weight=pow(abs(n),vec3(5.));weight/=max(.00001,weight.x+weight.y+weight.z);
 float ink=dot(weight,vec3(plate(vLocal.yz,shade),plate(vLocal.xz,shade),plate(vLocal.xy,shade)));
 float grain=.048*(gn(vLocal.xy*28.)-.5)+.028*(gn(vLocal.yz*38.)-.5);
 // Engraved underpainting plus small light incisions: keep readable shadow detail.
 float wash=.06+.94*pow(light,1.38);
 vec3 base=mix(uInk*.72,uPaper,wash)*(1.+grain);
 vec3 col=mix(base,uInk*.70,clamp((ink*.83+rim*.20)*uHatch,0.,.92));
 float cut=dot(weight,vec3(line(vLocal.yz,vec2(.96,.28),uDensity*2.7,.032),line(vLocal.xz,vec2(.96,.28),uDensity*2.7,.032),line(vLocal.xy,vec2(.96,.28),uDensity*2.7,.032)));
 col=mix(col,uPaper*.84,cut*.40*smoothstep(.42,.91,shade)*uHatch);
 if(uLeaf>.5){
  float midrib=1.-smoothstep(.018,.032+fwidth(vLeafUV.x),abs(vLeafUV.x-.5));
  float veinPhase=(vLeafUV.y-abs(vLeafUV.x-.5)*.85)*7.;
  float vein=1.-smoothstep(.025,.065+fwidth(veinPhase),abs(fract(veinPhase+.5)-.5));
  float taper=smoothstep(.03,.15,vLeafUV.y)*(1.-smoothstep(.78,1.,vLeafUV.y));
  col=mix(col,uPaper*.8,clamp((midrib*.32+vein*.19)*taper,0.,.47)*uHatch);
 }
 if(uRock>.5){
  float mineral=gn(vLocal.xz*6.4+vLocal.y*3.6)+.42*gn(vLocal.xy*25.0)+.26*gn(vLocal.yz*75.);
  float seamPhase=(vLocal.y+.14*vLocal.x-.08*vLocal.z+gn(vLocal.xz*3.)*.043)*13.;
  float seam=1.-smoothstep(.035,.12+fwidth(seamPhase)*.65,abs(fract(seamPhase+.5)-.5));
  float fleck=smoothstep(.94,1.15,mineral);
  col*=.78+.34*mineral;
  col=mix(col,uInk*.75,seam*.39*(.35+.65*gn(vLocal.xz*9.)));
  col=mix(col,uPaper*.90,fleck*.24*light);
 }
 if(uMasonry>.5){
  float grit=gn(vLocal.xy*55.)*.45+gn(vLocal.xz*79.)*.30+gn(vLocal.yz*45.)*.25;
  float stain=gn(vLocal.xz*2.6+vec2(vLocal.y*.24,vLocal.y*.35));
  float damp=gn(vLocal.xy*10.+vec2(0.,vLocal.y*.4))*(1.-smoothstep(.08,.74,vLocal.y));
  col*=.78+.38*grit;
  col=mix(col,uInk*.88,clamp((stain-.52)*.28,0.,.19));
  col=mix(col,vec3(.15,.24,.13),damp*.14);
 }
 if(uWood>.5){
  vec2 P=vLeafUV*vec2(32.,2.4);
  float bend=gn(vLeafUV*vec2(3.,2.))*.8;
  float grain=sin((P.x+bend)*6.283+gn(P*.25)*4.5)*.5+.5;
  float rings=gn(vec2(P.x*.36,P.y*.21));
  float pores=gn(vLeafUV*vec2(85.,16.));
  col*=.68+.29*grain+.23*rings+.10*pores;
  float crack=smoothstep(.81,.97,gn(vec2(P.x*.09,P.y*.65)))*smoothstep(.70,.95,grain);
  col=mix(col,uInk*.72,crack*.36);
 }
 if(uIron>.5){
  float oxidation=smoothstep(.45,.77,gn(vLeafUV*5.)*.72+gn(vLeafUV*31.)*.28);
  float speck=gn(vLeafUV*90.);
  col=mix(col,vec3(.26,.11,.045),oxidation*.38);
  col*=.81+.27*speck;
 }
  col=mix(col,uAir,1.-exp(-max(0.,vDepth)*uFog));
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 #include <colorspace_fragment>
}`;
function make(T,opts={}){
 if(!T||!T.ShaderMaterial)throw Error('Three.js ShaderMaterial required');
 const num=(x,d,min,max)=>Number.isFinite(x)?Math.min(max,Math.max(min,x)):d;
 const c=(x,d)=>new T.Color(x===undefined?d:x);
 const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,extensions:{derivatives:true},
 uniforms:{uWood:{value:0},uIron:{value:0},uMasonry:{value:0},uRock:{value:0},uLeaf:{value:0},uShadowOn:{value:0},uShadowTexel:{value:1/768},uShadowMatrix:{value:new T.Matrix4()},uShadowMap:{value:null},uPaper:{value:c(opts.paper,0xcfa676)},uInk:{value:c(opts.ink,0x241e25)},uSun:{value:new T.Vector3(-1,1.6,.6).normalize()},uAir:{value:c(opts.air,0xc6ad8f)},uDensity:{value:num(opts.density,8,.4,80)},uShade:{value:num(opts.shade,.03,-.2,.5)},uSeed:{value:num(opts.seed,0,-1000,1000)},uFog:{value:num(opts.fog,.012,0,.1)},uHatch:{value:num(opts.hatch,1,0,1)}}});
 m.name='META object-space engraving';
 return m;
}
g.METAEngraving=Object.freeze({make,version:'0.1.7',shaders:Object.freeze({vertex:vs,fragment:fs})});
})(typeof globalThis!=='undefined'?globalThis:window);
