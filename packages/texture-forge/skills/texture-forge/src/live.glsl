// ===== 12 живых хоррор-текстур. Меняются, пока игрок не смотрит. =====
// «Не смотрит» считает TF.Watcher на процессоре по одному числу на предмет (угол между взглядом камеры и предметом),
// без лишних проходов рендера: uTfLv.x растёт, пока предмет вне взгляда, и спадает, когда на него смотрят.
// Краем глаза: s.ecc (0 центр экрана .. 1 край). Луч фонаря: s.beam (0..1).
#define TF_BREATH 1
#define TF_BLOODBACK 2
#define TF_SCRATCH 4
#define TF_VEINS 8
#define TF_PAPER 16
#define TF_FACES 32
#define TF_HANDS 64
#define TF_RUSTGROW 128
#define TF_STEPCRACK 256
#define TF_UVBLOOD 512
#define TF_FOGTEXT 1024
#define TF_EYES 2048
bool tfOn(int b){return (uTfLive&b)!=0;}
// место надписи на стене (из зерна): uv 0..1 внутри прямоугольника 1.4 x .35 м
vec2 tfTextUV(vec2 p,float k){vec2 c=dot(uTfTxt,uTfTxt)>0.?uTfTxt:vec2((tfS(k)-.5)*.4,1.+.3*tfS(k+1.));return (p-c)/vec2(1.4,.35)+.5;}
float tfText(vec2 uv,float row,float lodBias){if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))return 0.;
 return texture(uTfText,vec2(uv.x,(row+1.-uv.y)*.25),lodBias).r;}
float tfStick(vec2 q,float k){float d=length(q-vec2(0,.12*k))-.03*k;d=min(d,tfCap(q,vec2(0,.09*k),vec2(0),.0));
 d=min(d,tfCap(q,vec2(0),vec2(-.03,-.08)*k,0.));d=min(d,tfCap(q,vec2(0),vec2(.03,-.08)*k,0.));d=min(d,tfCap(q,vec2(0,.07)*k,vec2(-.05,.03)*k,0.));
 return min(d,tfCap(q,vec2(0,.07)*k,vec2(.05,.03)*k,0.));}
// детский рисунок мелком в клетке
vec4 tfKid(vec2 p,float fw){vec2 c=floor(p/.75);vec3 h=tfH(c,tfSeed+71.);if(h.x>.55)return vec4(0);vec2 l=p-c*.75-.375+(h.yz-.5)*.15;
 float crayon=step(.35,tfV(p*vec2(300.,60.),tfSeed+72.))*.6+.4;float t=floor(h.y*4.);vec3 col;float d;
 if(t<1.){d=abs(length(l)-.07);for(int i=0;i<8;i++){vec2 r=vec2(cos(float(i)*.785),sin(float(i)*.785));d=min(d,tfCap(l,r*.1,r*.16,0.));}col=vec3(.95,.75,.1);}
 else if(t<2.){vec2 a=abs(l-vec2(0,-.05));d=abs(max(a.x-.12,a.y-.09));d=min(d,tfCap(l,vec2(-.14,.04),vec2(0,.16),0.));d=min(d,tfCap(l,vec2(.14,.04),vec2(0,.16),0.));
  vec2 dr=abs(l-vec2(.03,-.09));d=min(d,abs(max(dr.x-.03,dr.y-.05)));col=vec3(.15,.3,.8);}
 else if(t<3.){d=min(tfStick(l-vec2(-.13,-.05),1.),tfStick(l-vec2(-.03,-.06),.8));float tall=tfStick(l-vec2(.12,-.09),1.9);
  float dk=step(tall,d);d=min(d,tall);col=mix(vec3(.85,.15,.1),vec3(.02),dk);}
 else{float a=atan(l.y,l.x),r=length(l);d=abs(fract((r*40.-a/6.283))-.5)/40.*6.;d=max(d,r-.15);col=vec3(.04);}
 return vec4(col,tfLn(d,.0045,fw)*crayon);}
// лицо в пятне сырости (видно краем глаза)
float tfFace(vec2 l){float e=min(length((l-vec2(-.06,.05))*vec2(1.,1.4)),length((l-vec2(.06,.05))*vec2(1.,1.4)));
 float mo=length((l-vec2(0.,-.08))*vec2(1.4,.75));return max(1.-smoothstep(.0,.065,e),.85*(1.-smoothstep(.0,.075,mo)))*(1.-smoothstep(.12,.22,length(l*vec2(1.,.8))))+.35*(1.-smoothstep(.05,.2,length(l*vec2(1.,.8))));}

