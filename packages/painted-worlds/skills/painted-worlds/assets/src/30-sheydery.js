/* PaintedStrokes — шейдеры: кисти, мазок, поверхность, земля, небо, вода, трава, холст.
   Ключевого слова flat здесь нет нарочно: на iPhone оно заставляет переписывать каждый вызов рисования. Значения одного мазка и так одинаковы в трёх его вершинах, номер кисти округляется. */
(function (root) {
'use strict';
const PS = root.__PS;
const NOISE = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.03+17.1;a*=.5;}return v/.9375;}
`;
/* 16 кистей: R наклон краски вдоль, G форма, B тон щетины, A наклон поперёк. Рисуются видеокартой один раз при старте. */
const KISTI = `precision highp float;in vec2 vUv;out vec4 oC;${NOISE}
vec3 k(int id,vec2 u){float y=u.y*2.-1.,ay=abs(y),s=float(id)*17.3+3.;
  float f1=vn(vec2(u.x*1.5+s,u.y*22.+s)),f2=vn(vec2(u.x*3.1+s*2.,u.y*54.)),br=f1*.65+f2*.35,low=vn(vec2(u.x*1.4+s*3.,u.y*4.5+s)),m=0.,h=0.,t=br;
  if(id<=2){float dry=id==1?.5:id==0?.24:.05;float wob=(vn(vec2(u.x*6.+s,1.))-.5)*.16;
    float st=smoothstep(.012,.05+.07*f1,u.x),en=smoothstep(.0,.10+.16*br,.985-u.x-.2*dry*f2);
    float w=id==2?pow(max(0.,1.-pow(abs(u.x*2.-1.),2.8)),.5)*.95:.9;float sd=smoothstep(w,w-.13,ay+wob);
    m=st*en*sd;m*=smoothstep(dry*.7*smoothstep(.3,1.,u.x)+dry*.3*smoothstep(.5,1.,ay),dry*.7*smoothstep(.3,1.,u.x)+.24,br+.16);
    h=.6*br+.42*smoothstep(.5,.82,ay)*smoothstep(1.02,.88,ay)+.6*smoothstep(.70,.88,u.x)*smoothstep(1.,.92,u.x);t=mix(br,low,.5);}
  else if(id<=4){float sk=(u.x-.5)*(id==3?.18:-.16),wob=(vn(vec2(u.x*4.+s,2.))-.5)*.10;float yy=y+sk+wob;
    m=smoothstep(.02,.045,u.x+.02*f2)*smoothstep(0.,.05+.12*f1*f1,.975-u.x)*smoothstep(.90,.82,abs(yy));m*=smoothstep(.10,.26,low+f1*.35+(1.-u.x)*.5);
    h=.16*br+.9*smoothstep(.55,.8,yy)*smoothstep(.95,.84,yy)+.35*smoothstep(.12,.03,u.x)+.25*low;t=mix(low,f1,.35);}
  else if(id<=6){vec2 q=(u-.5)*2.;float r=length(q*vec2(1.,id==5?1.:1.08))+(vn(q*2.3+s)-.5)*(id==5?.26:.5);float an=atan(q.y,q.x);
    m=smoothstep(.96,.82,r);float a2=vn(vec2(an*2.5+s,r*13.));h=.55*a2*smoothstep(0.,.5,r)+.7*smoothstep(.45,.75,r)*smoothstep(.98,.8,r);t=mix(low,a2,.5);}
  else if(id==7){float r=length((u-.5)*2.)+(vn(u*5.+s)-.5)*.12;m=smoothstep(.92,.84,r);h=(1.-r*r)*1.3+.12*br;t=.4+.3*low;}
  else if(id==8){vec2 q=(u-.5)*2.;float r=max(abs(q.x)*.98,abs(q.y))*.55+length(q)*.45+(fbm(u*4.+s)-.5)*.42;m=smoothstep(.9,.8,r);h=.08*low;t=smoothstep(.55,.84,r)*.75+.25*vn(u*7.+s);}
  else if(id==9){float g=vn(u*vec2(46.,20.)+s)*.6+vn(u*vec2(90.,40.))*.4;float e=smoothstep(.0,.12,u.x)*smoothstep(1.,.86,u.x)*smoothstep(1.,.7,ay);m=e*smoothstep(.30,.52,g+.36*(1.-ay)-.10);h=.4*g;t=g;}
  else if(id==10){float w=.62*smoothstep(0.,.16,u.x)*smoothstep(1.,.55,u.x)+.12;m=smoothstep(w,w-.2,ay+(vn(vec2(u.x*5.,3.))-.5)*.2)*smoothstep(0.,.03,u.x)*smoothstep(1.,.96,u.x);h=1.-ay;t=low;}
  else if(id==11){float w=pow(max(0.,sin(3.14159*pow(u.x,.8))),.75)*.92;m=smoothstep(w,w-.12,ay)*smoothstep(.0,.05,u.x);h=.8*smoothstep(.0,.16,ay)+.3*br;t=mix(.25,.8,step(0.,y))*.7+.3*br;}
  else if(id==12){float c=(u.x*u.x-.3)*.36,w=pow(max(0.,1.-u.x),.62)*.62*smoothstep(-.12,.12,u.x);m=smoothstep(w,w-.14,abs(y-c));h=.7*abs(y-c)+.2*br;t=u.x*.7+.3*br;}
  else if(id==13){vec2 q=(u-.5)*2.;float r=length(q),a=atan(q.y,q.x),p=.5+.5*cos(a*6.+.5*sin(a*2.));float w=.50+.44*pow(p,.55);m=smoothstep(w,w-.08,r+(vn(q*4.)-.5)*.06);h=.7*p+.4*vn(vec2(a*7.,r*3.));t=r<.27+.03*vn(q*9.)?1.:.30*p+.25*r;}
  else if(id==14){vec2 q=(u-.5)*2.;float r=length(q)+(fbm(u*3.6+s)-.5)*.62;m=smoothstep(.86,.70,r);h=.6*vn(vec2(atan(q.y,q.x)*2.,r*9.))+.4*(1.-r);t=low;}
  else{float r=length((u-.5)*2.);m=1.-r;h=0.;t=.5;}
  return vec3(h,m,t);}
