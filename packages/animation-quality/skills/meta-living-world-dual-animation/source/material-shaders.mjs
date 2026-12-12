import {livingSurfacesGLSL} from "./surfaces.mjs";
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

export {common,vs,fs,sv,sf,pv,pf,windVS,windFS};
