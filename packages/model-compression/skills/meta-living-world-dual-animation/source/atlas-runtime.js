(()=>{'use strict';
// One-time periodic Voronoi atlas, two independent fields packed in RG.
function makeCausticAtlas(size=128, cells=7, seed=31971){
  if(!Number.isInteger(size)||size<8||size>512||!Number.isInteger(cells)||cells<2||cells>32)throw new RangeError('atlas size/cells');
  let s=seed>>>0;const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  const fields=Array.from({length:2},()=>Array.from({length:cells*cells},()=>[.12+.76*rand(),.12+.76*rand()]));
  const data=new Uint8Array(size*size*4);const wrap=x=>((x%cells)+cells)%cells;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)*cells/size,v=(y+.5)*cells/size,ix=Math.floor(u),iy=Math.floor(v),k=4*(y*size+x);
    for(let f=0;f<2;f++){let a=1e9,b=1e9;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const p=fields[f][wrap(iy+j)*cells+wrap(ix+i)],dx=ix+i+p[0]-u,dy=iy+j+p[1]-v,d=dx*dx+dy*dy;
      if(d<a){b=a;a=d}else if(d<b)b=d;
    }const edge=Math.sqrt(b)-Math.sqrt(a),z=Math.min(1,edge/.19);data[k+f]=Math.round(255*(1-z*z*(3-2*z)));}
    data[k+2]=0;data[k+3]=255;
  }return {data,size};
}
// GLSL ES 3.00; world-space sample, same simulation clock as existing renderer.
const livingSurfacesGLSL=`
uniform sampler2D uCausticAtlas;
float lsCaustic(vec2 p,float t,vec2 flow,float scale){
  vec2 q=p*scale;
  vec2 wob=.035*vec2(sin(q.y*6.2+t*.8),cos(q.x*5.7-t*.65));
  float a=texture(uCausticAtlas,q+wob-t*(flow*scale+vec2(.022,.014))).r;
  float b=texture(uCausticAtlas,mat2(.8,.6,-.6,.8)*(q*1.12-wob-t*flow*scale)+t*vec2(.017,-.024)).g;
  return min(a,b)*.76+max(a,b)*.24;
}
float lsBottomLight(vec2 p,float t,vec2 flow,float scale,float depth,float visibility){
  return lsCaustic(p,t,flow,scale)*exp(-max(0.,depth)*.65)*clamp(visibility,0.,1.);
}
float lsQuantize(float v,float levels){return floor(clamp(v,0.,1.)*max(1.,levels)+.5)/max(1.,levels);}
float lsShoreFoam(float shoreDistance,vec2 p,float t,vec2 flow,float scale){
  float d=shoreDistance-.11*sin(t*1.7+p.y*.6);
  float band=exp(-abs(d)*5.5)*smoothstep(-.25,.02,shoreDistance);
  return band*(.22+.78*smoothstep(.12,.55,lsCaustic(p,t,flow,scale)));
}
float lsRipple(vec2 p,vec2 center,float age,float speed,float strength){
  if(age<0.||age>6.)return 0.;float r=length(p-center),d=r-age*speed;
  return strength*exp(-age*.65)*exp(-d*d*18.)*cos(d*19.);
}
float lsEmission(vec2 p,float t,vec2 flow,float scale){return pow(lsCaustic(p,t,flow,scale),2.);}
float lsGlint(vec2 p,float t,vec2 flow,float scale){return smoothstep(.48,.72,lsCaustic(p,t,flow,scale))*(.75+.25*sin(t*2.+p.x*2.));}
`;
// Optional Three.js adapter: one shared texture, no extra render pass/clock.
function createLivingSurfaceTexture(THREE, options={}){
 const {data,size}=makeCausticAtlas(options.size??128,options.cells??7,options.seed??31971);
 const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}