void main(){vec2 c=floor(vUv*4.),u=fract(vUv*4.);int id=int(c.x+c.y*4.+.5);float e=1./160.;vec3 a=k(id,u);float hx=k(id,u+vec2(e,0.)).x-k(id,u-vec2(e,0.)).x,hy=k(id,u+vec2(0.,e)).x-k(id,u-vec2(0.,e)).x;
  float ed=smoothstep(0.,.02,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));oC=vec4(clamp(hx*2.2+.5,0.,1.),a.y*ed,a.z,clamp(hy*1.4+.5,0.,1.));}`;

/* общее для всего, что рисуется краской */
const OBSCH = `precision highp float;precision highp int;precision highp usampler2D;
uniform sampler2D uBrush,uPal;uniform float uTime,uLampOn,uPx,uPalR,uStars,uNear;
uniform vec3 uSun,uSvet,uSunCol,uSkyCol,uBounce,uLampCol,uCenter,uInk;uniform vec4 uFog,uStr,uStr2,uStr3,uStr4,uJit,uFire;uniform vec2 uReveal;
${NOISE}
vec3 pal(float role,float t,float nw){vec3 c=texture(uPal,vec2((clamp(t,0.,1.)*63.+.5)/64.,(role+.5+32.*nw)/64.)).rgb;return c*c;}
float newPal(vec3 p,float s){return step(length(p.xz-uCenter.xz)+max(0.,p.y-uCenter.y)*.5+s*4.,uPalR);}
vec3 svet(vec3 n,float sh,float lamp,float j){float d=clamp(smoothstep(-.3,.55,dot(n,uSun))*sh+j*(.25+.75*sh),0.,1.2);return mix(uBounce,uSkyCol,n.y*.5+.5)+uSunCol*d+uLampCol*lamp*uLampOn;}
/* живой огонёк в руке героя: светит на всё, мимо чего он идёт */
float ogon(vec3 p){vec3 d=uFire.xyz-p;float q=max(0.,1.-dot(d,d)/30.);return uFire.w*q*q;}
vec3 dymka(vec3 c,vec3 p,float em){float d=length(p-cameraPosition),f=1.-exp(-d*uFog.w*exp(-max(0.,p.y-2.)*.022));vec3 g=normalize(p-cameraPosition);float s=pow(max(dot(g,uSvet),0.),6.);return mix(c,mix(uFog.rgb,uSunCol*.8,s*.38),min(f,.86)*(1.-.6*em));}
vec4 enc(vec3 c,float a){return vec4(sqrt(clamp(c*.5,0.,1.)),a);}
/* рельеф краски: свет мастерской всегда слева сверху, как на настоящем холсте */
vec3 relief(vec3 c,vec2 g){vec3 n=normalize(vec3(-g*uStr2.x*1.15,1.)),L=vec3(-.501,.621,.601);float r=clamp(dot(n,L)-L.z,-.42,.5);if(uStr4.x>0.){float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(1.42,.86,.24)*(.10+1.05*l)*(1.+r*1.6),uStr4.x*smoothstep(.16,.62,l));}return c*(1.+r*.95)+pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),34.)*.05*uStr2.w*(.25+1.2*sqrt(max(c,0.)));}
float kist(float set,float s){return set<.5?floor(s*2.999):set<1.5?(s<.4?2.:s<.75?5.:6.):set<2.5?(s<.55?3.:4.):set<3.5?7.:set<4.5?8.:9.;}
`;

/* ───── мазок: один треугольник, повёрнутый к глазу или лежащий на форме ───── */
const MAZOK_VS = `${OBSCH}
in uvec4 a0,a1;in uint a2;
out vec2 vUv;out vec3 vA,vB;out vec4 vI,vT;out float vBend;
#ifdef PARTS
uniform mat4 uPart[PARTS];uniform vec4 uL4[4];uniform sampler2D uMap;uniform float uMapR;
#endif
#ifdef VODA
uniform samplerCube uCube;uniform vec4 uProbe;
#endif
vec4 u8(uint v){return vec4(uvec4(v,v>>8u,v>>16u,v>>24u)&255u)/255.;}
vec4 s8(uint v){return max(vec4(ivec4(v<<24u,v<<16u,v<<8u,v)>>24)/127.,-1.);}
const vec2 T1[3]=vec2[3](vec2(-.5,0.),vec2(1.5,0.),vec2(.5,2.)),T2[3]=vec2[3](vec2(-.366,0.),vec2(1.366,0.),vec2(.5,1.5));
void main(){
  vec3 c=uintBitsToFloat(a0.xyz);vec4 D=s8(a0.w),N=s8(a1.x),C=u8(a1.z),Lg=u8(a1.w),F=u8(a2)*255.;vec2 S=unpackHalf2x16(a1.y);
  float role=floor(C.x*255.+.5),t=C.y,seed=Lg.w,code=floor(F.x+.5),br=mod(code,16.),face=mod(floor(code/16.),4.);bool far=code>=64.;float mot=mod(floor(F.z+.5),16.),bias=floor(floor(F.z+.5)/16.)*.05,lod=floor(F.w+.5)*2.;
  vec3 d=normalize(D.xyz+1e-5),n=normalize(N.xyz+1e-5);float L=S.x,W=S.y,sway=N.w,bend=D.w,em=Lg.z*2.,sh=Lg.x,lamp=Lg.y*2.;
#ifdef PARTS
  mat4 M=uPart[int(F.y+.5)];c=(M*vec4(c,1.)).xyz;mat3 R3=mat3(M);float sc=length(R3[1]);if(sc<.001){gl_Position=vec4(2.,2.,2.,1.);return;}d=normalize(R3*d);n=normalize(R3*n);L*=sc;W*=sc;{vec4 g=textureLod(uMap,c.xz/uMapR*.5+.5,0.);sh*=mix(.3,1.,smoothstep(.2,.8,g.g));lamp=max(lamp,g.b*.7);}
#endif
  float sc1=1.;vec3 rest=c;
  // ── жизнь: у всего свой темп, ничего не движется рывком
  if(mot==1.){float w=sin(uTime*1.25+c.x*.33+c.z*.27+seed*2.)+.45*sin(uTime*2.7+c.x*.8+seed*6.28)+.25*sin(uTime*.41+c.z*.09);c+=vec3(.86,-.10,.42)*w*sway*.34;d=normalize(d+vec3(.86,0.,.42)*w*sway*.22);}
  else if(mot==2.){float f=.82+.22*sin(uTime*(4.+5.*seed)+seed*40.)+.1*sin(uTime*13.+seed*70.);L*=f;em*=.8+.3*f;c.y+=sway*.05*sin(uTime*7.+seed*50.);}
  else if(mot==3.){float a=uTime*.0022*(.6+seed*.8);c.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*c.xz;}
  else if(mot==4.){float a=uTime*.10*(.7+.6*seed)+seed*37.,h=fract(seed*17.);c+=vec3(cos(a),.05*sin(a*3.),sin(a)*.8)*sway*50.*(.6+.6*h);vec3 rt=vec3(cos(a),0.,sin(a));float fl=.25+.75*sin(uTime*(4.+3.*h)+h*40.)*smoothstep(-.3,.5,sin(uTime*.5+h*30.));d=normalize(rt*sign(bend)+vec3(0.,fl,0.));c+=d*L*.42;bend*=.5;}
  else if(mot==5.){c+=vec3(sin(uTime*.7+seed*30.),.6*sin(uTime*.9+seed*17.),cos(uTime*.6+seed*23.))*sway*2.;float b=max(0.,sin(uTime*(.9+1.4*seed)+seed*60.));sc1*=.25+.9*b;em*=b*1.4;}
  else if(mot==6.){sc1*=uStars*(.7+.4*sin(uTime*(1.+3.*seed)+seed*40.));c+=cameraPosition;rest=c;}
  else if(mot==7.){float ph=fract(uTime*.35+seed);c.y-=ph*sway*6.;sc1*=sin(3.1416*ph);}
  else if(mot==8.){c.y+=.22*sin(uTime*.55+seed*.4)*sway;}
  else if(mot==9.){sc1*=uLampOn;em*=.9+.14*sin(uTime*(2.+seed*2.)+seed*50.);}
  float dist=length(c-cameraPosition);
#ifdef VODA
  vec3 ray=(c-cameraPosition)/dist;vec2 ac=normalize(vec2(-ray.z,ray.x)+1e-5);float w1=dot(c.xz,vec2(.81,1.44))-uTime*.9,w2=dot(c.xz,vec2(-1.3,3.1))+uTime*1.4+.6*sin(w1),up=sin(w1)+.5*sin(w2),sl=.5*cos(w1)+.5*cos(w2);
  c.y+=up*.012;d=normalize(vec3(ac.x+(seed-.5)*.25*ray.x,sl*.03,ac.y+(seed-.5)*.25*ray.z));n=vec3(0.,1.,0.);
#endif
#ifndef PARTS
  sc1*=smoothstep(.5+L*.8,1.2+L*2.6,dist); // ветка перед самым носом расступается
  em*=mix(.3,1.,smoothstep(1.5,7.,dist)); // лампа у самых глаз не слепит
#endif
  if(lod>0.)sc1*=far?smoothstep(lod*.70,lod*.92,dist):1.-smoothstep(lod*.80,lod,dist);
  // ── краска ложится от героя наружу
  if(face>2.5)sc1*=smoothstep(3.2,8.,dist);
  float fr=length(rest.xz-uCenter.xz)*.9+max(0.,rest.y-uCenter.y)*.55+seed*5.;float pr=clamp((uReveal.x-fr)/uReveal.y,0.,1.);if(pr<=0.||sc1<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
  float fam=step(br,2.5);if(fam>.5){br=kist(uStr3.x,seed);L*=uStr3.w;W*=uStr3.w*mix(1.,clamp(2.5/uStr.y,.55,1.7),.6);bend+=uStr.z*(fract(seed*7.3)-.5)*.9;}else if(uStr3.x>2.5&&uStr3.x<3.5&&br!=10.&&br!=13.)br=7.;
  L*=sc1;W*=sc1;float px=uPx/max(dist,.01);W=max(W,1.35/px);L=max(L,1.6/px); // тоньше точки экрана не рисуем: иначе рябь
  L*=.35+.65*smoothstep(0.,.6,pr);
  vec3 tc=normalize(cameraPosition-c),sd;
  if(face<.5){vec3 cr=cross(d,tc);float cl=length(cr);sd=cl>.05?cr/cl:normalize(cross(d,n)+1e-4);}
  else if(face<1.5){sd=normalize(cross(n,d)+1e-5);d=normalize(cross(sd,n));}
  else if(face<2.5){vec3 q=d-tc*dot(d,tc);float ql=length(q);d=ql>.05?q/ql:normalize(cross(tc,vec3(.3,.9,.3)));sd=normalize(cross(d,tc));}
  else{vec3 rx=normalize(cross(vec3(0.,1.,0.),tc)+vec3(1e-4,0.,0.)),ry=cross(tc,rx);float a=bend*3.14159+uTime*(seed-.5)*.5,rr=sway*8.;c+=(rx*cos(a)+ry*sin(a))*rr;d=ry*cos(a)-rx*sin(a);sd=normalize(cross(d,tc));n=tc;bend=.35;}
  float asp=L/max(W,1e-4),bw=bend*min(asp,6.);vec2 q=(br>=5.&&br<=7.)||br==11.||br==13.||br==14.?T2[gl_VertexID]:T1[gl_VertexID];if(br==11.)q=T2[gl_VertexID];
  float ex=1.+abs(bw)*.32;q.y=(q.y-.5)*ex+.5+bw*.125;vUv=q;vBend=bw;
  vec3 Pp=c+d*(q.x-.5)*L+sd*(q.y-.5)*W;
  // ── один замес краски на весь мазок
  float nw=newPal(rest,seed),j=(fract(seed*13.7)-.5);t=t+(C.z-.5)*.5;vec3 al=pal(role,t+j*uJit.x*.5,nw);
  
#ifdef PARTS
  float og=0.;
#else
  float og=ogon(c)*.8;
#endif
  vec3 lt=svet(n,sh,lamp+og,j*uJit.x*1.3);
#ifdef PARTS
  for(int i=0;i<4;i++){vec3 dv=uL4[i].xyz-c;float r=length(dv);lt+=uLampCol*uL4[i].w*uLampOn*smoothstep(7.,1.,r)/(1.+r*r*.35)*(.6+.4*dot(n,dv/max(r,.01)));}
#endif
  vec3 col=al*lt*(1.+(C.w-.5)*.7);
#ifdef VODA
  {vec3 nn=normalize(vec3(sl*.05*(.4+seed),1.,(up*.04+(seed-.5)*.10))),r=reflect(ray,nn);r.y=abs(r.y)+.01;vec3 o=c-uProbe.xyz;float b=dot(o,r),q2=dot(o,o)-uProbe.w*uProbe.w;vec3 h=o+r*(-b+sqrt(max(b*b-q2,0.)));vec3 rf=textureLod(uCube,h,1.5+2.*seed).rgb;rf=rf*rf*2.;
   float fr2=pow(1.-clamp(-ray.y,0.,1.),2.);float kk=clamp(.42+.5*fr2,0.,.93);float br2=max(rf.r,max(rf.g,rf.b));col=mix(sqrt(max(col,0.)),sqrt(rf*vec3(.86,.93,1.)),kk);col*=col;col+=rf*smoothstep(.7,1.8,br2)*.5;col*=1.+sl*.22;}
#endif
  if(em>0.){float on=(role==17.||role==18.||role==30.)?uLampOn:1.;col+=al*em*on;}
  col=dymka(col,c,clamp(em,0.,1.));vA=col;vB=br==13.?dymka(pal(seed<.45?23.:28.,seed<.45?.35:.75,nw)*lt,c,0.):col*mix(vec3(1.26,1.12,.90),vec3(.78,.88,1.14),step(.5,fract(seed*3.31)));
  vec3 vt=mat3(viewMatrix)*d,vb=mat3(viewMatrix)*sd;vT=vec4(vt.xy,vb.xy)*(1.-.75*smoothstep(26.,90.,dist))*(br>=10.&&br<=13.?.5:1.);vI=vec4(br,pr<1.?pr*1.25:9.,em,(1.-smoothstep(60.,220.,dist)));
  vec4 mv=viewMatrix*vec4(Pp,1.);float md=length(mv.xyz);mv.xyz*=1.-min(bias+seed*.02,md*.4)/md;gl_Position=projectionMatrix*mv;
}`;
const MAZOK_FS = `${OBSCH}
in vec2 vUv;in vec3 vA,vB;in vec4 vI,vT;in float vBend;out vec4 oC;
void main(){vec2 uv=vUv;float x=uv.x-.5;uv.y-=vBend*(.25-x*x);if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;
  float kb=floor(vI.x+.5);vec2 cell=vec2(mod(kb,4.),floor(kb*.25+.01));vec4 b=texture(uBrush,(cell+clamp(uv,.012,.988))*.25);float a=b.g*smoothstep(vI.y+.05,vI.y-.05,uv.x+(b.b-.5)*.2);
  float fw=max(fwidth(a),.03);a=clamp((a-.5)/fw+.5,0.,1.);if(a<.06)discard;
  float fl=step(12.5,vI.x)*step(vI.x,13.5);vec3 c=mix(vA,vB,mix(smoothstep(.5,.86,b.b)*uStr2.z,smoothstep(.86,.94,b.b),fl));c*=1.+(b.b-.5)*uStr2.y*(1.-.6*fl);
  c=relief(c,(vT.xy*(b.r-.5)+vT.zw*(b.a-.5))*2.2);
  if(uStr3.z>0.){float rim=smoothstep(.92,.55,b.g);c=mix(c,c*(.62+.5*b.b),uStr3.z*.55)*(1.-.34*rim*uStr3.z);}
  if(uStr3.y>0.)c=mix(c,uInk,uStr3.y*smoothstep(.80,.56,b.g)*vI.w*(1.-clamp(vI.z,0.,1.)));
  oC=enc(c,a);}`;

/* ───── поверхность: мазки лежат на стене или земле и привязаны к ней, а не к экрану ─────
   Две соседние крупности; мелкие мазки исчезают поштучно, пока на их место приходят крупные: на экране мазок всегда одного размера. */
const RESH = `
struct Mz{vec3 r;vec4 b;vec2 c;float sc;float ok;};float ASP=1.;
void ryad(vec2 p,vec2 dx,vec2 dy,float sc,float salt,float vis,float k,inout Mz m){float asp=uStr.y*ASP;vec2 q=p/sc;float yy=q.y*asp+salt*3.37,row=floor(yy),xx=q.x+h1(vec2(row,salt))*17.,col=floor(xx);vec3 r=h3(vec2(col+salt*31.,row));if(r.z>vis)return;
  vec2 f=vec2(xx-col,yy-row)-.5;float an=(r.x-.5)*uStr.w*1.5,cs=cos(an),sn=sin(an);vec2 g=vec2(f.x,f.y/asp);g=vec2(g.x*cs-g.y*sn,g.x*sn+g.y*cs);g.y*=asp;g.y-=uStr.z*(r.y-.5)*(.25-g.x*g.x)*asp*.55;g=g*1.02+.5;if(g.x<=0.||g.x>=1.||g.y<=0.||g.y>=1.)return;
  float id=kist(uStr3.x,fract(r.y*7.7+r.x));vec2 cell=vec2(mod(id,4.),floor(id*.25+.01));vec2 e=vec2(1.,asp)/sc*.25;vec4 b=textureGrad(uBrush,(cell+clamp(g,.012,.988))*.25,dx*e,dy*e);
  if(b.g*k>.5){m.r=r;m.b=b;m.c=vec2((f.x)*sc,f.y*sc/asp);m.sc=sc;m.ok=1.;}}
Mz mazki(vec2 p,float dist,float K){float base=uStr.x*dist/uPx*K;base=clamp(base,.10,60.);float lv=log2(base/.35),l0=floor(lv),f=lv-l0,s0=.35*exp2(l0);vec2 dx=dFdx(p),dy=dFdy(p);Mz m;m.r=vec3(.5);m.b=vec4(.5,1.,.5,.5);m.c=vec2(0.);m.sc=s0*2.;m.ok=0.;
  ryad(p,dx,dy,s0*2.,1.+l0,1.,1.,m);ryad(p+vec2(.37,.21)*s0,dx,dy,s0*2.,7.+l0,1.,1.,m);ryad(p,dx,dy,s0,l0,1.-f,1.,m);ryad(p+vec2(.41,.17)*s0,dx,dy,s0,6.+l0,1.-f,1.,m);ryad(p+vec2(.19,.33)*s0,dx,dy,s0,12.+l0,(1.-f)*.8,1.,m);return m;}
`;
const SHKURA_VS = `${OBSCH}
in vec4 aN,aD,aC,aL;in vec2 aT;out vec3 vP,vN,vD;out vec2 vS;out vec4 vC,vL;out float vF;out vec2 vR;
void main(){vP=position;vN=aN.xyz;vD=aD.xyz;vS=aT;vC=aC;vL=aL;vR=floor(aC.xz*255.+.5);vF=length(position.xz-uCenter.xz)*.9+max(0.,position.y-uCenter.y)*.55;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const SHKURA_FS = `${OBSCH}${RESH}
in vec3 vP,vN,vD;in vec2 vS;in vec4 vC,vL;in float vF;in vec2 vR;out vec4 oC;
void main(){float dist=length(vP-cameraPosition);Mz m=mazki(vS,dist,.86);if(vF+m.r.x*5.>uReveal.x)discard;
  vec3 n=normalize(vN),d=normalize(vD-n*dot(vD,n)),s=cross(n,d);float role=floor((vL.w+(m.r.y-.5)*.7>.5?vR.y:vR.x)+.5),nw=newPal(vP,m.r.x),j=m.r.x-.5;
  float t=vC.y+j*uJit.x*1.5+(m.r.y-.5)*uJit.x*.5+(vn(vS*.7+vC.w*9.)-.5)*.16;vec3 al=pal(role,t,nw);if(m.r.z>.90&&m.ok>.5)al=mix(al,pal(role,t+.24,nw),.7);
  float sh=smoothstep(.25,.75,vL.x+(m.r.y-.5)*.5);vec3 c=al*svet(n,sh,vL.y*2.+ogon(vP)*.8,j*uJit.x*1.3)*(m.ok>.5?1.:.84);
  c=mix(c,c*mix(vec3(1.24,1.10,.90),vec3(.80,.90,1.12),step(.5,m.r.z)),smoothstep(.5,.86,m.b.b)*uStr2.z);c*=1.+(m.b.b-.5)*uStr2.y;
  float em=vL.z*2.;if(em>0.)c+=al*em*((role==17.||role==18.||role==30.)?uLampOn:1.);
  vec3 vd=mat3(viewMatrix)*d,vs=mat3(viewMatrix)*s;c=dymka(c,vP,clamp(em,0.,1.));c=relief(c,(vd.xy*(m.b.r-.5)+vs.xy*(m.b.a-.5))*2.2*(1.-.75*smoothstep(26.,90.,dist)));
  if(uStr3.z>0.)c*=1.-.24*uStr3.z*smoothstep(.95,.6,m.b.g);if(uStr3.y>0.)c=mix(c,uInk,uStr3.y*.35*smoothstep(.74,.55,m.b.g));oC=enc(c,1.);}`;
/* земля: цвет каждого мазка берётся из карты в его середине, поэтому край тропы, тени и свет фонарей рваные, как от кисти */
const ZEMLYA_VS = `${OBSCH}
in vec4 aN;out vec3 vP,vN;void main(){vP=position;vN=aN.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const ZEMLYA_FS = `${OBSCH}${RESH}
uniform sampler2D uMap;uniform float uMapR;uniform vec4 uRoleG;in vec3 vP,vN;out vec4 oC;
void main(){vec3 n=normalize(vN);float dist=length(vP-cameraPosition);vec2 w=vec2(vn(vP.xz*.11)-.5,vn(vP.zx*.11+31.)-.5);float a=.35+w.x*2.2*(.4+uStr3.w*0.+uStr.z);mat2 R2=mat2(cos(.32),sin(.32),-sin(.32),cos(.32));vec2 p=R2*(vP.xz+w*(5.+9.*uStr.z));
  ASP=.62;Mz m=mazki(p,dist,1.12);vec2 ct=vP.xz-transpose(R2)*m.c;if(length(ct-uCenter.xz)*.9+m.r.x*5.>uReveal.x)discard;
  vec4 g=texture(uMap,ct/uMapR*.5+.5);if(max(abs(ct.x),abs(ct.y))>uMapR*.98)g=vec4(0.,1.,0.,0.);float j=m.r.x-.5,nw=newPal(vP,m.r.x),big=fbm(ct*.045+3.),mid=vn(ct*.31+9.);
  float path=smoothstep(.42,.58,g.r+(m.r.y-.5)*.34),far=smoothstep(60.,240.,length(ct));
  float sh=smoothstep(.22,.78,g.g+(m.r.y-.5)*.55);float t=.49+(big-.5)*.75+(mid-.5)*.22+j*uJit.x*1.7-(1.-sh)*.14;float role=uRoleG.x;if(big>.60&&m.r.z>.42)role=uRoleG.y;vec3 al=pal(role,t,nw);if(m.r.z>.93)al=pal(role,t+.32,nw);
  if(path>.5){float tp=.52+(mid-.5)*.30+j*uJit.x*2.0;al=pal(uRoleG.z,tp,nw);if(m.r.z>.90)al=pal(uRoleG.z,tp+.28,nw);if(m.r.z<.06)al=pal(uRoleG.y,.6,nw);}
  float ed=smoothstep(.12,.42,g.r)*(1.-path);al=mix(al,pal(role,t-.22,nw),ed*.7);al=mix(al,pal(4.,.2+.5*m.r.y,nw),far*.35);
  vec3 c=al*svet(n,sh,g.b*2.+ogon(vec3(ct.x,vP.y,ct.y)),j*uJit.x*1.4)*(m.ok>.5?1.:.86);c*=mix(vec3(1.),vec3(.80,.86,1.06),(1.-sh)*.5);
  c=mix(c,c*mix(vec3(1.22,1.10,.90),vec3(.82,.92,1.12),step(.5,m.r.z)),smoothstep(.5,.86,m.b.b)*uStr2.z);c*=1.+(m.b.b-.5)*uStr2.y;c=dymka(c,vP,0.);
  vec3 vd=mat3(viewMatrix)*vec3(R2[0].x,0.,R2[1].x),vs=mat3(viewMatrix)*vec3(R2[0].y,0.,R2[1].y);c=relief(c,(vd.xy*(m.b.r-.5)+vs.xy*(m.b.a-.5))*2.3*(1.-.75*smoothstep(26.,90.,dist)));
  if(uStr3.z>0.)c*=1.-.24*uStr3.z*smoothstep(.95,.6,m.b.g);if(uStr3.y>0.)c=mix(c,uInk,uStr3.y*.28*smoothstep(.74,.55,m.b.g));oC=enc(c,1.);}`;

/* ───── небо: карта цвета рисуется один раз, а мазки берут из неё цвет в своей середине и закручиваются вокруг светил ───── */
const NEBO_MAP = `${OBSCH}
in vec2 vUv;out vec4 oC;uniform vec3 uBody,uBodyCol;uniform vec4 uBodyP,uNebo;
void main(){float az=(vUv.x-.5)*6.28318,el=(vUv.y*1.12-.12)*1.5708;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));float e=clamp(el/1.35,0.,1.);
  float w=fbm(vec2(az*1.6,el*5.)+3.)-.5;float s=max(dot(normalize(d*vec3(1.,.55,1.)),normalize(uBody*vec3(1.,.55,1.))),0.);float t=pow(1.-e,uNebo.y)*(uNebo.x+uNebo.z*pow(s,3.))+w*.20*(1.-e*.5);vec3 c=pal(22.,clamp(t,0.,1.),1.);
  vec2 cp=vec2(az*2.0+w*1.6,el*6.5+w*2.);float bl=1.-abs(2.*vn(cp*3.1+4.)-1.),bl2=1.-abs(2.*vn(cp*6.7+9.)-1.);float cl=fbm(cp)*.72+bl*.17+bl2*.10;float cm=smoothstep(.50,.62,cl)*smoothstep(.02,.12,el)*smoothstep(.95,.42,el);float up=fbm(cp+vec2(.16*sign(uBody.x),.55))*.72;float lit=clamp(.44+(cl-.27-up)*2.6+.24*s,0.,1.)*uNebo.w;c=mix(c,pal(21.,lit,1.),cm*.9);
  float a=acos(clamp(dot(d,uBody),-1.,1.));c+=uBodyCol*(.50*exp(-a*7.)+.16*exp(-a*2.4))*uBodyP.y;
  if(uBodyP.z>0.){float x=az*1.3+fbm(vec2(az*1.1,2.))*2.2;float cur=pow(.5+.5*sin(x*3.1+sin(az*2.)*1.6),3.)*smoothstep(.10,.34,el)*smoothstep(1.35,.45,el);float ray=.55+.45*vn(vec2(az*26.,el*1.5));vec3 ac=mix(pal(29.,.0,1.)*vec3(.3,1.5,1.0),vec3(.62,.18,.78),smoothstep(.35,.95,el));c+=ac*cur*ray*uBodyP.z*.85;}
  oC=enc(c,1.);}`;
const NEBO_VS = `${OBSCH}
out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}`;
const NEBO_FS = `${OBSCH}${RESH}
uniform sampler2D uSkyMap;uniform vec3 uBody,uBodyCol;uniform vec4 uBodyP,uZv[6];in vec3 vD;out vec4 oC;
vec3 karta(vec3 d){float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.));vec3 c=texture(uSkyMap,vec2(az/6.28318+.5,(el/1.5708+.12)/1.12)).rgb;return c*c*2.;}
void main(){vec3 d=normalize(vD);float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.));float K=60.;vec2 w=vec2(vn(vec2(az*2.4,el*3.))-.5,vn(vec2(az*2.+9.,el*3.4))-.5);
  vec2 p=vec2(az*cos(el*.8)*K,el*K)+w*(6.+34.*uStr3.w*0.+uStr.z*26.);p=vec2(p.x+p.y*.18,p.y-p.x*.10);float ring=0.,rA=0.;vec3 bc=uBodyCol;float bs=uBodyP.x,on=0.;
  {float a=acos(clamp(dot(d,uBody),-1.,1.));if(a<bs*4.6){ring=1.;rA=a;vec3 u=normalize(cross(uBody,vec3(0.,1.,0.))),v=cross(u,uBody);p=vec2(atan(dot(d,v),dot(d,u))*max(a,bs*.3),a)*K+vec2(uTime*.05,0.);on=1.;}}
  for(int i=0;i<6;i++){if(uZv[i].w*uStars<.001||on>.5)continue;float a=acos(clamp(dot(d,uZv[i].xyz),-1.,1.));if(a<uZv[i].w*4.2){ring=2.;rA=a;bs=uZv[i].w;vec3 u=normalize(cross(uZv[i].xyz,vec3(0.,1.,0.))),v=cross(u,uZv[i].xyz);p=vec2(atan(dot(d,v),dot(d,u))*max(a,bs*.3),a)*K+vec2(-uTime*.07,0.);bc=pal(18.,.7,1.);on=1.;}}
  Mz m=mazki(p,K,ring>.5?.62:1.15);if((1.-d.y)*0.+m.r.x*9.+18.+max(0.,d.y)*26.>uReveal.x)discard;vec3 dc=d;if(ring<.5){float da=m.c.x/K/max(.3,cos(el*.8)),de=m.c.y/K;float a2=az-da,e2=clamp(el-de,-.2,1.56);dc=vec3(sin(a2)*cos(e2),sin(e2),-cos(a2)*cos(e2));}
  vec3 c=karta(dc);float j=m.r.x-.5;c*=1.+j*uJit.x*1.25;c=mix(c,c.gbr*vec3(1.05,.9,1.05),(m.r.y-.5)*uJit.y*1.6);
  if(ring>.5){float a=rA-m.c.y/K,k=a/bs;float disc=smoothstep(1.06,.94,k);float rn=smoothstep(.25,.5,abs(fract(k*.95-.1)-.5))*smoothstep(ring>1.5?4.2:4.6,1.1,k);c=mix(c,bc*(ring>1.5?1.:1.)*(1.05+j*.35),max(disc,rn*(.55+.4*j)*(ring>1.5?uStars:uBodyP.w)));}
  c=mix(c,c*mix(vec3(1.18,1.08,.92),vec3(.84,.93,1.10),step(.5,m.r.z)),smoothstep(.5,.86,m.b.b)*uStr2.z*.8);c*=1.+(m.b.b-.5)*uStr2.y*.7;c=relief(c,(vec2(1.,.1)*(m.b.r-.5)+vec2(-.1,1.)*(m.b.a-.5))*1.7);
  if(uStr3.y>0.)c=mix(c,uInk,uStr3.y*.16*smoothstep(.74,.55,m.b.g));oC=enc(c,1.);}`;

/* ───── вода под мазками ───── */
const VODA_FS = `${OBSCH}
uniform samplerCube uCube;uniform vec4 uProbe;in vec3 vP,vN;out vec4 oC;
void main(){if(length(vP.xz-uCenter.xz)*.9+3.>uReveal.x)discard;vec3 ray=normalize(vP-cameraPosition),n=normalize(vec3((vn(vP.xz*1.7+uTime*.3)-.5)*.10,1.,(vn(vP.zx*2.3-uTime*.25)-.5)*.16)),r=reflect(ray,n);r.y=abs(r.y)+.01;vec3 o=vP-uProbe.xyz;float b=dot(o,r),q=dot(o,o)-uProbe.w*uProbe.w;vec3 h=o+r*(-b+sqrt(max(b*b-q,0.)));vec3 rf=textureLod(uCube,h,2.).rgb;rf=rf*rf*2.;
  vec3 c=pal(14.,.16+.2*vn(vP.xz*.5),newPal(vP,.5))*(uSkyCol+.35*uSunCol);c=mix(c,rf*vec3(.80,.88,.98),.45+.4*pow(1.-clamp(-ray.y,0.,1.),2.));oC=enc(dymka(c*.86,vP,0.),1.);}`;

/* ───── трава вокруг игрока: одна грядка ездит за камерой, но каждая травинка растёт на своём месте ───── */
const TRAVA_VS = `${OBSCH}
uniform sampler2D uMap,uHt;uniform float uMapR,uTile;uniform vec4 uRoleG,uGr;uniform vec3 uHero;in vec4 aG;out vec2 vUv;out vec3 vA,vB;out vec4 vI,vT;out float vBend;
const vec2 T1[3]=vec2[3](vec2(-.5,0.),vec2(1.5,0.),vec2(.5,2.));
void main(){vec3 r=h3(aG.zw*vec2(913.,717.)+3.),tr=h3(aG.xy*vec2(613.,917.)+7.);vec2 w=uGr.xy+mod(aG.xy*uTile-uGr.xy+uTile*.5,uTile)-uTile*.5;float cl=fbm(w*.21+5.)+.10*(tr.x-.5),ed=length(w-uGr.xy)/(uTile*.5);w+=(r.xz-.5)*.26;vec4 g=texture(uMap,w/uMapR*.5+.5);float ht=texture(uHt,w/uMapR*.5+.5).r;
  float k=smoothstep(1.,.72,ed)*smoothstep(.36,.10,g.r)*(1.-step(.5,g.a))*smoothstep(.45,.58,cl)*step(uGr.w,ht);vec3 c=vec3(w.x,ht,w.y);float dist=length(c-cameraPosition);k*=smoothstep(.9,2.4,dist);
  float fr=length(w-uCenter.xz)*.9+r.x*5.,pr=clamp((uReveal.x-fr)/uReveal.y,0.,1.);if(k*pr<.06||max(abs(w.x),abs(w.y))>uMapR*.95){gl_Position=vec4(2.,2.,2.,1.);return;}
  float L=(.13+.30*tr.y*tr.y+.20*r.y)*k*(.6+.4*pr)*uGr.z,W=(.045+.045*r.z)*uStr3.w*1.15;float s=sin(uTime*1.3+w.x*.35+w.y*.28+tr.x*2.)+.4*sin(uTime*2.9+w.x*.9+r.y*6.);
  vec2 hv=w-uHero.xz;float hd=length(hv);float push=smoothstep(1.1,.2,hd);vec3 d=normalize(vec3((r.x-.5)*1.5+s*.15+hv.x/max(hd,.1)*push*1.6,1.-.45*push,(r.z-.5)*1.5+s*.08+hv.y/max(hd,.1)*push*1.6));
  bool fl=aG.z<.15&&vn(w*.17+40.)>.44&&dist<20.;if(fl){c+=d*(.22+.26*tr.y)*k*uGr.z*1.25;L=W=(.085+.075*r.y)*k*smoothstep(20.,15.,dist);d=normalize(vec3(.2,1.,.1));}
  float px=uPx/max(dist,.01);W=max(W,1.4/px);vec3 tc=normalize(cameraPosition-c),sd=normalize(cross(d,tc));vec2 q=T1[gl_VertexID];vUv=q;vBend=fl?0.:(r.x-.5)*2.2;vec3 Pp=c+d*(fl?q.x-.5:q.x)*L+sd*(q.y-.5)*W;
  float nw=newPal(c,r.x);float big=fbm(w*.045+3.),t=.36+(big-.5)*.7+r.y*.26+tr.z*.18;vec3 al=fl?pal(15.,vn(w*.09+70.)*1.3-.15+r.x*.06,nw):pal(tr.z>.88?uRoleG.y:uRoleG.x,t,nw);float sh=smoothstep(.22,.78,g.g+(r.y-.5)*.5);vec3 lt=svet(normalize(vec3(.1,1.,.15)),sh,g.b*2.+ogon(c),(r.x-.5)*uJit.x*1.5);vec3 col=dymka(al*lt,c,0.);
  vA=col;vB=dymka((fl?pal(28.,.7,nw):pal(uRoleG.x,t+.34,nw))*lt,c,0.);vec3 vt=mat3(viewMatrix)*d,vb=mat3(viewMatrix)*sd;vT=vec4(vt.xy,vb.xy)*.4;vI=vec4(fl?13.:uStr3.x>2.5&&uStr3.x<3.5?7.:r.y>.6?10.:12.,9.,0.,1.);vec4 mv=viewMatrix*vec4(Pp,1.);gl_Position=projectionMatrix*mv;}`;

/* ───── воздух: лепестки, снег, светлячки, искры — куб вокруг камеры ───── */
const VOZDUH_VS = `${OBSCH}
uniform vec4 uAir;uniform vec4 uAir2;in vec4 aG;out vec2 vUv;out vec3 vA,vB;out vec4 vI,vT;out float vBend;
const vec2 T2[3]=vec2[3](vec2(-.366,0.),vec2(1.366,0.),vec2(.5,1.5));
void main(){float s=aG.w;float B=uAir2.x;vec3 p=aG.xyz*2.*B;p.y=aG.y*B;float kind=uAir.x;float fall=kind<.5?.0:kind<1.5?.55:kind<2.5?.8:0.;p.y-=uTime*fall*(.6+.8*s);p.x+=uTime*(kind<.5?.05:.42)*(.6+s)+sin(uTime*.7+s*40.)*.6;p.z+=cos(uTime*.55+s*23.)*.6;p.y+=kind<.5?sin(uTime*.5+s*60.)*.5:0.;
  vec3 o=cameraPosition-vec3(B,B*.32,B);vec3 c=o+mod(p-o,vec3(2.*B,B,2.*B));float dist=length(c-cameraPosition);float k=smoothstep(.8,2.6,dist)*(1.-smoothstep(B*.75,B,length(c.xz-cameraPosition.xz)));if(s>uAir.w||k<.03||uReveal.x<30.){gl_Position=vec4(2.,2.,2.,1.);return;}
  float tn=uTime*(1.2+s*2.)+s*25.;vec3 d=normalize(vec3(cos(tn),.4*sin(tn*1.6),sin(tn)));float bl=kind<.5?pow(max(0.,sin(uTime*(.8+s)+s*50.)),2.):1.;float L=uAir2.y*(.6+.8*fract(s*7.))*k*(kind<.5?.4+bl:1.),W=L*(kind<.5?1.:.35+.5*abs(cos(tn)));
  float px=uPx/max(dist,.01);W=max(W,1.6/px);L=max(L,1.8/px);vec3 tc=normalize(cameraPosition-c),q=d-tc*dot(d,tc);d=normalize(q+1e-4);vec3 sd=normalize(cross(d,tc));vec2 u=T2[gl_VertexID];vUv=u;vBend=.0;vec3 Pp=c+d*(u.x-.5)*L+sd*(u.y-.5)*W;
  vec3 al=pal(uAir.y,uAir.z+(fract(s*13.)-.5)*.5,1.);vec3 col=kind<.5?al*(.3+2.2*bl):al*(uSkyCol*.8+uSunCol*.7)*(.8+.4*cos(tn));vA=vB=col;vT=vec4(0.);vI=vec4(kind<.5?7.:5.,9.,kind<.5?1.:0.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(Pp,1.);}`;

/* ───── свечение ламп и окон ───── */
const SVECH_VS = `${OBSCH}
in vec4 aG,aH;out vec2 vU;out vec3 vA;void main(){vec3 c=aG.xyz;float on=aH.y<.5?uLampOn:1.;float fr=length(c.xz-uCenter.xz)*.9+3.;if(on<.02||fr>uReveal.x){gl_Position=vec4(2.);return;}float f=.92+.07*sin(uTime*1.7+aH.x*40.)+.03*sin(uTime*5.3+aH.x*90.);vec4 mv=viewMatrix*vec4(c,1.);vec2 q=position.xy;mv.xy+=q*aG.w*f;mv.xyz*=1.-min(.5,length(mv.xyz)*.2)/length(mv.xyz);vU=q;vA=pal(floor(aH.z+.5),.45,1.)*aH.w*on*f*exp(-length(mv.xyz)*uFog.w*.5)*mix(.35,1.,smoothstep(1.5,8.,length(mv.xyz)));gl_Position=projectionMatrix*mv;}`;
const SVECH_FS = `precision highp float;in vec2 vU;in vec3 vA;out vec4 oC;void main(){float g=max(0.,1.-dot(vU,vU));oC=vec4(sqrt(vA*.5)*g*g*g,0.);}`;

/* ───── холст: свечение, переплетение, тон, виньетка ───── */
const EKR_VS = `out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const YARK_FS = `precision highp float;uniform sampler2D tIn;uniform vec2 uD;in vec2 vUv;out vec4 oC;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=(vec2(float(i&1),float(i>>1))-.5)*uD;vec3 q=texture(tIn,vUv+o).rgb;c+=q*q*2.;}c*=.25;float m=max(c.r,max(c.g,c.b));oC=vec4(c*smoothstep(.62,1.35,m),1.);}`;
const RAZM_FS = `precision highp float;uniform sampler2D tIn;uniform vec2 uD;in vec2 vUv;out vec4 oC;void main(){oC=texture(tIn,vUv)*.227+(texture(tIn,vUv+uD*1.385)+texture(tIn,vUv-uD*1.385))*.3162+(texture(tIn,vUv+uD*3.231)+texture(tIn,vUv-uD*3.231))*.0703;}`;
const HOLST_FS = `precision highp float;uniform sampler2D tC,tB,tB2;uniform vec2 uRes;uniform vec3 uCanvas;uniform vec4 uGrade,uGrade2;uniform float uTime,uAb,uPost;uniform vec2 uTurn;in vec2 vUv;out vec4 oC;${NOISE}
float wv(vec2 p){vec2 q=p*.42;float a=abs(sin(q.x)),b=abs(sin(q.y));float s=step(0.,sin(q.x)*sin(q.y));return mix(a,b,.5+.35*(s*2.-1.))*.75+vn(p*.55)*.25;}
void main(){vec2 q=vUv-.5;float r2=dot(q,q);vec2 ab=q*uAb*r2;vec4 c4=texture(tC,vUv);vec3 c=vec3(texture(tC,vUv+ab).r,c4.g,texture(tC,vUv-ab).b);c=c*c*2.;
  float rs=uRes.y/1080.;vec2 sp=gl_FragCoord.xy/rs+uTurn;float w=wv(sp),wx=wv(sp+vec2(1.2,0.))-w,wy=wv(sp+vec2(0.,1.2))-w;c=mix(uCanvas*uCanvas*(.9+.25*w)*.9,c,c4.a);
  c*=1.+clamp((-wx*.5+wy*.62)*uGrade2.w*.55,-.2,.2)*(1.-.45*smoothstep(.3,1.4,max(c.r,max(c.g,c.b))));
  c+=(texture(tB,vUv).rgb*.55+texture(tB2,vUv).rgb*.75)*uGrade2.x;c*=uGrade.x;float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uGrade.z),0.);c*=pow(max(l,.001)/.2,(uGrade.y-1.)*(1.-smoothstep(.25,1.,l)));c*=mix(vec3(.90,.95,1.05),vec3(1.03,1.,.95),smoothstep(.02,.6,l));
  if(uPost>.5){float m0=max(c.r,max(c.g,c.b)),v=(floor(sqrt(m0)*uPost)+.5)/uPost;c*=(v*v)/max(m0,1e-4);}
  float m=max(c.r,max(c.g,c.b));if(m>.62){float k=.62+.38*tanh((m-.62)/.38);c*=k/m;c=mix(c,vec3(k),smoothstep(1.4,4.,m)*.7);}
  c*=1.-uGrade2.y*smoothstep(.2,.92,length(q*vec2(1.08,1.3)));c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h1(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.012;oC=vec4(c,1.);}`;
/* карта земли: тропа (красный), тень (зелёный), свет фонарей (синий), вода и камень (альфа) — рисуется один раз */
const KARTA_VS = `in vec4 aQ;in vec4 aR;out vec2 vU;out vec4 vR;uniform float uMapR;void main(){vec2 q=position.xy,d=vec2(cos(aR.x),sin(aR.x));vec2 p=aQ.xy+d*q.x*aQ.z+vec2(-d.y,d.x)*q.y*aQ.w;vU=q;vR=aR;gl_Position=vec4(p/uMapR,0.,1.);}`;
const KARTA_FS = `precision highp float;in vec2 vU;in vec4 vR;out vec4 oC;${NOISE}
void main(){float r=length(vU);float k=vR.y;if(k<.5){oC=vec4(smoothstep(1.,.55,abs(vU.y))*smoothstep(1.,.8,abs(vU.x)),0.,0.,0.)*vR.z;}else if(k<1.5){oC=vec4(0.,smoothstep(1.,.62,r)*vR.z,0.,0.);}else if(k<2.5){float g=max(0.,1.-r);oC=vec4(0.,0.,g*g*vR.z,0.);}else if(k<3.5){oC=vec4(0.,0.,0.,smoothstep(1.,.9,r)*vR.z);}else if(k<4.5){oC=vec4(smoothstep(1.,.86,r)*vR.z,0.,0.,0.);}else{oC=vec4(0.,smoothstep(1.,.9,max(abs(vU.x),abs(vU.y)))*vR.z,0.,0.);}}`;

PS.G = { NOISE, KISTI, OBSCH, MAZOK_VS, MAZOK_FS, SHKURA_VS, SHKURA_FS, ZEMLYA_VS, ZEMLYA_FS, NEBO_MAP, NEBO_VS, NEBO_FS, VODA_FS, TRAVA_VS, VOZDUH_VS, SVECH_VS, SVECH_FS, EKR_VS, YARK_FS, RAZM_FS, HOLST_FS, KARTA_VS, KARTA_FS };
})(typeof window !== 'undefined' ? window : globalThis);
