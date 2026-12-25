// META Living Engraving, original surface-anchored NPR implementation.
// Compatible with Three.js r160 ShaderMaterial, WebGL2 preferred. No network or external image.
(function(g){
'use strict';
const vs=`
varying vec3 vLocal, vLocalN, vViewN;
varying float vDepth;
void main(){
 vLocal=position; vLocalN=normalize(normal);
 vViewN=normalize(normalMatrix*normal);
 vec4 p=modelViewMatrix*vec4(position,1.);
 vDepth=-p.z; gl_Position=projectionMatrix*p;
}`;
const fs=`
uniform vec3 uPaper, uInk, uSun, uAir;
uniform float uDensity,uShade,uSeed,uFog,uHatch;
varying vec3 vLocal, vLocalN, vViewN;
varying float vDepth;
float hash(vec2 p){return fract(sin(dot(p,vec2(143.351,57.179))+uSeed*13.9)*43758.545);}
float gn(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float line(vec2 p,vec2 d,float spacing,float width){
 // Object-space stable stroke phase; derivative-filtered ink coverage fades to mean when subpixel.
 float phase=dot(p,d)*spacing+.13*(gn(p*2.5)-.5)+.045*sin(dot(p,vec2(3.1,2.3)));
 float pix=max(fwidth(phase),.006);
 float dist=abs(fract(phase+.5)-.5);
 float ink=1.-smoothstep(width-pix*.5,width+pix*.5,dist);
 return mix(ink,2.*width,smoothstep(.36,.94,pix));
}
float plate(vec2 p,float s){
 float p0=line(p,normalize(vec2(.93,.36)),uDensity,.115);
 float p1=line(p,normalize(vec2(-.37,.93)),uDensity*.85,.103)*smoothstep(.24,.54,s);
 float p2=line(p,normalize(vec2(.23,-.97)),uDensity*1.48,.085)*smoothstep(.70,.95,s);
 float p3=line(p,normalize(vec2(.84,-.54)),uDensity*.48,.06)*smoothstep(.84,1.,s);
 return (1.-(1.-p0*smoothstep(.10,.35,s))*(1.-p1)*(1.-p2)*(1.-p3));
}
void main(){
 vec3 nv=normalize(vViewN),n=normalize(vLocalN),L=normalize((viewMatrix*vec4(uSun,0.)).xyz);
 float light=clamp(dot(nv,L)*.67+.46,0.,1.);
 float rim=pow(1.-abs(nv.z),2.1);
 float shade=clamp((1.-light)*.86+rim*.24+uShade,0.,1.);
 vec3 weight=pow(abs(n),vec3(5.));weight/=max(.00001,weight.x+weight.y+weight.z);
 float ink=dot(weight,vec3(plate(vLocal.yz,shade),plate(vLocal.xz,shade),plate(vLocal.xy,shade)));
 float grain=.025*(gn(vLocal.xy*26.)-.5);
 vec3 base=uPaper*(.90+.16*light+grain);
 vec3 col=mix(base,uInk,clamp((ink*.86+shade*.23+rim*.14)*uHatch,0.,.96));
 col=mix(col,uAir,1.-exp(-max(0.,vDepth)*uFog));
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 #include <colorspace_fragment>
}`;
function make(T,opts={}){
 if(!T||!T.ShaderMaterial)throw Error('Three.js ShaderMaterial required');
 const num=(x,d,min,max)=>Number.isFinite(x)?Math.min(max,Math.max(min,x)):d;
 const c=(x,d)=>new T.Color(x===undefined?d:x);
 const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,extensions:{derivatives:true},
 uniforms:{uPaper:{value:c(opts.paper,0xcfa676)},uInk:{value:c(opts.ink,0x241e25)},uSun:{value:new T.Vector3(-1,1.6,.6).normalize()},uAir:{value:c(opts.air,0xc6ad8f)},uDensity:{value:num(opts.density,8,.4,80)},uShade:{value:num(opts.shade,.03,-.2,.5)},uSeed:{value:num(opts.seed,0,-1000,1000)},uFog:{value:num(opts.fog,.012,0,.1)},uHatch:{value:num(opts.hatch,1,0,1)}}});
 m.name='META object-space engraving';
 return m;
}
g.METAEngraving=Object.freeze({make,version:'0.1.0',shaders:Object.freeze({vertex:vs,fragment:fs})});
})(typeof globalThis!=='undefined'?globalThis:window);