const canvas=document.querySelector('#c'),err=document.querySelector('#error');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
function fail(x){err.textContent=x;err.style.display='grid'}if(!gl){fail('WebGL2 недоступен');return}
const common=`precision highp float;precision highp int;
uniform float t;uniform int scene;uniform vec3 eye,fw,rt,up;uniform vec2 res;uniform float lens,fade;uniform vec2 origin;
${livingSurfacesGLSL}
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

float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .55*noise(p)+.28*noise(p*2.03+7.)+.12*noise(p*4.17-3.)+.05*noise(p*8.3);}
vec3 haze(){return vec3(.37,.49,.49);}
vec3 sunDir(){return normalize(vec3(-.7,.55,.42));}
vec3 sky(vec3 d){vec3 h=haze(),top=scene==1?vec3(.09,.035,.08):scene==3?vec3(.20,.26,.38):scene==4?vec3(.025,.035,.12):vec3(.045,.17,.29);vec3 c=mix(h,top,smoothstep(-.08,.75,d.y));float sun=pow(max(dot(d,sunDir()),0.),scene==4?70.:240.);c+=sun*(scene==2?vec3(.8,.88,1.):vec3(1.,.74,.38))*.85;vec2 p=d.xz/(max(.04,d.y+.16));float cl=fb(p*1.7+vec2(t*.025,-t*.012));float clouds=smoothstep(.49,.7,cl)*smoothstep(-.015,.11,d.y);c=mix(c,h*.75+vec3(.15,.13,.11),clouds*.76);if(scene==4){float stars=step(.997,rnd(floor(d.xz*600.+d.y*70.)));c+=stars*smoothstep(.03,.4,d.y)*.65;}return c;}
vec4 project(vec3 p){vec3 d=p-eye;float z=dot(d,fw);return vec4(dot(d,rt)*lens*res.y/res.x,dot(d,up)*lens,z*1.0001-.2,z);}
`;
const vs=`#version 300 es
${common}
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float m;layout(location=3)in vec2 a;
out vec3 w,rest,norm;out vec2 aux;flat out int mat;
void main(){vec3 q=p;mat=int(m+.5);bool vessel=mat>=100;mat=mat%100;rest=p;aux=a;float f=sin(p.x*.6+p.z*.7+t*1.65+a.y);float g=sin(p.z*1.9-p.x*.48+t*2.7+a.y*1.7);if(mat==1){q.y+=.055*sin(p.x*1.5+p.z*.9-t*1.7)+.032*sin(p.z*2.3+t*1.1);}if(mat==9||mat==18||mat==3||mat==17){vec3 wi=raWind(p.xz+origin,t,vec2(1.,.38),.23,.65);q=raBend(q,wi,a.x,.86,.68);q.x+=a.x*a.x*.045*f;q.z+=a.x*a.x*.035*g;}if(mat==10||mat==11){vec3 wi=raWind(p.xz+origin,t,vec2(1.,.38),.23,.65);q.z+=a.x*(.20*f+.07*g+wi.y*.4);}if(mat==13){q.x+=a.x*.17*sin(t*5.+p.y*3.+a.y);q.z+=a.x*.12*cos(t*4.+p.y*2.);}if(mat==16){q.z+=a.x*.11*sin(t*2.4+p.x*3.+a.y);}if(vessel){float a=.045*sin(t*1.4),b=.025*cos(t*1.8);vec3 k=q-vec3(.1,.1,-.4);k.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*k.xy;k.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*k.yz;q=k+vec3(.1,.1+.055*sin(t*1.65),-.4);}q.xz+=origin;w=q;norm=n;gl_Position=project(q);}`;
const fs=`#version 300 es
${common}
in vec3 w,rest,norm;in vec2 aux;flat in int mat;out vec4 frag;uniform sampler2D glyphs;
vec3 palette(int m){if(m==2)return scene==1?vec3(.20,.11,.105):scene==2?vec3(.24,.35,.42):scene==3?vec3(.49,.27,.14):vec3(.32,.34,.31);if(m==3)return vec3(.24,.49,.20);if(m==5)return vec3(.32,.64,.80);if(m==6)return vec3(.18,.65,.83);if(m==7)return vec3(.66,.43,.24);if(m==8)return vec3(.32,.18,.10);if(m==9)return scene==4?vec3(.22,.39,.48):vec3(.19,.48,.25);if(m==10)return vec3(.87,.77,.56);if(m==11)return vec3(.67,.18,.16);if(m==12)return vec3(.40,.42,.47);if(m==15)return vec3(.21,.30,.37);if(m==16)return vec3(.66,.78,.74);if(m==17)return vec3(.13,.30,.36);if(m==18)return vec3(.08,.42,.35);if(m==19)return vec3(.79,.88,.92);if(m==21)return vec3(.13,.26,.28);if(m==24)return vec3(.37,.22,.16);if(m==25)return vec3(.34,.62,.65);return vec3(.3);}

float centralWeight(vec2 p){vec2 d=abs(p)-vec2(24.8,19.8);return 1.-smoothstep(0.,9.,max(d.x,d.y));}
vec3 terrainColor(vec2 p,float h){
 vec3 colors[5]=vec3[5](vec3(.26,.39,.20),vec3(.23,.105,.095),vec3(.66,.79,.83),vec3(.64,.39,.20),vec3(.15,.29,.25));
 vec2 centers[5]=vec2[5](vec2(44.,0.),vec2(37.,-40.),vec2(-37.,-40.),vec2(-44.,0.),vec2(0.,44.));
 vec3 c=vec3(0.);float sum=0.;for(int i=0;i<5;i++){float d=length(p-centers[i]);float k=1./pow(max(5.,d),5.);vec3 cc=colors[i];if(i==0)cc=mix(vec3(.65,.46,.26),cc,smoothstep(.02,.5,h));if(i==2)cc=mix(vec3(.24,.48,.57),cc,smoothstep(.1,1.2,h));c+=cc*k;sum+=k;}
 vec3 meadow=mix(vec3(.15,.25,.13),vec3(.32,.44,.22),fb(p*.32));return mix(c/max(sum,1e-10),meadow,centralWeight(p));}

void main(){vec3 N=normalize(norm),V=normalize(eye-w);if(dot(N,V)<0.)N=-N;float D=length(eye-w);vec3 p=rest;vec2 q=abs(N.y)>.6?p.xz:(abs(N.x)>abs(N.z)?p.zy:p.xy);float shade=.57+.43*max(dot(N,sunDir()),0.);float grain=fb(q*4.5);float c=lsCaustic(q,t,vec2(.06,.095),.30);float g=lsGlint(q,t,vec2(.05,.04),.4);float shadow=.75+.25*fb(p.xz*.4+vec2(t*.035,-t*.02));vec3 col=palette(mat)*(shade*shadow)*(.78+.45*grain);float base=3.,count=3.,glow=0.;
if(mat==1){N=normalize(vec3(-.082*cos(p.x*1.5+p.z*.9-t*1.7),1.,-.050*cos(p.x*1.5+p.z*.9-t*1.7)-.074*cos(p.z*2.3+t*1.1)));float shore=aux.x;float depth=max(0.,aux.y);float ca=lsBottomLight(p.xz,t,vec2(.055,.095),.40,depth,.94);float fres=pow(1.-abs(dot(V,N)),3.);vec3 wc=mix(vec3(.11,.58,.51),vec3(.02,.18,.26),1.-exp(-depth*.65));col=mix(wc,sky(reflect(-V,N)),.12+.55*fres);col+=vec3(.42,.84,.70)*ca*.65+vec3(.36,.61,.53)*g*.24;float foam=lsShoreFoam(shore,p.xz,t,vec2(.055,.095),.4);float rip=0.;for(int i=0;i<3;i++){float k=float(i);rip+=lsRipple(p.xz,vec2(-1.+k*2.,-1.5+k*1.7),mod(t+k*2.,6.),.7,.19);}col+=vec3(.22,.52,.51)*max(0.,rip);col=mix(col,vec3(.77,.91,.82),foam*.82);base=foam>.28?9.:0.;count=3.;}
if(mat==26){col=terrainColor(p.xz,p.y)*(shade*shadow)*(.82+.28*grain);base=3.;count=3.;}
if(mat==2||mat==21){col*=.83+.32*noise(q*11.)+.16*noise(vec2(q.x*1.8,q.y*11.+fb(q*.3)*3.));if(mat==21){col+=vec3(.10,.40,.43)*lsBottomLight(q,t,vec2(.04,.09),.40,.7,1.);col+=g*.14;}base=3.;}
if(mat==3||mat==9||mat==18){col*=.82+.45*fb(p.xz*.9+vec2(t*.15,-t*.11));col+=vec3(.08,.18,.04)*g;count=3.;base=6.;}
if(mat==4||mat==20){float heat=smoothstep(.12,.56,lsCaustic(q,t,vec2(.02,-.10),.28));vec3 lava=mix(vec3(.09,.025,.025),vec3(1.,.22,.035),heat);col=lava+vec3(1.,.65,.12)*pow(heat,3.)*.85;glow=heat*.8;base=9.;}
if(mat==5||mat==6){float vein=pow(c,1.8);col+=vec3(.25,.65,.95)*vein*(.6+.4*sin(t*1.2+aux.y));col+=vec3(.30,.48,.62)*pow(1.-abs(dot(V,N)),3.);base=3.;if(mat==6){col+=vec3(.06,.33,.55)*( .4+.35*sin(t*1.6+aux.y));glow=.24;}}
if(mat==7){float wind=sin(q.x*7.+q.y*2.+fb(q*.3)*4.-t*1.1);col*=.83+.22*wind;col+=.12*g;base=6.;}
if(mat==8||mat==24){col*=.74+.34*sin(q.y*10.+noise(q*.7)*5.)*.5+.25*grain;base=3.;}
if(mat==10||mat==11){col*=.82+.25*sin(p.x*8.+p.y*3.+t*2.);col+=g*.075;base=3.;}
if(mat==12||mat==25){float spec=pow(max(dot(reflect(-sunDir(),N),V),0.),18.);col+=vec3(.85,.72,.54)*(spec*.95+g*.11);if(mat==25)col+=vec3(.12,.36,.39)*c;base=3.;}
if(mat==13){float heat=smoothstep(.08,.72,fb(vec2(q.x*3.,q.y*2.-t*2.4))+c*.43);col=mix(vec3(.9,.09,.015),vec3(1.3,.88,.22),heat);glow=.85;base=9.;}
if(mat==14||mat==23){float r=length(aux-vec2(.5));float sw=lsEmission(q,t,vec2(.09,-.12),.43);col=vec3(.07,.20,.38)+vec3(.30,.67,1.)*(.6*sw+.24+.12*sin(t*2.4-r*17.));if(mat==23)col*=.75;glow=.65;base=9.;}
if(mat==15){float pulse=.55+.45*sin(t*1.8+p.y*.6+aux.y);col+=vec3(.08,.72,.67)*pulse;glow=.45;base=9.;}
if(mat==16){col+=vec3(.28,.35,.39)*g;base=6.;}
if(mat==17){col+=vec3(.12,.85,.66)*pow(c,1.6)*(.6+.4*sin(t*1.5+aux.y));glow=.3;base=9.;}
if(mat==19){col*=.87+.17*grain;col+=vec3(.18,.23,.28)*g;base=3.;}
if(mat==22){float streak=fb(vec2(q.x*5.,q.y*1.4+t*2.4));col=mix(vec3(.14,.43,.49),vec3(.71,.9,.85),smoothstep(.3,.78,streak+c*.21));base=3.;}
float cell=max(.055,D*.0040);vec2 grid=q/cell,st=fract(grid);float id=base+floor(rnd(floor(grid))*count);float ink=texture(glyphs,vec2((id+st.x)/12.,st.y)).r;col*=.87+.36*ink;float fog=1.-exp(-D*.0055);col=mix(col,haze(),fog*.85);col=pow(max(col,vec3(0)),vec3(.91));frag=vec4(mix(col,haze()*.36,fade),1.);}`;
const sv=`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,.9999,1.);}`;
const sf=`#version 300 es
${common}
out vec4 frag;void main(){vec2 uv=(2.*gl_FragCoord.xy-res)/res.y;vec3 d=normalize(fw+(uv.x*rt+uv.y*up)/lens);vec3 col=sky(d);float a=atan(d.z,d.x);float ridge=.028+.055*noise(vec2(a*9.,float(scene)))+.027*noise(vec2(a*23.,2.));if(d.y<ridge){float r2=.018+.036*noise(vec2(a*17.+9.,1.));col=mix(col,haze()*.49,d.y<r2?.85:.46);}frag=vec4(mix(col,haze()*.36,fade),1.);}`;
const pv=`#version 300 es
${common}
layout(location=0)in vec3 p;layout(location=1)in vec3 data;out float opacity,kind;void main(){kind=data.x;float phase=data.y;vec3 q=p;float a=fract(t*data.z+phase);if(kind==0.){q.y+=a*3.;q.x+=sin(a*3.+phase*9.)*.7+a*.8;q.z+=a*.6;}if(kind==1.){q.y+=a*5.;q.x+=a*1.4;q.z+=sin(a*4.+phase*9.)*.5;}if(kind==2.){q.y-=a*7.;q.x+=a*1.2;q.z+=sin(a*6.+phase*8.)*.2;}if(kind==3.){q.x+=a*12.-6.;q.y+=sin(a*6.+phase*12.)*.25;q.z+=a*2.;}if(kind==4.){q.y+=a*2.5;q.x+=sin(a*6.+phase*15.)*.5;q.z+=cos(a*6.+phase*15.)*.5;}if(kind==5.){q.y+=a*1.5;q.x+=a*3.;q.z+=a*1.5;}if(kind==6.){q.y-=a*7.;q.x+=a*1.1;}opacity=sin(a*3.14159);q.xz+=origin;vec4 clip=project(q);gl_Position=clip;float sz=kind==1.?2.5+a*4.:kind==5.?3.+a*3.:kind==3.?1.8:kind==2.?1.1:kind==6.?1.4:kind==0.?1.1:.9;gl_PointSize=clamp(sz*res.y/max(1.,clip.w)*.075,1.,80.);}`;
const pf=`#version 300 es
precision highp float;in float opacity,kind;out vec4 frag;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.)*opacity;vec3 c=vec3(.78,.94,.9);if(kind==1.){c=vec3(.25,.17,.19);a*=.25;}if(kind==3.){c=vec3(.83,.61,.35);a*=.38;}if(kind==4.)c=vec3(.30,.92,.8);if(kind==5.){c=vec3(.68,.82,.79);a*=.18;}if(kind==0.)c=vec3(1.,.47,.12);if(kind==6.){a=pow(max(0.,1.-abs(gl_PointCoord.x-.5)*5.),2.)*opacity*.35;c=vec3(.65,.83,.9);}frag=vec4(c,a);}`;
function shader(type,s){let h=gl.createShader(type);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));return h}
function prog(v,f){let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return {p,u:{}}}
let world,skyP,particles;try{world=prog(vs,fs);skyP=prog(sv,sf);particles=prog(pv,pf)}catch(e){fail(e.message);return}
const atlas=makeCausticAtlas();function texture(unit,w,h,data,repeat){gl.activeTexture(gl.TEXTURE0+unit);let x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);if(data instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(repeat)gl.generateMipmap(gl.TEXTURE_2D);return x}texture(0,atlas.size,atlas.size,atlas.data,true);
const ac=document.createElement('canvas');ac.width=12*24;ac.height=32;const ctx=ac.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,ac.width,32);ctx.fillStyle='#fff';ctx.font='26px monospace';ctx.textAlign='center';ctx.textBaseline='middle';[...'~-.#:/v,;*+='].forEach((s,i)=>ctx.fillText(s,12+24*i,16));texture(1,ac.width,ac.height,ac,false);
const PI=Math.PI,TAU=PI*2;const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>a+(b-a)*t;let seed=9;function R(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}const rand=(a,b)=>mix(a,b,R());let verts=[],dust=[];
function tri(a,b,c,m,aa=[0,0],ab=aa,ac=aa,ns){let n=norm(cross(sub(b,a),sub(c,a)));for(let i=0;i<3;i++)verts.push(...[a,b,c][i],...(ns?ns[i]:n),m,...[aa,ab,ac][i]);}
function quad(a,b,c,d,m,aa=[0,0],ab=aa,ac=aa,ad=aa){tri(a,b,c,m,aa,ab,ac);tri(a,c,d,m,aa,ac,ad)}
function tube(a,b,r1,r2,m,N=7,wa=0,wb=0){let d=norm(sub(b,a)),u=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u);for(let i=0;i<N;i++){let s=TAU*i/N,e=TAU*(i+1)/N;let q=k=>add(mul(u,Math.cos(k)),mul(v,Math.sin(k)));quad(add(a,mul(q(s),r1)),add(a,mul(q(e),r1)),add(b,mul(q(e),r2)),add(b,mul(q(s),r2)),m,[wa,0],[wa,0],[wb,0],[wb,0]);}}
function rock(x,y,z,sx,sy,sz,m=2,N=8){let rows=[];for(let j=0;j<4;j++){let h=[-.24,.08,.63,1][j],r=[.63,1,.78,.13][j];let row=[];for(let i=0;i<N;i++){let a=TAU*i/N+(.18*j),k=rand(.8,1.2);row.push([x+Math.cos(a)*sx*r*k,y+h*sy+rand(-.07,.07)*sy,z+Math.sin(a)*sz*r*k])}rows.push(row)}for(let j=0;j<3;j++)for(let i=0;i<N;i++)quad(rows[j][i],rows[j][(i+1)%N],rows[j+1][(i+1)%N],rows[j+1][i],m);for(let i=0;i<N;i++)tri(rows[3][i],rows[3][(i+1)%N],[x,y+sy*1.06,z],m);}
function crystal(x,y,z,h,r,m=6,tilt=.15){let N=6,b=[],top=[];let a=rand(0,TAU),dx=rand(-tilt,tilt)*h,dz=rand(-tilt,tilt)*h;for(let i=0;i<N;i++){let k=a+i*TAU/N;b.push([x+Math.cos(k)*r,y,z+Math.sin(k)*r]);top.push([x+dx+Math.cos(k)*r*.83,y+h*.74,z+dz+Math.sin(k)*r*.83])}for(let i=0;i<N;i++){let j=(i+1)%N;quad(b[i],b[j],top[j],top[i],m,[0,a]);tri(top[i],top[j],[x+dx*1.3,y+h,z+dz*1.3],m,[0,a]);}}
function blade(x,y,z,h,w,a,m=3){let dx=Math.cos(a)*w,dz=Math.sin(a)*w,bend=rand(.1,.35)*h,side=a+PI/2;let b=[x,y,z],mid=[x+Math.cos(side)*bend*.3,y+h*.52,z+Math.sin(side)*bend*.3],tip=[x+Math.cos(side)*bend,y+h,z+Math.sin(side)*bend],phase=rand(0,TAU);quad(add(b,[-dx,0,-dz]),add(b,[dx,0,dz]),add(mid,[dx*.65,0,dz*.65]),add(mid,[-dx*.65,0,-dz*.65]),m,[0,phase],[0,phase],[.35,phase],[.35,phase]);tri(add(mid,[-dx*.65,0,-dz*.65]),add(mid,[dx*.65,0,dz*.65]),tip,m,[.35,phase],[.35,phase],[1,phase]);}
function tree(x,y,z,h,m=9){let base=[x,y,z],top=[x+.15*h,y+h,z-.08*h];tube(base,top,h*.055,h*.012,8,9);for(let j=0;j<8;j++){let a=j*2.399,ht=.34+j*.072,root=add(base,mul(sub(top,base),ht)),len=h*(.36-.024*j),end=add(root,[Math.cos(a)*len,len*.45,Math.sin(a)*len]);tube(root,end,h*.018,h*.004,8,6);for(let k=0;k<11;k++){let l=k/11,xx=mix(root[0],end[0],l),yy=mix(root[1],end[1],l),zz=mix(root[2],end[2],l);let b=a+rand(-1.8,1.8);blade(xx,yy,zz,rand(.22,.49)*h,rand(.035,.075)*h,b,m);}}}
function arch(x,y,z,r,m=2){let prev=null;for(let i=0;i<=24;i++){let a=PI*i/24,p=[x+Math.cos(a)*r,y+Math.sin(a)*r,z];if(prev){tube(prev,p,.22,.22,m,8);if(i%3==0)rock(p[0],p[1]-.13,p[2],.3,.28,.32,m,6);}prev=p;}tube([x-r,y-1,z],[x-r,y,z],.25,.22,m);tube([x+r,y-1,z],[x+r,y,z],.25,.22,m);}
function disc(x,y,z,r,m){for(let i=0;i<48;i++){let a=TAU*i/48,b=TAU*(i+1)/48;tri([x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],[x+r*Math.cos(b),y+r*Math.sin(b),z],m,[.5,.5],[.5+.5*Math.cos(a),.5+.5*Math.sin(a)],[.5+.5*Math.cos(b),.5+.5*Math.sin(b)]);}}
function rune(x,y,z,s){const pts=[[-.5,-.5],[0,.6],[.5,-.5],[-.33,.04],[.33,.04]];for(let i=0;i<pts.length-1;i++){let a=pts[i],b=pts[i+1];tube([x+a[0]*s,y+a[1]*s,z],[x+b[0]*s,y+b[1]*s,z],.026*s,.026*s,15,5)}}
function flag(x,y,z,h){tube([x,y,z],[x,y+h,z],.044,.026,8);for(let i=0;i<12;i++){let u=i/12,v=(i+1)/12;quad([x+u*.95,y+h-.06,z],[x+v*.95,y+h-.06,z],[x+v*.95,y+h-.48-.12*v,z],[x+u*.95,y+h-.48-.12*u,z],11,[u,1],[v,1],[v,1],[u,1]);}}
function boat(x,z){let start=verts.length;let y=.10,L=2.8;let rows=[];for(let j=0;j<4;j++){let h=[-.24,-.06,.19,.39][j],r=[.27,.63,.87,1.][j],row=[];for(let i=0;i<32;i++){let a=TAU*i/32;row.push([x+Math.cos(a)*L*.5,y+h+.12*Math.pow(Math.abs(Math.cos(a)),5),z+Math.sin(a)*.48*r*(.78+.22*Math.abs(Math.sin(a)))]);}rows.push(row)}for(let j=0;j<3;j++)for(let i=0;i<32;i++)quad(rows[j][i],rows[j][(i+1)%32],rows[j+1][(i+1)%32],rows[j+1][i],j==2?12:8);for(let i=0;i<32;i++)tri(rows[2][i],rows[2][(i+1)%32],[x,y+.16,z],8);tube([x,y+.18,z],[x,y+2.65,z],.055,.035,8);tube([x-.98,y+2.35,z],[x+1.03,y+2.35,z],.04,.04,8);for(let i=0;i<18;i++)for(let j=0;j<16;j++){let a=i/18,b=(i+1)/18,c=j/16,d=(j+1)/16;let P=(u,v)=>[x+(u-.5)*1.85*(.9+.1*v),y+.55+v*1.8,z+.28*Math.sin(u*PI)*Math.sin(v*PI)];let A=(u,v)=>[Math.sin(v*PI)*Math.sin(u*PI),.5];quad(P(a,c),P(b,c),P(b,d),P(a,d),10,A(a,c),A(b,c),A(b,d),A(a,d));}for(let sign of [-1,1])tube([x+sign*1.3,y+.48,z],[x,y+2.58,z],.012,.012,8,5);flag(x,y+2.58,z,.55);for(let i=start+6;i<verts.length;i+=9)verts[i]+=100;}
function flame(x,y,z,h){for(let j=0;j<7;j++){let a=TAU*j/7,dx=Math.cos(a)*h*.14,dz=Math.sin(a)*h*.14;let base=[x+dx,y,z+dz],mid=[x+dx*.55,y+h*.5,z+dz*.55],tip=[x+dx*.1,y+h*rand(.75,1.15),z+dz*.1];tri(base,[x-dz*.45,y,z+dx*.45],mid,13,[0,j],[0,j],[.6,j]);tri(base,mid,tip,13,[0,j],[.6,j],[1,j]);}}
function web(x,y,z,r){let center=[x,y,z];for(let k=0;k<10;k++){let a=TAU*k/10,b=TAU*(k+1)/10;let end=[x+r*Math.cos(a),y+r*Math.sin(a),z];tube(center,end,.009,.009,16,4,1,0);for(let j=1;j<=6;j++){let f=j/6;let u=[x+r*f*Math.cos(a),y+r*f*Math.sin(a),z],v=[x+r*f*Math.cos(b),y+r*f*Math.sin(b),z];let mid=[(u[0]+v[0])*.5,(u[1]+v[1])*.5,z-.04*Math.sin(j)];tube(u,mid,.008,.008,16,4,1-f,1-f);tube(mid,v,.008,.008,16,4,1-f,1-f);}}}
function particle(x,y,z,k,speed){dust.push(x,y,z,k,R(),speed)}
function height(s,x,z){let r0=Math.hypot(x*.84,z*.94),r=Math.min(r0,8)+Math.max(0,r0-8)*.24,wave=.20*Math.sin(x*.83+z*.27)+.14*Math.cos(z*1.4-x*.3)+.09*Math.sin(x*2.1-z*1.6);if(s==0)return -1.15+Math.max(0,r-3.1)*.52+wave+2.1*Math.exp(-((x+6)**2+(z+5)**2)/6);if(s==1)return -.5+Math.max(0,r-2.7)*.43+wave*.9+3.3*Math.exp(-((x+3.9)**2+(z+6)**2)/8);if(s==2)return -.7+Math.max(0,r-2.2)*.52+wave+2.1*Math.exp(-((x-4)**2+(z+5)**2)/7);if(s==3)return .35+.62*Math.sin(x*.42+Math.sin(z*.37)*1.8)+.42*Math.cos(z*.48-x*.18)+.17*Math.sin(z*.95);return -.43+Math.max(0,r-2.8)*.46+wave;}
function terrain(s){const N=100,span=42,h=(x,z)=>height(s,x,z);const pos=(x,z)=>[x,h(x,z),z];const normal=(x,z)=>norm([h(x-.06,z)-h(x+.06,z),.12,h(x,z-.06)-h(x,z+.06)]);for(let i=0;i<N;i++)for(let j=0;j<N;j++){let x=-span/2+i*span/N,z=-span/2+j*span/N,X=x+span/N,Z=z+span/N;let a=pos(x,z),b=pos(x,Z),c=pos(X,Z),d=pos(X,z);let mid=(a[1]+c[1])*.5;let m=s==0?(mid<.16?7:mid<2.2?3:2):s==1?2:s==2?(mid<.17?5:19):s==3?7:(mid<.2?21:3);let zero=[0,0];tri(a,b,c,m,zero,zero,zero,[normal(x,z),normal(x,Z),normal(X,Z)]);tri(a,c,d,m,zero,zero,zero,[normal(x,z),normal(X,Z),normal(X,z)]);}}
function pool(s,m){const N=68,span=15;for(let i=0;i<N;i++)for(let j=0;j<N;j++){let x=-span/2+i*span/N,z=-span/2+j*span/N,X=x+span/N,Z=z+span/N;let A=(x,z)=>[x,.035,z],B=(x,z)=>[Math.max(0,-height(s,x,z))*.65,Math.max(0,-height(s,x,z))];quad(A(x,z),A(x,Z),A(X,Z),A(X,z),m,B(x,z),B(x,Z),B(X,Z),B(X,z));}}
function makeScene(s){verts=[];dust=[];seed=719+s*238;if(s!=3)pool(s,s==1?4:s==2?5:1);
for(let k=0;k<125;k++){let a=rand(0,TAU),r=rand(5.0,13),x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(s,x,z),h=rand(.24,1.25)*(z<0?1.4:.83);rock(x,y-.1,z,h*rand(.5,1.2),h,h*rand(.6,1.2),s==2?19:2,7);}
if(s==0){boat(.1,-.4);for(let k=0;k<2300;k++){let x=rand(-11,11),z=rand(-11,11),y=height(s,x,z);if(y>.12&&y<2.8)blade(x,y,z,rand(.16,.54),rand(.035,.075),rand(0,TAU));}for(let k=0;k<21;k++){let a=rand(0,TAU),r=rand(6,10),x=Math.cos(a)*r,z=Math.sin(a)*r;tree(x,height(s,x,z),z,rand(1.8,3.5));}for(let k=0;k<35;k++){let a=rand(0,TAU),r=rand(3.8,4.8),x=Math.cos(a)*r,z=Math.sin(a)*r;blade(x,.03,z,rand(.35,.8),.09,a,18);}let x=-4.5,z=-4.6,y=height(s,x,z);rock(x,y,z,1.8,2.5,1.7,21,11);for(let i=0;i<13;i++){let a=-.65+i*.1,b=a+.1;quad([x+a,y+2.0,z+1.0],[x+b,y+2.,z+1.0],[x+b,.02,z+2.1],[x+a,.02,z+2.1],22);}for(let i=0;i<65;i++)particle(x+rand(-.7,.7),.05,z+2.1+rand(-.4,.4),5,rand(.12,.35));for(let i=0;i<100;i++)particle(rand(-6,6),.0,rand(-6,6),5,rand(.04,.12));flag(5,height(s,5,1),1,2.4);for(let i=0;i<180;i++)particle(rand(-8,8),rand(5,9),rand(-8,8),6,rand(.23,.43));}
if(s==1){for(let i=0;i<9;i++){let a=rand(0,TAU),r=rand(3.0,6.0),x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(s,x,z);rock(x,y,z,.65,rand(.55,1.4),.72,2);flame(x,y+.4,z,rand(.7,1.7));for(let k=0;k<22;k++){particle(x+rand(-.25,.25),y+.6,z+rand(-.25,.25),0,rand(.3,.8));particle(x,y+1,z,1,rand(.08,.2));}}let x=4.4,z=1.2,y=height(s,x,z);rock(x,y,z,1.4,.9,1.2,12,10);disc(x,y+1.0,z+.2,.7,12);rune(x,y+1,z+.23,.8);for(let i=0;i<10;i++){let a=TAU*i/10,b=TAU*(i+1)/10;quad([x+Math.cos(a)*.58,y+.92,z+Math.sin(a)*.58],[x+Math.cos(b)*.58,y+.92,z+Math.sin(b)*.58],[x+Math.cos(b)*.48,y+1.08,z+Math.sin(b)*.48],[x+Math.cos(a)*.48,y+1.08,z+Math.sin(a)*.48],12);}for(let i=0;i<18;i++){let a=TAU*i/18,b=TAU*(i+1)/18;tri([x,y+1.01,z],[x+Math.cos(a)*.48,y+1.01,z+Math.sin(a)*.48],[x+Math.cos(b)*.48,y+1.01,z+Math.sin(b)*.48],20);}flame(x,y+1.03,z,.85);}
if(s==2){for(let k=0;k<75;k++){let a=rand(0,TAU),r=rand(3.3,10),x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(s,x,z);crystal(x,y,z,rand(.65,3.6),rand(.15,.55),k%4==0?25:6);}for(let k=0;k<500;k++)particle(rand(-12,12),rand(5,10),rand(-12,12),2,rand(.08,.18));for(let k=0;k<12;k++){let a=rand(0,TAU),r=rand(6,10),x=Math.cos(a)*r,z=Math.sin(a)*r;tree(x,height(s,x,z),z,rand(1.3,2.5),19);}arch(0,2.05,-5.0,2.0,5);web(0,2.4,-4.72,1.55);rune(2.1,1.25,-4.6,.72);}
if(s==3){for(let i=0;i<16;i++){let a=rand(0,TAU),r=rand(3.0,10),x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(s,x,z),h=rand(1.3,3.8);rock(x,y,z,rand(.45,1.3),h,rand(.45,1.1),2,10);if(i%2==0)rune(x,y+h*.55,z+1.03,.7);}arch(0,1.55,-1.8,2.4,2);for(let i=0;i<280;i++)particle(rand(-10,10),rand(.25,1.6),rand(-10,10),3,rand(.07,.16));flag(-3,height(s,-3,-1),-1,2.9);}
if(s==4){let py=1.85,pz=-2.4;arch(0,py,pz,2.05,2);disc(0,py,pz+.055,1.82,14);for(let i=0;i<9;i++){let a=PI*i/8;rune(2.09*Math.cos(a),py+2.09*Math.sin(a),pz+.25,.38);}for(let i=0;i<5;i++){let x=4.2,z=-1.7+i*.72,y=height(s,x,z);crystal(x,y,z,1.6,.24,6);if(i<4)quad([x,y+.18,z],[x,height(s,x,z+.72)+.18,z+.72],[x,height(s,x,z+.72)+1.48,z+.72],[x,y+1.48,z],23);}for(let k=0;k<45;k++){let a=rand(0,TAU),r=rand(4.2,9),x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(s,x,z);for(let i=0;i<9;i++)blade(x+rand(-.2,.2),y,z+rand(-.2,.2),rand(.6,1.6),rand(.08,.23),rand(0,TAU),17);if(k%5==0)tree(x,y,z,rand(2,3.8),17);for(let i=0;i<5;i++)particle(x,y+.3,z,4,rand(.1,.25));}for(let i=0;i<110;i++)particle(rand(-7,7),rand(.1,.6),rand(-7,7),5,rand(.035,.09));let x=-4,z=-2,y=height(s,x,z);rock(x,y,z,.8,2.8,.9,21);web(x,y+1.7,z+.95,.86);}
return {mesh:buffer(verts,9,[[0,3,0],[1,3,3],[2,1,6],[3,2,7]]),points:buffer(dust,6,[[0,3,0],[1,3,3]])};}
function buffer(arr,stride,attrs){let vao=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);for(let [i,n,o] of attrs){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,o*4)}gl.bindVertexArray(null);return {vao,n:arr.length/stride};}