void tfFace0(inout TFm m,TFs s,vec2 p,float fw){float damp=smoothstep(.5,.8,tfF01(p*.6,tfSeed+78.,5,fw*.6));vec2 c=floor(s.p/1.1);vec3 h=tfH(c,tfSeed+79.);
  vec2 l=(s.p-c*1.1-.55-(h.xy-.5)*.3)/(1.2+.5*h.z);float f=h.x<.7?tfFace(l):0.;float vis=smoothstep(.3,.7,s.ecc);
  damp=max(damp,f*.8);m.c=mix(m.c,m.c*vec3(.5,.5,.42),damp*.65);m.c=mix(m.c,m.c*.12,f*vis);m.wet=max(m.wet,damp*.4);}
vec4 tfKidX(vec2 p,float fw,float ecc);void tfFaceX(inout TFm m,TFs s,vec2 p,float fw);
void tfLive(inout TFm m,TFs s){if(uTfLive==0||s.fw>TF_FAR_LIVE)return;vec2 p=s.p+tfO(70.);float fw=s.fw;float pr=clamp(uTfLv.x,0.,1.);
 float beat=pow(.5+.5*sin(uTfTime*2.3),8.)+.6*pow(.5+.5*sin(uTfTime*2.3-.7),12.);
 // 5 обои слезают полосами сверху вниз и от стыков; под ними старые обои с детскими рисунками
 if(tfOn(TF_PAPER)){float sw=.53,strip=floor(s.p.x/sw);vec2 l=vec2(fract(s.p.x/sw),fract(s.p.y/.42));vec3 hs=tfH(vec2(strip),tfSeed+73.);
  float lx=abs(l.x-.5);float orn=smoothstep(.05,.0,abs(tfN(vec2(lx,l.y)*vec2(7.,5.),tfSeed+73.)))*(1.-smoothstep(.28,.42,length((l-.5)*vec2(1.,.85))));
  float stripe=step(.86,fract(s.p.x/sw*4.));vec3 top=mix(vec3(.28,.36,.3),vec3(.62,.58,.42),max(orn,stripe*.6))*(.85+.2*tfF01(p*6.,tfSeed+74.,4,fw*6.));
  vec2 lo=fract(s.p*7.);float fl=1.-tfSt(.1,length(lo-.5),fw*7.);vec3 old=mix(vec3(.74,.66,.48),vec3(.55,.36,.32),fl)*(.8+.25*tfF01(p*3.,tfSeed+75.,4,fw*3.));
  vec4 kid=tfKidX(s.p,fw,s.ecc);old=mix(old,kid.rgb,kid.a);
  // каждая полоса отходит сверху на свою длину, край рваный; стык тоже отклеивается
  float hTop=2.9-hs.x*.3,len=(.25+1.9*hs.y)*smoothstep(0.,1.,pr*(.6+.8*hs.z));float edgeY=hTop-len+.12*tfF(vec2(s.p.x*9.,strip),tfSeed+76.,3,fw*9.);
  float seam=min(l.x,1.-l.x)*sw;float seamPeel=(1.-tfSt(.02+.06*pr*hs.z,seam,fw))*step(.35,hs.x)*pr;
  float d=s.p.y-edgeY;float peeled=max(tfSt(0.,d,fw),seamPeel);float curl=(1.-tfSt(.045,abs(d+.02),fw))*(1.-peeled)*step(.02,len);
  vec3 c=mix(top,old,peeled);c=mix(c,vec3(.84,.8,.68)*(.8+.2*smoothstep(.06,0.,d+.02)),curl*.85);c*=1.-.5*(1.-tfSt(.03,-d,fw))*(1.-peeled)*(1.-curl)*step(.02,len);
  m.c=mix(m.c,c,.97);m.h+=.003*curl-.0005*peeled;m.r=.9;}
 // 1 стены дышат
 if(tfOn(TF_BREATH)){float b=tfF01(s.p*.7+tfO(77.),tfSeed+77.,3,fw*.7);float br=sin(uTfTime*.55+b*2.)*(.5+.5*sin(uTfTime*.13));
  float amp=(.006+.012*pr)*smoothstep(.35,.8,b);m.h+=amp*br;m.c*=1.-.12*smoothstep(.35,.5,b)*(1.-smoothstep(.5,.8,b))*(.5+.5*br);}
 // 6 лица в пятнах сырости, видны только краем глаза (с разнообразием — у каждого свой вид)
 if(tfOn(TF_FACES))tfFaceX(m,s,p,fw);
 // 4 вены в трещинах пульсируют под фонарём
 if(tfOn(TF_VEINS)){vec2 q=p*1.2+.25*vec2(tfF(p*2.,tfSeed+80.,3,fw*2.),tfF(p*2.+5.,tfSeed+80.,3,fw*2.));vec4 v=tfVor(q,tfSeed+81.,.9);
  float zone=smoothstep(.35,.55,tfF01(p*.4,tfSeed+82.,3,fw*.4)+.3*pr);float cr=tfLn(v.y/1.2,.0025,fw)*zone;
  vec4 v2=tfVor(q*3.,tfSeed+83.,.9);float vein=tfLn(v2.y/3.6,.0035+.003*beat*s.beam,fw)*zone*smoothstep(.16,0.,v.y/1.2);
  vec3 vc=mix(vec3(.22,.015,.035),vec3(.5,.03,.07),beat*s.beam);m.c=mix(m.c,vec3(.02,.005,.005),cr);m.c=mix(m.c,vc,max(vein,cr*.7)*.9);
  m.h+=.0015*vein*(1.+beat*s.beam)-.002*cr;m.e+=vec3(.25,.01,.03)*vein*beat*s.beam;m.wet=max(m.wet,vein*.6);}
 // 2 кровь проступает за спиной и уходит, когда повернёшься
 if(tfOn(TF_BLOODBACK)&&pr>.01){float n=tfF01(p*1.4,tfSeed+84.,5,fw*1.4)+.25*smoothstep(1.,2.2,s.y);float b=tfSt(1.15-pr*.75,n,fw*1.4*.5);
  b=max(b,s.wall*tfDrips(s.p+vec2(0.,.0),fw,1.,pr)*tfSt(.9-pr*.5,tfF01(vec2(s.p.x*9.,0.)*.1,tfSeed+85.,2,fw),fw));
  m.c=mix(m.c,vec3(.32,.01,.01)*(.7+.5*tfF01(p*9.,tfSeed+86.,3,fw*9.)),b*.9);m.wet=max(m.wet,b);m.r=mix(m.r,.12,b);}
 // 3 царапины-надписи на стене, мимо которой прошёл
 if(tfOn(TF_SCRATCH)&&uTfLv.z>.01){vec2 uv=tfTextUV(s.p,1.);vec2 j=vec2(tfN(s.p*40.,tfSeed+87.),tfN(s.p*40.+3.,tfSeed+87.))*.004;
  float t=tfText(uv+j,uTfLv.w,0.)*step(uv.x,uTfLv.z*1.05);float rim=tfText(uv+j+vec2(-.004,.012),uTfLv.w,0.)*step(uv.x,uTfLv.z*1.05);
  float gr=t*(.6+.4*step(.4,tfV(vec2(uv.x*400.,uv.y*30.),tfSeed+88.)));m.c=mix(m.c,vec3(.03,.02,.02),gr*.9);m.c+=max(rim-t,0.)*.08;m.h-=.003*gr;}
 // 10 кровь видна только в луче фонаря
 if(tfOn(TF_UVBLOOD)){float wm;float b=tfBloodSplat(p*.8+7.,fw*.8,.3,wm);vec2 hc=floor(p/1.3);vec3 hh=tfH(hc,tfSeed+89.);
  if(hh.x<.35){float hd=tfHand((p-hc*1.3-.65)*tfRot(hh.y-.5));b=max(b,1.-tfSt(0.,hd,fw));}
  b=max(b,s.wall*tfDrips(p+3.,fw,.8,1.));float bb=s.beam*s.beam*s.beam;m.e+=vec3(.16,.1,.3)*b*bb;m.c=mix(m.c,m.c*vec3(.75,.55,.65),b*bb*.6);}
 // 8 ржавчина ползёт от места касания
 if(tfOn(TF_RUSTGROW)&&uTfTouch.w>0.){float d=length(s.lp-uTfTouch.xyz);float R=.04+.3*sqrt(uTfTouch.w)*(1.+pr);
  float n=tfF01(p*2.2,tfSeed+90.,5,fw*2.2);float rr=R-d+.7*(n-.5)*min(R,.7);float r=tfSt(0.,rr,fw);float edge=tfSt(-.04,rr,fw)-r;
  vec3 rc=mix(vec3(.36,.14,.04),vec3(.16,.06,.02),tfF01(p*12.,tfSeed+91.,4,fw*12.));m.c=mix(m.c,rc,r);m.c=mix(m.c,vec3(.45,.2,.06),edge*.6);m.m*=1.-r;m.r=mix(m.r,.95,r);
  m.h+=.0015*r*tfF(p*30.,tfSeed+92.,3,fw*30.);}
 // 9 плитка трескается под шагами, трещина бежит следом
 if(tfOn(TF_STEPCRACK)){float cr=0.;vec2 q=s.p;// шаги в координатах поверхности пола
  for(int i=0;i<7;i++){vec4 a=uTfSteps[i],b=uTfSteps[i+1];if(a.w<0.||b.w<0.)continue;float g=clamp((a.w-.35)*1.6,0.,1.);if(g<=0.)continue;
   vec2 B=mix(a.xy,b.xy,g);vec2 pa=q-a.xy,ba=B-a.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);vec2 nrm=normalize(vec2(-ba.y,ba.x)+1e-6);
   float jag=tfN(vec2(h*length(ba)*14.,float(i)),tfSeed+93.)*.03+tfN(vec2(h*length(ba)*60.,float(i)),tfSeed+94.)*.006;float d=abs(dot(pa-ba*h,nrm)-jag)+max(0.,length(pa-ba*h)-.2);
   cr=max(cr,tfLn(d,.0011+.0012*(1.-h),fw));
   vec4 v=tfVor(q*18.+float(i),tfSeed+95.,.9);cr=max(cr,tfLn(v.y/18.,.0006,fw)*(1.-smoothstep(.0,.06,length(pa-ba*h)))*step(.5,tfH(v.zw,tfSeed).x));}
  m.c*=1.-.85*cr;m.h-=.002*cr;}
 // 7 ладони на стекле проступают изнутри, одна за другой
 if(tfOn(TF_HANDS)){float acc=0.;for(int i=0;i<6;i++){vec3 h=tfH(vec2(float(i),tfSeed),97.);float t0=float(i)/6.;float a=smoothstep(t0,t0+.12,pr);if(a<=0.)continue;
   vec2 c=vec2((h.x-.5)*1.,.9+(h.y-.5)*.9);float sc=1.+.04*sin(uTfTime*1.7+float(i));vec2 l=(s.p-c)*tfRot((h.z-.5)*.8)/sc;
   float hd=tfHand(l*vec2(1.,1.)/1.1);float pm=(1.-tfSt(0.,hd,fw))*(.5+.5*tfF01(s.p*70.,tfSeed+98.,3,fw*70.));acc=max(acc,pm*a);}
  m.c=mix(m.c,vec3(.62,.56,.52),acc*.85);m.a=max(m.a,acc*.85);m.r=mix(m.r,.45,acc);}
 // 11 надписи пальцем на запотевшем стекле
 if(tfOn(TF_FOGTEXT)){vec4 v=tfVor(s.p*55.,tfSeed+99.,1.);float drop=(1.-tfSt(.22,v.x,fw*55.))*step(.35,tfH(v.zw,tfSeed).x);
  float fog=.55+.2*tfF01(p*2.,tfSeed+100.,4,fw*2.);vec2 uv=tfTextUV(s.p,2.);float rev=step(uv.x,uTfLv.x*1.1);
  float tx=smoothstep(.2,.5,tfText(uv,uTfLv.w,0.))*rev;float run=0.;
  vec2 rc=vec2(floor(uv.x*24.),0.);vec3 rh=tfH(rc,tfSeed+101.);if(rh.x<.4&&uv.y<.35&&uv.y>-.6&&uv.x>0.&&uv.x<1.&&rev>.5)run=tfLn(abs(fract(uv.x*24.)-.5)/24.*1.7,.0018,fw)*step(-.6+rh.y*.5,uv.y);
  float clear=max(tx,run*.8);float f=fog*(1.-clear);m.c=mix(m.c,vec3(.7,.72,.74)*(1.-.25*drop),f*.85);m.a=mix(m.a,.88,f);m.r=mix(m.r,.55,f);m.a=max(m.a*(1.-clear*.6),.12);}
 // 12 сучки на дереве моргают, как глаза
 if(tfOn(TF_EYES)){vec2 c=floor(s.p/vec2(.9,.6));vec3 h=tfH(c,tfSeed+102.);if(h.x<.45){vec2 l=s.p-c*vec2(.9,.6)-vec2(.45,.3)-(h.yz-.5)*vec2(.4,.2);
   float ph=fract(uTfTime/(2.6+3.*h.y)+h.z);float open=(1.-smoothstep(.0,.03,ph)*(1.-smoothstep(.06,.1,ph)))*(1.-smoothstep(2.,4.,uTfLv.y))*(.35+.65*pr);
   float w=.055;float ey=.032*open;float alm=length(vec2(l.x/w,l.y/max(ey,.0015)));float lidm=1.-smoothstep(.95,1.05,alm);
   float rings=fract(length(l*vec2(1.,1.6))*70.);float knot=1.-smoothstep(.06,.1,length(l*vec2(1.,1.6)));m.c=mix(m.c,m.c*.45*(.7+.6*rings),knot);
   vec2 g=vec2(sin(uTfTime*.7+h.x*9.),sin(uTfTime*.5+h.y*7.))*vec2(.015,.006);float ir=length(l-g);
   float pup=mix(.011,.0045,s.beam);vec3 ec=mix(vec3(.75,.68,.5),vec3(.35,.17,.04),1.-tfSt(.022,ir,fw));ec=mix(ec,vec3(.01),1.-tfSt(pup,ir,fw));
   m.c=mix(m.c,ec,lidm);m.r=mix(m.r,.12,lidm);m.wet=max(m.wet,lidm*.8);m.h+=.003*lidm;}}
}