const windVS=`#version 300 es
${common}
layout(location=0)in vec4 p;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;uniform int mode;uniform vec2 touch;uniform float touchPower;out vec3 world,rest;out float gust,seed;flat out int material;uniform int matId;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float wave(vec2 q){return .065*sin(q.x*2.1+q.y*.9-t*1.7)+.035*sin(q.y*4.3-q.x*.8+t*2.3);}
void main(){vec3 v=p.xyz*i0.w;vec3 anchor=i0.xyz;seed=i1.y;material=matId;gust=0.;rest=p.xyz;vec3 wi=vec3(0.);if(mode!=0&&mode!=3&&mode!=14)wi=raWind(anchor.xz,t,vec2(1.,.38),.23,.65);gust=wi.z;float h=clamp(p.w,0.,1.);v.xz=rot(i1.x)*v.xz;
if(mode==1){v=raBend(v,wi,h,i1.z*i0.w,.55+seed*.8);vec2 delta=anchor.xz-touch;float f=exp(-dot(delta,delta)*.75)*touchPower;v.xz+=delta*f*h*h*.32;v.y-=f*h*h*.13;}
if(mode==2){v.z+=h*(.13+gust*.28)*sin(t*3.5-p.x*3.8+seed*6.28)+h*h*wi.y*.65;v.y+=h*.07*sin(t*2.8-p.x*2.5);}
if(mode==3){v.y+=wave(v.xz+anchor.xz);}
if(mode==4){float a=.12*sin(t*1.9+seed*6.28)+wi.x*.22;v.xy=rot(a)*v.xy;v.yz=rot(.10*sin(t*1.5+seed*5.))*v.yz;}
if(mode==5||mode==6){if(mode==6){v.z+=h*(.12+gust*.18)*sin(t*2.8+p.y*2.1+p.x*2.5)+h*h*.15;}v.yz=rot(.08*sin(t*1.7))*v.yz;v.xy=rot(.045*sin(t*1.3))*v.xy;anchor.x+=2.3*sin(t*.19);anchor.y+=wave(anchor.xz);}
if(mode==7){float life=fract(t*i1.z+seed);anchor.y+=life*i1.w;anchor.x+=life*(1.5+wi.x*4.);anchor.z+=life*.7;v*=sin(life*3.14159);gust=life;}
if(mode==8){v.y+=abs(v.x)*sin(t*8.+seed*6.28)*.8;anchor.x+=sin(t*.24+seed*6.28)*3.;anchor.z+=cos(t*.24+seed*6.28)*2.;anchor.y+=.4*sin(t*.6+seed*9.);}
if(mode==9){float a=t*.8+seed*6.283;anchor.x+=cos(a)*i1.z;anchor.y+=sin(a)*i1.z;v*=.75+.25*sin(t*4.+seed*22.);}
if(mode==10){float a=sin(t*2.2+p.x*2.5)*.09;v.y+=h*a;v.z+=h*wi.y*.12;}
if(mode==11){float f=fract(seed+t*i1.z);anchor.y-=f*i1.w;anchor.x+=f*.35;v*=sin(f*3.14159);gust=f;}
if(mode==12){anchor.x+=2.3*sin(t*.19);anchor.x-=fract(seed+t*.43)*2.5;anchor.z+=sin(seed*32.)*fract(seed+t*.43)*.8;anchor.y+=wave(anchor.xz);v*=sin(fract(seed+t*.43)*3.14159);}
if(mode==13){v.y+=h*(.12+gust*.22)*sin(t*3.+seed*8.);v.x+=h*.13*sin(t*2.1+seed*6.);anchor.y+=.13*sin(t*1.4+seed*20.);anchor.x+=.35*sin(t*.7+seed*6.);}
if(mode==14){anchor.x+=4.*sin(t*.055+seed*4.);anchor.z+=1.8*sin(t*.04+seed*6.);v.xz*=1.+.08*sin(t*.17+seed*5.);}
if(mode==15){float f=fract(t*i1.z+seed);anchor.y-=f*i1.w;anchor.x+=f*(1.+wi.x*3.);anchor.z+=.3*sin(f*12.+seed*5.);v.xy=rot(f*10.+seed*6.)*v.xy;v*=sin(f*3.14159);}
if(mode==16){float a=t*.58+.12*sin(t*.7)+gust*.15;v.xy=rot(a)*v.xy;}
if(mode==17){v.xz+=h*.08*vec2(sin(t*7.+p.y*8.),cos(t*6.+p.y*7.));v.y*=1.+h*.12*sin(t*8.+seed*5.);}
world=v+anchor;gl_Position=project(world);}`;
const windFS=`#version 300 es
${common}
in vec3 world,rest;in float gust,seed;flat in int material;out vec4 o;uniform sampler2D windGlyphs;
vec3 palette(int m){if(m==1)return vec3(.21,.35,.18);if(m==2)return vec3(.34,.56,.20);if(m==3)return vec3(.19,.39,.23);if(m==4)return vec3(.30,.20,.12);if(m==5)return vec3(.54,.52,.39);if(m==6)return vec3(.24,.38,.37);if(m==7)return vec3(.09,.33,.37);if(m==8)return vec3(.74,.63,.39);if(m==9)return vec3(.64,.26,.17);if(m==10)return vec3(.29,.19,.12);if(m==11)return vec3(1.,.63,.19);if(m==12)return vec3(.68,.79,.64);if(m==13)return vec3(.59,.44,.64);if(m==14)return vec3(.19,.79,.69);if(m==15)return vec3(.63,.67,.58);if(m==16)return vec3(.80,.48,.20);if(m==17)return vec3(.39,.31,.25);if(m==18)return vec3(.58,.67,.61);return vec3(.34,.45,.47);}
void main(){vec3 n=normalize(cross(dFdx(world),dFdy(world)));if(n.y<0.&&material!=8&&material!=9)n=-n;float light=.47+.53*abs(dot(n,normalize(vec3(-.55,.85,.38))));vec3 col=palette(material);float r=raHash(floor((material==1||material==7?world:rest)*5.3).xz+floor(rest.y*5.3)*3.91+seed);int glyph=1+int(r*3.);float cloud=raNoise(world.xz*.11-vec2(t*.045,t*.018));light*=.78+.22*cloud;
if(material==1){float f=raNoise(world.xz*.55);col=mix(vec3(.11,.23,.12),vec3(.33,.42,.17),f);glyph=r>.7?13: (r>.4?12:1);}
if(material==2||material==3){col*=.76+.35*clamp(rest.y,0.,1.)+.24*gust;glyph=r>.7?13:(r>.4?9:12);}
if(material==4||material==10||material==17){glyph=r>.6?9:8;col*=.8+.22*r;}
if(material==5||material==6){float seam=step(.87,fract(world.y*2.6))+step(.94,fract(world.x*1.4+floor(world.y*2.6)*.5));col*=1.-.24*min(seam,1.);glyph=r>.6?8:3;}
if(material==7){float bank=3.+.65*sin(world.x*.26)+.27*sin(world.x*.8);float shore=max(0.,bank-abs(world.z));float depth=.46;float ca=lsBottomLight(world.xz,t,vec2(.10,.025),.4,depth,1.);float foam=lsShoreFoam(shore,world.xz,t,vec2(.10,.025),.4);float fres=pow(1.-abs(dot(normalize(eye-world),n)),3.);col=mix(vec3(.035,.23,.25),sky(reflect(-normalize(eye-world),n)),.15+.48*fres);col+=vec3(.34,.65,.57)*ca*.72+vec3(.25,.45,.40)*lsGlint(world.xz,t,vec2(.10,.025),.4)*.23;col=mix(col,vec3(.69,.85,.78),foam*.74);glyph=foam>.29?7: (ca>.27?4:2);light=1.;}

if(material==8||material==9){glyph=r>.5?8:3;col*=.80+.2*gust+.15*sin(rest.x*9.);}
if(material==11||material==14||material==16){light=1.;col*=.8+.2*sin(t*5.+seed*28.);glyph=7;}
if(material==12){glyph=r>.5?4:2;light=1.;col*=.75+.25*gust;}
if(material==13){glyph=6;col*=.8+.3*r;}
if(material==15||material==18){glyph=r>.5?1:3;light=.8;col*=.65+.35*gust;}
float D=length(eye-world);vec3 pp=(material==7||material==1)?world:rest;vec2 uv=abs(n.y)>.6?pp.xz:abs(n.x)>abs(n.z)?pp.zy:pp.xy;float cell=max(.045,D*.004);vec2 f=fract(uv/cell);float ink=texture(windGlyphs,vec2((float(glyph)+f.x)/16.,1.-f.y)).r;col*=.84+.37*ink;float fog=1.-exp(-D*.0055);col=mix(col*light,haze(),fog*.85);o=vec4(clamp(col,0.,1.),1.);}`;
let windP;try{windP=prog(windVS,windFS)}catch(e){fail(e.message);return}
const windGlyph=document.createElement('canvas');windGlyph.width=512;windGlyph.height=48;let wg=windGlyph.getContext('2d');wg.fillStyle='black';wg.fillRect(0,0,512,48);wg.fillStyle='white';wg.font='bold 38px monospace';wg.textAlign='center';wg.textBaseline='middle';[...' .:-~=+*#|/,;v%o'].slice(0,16).forEach((s,i)=>wg.fillText(s,i*32+16,24));texture(2,512,48,windGlyph,false);
const windBatches=(()=>{let rng=5317;const rnd=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296,TAU=6.2831853;
const V=(x,y,z,w=0)=>[x,y,z,w];function tri(a,b,c,d){a.push(...b,...c,...d)}function quadM(a,b,c,d,e){tri(a,b,c,d);tri(a,b,d,e)}
function tube(a,A,B,r0,r1,seg=8,w0=0,w1=0){let dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=Math.hypot(dx,dy,dz)||1;let dir=[dx/l,dy/l,dz/l],u=norm(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=cross(dir,u);function P(C,r,k,w){let t=k*TAU/seg;return V(C[0]+r*(u[0]*Math.cos(t)+v[0]*Math.sin(t)),C[1]+r*(u[1]*Math.cos(t)+v[1]*Math.sin(t)),C[2]+r*(u[2]*Math.cos(t)+v[2]*Math.sin(t)),w)}for(let j=0;j<seg;j++)quadM(a,P(A,r0,j,w0),P(A,r0,j+1,w0),P(B,r1,j+1,w1),P(B,r1,j,w1));}
function box(a,x,y,z,w,h,d){let q=[V(x-w/2,y,z-d/2),V(x+w/2,y,z-d/2),V(x+w/2,y,z+d/2),V(x-w/2,y,z+d/2),V(x-w/2,y+h,z-d/2),V(x+w/2,y+h,z-d/2),V(x+w/2,y+h,z+d/2),V(x-w/2,y+h,z+d/2)];for(let f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])quadM(a,...f.map(i=>q[i]));}
function ell(a,x,y,z,rx,ry,rz,seg=9,rings=5,weight=0){function P(i,j){let p=i*Math.PI/rings,t=j*TAU/seg;let k=1+.08*Math.sin(j*9+i*5);return V(x+rx*Math.sin(p)*Math.cos(t)*k,y+ry*Math.cos(p),z+rz*Math.sin(p)*Math.sin(t)*k,weight)}for(let i=0;i<rings;i++)for(let j=0;j<seg;j++)quadM(a,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1));}
function norm(a){let l=Math.hypot(...a)||1;return a.map(x=>x/l)}function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}function dot(a,b){return a.reduce((s,x,i)=>s+x*b[i],0)}
const batches=[];function batch(v,m,mode=0,inst=[[0,0,0,1,0,.5,1,1]]){if(!v.length||!inst.length)return;let vao=gl.createVertexArray();gl.bindVertexArray(vao);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(inst.flat()),gl.STATIC_DRAW);for(let j=1;j<=2;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,4,gl.FLOAT,false,32,(j-1)*16);gl.vertexAttribDivisor(j,1)}batches.push({vao,n:v.length/4,count:inst.length,m,mode});}
const I=(x,y,z,s=1,yaw=0,seed=rnd(),strength=1,extra=1)=>[x,y,z,s,yaw,seed,strength,extra];
function bank(x){return 3.0+.65*Math.sin(x*.26)+.27*Math.sin(x*.8)}function river(x){return x<-12?-.8*Math.min(1,(-12-x)*1.8):0;}function land(x,z){let d=Math.abs(z)-bank(x);return river(x)+.28+Math.min(Math.max(d,0)*.38,1.25)+.26*Math.sin(x*.32)*Math.cos(z*.42)+.16*Math.sin(z*.83+x*.45);}
let ground=[],water=[],stone=[],wood=[],roof=[],light=[],dark=[],moss=[];for(let x=-25;x<25;x+=.32){let P=(a,k)=>V(a,river(a)+.025,k*bank(a));for(let j=0;j<16;j++)quadM(water,P(x,j/8-1),P(x+.32,j/8-1),P(x+.32,(j+1)/8-1),P(x,(j+1)/8-1));}batch(water,7,3);
// Tapered blades with multiple segments, not billboards.
let blade=[];for(let k=0;k<2;k++){let ang=k*2.4,ox=Math.cos(ang)*.065,oz=Math.sin(ang)*.065;for(let j=0;j<3;j++)tube(blade,[ox+j*j*.013,j*.31,oz],[ox+(j+1)*(j+1)*.013,(j+1)*.31,oz],.059*(1-j/3)+.004,.059*(1-(j+1)/3)+.004,3,j/3,(j+1)/3);}
let grass=[],reeds=[],flowers=[],ferns=[];for(let k=0;k<6800;k++){let x=(rnd()-.5)*46,z=(rnd()-.5)*35,d=Math.abs(z)-bank(x);if(d<.1||Math.abs(x+1)<1.5&&d<5||z<-7&&Math.abs(x)<6)continue;grass.push(I(x,land(x,z)-.025,z,.28+rnd()*.38,rnd()*TAU,rnd(),1.1));if(d<.6&&rnd()<.23)reeds.push(I(x,land(x,z),z,.85+rnd()*.48,rnd()*TAU,rnd(),.62));if(d>1&&rnd()<.042)flowers.push(I(x,land(x,z),z,.6+rnd()*.45,rnd()*TAU,rnd(),.56));if(d>2&&rnd()<.017)ferns.push(I(x,land(x,z),z,.8+rnd()*.6,rnd()*TAU,rnd(),.48));}batch(blade,2,1,grass);batch(blade,3,1,reeds);
let stem=[],petal=[];tube(stem,[0,0,0],[.05,.62,0],.028,.014,5,0,1);for(let k=0;k<5;k++){let a=k*TAU/5;ell(petal,.05+.10*Math.cos(a),.62,.10*Math.sin(a),.105,.048,.105,6,3,1)}ell(petal,.05,.65,0,.06,.05,.06,6,3,1);batch(stem,3,1,flowers);batch(petal,13,1,flowers);
let fern=[];for(let k=0;k<6;k++){let a=k*TAU/6;for(let j=0;j<5;j++){let f=j/5,g=(j+1)/5,P=f=>[Math.cos(a)*f*.57,Math.sin(f*2.2)*.47,Math.sin(a)*f*.57];tube(fern,P(f),P(g),.023,.01,4,f,g);let q=P(g);for(let side of [-1,1]){let tip=[q[0]+Math.cos(a+side*1.1)*.17*(1-f),q[1]+.035,q[2]+Math.sin(a+side*1.1)*.17*(1-f)];tube(fern,q,tip,.055*(1-f),.002,4,g,g)}}}batch(fern,3,1,ferns);
// Branching trees; leaf clusters pivot from branch tips; root static.
let leaf=[],treeInst=[];for(let i=0;i<11;i++){let a=i*2.4;ell(leaf,Math.cos(a)*.43, .26+Math.sin(i*2)*.24,Math.sin(a)*.43,.43,.35,.43,7,4,.85)}
for(let k=0;k<39;k++){let x=(rnd()-.5)*43,z=(rnd()<.55?1:-1)*(6+rnd()*10);if(Math.abs(x)<7&&z<0||Math.abs(x+1)<2)continue;let y=land(x,z),h=2.3+rnd()*2.2;let top=[x+.24,y+h,z+.1];tube(wood,[x,y,z],top,.24,.08,9);for(let j=0;j<5;j++){let a=j*TAU/5+k,bb=[x+Math.cos(a)*h*.29,y+h*(.72+rnd()*.22),z+Math.sin(a)*h*.29];tube(wood,[x,y+h*.5,z],bb,.10,.027,6);treeInst.push(I(...bb,.68+rnd()*.42,rnd()*TAU,rnd(),.38));}treeInst.push(I(...top,1.1,rnd()*TAU,rnd(),.3));}batch(leaf,3,1,treeInst);
// Limestone village, roofs, real arch openings, crenellations, window frames.
function arch(a,x,y,z,r,thick,depth){for(let j=0;j<20;j++){let a0=j*Math.PI/20,a1=(j+1)*Math.PI/20;let P=(rad,ang,k)=>V(x+rad*Math.cos(ang),y+rad*Math.sin(ang),z+k*depth/2);let A=P(r,a0,-1),B=P(r,a1,-1),D=P(r+thick,a0,-1),E=P(r+thick,a1,-1),F=P(r,a0,1),G=P(r,a1,1),H=P(r+thick,a0,1),J=P(r+thick,a1,1);quadM(a,A,B,E,D);quadM(a,F,H,J,G);quadM(a,A,F,G,B);quadM(a,D,E,J,H);}}
function house(x,z,s){let y=land(x,z),w=2.4*s,d=2*s,h=2.1*s;box(stone,x,y,z,w,h,d);let ridge=y+h+.95*s;for(let side of [-1,1]){quadM(roof,V(x-w*.59,y+h,z+side*d*.62),V(x+w*.59,y+h,z+side*d*.62),V(x+w*.59,ridge,z),V(x-w*.59,ridge,z));for(let j=0;j<11;j++){let xx=x-w*.57+j*w*.114;tube(roof,[xx,y+h,z+side*d*.62],[xx,ridge,z],.025,.023,4)}}for(let side of [-1,1])tri(stone,V(x+side*w/2,y+h,z-d/2),V(x+side*w/2,y+h,z+d/2),V(x+side*w/2,ridge,z));box(wood,x,y,z+d*.502,.62*s,1.23*s,.04);for(let side of [-1,1]){box(dark,x+side*w*.28,y+h*.43,z+d*.51,.48*s,.64*s,.06);box(light,x+side*w*.28,y+h*.48,z+d*.54,.32*s,.47*s,.06);box(wood,x+side*w*.28,y+h*.46,z+d*.57,.04,.57*s,.06);}box(stone,x+w*.28,y+h+.45*s,z,.36*s,.8*s,.36*s);return [x+w*.28,y+h+1.25*s,z];}
const chimneys=[house(-6,-8,1.1),house(4,-9,1.1),house(8,-7,.82),house(-9,7,.82)];
let gateY=land(0,-9);for(let x of [-2.5,2.5]){box(stone,x,gateY,-11,1.75,5.2,2.2);for(let j=0;j<4;j++)box(stone,x-.65+j*.43,gateY+5.2,-10.04,.27,.42,.45);for(let j=0;j<3;j++){box(dark,x,gateY+1.1+j*1.3,-9.88,.28,.62,.04);box(light,x,gateY+1.17+j*1.3,-9.85,.16,.44,.04)}tube(roof,[x,gateY+5.6,-11],[x,gateY+7.2,-11],1.25,.015,8);}arch(stone,0,gateY+2.5,-10,1.52,.52,.9);for(let x of [-1.79,1.79])box(stone,x,gateY,-10,.52,2.5,.9);box(stone,0,gateY+4.6,-10,3.2,.45,.9);
// Walkway spans the river, curved planks, stone piers and hanging lamps.
let bridge=[],rope=[];for(let j=0;j<34;j++){let z=-5.3+j*.32,y=1.1+.68*Math.sin(Math.PI*(z+5.3)/10.6);box(bridge,-1,y,z,1.55,.13,.30);for(let side of [-1,1])if(j%4===0){box(wood,-1+side*.79,y+.1,z,.10,.70,.10);}if(j<33){let zz=z+.32,yy=1.1+.68*Math.sin(Math.PI*(zz+5.3)/10.6);for(let side of [-1,1])tube(rope,[-1+side*.79,y+.65,z],[-1+side*.79,yy+.65,zz],.035,.035,5,Math.sin((j%4)*Math.PI/4),Math.sin(((j+1)%4)*Math.PI/4));}}batch(bridge,10);batch(rope,4,10);for(let z of [-4.6,4.6]){box(stone,-1,-.3,z,1.9,1.6,.8);for(let x of [-1.85,-.15])tube(wood,[x,1.2,z],[x,3.1,z],.08,.055,7);tube(wood,[-1.85,3.1,z],[-.15,3.1,z],.065,.065,7);}
let lantern=[],flame=[];tube(lantern,[0,0,0],[0,-.29,0],.025,.025,5);for(let k=0;k<6;k++){let a=k*TAU/6;let x=Math.cos(a)*.15,z=Math.sin(a)*.15;tube(lantern,[x,-.29,z],[x*.75,-.63,z*.75],.023,.018,5)}tube(lantern,[0,-.22,0],[0,-.32,0],.025,.19,6);tube(lantern,[0,-.63,0],[0,-.70,0],.15,.055,6);ell(flame,0,-.46,0,.09,.14,.09,7,4);let lamps=[I(-1,3.1,-4.6),I(-1,3.1,4.6),I(-3,gateY+3,-9),I(3,gateY+3,-9)];batch(lantern,10,4,lamps);batch(flame,11,4,lamps);
// Flag and banner are anchored at their poles, deform only free edges.
let flag=[];for(let x=0;x<14;x++)for(let y=0;y<6;y++){let P=(a,b)=>V(a/14*1.75,-b/6*.79+Math.sin(a/14*2.5)*.09,.04*Math.sin(b),a/14);quadM(flag,P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1));}let flags=[];for(let x of [-2.5,2.5]){tube(wood,[x,gateY+6.5,-11],[x,gateY+8.2,-11],.037,.027,6);flags.push(I(x,gateY+8.15,-11,1,0,rnd()));}for(let z of [4.6,-4.6])flags.push(I(-1.85,3.08,z,.6,0,rnd()));batch(flag,9,2,flags);
// A sailing boat: curved hull, ribs, deck, mast, rigging and wind-filled sails.
let hull=[],deck=[],mast=[],sail=[];function hullP(j,k){let f=j/18,xx=(f-.5)*3.8,rr=Math.pow(Math.sin(f*Math.PI),.65),a=k/8*Math.PI;return V(xx,-.08-Math.sin(a)*.49*rr,.68*Math.cos(a)*rr)}for(let j=0;j<18;j++)for(let k=0;k<8;k++)quadM(hull,hullP(j,k),hullP(j+1,k),hullP(j+1,k+1),hullP(j,k+1));for(let j=0;j<18;j++){let A=hullP(j,0),B=hullP(j+1,0),D=hullP(j,8),E=hullP(j+1,8);quadM(deck,V(A[0],-.04,A[2]),V(B[0],-.04,B[2]),V(E[0],-.04,E[2]),V(D[0],-.04,D[2]));}tube(mast,[0,-.05,0],[0,3.0,0],.075,.035,8);tube(mast,[-.95,2.7,0],[.95,2.7,0],.035,.035,6);for(let x of [-1.6,1.6])tube(mast,[x,.05,0],[0,2.95,0],.018,.018,5);for(let j=0;j<18;j++)for(let k=0;k<14;k++){let P=(a,b)=>{let u=a/18,v=b/14;return V((u-.5)*1.8*(.8+.2*Math.sin(v*Math.PI)),.53+v*2.17,.48*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),Math.sin(v*Math.PI)*Math.sin(u*Math.PI))};quadM(sail,P(j,k),P(j+1,k),P(j+1,k+1),P(j,k+1))}const boat=[I(7,.26,.1,1,0,.27)];batch(hull,10,5,boat);batch(deck,8,5,boat);batch(mast,4,5,boat);batch(sail,8,6,boat);
// Natural rocky cascade and animated droplets, foamy wake.
for(let k=0;k<34;k++){let x=-12.5+rnd()*2.2,z=(rnd()-.5)*9;if(Math.abs(z)<bank(x)*.8)continue;ell(stone,x,river(x)+.05,z,.45+rnd()*.6,.35+rnd()*.7,.4+rnd()*.6,7,4)}let fall=[];for(let j=0;j<20;j++){let z=-2.4+j*.24;quadM(fall,V(-12.0,0,z),V(-12.0,0,z+.22),V(-12.64,-.83,z+.22),V(-12.64,-.83,z));}batch(fall,12,3);
let drop=[];ell(drop,0,0,0,.045,.16,.045,5,3);let droplets=[];for(let j=0;j<240;j++)droplets.push(I(-12.25-rnd()*.35,.15,-2.3+rnd()*4.6,.6+rnd(),0,rnd(),.9+rnd()*.6,1.1));batch(drop,12,11,droplets);let wake=[];ell(wake,0,0,0,.16,.035,.09,6,3);let wakes=[];for(let j=0;j<80;j++)wakes.push(I(5.6,.12,(rnd()-.5)*.85,.8+rnd()*.7,0,rnd()));batch(wake,12,12,wakes);
// Floating dust, pollen, sparks, smoke and cloud wisps; independent lifetimes.
let mote=[];ell(mote,0,0,0,.07,.07,.07,5,3);let pollen=[],fireflies=[],smoke=[],mist=[],sparks=[];for(let j=0;j<130;j++){let x=(rnd()-.5)*30,z=5+rnd()*9;pollen.push(I(x,land(x,z)+.1,z,.45+rnd()*.7,0,rnd(),.13+rnd()*.2,1.4));fireflies.push(I(x,land(x,z)+.05,z,.6,0,rnd(),.22,2));}batch(mote,16,7,pollen);batch(mote,14,7,fireflies);let puff=[];ell(puff,0,0,0,.23,.26,.23,7,4);for(let A of chimneys)for(let j=0;j<22;j++)smoke.push(I(...A,.8+rnd()*.9,0,rnd(),.18+rnd()*.09,2.2));batch(puff,15,7,smoke);for(let j=0;j<80;j++)mist.push(I(-13.4,.0,(rnd()-.5)*5,.7+rnd()*.65,0,rnd(),.25,1.3));batch(puff,12,7,mist);
// Ancient luminous ring with carved stone segments and orbiting motes.
let px=10,pz=7,py=land(px,pz)+1.55;for(let j=0;j<18;j++){let a=j*TAU/18,b=(j+1)*TAU/18;let P=(r,k,z)=>V(px+r*Math.cos(k),py+r*Math.sin(k),pz+z);quadM(stone,P(1.22,a,-.18),P(1.22,b,-.18),P(1.55,b,-.18),P(1.55,a,-.18));quadM(stone,P(1.22,a,.18),P(1.55,a,.18),P(1.55,b,.18),P(1.22,b,.18));quadM(stone,P(1.22,a,-.18),P(1.22,a,.18),P(1.22,b,.18),P(1.22,b,-.18));quadM(stone,P(1.55,a,-.18),P(1.55,b,-.18),P(1.55,b,.18),P(1.55,a,.18));}let rune=[];ell(rune,0,0,0,.08,.08,.09,6,3);let runes=[];for(let j=0;j<38;j++)runes.push(I(px,py,pz+.22,.8+rnd()*.6,0,j/38,1.05+rnd()*.12));batch(rune,14,9,runes);for(let j=0;j<30;j++)sparks.push(I(px,py-.8,pz,.7,0,rnd(),.4,1.7));batch(mote,14,7,sparks);
// Birds with hinged wing meshes; fish and underwater plants use local flex.
let bird=[],body=[];ell(body,0,0,0,.12,.09,.23,7,4);for(let side of [-1,1]){tri(bird,V(0,0,.06),V(side*.52,.035,-.12),V(side*.26,0,.19));tri(bird,V(0,0,.06),V(side*.26,0,.19),V(0,0,.22));}let birds=[];for(let j=0;j<12;j++)birds.push(I(-11+j*1.25,5+rnd()*2.5,-1+rnd()*3,.7+rnd()*.25,0,rnd()));batch(bird,12,8,birds);batch(body,12,8,birds);
let fish=[];ell(fish,0,0,0,.28,.09,.065,8,4,0);tri(fish,V(-.2,0,0,.3),V(-.43,.13,0,1),V(-.43,-.13,0,1));let fishes=[];for(let j=0;j<15;j++)fishes.push(I(-8+j*.72,-.06,-1.9+rnd()*1.5,.8,0,rnd()));batch(fish,16,13,fishes);
// Floating clouds, falling autumn leaves and spinning windmill sails.
let cloudMesh=[],clouds=[];for(let j=0;j<7;j++)ell(cloudMesh,(j-3)*.68,.14*Math.sin(j*2),.3*Math.cos(j*3),.85,.26+.12*Math.sin(j*2),.52,8,4);for(let j=0;j<8;j++)clouds.push(I(-20+j*6,9.5+rnd()*3,-20-rnd()*4,1.4+rnd()*.8,0,rnd()));batch(cloudMesh,18,14,clouds);
let autumn=[];ell(autumn,0,0,0,.115,.025,.055,7,3);let leaves=[];for(let a of treeInst)if(rnd()<.35)for(let j=0;j<3;j++)leaves.push(I(a[0],a[1],a[2],.8+rnd(),0,rnd(),.19+rnd()*.12,2.2));batch(autumn,16,15,leaves);
let mx=-8,mz=-7,my=land(mx,mz);tube(stone,[mx,my,mz],[mx,my+3.3,mz],.86,.55,10);tube(roof,[mx,my+3.25,mz],[mx,my+4.05,mz],.68,.015,10);let mill=[],millCloth=[];for(let j=0;j<4;j++){let a=j*TAU/4,dx=Math.cos(a),dy=Math.sin(a);tube(mill,[0,0,0],[dx*1.55,dy*1.55,0],.038,.025,5);for(let k=0;k<5;k++){let r=.3+k*.24;let P=(f,w)=>V(dx*f-dy*w,dy*f+dx*w,0);quadM(millCloth,P(r,0),P(r+.23,0),P(r+.23,.32),P(r,.32));tube(mill,[dx*r,dy*r,0],[dx*r-dy*.34,dy*r+dx*.34,0],.018,.018,4);}}let millAnchor=[I(mx,my+2.7,mz+.74)];batch(mill,4,16,millAnchor);batch(millCloth,8,16,millAnchor);
let torch=[],torchFlame=[];for(let x of [8.3,11.7])tube(wood,[x,land(x,pz),pz],[x,land(x,pz)+1.05,pz],.06,.065,6);ell(torch,0,0,0,.15,.10,.15,7,4);for(let k=0;k<3;k++)tube(torchFlame,[0,0,0],[.03*k,.30+k*.06,0],.09,.005,5,0,1);let torches=[I(8.3,land(8.3,pz)+1.06,pz),I(11.7,land(11.7,pz)+1.06,pz)];batch(torch,10,0,torches);batch(torchFlame,11,17,torches);

// Rock strata and distant mountain silhouettes, canopy detail.
for(let j=0;j<43;j++){let x=-24+rnd()*48,z=-18-rnd()*6;ell(stone,x,-.7,z,2+rnd()*2.6,2+rnd()*5,2+rnd()*2,7,4);}batch(stone,5);batch(wood,4);batch(roof,6);batch(dark,17);batch(light,11);

return batches;})();

const centers=[[44,0],[37,-40],[-37,-40],[-44,0],[0,44]];
const smooth=(a,b,x)=>{let f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)};
function bankW(x){return 3+.65*Math.sin(x*.26)+.27*Math.sin(x*.8)}
function riverW(x){return x<-12?-.8*Math.min(1,(-12-x)*1.8):0;}
function meadow(x,z){let d=Math.abs(z)-bankW(x);return d<0?riverW(x)-.46:riverW(x)+.28+Math.min(Math.max(d,0)*.38,1.25)+.26*Math.sin(x*.32)*Math.cos(z*.42)+.16*Math.sin(z*.83+x*.45)}
function globalHeight(x,z){let total=0,hs=0,closest=1e9,bi=0;for(let i=0;i<5;i++){let dx=x-centers[i][0],dz=z-centers[i][1],d=Math.hypot(dx,dz);if(d<closest){closest=d;bi=i}let k=1/Math.pow(Math.max(5,d),5);total+=k;hs+=height(i,dx,dz)*k;}let h=hs/total;let dx=x-centers[bi][0],dz=z-centers[bi][1];h=mix(height(bi,dx,dz),h,smooth(14,23,closest));let cw=1-smooth(0,9,Math.max(Math.abs(x)-24.8,Math.abs(z)-19.8));h=mix(h,meadow(x,z),cw);
// natural river links the village to the eastern coast; a taper closes the upstream end.
if(x>24.5&&x<44){let width=mix(bankW(x),3.6,smooth(26,40,x));let r=Math.abs(z);let v=(1-smooth(width-.7,width+.8,r))*smooth(24.5,27,x)*(1-smooth(39,44,x));h=mix(h,-.52,v)}
let a=Math.atan2(z,x),edge=77+4*Math.sin(a*3.1+.6)+2.8*Math.sin(a*7.);let rim=smooth(edge-7,edge+5,Math.hypot(x,z));return mix(h,-2.7+.12*Math.sin(x*.3)*Math.cos(z*.4),rim);}
function landMap(){verts=[];const step=1.0,min=-100,max=100;let N=Math.round((max-min)/step),hh=new Float32Array((N+1)*(N+1));let id=(i,j)=>i*(N+1)+j;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)hh[id(i,j)]=globalHeight(min+i*step,min+j*step);let P=(i,j)=>[min+i*step,hh[id(i,j)],min+j*step],nn=(i,j)=>norm([hh[id(Math.max(0,i-1),j)]-hh[id(Math.min(N,i+1),j)],step*2,hh[id(i,Math.max(0,j-1))]-hh[id(i,Math.min(N,j+1))]]);for(let i=0;i<N;i++)for(let j=0;j<N;j++){let a=P(i,j),b=P(i,j+1),c=P(i+1,j+1),d=P(i+1,j);let z=[0,0],na=nn(i,j),nb=nn(i,j+1),nc=nn(i+1,j+1),nd=nn(i+1,j);tri(a,b,c,26,z,z,z,[na,nb,nc]);tri(a,c,d,26,z,z,z,[na,nc,nd]);}let mesh=buffer(verts,9,[[0,3,0],[1,3,3],[2,1,6],[3,2,7]]);verts=[];return mesh;}
function riverLink(){verts=[];for(let x=24.8;x<44;x+=.32){let X=Math.min(44,x+.32);for(let i=0;i<18;i++){let P=(x,k)=>[x,.025,(k/9-1)*mix(bankW(x),3.6,smooth(26,40,x))];let A=P(x,i),B=P(X,i),C=P(X,i+1),D=P(x,i+1);let aux=p=>{let d=Math.max(0,-globalHeight(p[0],p[2]));return [d*.65,d]};quad(A,B,C,D,1,aux(A),aux(B),aux(C),aux(D));}}let mesh=buffer(verts,9,[[0,3,0],[1,3,3],[2,1,6],[3,2,7]]);verts=[];return mesh;}
function oceanMesh(){verts=[];const N=144,steps=42;for(let j=0;j<steps;j++){let a=57+j*2.2,b=a+2.2;for(let k=0;k<N;k++){let A=TAU*k/N,B=TAU*(k+1)/N;let P=(r,t)=>[Math.cos(t)*r,-1.15,Math.sin(t)*r];let p=P(a,A),q=P(b,A),r=P(b,B),u=P(a,B);let aux=p=>{let d=Math.max(0,-1.15-globalHeight(p[0],p[2]));return [d*.7,d]};quad(p,q,r,u,1,aux(p),aux(q),aux(r),aux(u));}}let m=buffer(verts,9,[[0,3,0],[1,3,3],[2,1,6],[3,2,7]]);verts=[];return m;}
const mapMesh=landMap(),linkMesh=riverLink(),ocean=oceanMesh();
const worlds=Array.from({length:5},(_,i)=>makeScene(i));verts=[];dust=[];
let time=0,last=0,drag=false,px=0,py=0,az=0,tilt=0,raf=0,scale=1,ema=16,frameCount=0,overview=false,manual=0,zoom=1;
const empty=gl.createVertexArray();
function resize(){let d=Math.min(devicePixelRatio||1,1.4)*scale;canvas.width=Math.max(1,Math.round(canvas.clientWidth*d));canvas.height=Math.max(1,Math.round(canvas.clientHeight*d));gl.viewport(0,0,canvas.width,canvas.height)}resize();addEventListener('resize',resize);
let downAt=0,moved=false,lastTap=0;canvas.addEventListener('pointerdown',e=>{drag=true;px=e.clientX;py=e.clientY;downAt=performance.now();moved=false;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(drag){let dx=e.clientX-px,dy=e.clientY-py;if(Math.abs(dx)+Math.abs(dy)>3)moved=true;az+=dx*.006;tilt=Math.max(-6,Math.min(18,tilt+dy*.04));px=e.clientX;py=e.clientY}});canvas.addEventListener('pointerup',()=>{drag=false;if(!moved&&performance.now()-downAt<350){let n=performance.now();if(n-lastTap<330){overview=!overview;lastTap=0}else lastTap=n}});canvas.addEventListener('pointercancel',()=>drag=false);
canvas.addEventListener('wheel',e=>{zoom=Math.max(.65,Math.min(2.8,zoom*Math.exp(e.deltaY*.001)));e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='KeyM'){overview=!overview;e.preventDefault()}if(e.code==='ArrowRight'){manual+=1;overview=false;}if(e.code==='ArrowLeft'){manual-=1;overview=false;}});
function loc(o,k){return k in o.u?o.u[k]:(o.u[k]=gl.getUniformLocation(o.p,k))}
function uniforms(o,s,eye,fw,rt,up,lens,org=[0,0]){gl.useProgram(o.p);gl.uniform1f(loc(o,'t'),time);gl.uniform1i(loc(o,'scene'),s);gl.uniform2f(loc(o,'res'),canvas.width,canvas.height);gl.uniform1f(loc(o,'lens'),lens);gl.uniform1f(loc(o,'fade'),0);gl.uniform2fv(loc(o,'origin'),org);gl.uniform3fv(loc(o,'eye'),eye);gl.uniform3fv(loc(o,'fw'),fw);gl.uniform3fv(loc(o,'rt'),rt);gl.uniform3fv(loc(o,'up'),up);gl.uniform1i(loc(o,'uCausticAtlas'),0);gl.uniform1i(loc(o,'glyphs'),1);gl.uniform1i(loc(o,'windGlyphs'),2);}
const shots=[
 [[0,145,105],[0,0,0]],[[14,11,15],[0,1.7,0]],[[5,5,10],[3,1.2,4]],[[10,6,7],[7,1.0,0]],[[25,11,14],[25,0,0]],
 ...centers.slice(0,1).flatMap(([x,z])=>[[[x+8,9,z+12],[x,.8,z]],[[x-7,5.5,z+9],[x,.6,z-1]]]),
 ...centers.slice(1,4).flatMap(([x,z])=>[[[x+18,16,z+17],[x,.8,z]],[[x+7,6.5,z+10],[x,.8,z-1]]]),
 ...centers.slice(4).flatMap(([x,z])=>[[[x+11,10,z+13],[x,.8,z]],[[x+5,4.5,z+8],[x,1.4,z-2]]]),
 [[0,145,105],[0,0,0]]];
function drawMesh(m){gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n)}
function render(now){if(last){let dt=(now-last)/1000;time+=Math.min(.1,dt);ema=ema*.97+dt*1000*.03;}last=now;if(++frameCount%120===0){if(ema>32&&scale>.6){scale=Math.max(.6,scale*.87);resize()}else if(ema<18&&scale<1){scale=Math.min(1,scale*1.04);resize()}}let portrait=canvas.width<canvas.height;let u=Math.max(0,time-4)/10+manual;let k=((Math.floor(u)%(shots.length-1))+(shots.length-1))%(shots.length-1),f=u-Math.floor(u);f=f*f*(3-2*f);let lerp=(a,b)=>a.map((v,i)=>mix(v,b[i],f));let E=lerp(shots[k][0],shots[k+1][0]),target=lerp(shots[k][1],shots[k+1][1]);let travel=Math.hypot(shots[k+1][1][0]-shots[k][1][0],shots[k+1][1][2]-shots[k][1][2]);if(travel>25)E[1]+=Math.sin(f*Math.PI)*Math.min(25,travel*.32);if(overview){E=[0,145,105];target=[0,0,0]}
let delta=sub(E,target),dist=Math.hypot(...delta);if(portrait){let fac=dist>60?1.55:1.23;delta=mul(delta,fac);}delta=mul(delta,zoom);let x=delta[0],z=delta[2];delta[0]=x*Math.cos(az)+z*Math.sin(az);delta[2]=z*Math.cos(az)-x*Math.sin(az);delta[1]=Math.max(2.2,delta[1]+tilt);E=add(target,delta);let F=norm(sub(target,E)),Rt=norm(cross(F,[0,1,0])),Up=cross(Rt,F),lens=portrait?1.05:1.55;let high=E[1]>48;
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(.1,.2,.3,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);uniforms(skyP,0,E,F,Rt,Up,lens);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 uniforms(world,0,E,F,Rt,Up,lens);drawMesh(mapMesh);drawMesh(ocean);drawMesh(linkMesh);
 // draw all map regions with a single shared depth buffer; cull only beyond view.
 const visible=(c,r)=>{let d=sub([c[0],1,c[1]],E);let dep=dot3(d,F),side=Math.abs(dot3(d,Rt));return dep+r>0&&side<Math.max(0,dep)*canvas.width/canvas.height/lens+r;};
 function dot3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
 for(let i=0;i<5;i++)if(visible(centers[i],21)){uniforms(world,i,E,F,Rt,Up,lens,centers[i]);drawMesh(worlds[i].mesh)}
 if(visible([0,0],37)){uniforms(windP,0,E,F,Rt,Up,lens);gl.uniform2f(loc(windP,'touch'),3,7);gl.uniform1f(loc(windP,'touchPower'),drag?.8:0);for(const b of windBatches){gl.uniform1i(loc(windP,'matId'),b.m);gl.uniform1i(loc(windP,'mode'),b.mode);gl.bindVertexArray(b.vao);let cnt=b.count;if(b.mode===1&&cnt>1000)cnt=Math.floor(cnt*(high?.20:scale<.8?.65:1));gl.drawArraysInstanced(gl.TRIANGLES,0,b.n,cnt)}}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let i=0;i<5;i++)if(visible(centers[i],22)){uniforms(particles,i,E,F,Rt,Up,lens,centers[i]);let obj=worlds[i].points;gl.bindVertexArray(obj.vao);gl.drawArrays(gl.POINTS,0,obj.n)}gl.depthMask(true);raf=requestAnimationFrame(render);
}
function resume(){cancelAnimationFrame(raf);last=0;if(!document.hidden)raf=requestAnimationFrame(render)}document.addEventListener('visibilitychange',resume);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);fail('WebGL context lost')});canvas.addEventListener('webglcontextrestored',()=>location.reload());resume();
})();