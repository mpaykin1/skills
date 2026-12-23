// ===== Погода 2: ещё 13 семейств, у каждого виды по зерну =====
//  6 дождь со снегом: смывает кровь, потом подмерзает        tfSleet            (поверхность)
//  7 иней на стекле: растёт, пока стоишь; тает от огня        tfFrostGlass       (поверхность)
//  8 позёмка: снег, пепел, песок змеями по дороге            tfDrift            (воздух у земли)
//  9 пар из люков, гнётся по ветру                           tfSteam, tfManhole
// 10 северное сияние, кровавая луна, затмение                tfSkyX             (небо)
// 11 тонкий лёд на лужах трескается под колёсами             tfThinIce          (tfWet, вид 5)
// 12 метель волнами: даль пропадает и возвращается           tfBlizzard, tfFlakes
// 13 окна зажигаются и гаснут, отражаются в мокром           tfSkyline + tfReflect (atmos)
// 14 тени без теневых карт: окно, ветки, жалюзи, фигура, углы tfShade
// 15 порывы ветра: один порыв на все эффекты                 tfGust (+ TextureForge.gust в JS)
// 16 лучи фонарей, фар, луны, солнца; блики                  tfRays, tfGlint
// 17 пыль: плёнка, мазки ладоней, следы ног, к углам; пылинки tfDust, tfMotes
// 18 паутина: колесо, полотно, свисающие нити, пыльная       tfWeb
// Всё выключено нулями: если число 0, функция сразу выходит и ничего не стоит.
uniform vec4 uTfIce;      // иней на стекле: x рост 0..1 (0 = нет), y вид (0 папоротник, 1 перья, 2 звёзды)
uniform vec4 uTfBox;      // рамка стекла или стены: xy центр, zw полуразмер (в координатах поверхности s.p)
uniform vec4 uTfHeat;     // огонь у стекла: xy место, z радиус, w сила
uniform vec4 uTfHit[4];   // удары по тонкому льду: xy место (s.p), z радиус, w время с удара (<0 нет)
uniform vec4 uTfSteam[4]; // люки с паром: xyz место (мир), w сила (0 нет)
uniform vec4 uTfSh;       // тень: x вид (0 нет,1 окно,2 ветки,3 жалюзи,4 фигура,5 углы), y сила, z мягкость, w масштаб
uniform vec4 uTfShP;      // тень: xy сдвиг, z угол, w ход фигуры 0..1
uniform vec4 uTfWeb;      // паутина: x сила (0 нет), y вид (0 колесо,1 полотно,2 нити,3 пыльная), z размер, w угол рамки (0 лв,1 пв,2 лн,3 пн)
uniform vec4 uTfDust;     // пыль: x сила (0 нет), y вид (0 плёнка,1 мазки ладоней,2 следы ног,3 к углам, песок)

vec2 tfWind(){return vec2(cos(tfWx.z),sin(tfWx.z));}
// 15 порыв: общая сила ветра tfWx.w, волна порыва бежит по ветру — соседние эффекты дёргаются по очереди, а не разом
float tfGust(vec2 p){return tfWx.w*(.55+.45*sin(dot(p,tfWind())*.12-uTfTime*1.7+tfN(p*.03,tfSeed+450.)*3.));}
// погода по зерну прямо на видеокарте (свой набор у каждого района)
void tfWeatherVary(float sd){vec3 a=tfH(vec2(sd,11.),212.),b=tfH(vec2(sd,12.),212.);
 tfB0=vec4(floor(a.x*3.99),floor(a.y*2.99),floor(a.z*3.99),floor(b.x*3.99));tfB1=vec4(0.,floor(b.z*2.99),.25+.55*a.x,floor(fract(a.y*7.)*3.99));
 tfB2=vec4(floor(fract(b.x*5.)*4.99),.6+.6*b.y,b.z,0.);tfWx=vec4(step(.6,a.z)*.8,fract(uTfTime*.03+b.x),a.x*6.283,.2+.6*b.z);
 if(tfB0.y>.5&&tfB0.y<1.5)tfMoonC=vec3(1.,.25,.12);}

// 6 дождь со снегом: кровь бледнеет и стекает розовыми струйками, вода морщит отражения; потом всё схватывается глазурью
void tfSleet(inout TFm m,TFs s){float a=tfWx.x;if(a<=0.)return;vec2 p=s.p;float fw=s.fw,ph=tfWx.y;
 float rain=a*(1.-smoothstep(.5,.62,ph)),frz=a*smoothstep(.5,.8,ph),wash=a*smoothstep(.05,.5,ph);
 float br=clamp((m.c.r-max(m.c.g,m.c.b)*1.25)*6.,0.,1.),lum=dot(m.c,vec3(.3,.59,.11));
 float px=p.x+.012*sin(p.y*6.+floor(p.x*24.)*1.7);float cx=floor(px*24.);vec3 h=tfH(vec2(cx,3.),tfSeed+401.);float run=fract(p.y*.35+uTfTime*(.12+.25*h.x)+h.y);
 float far=(1.-smoothstep(.02,.06,fw))*step(.55,h.y),col=abs(fract(px*24.)-.5)/24.;
 float str=tfLn(col,.006+.006*h.z,fw)*smoothstep(0.,.3,run)*(1.-run)*s.wall*far;
 m.c=mix(m.c,vec3(lum*.8+.04,lum*.7,lum*.7),br*wash*.85);m.c=mix(m.c,m.c*.7+vec3(.07,0.,0.)*uTfW1.x,str*rain*.7);
 m.wet=max(m.wet,rain*.85+str*rain);m.h+=.0008*rain*tfN(p*30.+vec2(0.,uTfTime*2.),tfSeed+402.)*far;
 float ic=frz*(.6+.4*tfF01(p*3.,tfSeed+403.,3,fw*3.));m.c=mix(m.c,m.c*.6+vec3(.12,.15,.19),ic*.6);m.wet=max(m.wet*(1.-frz),ic);m.r=mix(m.r,.05,ic);
 float drip=tfLn(col,.003+.01*h.z*(1.-fract(p.y*2.+h.y)),fw)*s.wall*step(.6,h.x)*far;m.c=mix(m.c,vec3(.6,.68,.76),drip*frz*.7);m.h+=.003*drip*frz;
 vec4 v=tfVor(p*40.,tfSeed+404.,1.);float gr=(1.-smoothstep(.12,.2,v.x))*step(.55,tfH(v.zw,tfSeed+405.).x)*a*(.3+.7*(1.-s.wall))*(1.-smoothstep(.01,.03,fw));
 m.c=mix(m.c,vec3(.8,.84,.88),gr*.8);}

// 7 иней на стекле: ползёт от рамы к середине (рост 0..1 — сколько стоишь на месте), огонь протаивает круг, край мокрый
void tfFrostGlass(inout TFm m,TFs s){float g=uTfIce.x;if(g<=0.)return;vec2 p=s.p,d=abs(p-uTfBox.xy)/max(uTfBox.zw,vec2(1e-3));float fw=s.fw;
 float e=1.-max(d.x,d.y),ed=e*min(uTfBox.z,uTfBox.w);float n=tfF01(p*2.5,tfSeed+411.,4,fw*2.5);
 float grow=tfSt(0.,g*1.1-e-.3*(n-.5),fw*3.+.02),ty=uTfIce.y,pat;
 if(ty<.5){pat=tfLn(abs(tfF(p*6.,tfSeed+412.,5,fw*6.)),.03,fw*6.)+.6*tfLn(abs(tfF(p*17.,tfSeed+413.,3,fw*17.)),.05,fw*17.);}
 else if(ty<1.5){float u=d.x>d.y?p.y:p.x;pat=smoothstep(.45,.8,tfF01(vec2(u*18.,ed*3.),tfSeed+414.,4,fw*18.))+.4*tfLn(abs(fract(u*18.+ed*9.)-.5)/18.,.004,fw);}
 else{vec2 c=floor(p*7.);vec3 hh=tfH(c,tfSeed+415.);vec2 lc=(fract(p*7.)-.5-(hh.xy-.5)*.4)/7.;float r=length(lc),an=atan(lc.y,lc.x)+hh.z*6.283;
  pat=tfLn(abs(sin(an*3.))*r,.003,fw)*(1.-smoothstep(0.,.06+.02*hh.x,r))*step(.2,hh.y)*1.4+.12*n;}
 float frost=clamp(grow*(.25+.9*pat),0.,1.);
 float hd=length(p-uTfHeat.xy),R=max(uTfHeat.z,1e-3),mt=uTfHeat.w*(1.-smoothstep(R*.6,R,hd));frost*=1.-mt;
 float ring=uTfHeat.w*exp(-pow((hd-R*.8)/(R*.2+.005),2.));
 m.c=mix(m.c,vec3(.8,.86,.93),frost*.9);m.a=max(m.a,frost*.92);m.r=mix(m.r,.6,frost);m.m*=1.-frost;m.h+=.0012*frost*pat;
 m.wet=max(m.wet,ring*.9+mt*.4);m.e+=vec3(1.,.45,.15)*.05*uTfHeat.w*exp(-hd*hd/(R*R)*2.)*(.9+.1*sin(uTfTime*5.+sin(uTfTime*1.7)));}

// 8 позёмка: змейки снега (пепла, песка) бегут у самой земли по ветру, в порыв — быстрее и гуще. rgb уже умножен на долю a
vec4 tfDrift(vec3 ro,vec3 rd,float th){float ty=tfB0.w;if(ty<.5||rd.y>-.002)return vec4(0);vec2 wd=tfWind(),pd=vec2(-wd.y,wd.x);
 vec3 c=ty<1.5?vec3(.78,.82,.9):ty<2.5?vec3(.36,.35,.34):vec3(.62,.5,.32);vec4 o=vec4(0);
 for(int i=0;i<2;i++){float y=.04+.18*float(i),t=(y-ro.y)/rd.y;if(t<0.||t>th||t>80.)continue;vec2 p=(ro+rd*t).xz;float al=dot(p,wd),ac=dot(p,pd),g=tfGust(p);
  float fw=length(fwidth(p));float sn=ac+.8*sin(al*.22+uTfTime*.5+tfN(vec2(al*.05,ac*.1),tfSeed+451.)*4.);
  float d=smoothstep(.5,.85,tfF01(vec2(al*.25-uTfTime*(2.+4.*g),sn*1.4),tfSeed+452.+float(i),4,fw*1.4))*(.4+.6*g)*(1.-float(i)*.45);
  float wisp=tfF01(vec2(al*2.-uTfTime*(6.+10.*g),sn*9.),tfSeed+453.,3,fw*9.);d*=mix(.6,.4+.9*wisp,clamp(1.-fw*3.,0.,1.));
  d*=1.-smoothstep(40.,80.,t);o.rgb+=c*(tfFogC*2.+.12)*d*(1.-o.a);o.a+=d*(1.-o.a);}
 return o;}

// 9 люк: крышка с прорезями, из прорезей свет (у больного пара — зелёный)
void tfManhole(inout TFm m,TFs s){if(tfB1.w<.5)return;float fw=s.fw;
 for(int i=0;i<4;i++){vec4 S=uTfSteam[i];if(S.w<=0.)continue;vec2 d=s.p-S.xz;float r=length(d);if(r>.5)continue;
  float cov=1.-tfSt(.4,r,fw),rim=tfLn(abs(r-.4),.025,fw),slot=tfLn(abs(fract(d.x*7.)-.5)/7.,.012,fw)*step(r,.33);
  m.c=mix(m.c,vec3(.05,.05,.055)+tfF01(d*20.,tfSeed+461.,3,fw*20.)*.03,cov);m.m=mix(m.m,.6,cov);m.r=mix(m.r,.45,cov);m.h-=.002*slot;
  m.c=mix(m.c,vec3(.1),rim*.6);m.e+=(tfB1.w>2.5?vec3(.25,.6,.12):vec3(.6,.35,.15))*slot*.12*S.w;}}
// 9 пар: столб клубится вверх, расширяется и гнётся по ветру; в порыв ложится почти горизонтально
vec4 tfSteam(vec3 ro,vec3 rd,float th){float ty=tfB1.w;if(ty<.5)return vec4(0,0,0,1);vec2 wd=tfWind(),pw=vec2(-wd.y,wd.x);vec3 acc=vec3(0);float T=1.;
 vec3 sc=ty<1.5?vec3(.62,.64,.68):ty<2.5?vec3(.5,.5,.52):vec3(.38,.55,.26);float dk=ty<1.5?1.:ty<2.5?2.2:1.5;
 for(int i=0;i<4;i++){vec4 S=uTfSteam[i];if(S.w<=0.)continue;vec3 v=ro-S.xyz;float tc=-dot(v.xz,rd.xz)/max(dot(rd.xz,rd.xz),1e-4);
  float t0=max(tc-4.,0.),t1=min(tc+4.,th);if(t1<=t0)continue;float dt=(t1-t0)/8.,gk=tfGust(S.xz);
  for(int j=0;j<8;j++){vec3 q=ro+rd*(t0+dt*(float(j)+.5));float h=q.y-S.y;if(h<0.||h>6.)continue;float hn=h/6.;
   vec2 ax=S.xz+wd*(.4+2.6*gk)*hn*hn*3.;float R=.18+.9*hn;vec2 dq=q.xz-ax;float r2=dot(dq,dq)/(R*R);if(r2>1.5)continue;
   float n=tfF01(vec2(dot(dq,pw)*1.5,h*.9-uTfTime*(1.2+gk)),tfSeed+471.+float(i),3,0.);
   float a=exp(-S.w*dk*exp(-r2*2.)*(1.-hn)*(.3+n*1.2)*1.6*dt);acc+=T*(1.-a)*sc;T*=a;}}
 return vec4(acc*(tfFogC*2.+.35),T);}

// 10 небо: сияние занавесом (зелёное, красное, фиолетовое), кровавая луна, затмение с короной
vec3 tfSkyX(vec3 rd,vec3 col,float cl){float ak=tfB0.x;
 if(ak>.5&&rd.y>0.){vec3 c1=ak<1.5?vec3(.1,1.,.4):ak<2.5?vec3(1.,.12,.18):vec3(.55,.2,1.),c2=ak<1.5?vec3(.2,.35,1.):ak<2.5?vec3(1.,.45,.15):vec3(.15,.85,.75);
  float az=atan(rd.x,-rd.z);vec3 a=vec3(0);
  for(int i=0;i<3;i++){float fi=float(i),x=az*3.+fi*2.3;
   // нижний край занавеса волной ходит по небу, складки — вертикальные лучи
   float e0=.1+.06*fi+.05*sin(x*1.3+uTfTime*.05*(1.+fi)+fi)+.05*tfF(vec2(x*.8,uTfTime*.02+fi*5.),tfSeed+421.+fi,3,0.);
   float d=rd.y-e0,band=d>0.?exp(-d*(5.+fi*2.)):exp(-d*d*900.);
   float fw=length(fwidth(vec2(x*14.))),rr=mix(tfV(vec2(x*14.,uTfTime*.12+fi*7.),tfSeed+424.+fi),.5,clamp(fw*.6,0.,1.));
   float side=smoothstep(.0,.6,sin(x*.5+fi*1.7+uTfTime*.01)*.5+.5);
   a+=mix(c1,c2,clamp(d*3.,0.,1.))*band*(.35+.9*rr*rr)*side*(.7-.18*fi);}
  col+=a*smoothstep(0.,.08,rd.y)*(1.-cl*.7)*.9;}
 float mk=tfB0.y;if(mk>.5){vec3 md=tfMoonDir();float ma=acos(clamp(dot(rd,md),-1.,1.)),mr=.022+.03*tfA3.y;
  if(mk<1.5){col+=vec3(.5,.05,.02)*exp(-ma*4.)*.12*(1.-cl*.6)+vec3(.05,.004,0.)*smoothstep(.4,0.,rd.y);}
  else{float disc=1.-smoothstep(mr*.95,mr,ma);col=mix(col,vec3(.012,.008,.008),disc*(1.-cl*.9));
   vec3 rt=normalize(cross(md,vec3(0,1,0))),up=cross(rt,md),v=rd-md*dot(rd,md);float phi=atan(dot(v,up),dot(v,rt));
   col+=vec3(1.,.9,.8)*exp(-max(ma-mr,0.)/(.006+.01*tfV(vec2(phi*5.,uTfTime*.05),tfSeed+426.)))*(1.-disc)*.9*(1.-cl*.8);}}
 return col;}

// 11 тонкий лёд на лужах: тёмная вода подо льдом, пузырьки; удар колеса — трещина разбегается за доли секунды, в центре пролом
void tfThinIce(inout TFm m,TFs s,float pd,float amt){vec2 p=s.p;float fw=s.fw,ice=pd;m.wet=max(m.wet,.4*amt);
 float bub=smoothstep(.72,.9,tfF01(p*11.,tfSeed+431.,3,fw*11.));
 m.c=mix(m.c,vec3(.06,.07,.09)+bub*vec3(.35,.38,.42),ice);m.wet=max(m.wet,ice);m.r=mix(m.r,.04,ice);m.h*=1.-ice;
 float ty=tfB1.y,cr=0.,dark=0.;
 for(int i=0;i<4;i++){vec4 H=uTfHit[i];if(H.w<0.)continue;vec2 d=p-H.xy;float r=length(d),R=H.z*(1.-exp(-H.w*6.));if(r>R+.05)continue;
  vec3 hh=tfH(floor(H.xy*7.)+float(i),tfSeed+432.);float ins=1.-smoothstep(R*.85,R+.001,r),c;
  if(ty<.5){float k=7.+floor(hh.x*5.),an=atan(d.y,d.x)/6.283*k+hh.y+.08*sin(r*20.);
   c=tfLn((.5-abs(fract(an)-.5))/k*6.283*r,.006,fw)+tfLn(abs(r-R*.35*(.8+.4*hh.z)),.005,fw)*.8+tfLn(abs(r-R*.7),.004,fw)*.6;}
  else if(ty<1.5){vec4 v=tfVor(d*(14.-6.*r/max(R,.01))+hh.xy*9.,tfSeed+433.,.8);c=tfLn(v.y/10.,.005,fw)+tfLn((.5-abs(fract(atan(d.y,d.x)/6.283*6.+hh.z)-.5))/6.*6.283*r,.006,fw);}
  else{float u=dot(d,vec2(cos(hh.x*6.283),sin(hh.x*6.283)));c=tfLn(abs(fract(u*5.+.3*tfF(d*3.,tfSeed+434.,2,fw*3.))-.5)/5.,.006,fw);}
  cr=max(cr,c*ins*ice);dark=max(dark,ice*(1.-smoothstep(R*.12,R*.2+.001,r)));}
 m.c=mix(m.c,vec3(.8,.85,.9),cr*.8);m.r=mix(m.r,.5,cr);m.c=mix(m.c,vec3(.03,.035,.04),dark);m.wet=max(m.wet,dark);}

// 12 метель: стена снега идёт волной — даль пропадает и снова проступает. Виды: волны, порывы, вихри
vec4 tfBlizzard(vec3 ro,vec3 rd,float th){float ty=tfB0.z;if(ty<.5)return vec4(0,0,0,1);float tm=min(th,140.),T=1.;vec2 wd=tfWind();vec3 acc=vec3(0),sc=tfFogC*2.4+vec3(.07,.08,.1);
 for(int i=0;i<6;i++){float t0=tm*float(i)/6.,t1=tm*float(i+1)/6.;vec3 q=ro+rd*(t0+t1)*.5;float al=dot(q.xz,wd),w;
  if(ty<1.5)w=.5+.5*sin(al*.07-uTfTime*(.9+tfWx.w));
  else if(ty<2.5){float g=tfV(vec2(al*.02-uTfTime*.35,0.),tfSeed+441.);w=g*g*g*2.2;}
  else{float an=tfN(q.xz*.04+uTfTime*.03,tfSeed+443.)*6.283;w=.4+.6*tfV(q.xz*.06+vec2(cos(an),sin(an))*uTfTime*.6,tfSeed+444.);}
  float dn=(.005+.032*w*w)*(.6+.8*tfF01(q.xz*.05-wd*uTfTime*.9,tfSeed+442.,2,0.));float a=exp(-dn*(t1-t0));acc+=T*(1.-a)*sc;T*=a;}
 return vec4(acc,T);}
// 6/12 хлопья и капли у камеры: 3 слоя. horiz 0 — падают (капля чёрточкой, снег точкой), 1 — метель летит вбок полосами
// Размер не меньше пикселя, яркость делится на площадь — точки не мигают.
vec3 tfFlakes(vec3 rd,float amt,float horiz){if(amt<=0.)return vec3(0);float g=tfWx.w;vec3 o=vec3(0);vec2 sp=vec2(atan(rd.x,-rd.z),asin(clamp(rd.y,-1.,1.)));
 for(int i=0;i<3;i++){float fi=float(i),D=1.5+fi*2.2,sc=24./D;vec2 vel=mix(vec2(.3*g,-1.6),vec2(2.5+4.*g,-.25),horiz)*(1.+fi*.2);
  vec2 q=sp*sc-vel*uTfTime*sc/D*.4;vec3 h=tfH(floor(q),tfSeed+481.+fi*7.);vec2 f=fract(q)-.5-(h.yz-.5)*.6,dir=normalize(vel);
  float st=horiz>.5?5.:(h.z<.5?3.5:1.),al=dot(f,dir),ac=dot(f,vec2(-dir.y,dir.x)),fw=length(fwidth(q)),r=max(.045,fw*.8);
  o+=exp(-(ac*ac+al*al/(st*st))/(r*r))*(.045/r)*(.045/r)*step(h.x,amt)*(.25-.05*fi);}
 return o*(tfFogC*3.+.25);}

// 14 тени без теневых карт: одна формула на пиксель, ни одного лишнего прохода. Возвращает, насколько темно (0..1)
float tfShade(TFs s){float ty=uTfSh.x;if(ty<.5)return 0.;vec2 p=s.p-uTfShP.xy;float an=uTfShP.z,cs=cos(an),sn=sin(an);p=vec2(cs*p.x-sn*p.y,sn*p.x+cs*p.y)*uTfSh.w;
 float so=uTfSh.z*.2+s.fw*uTfSh.w+.002,sh=0.;
 if(ty<1.5){vec2 d=abs(p)-vec2(.55,.7);float lit=1.-smoothstep(-so,so,max(d.x,d.y));float bars=max(1.-smoothstep(.02,.02+so,abs(p.x)),1.-smoothstep(.02,.02+so,abs(p.y-.12)));sh=1.-lit*(1.-bars);}
 else if(ty<2.5){vec2 q=p+vec2(sin(uTfTime*.7+p.y*2.)*.04,cos(uTfTime*.5)*.02)*(1.+3.*tfWx.w);
  float b=tfLn(abs(tfF(q*1.6,tfSeed+511.,4,so*1.6)),.05,so*2.+.01);float lf=tfSt(.6,tfF01(q*4.5,tfSeed+512.,5,so*4.5),so*9.+.02)*tfSt(.45,tfF01(q*1.2,tfSeed+513.,3,0.),.1);sh=max(b,lf);}
 else if(ty<3.5){vec2 d=abs(p)-vec2(.6,.75);float lit=1.-smoothstep(-so,so,max(d.x,d.y));float y=p.y+.15*p.x+.01*sin(uTfTime*.6);sh=1.-lit*(1.-smoothstep(-so*3.,so*3.,abs(fract(y*9.)-.5)-.22));}
 else if(ty<4.5){vec2 q=p-vec2(mix(-1.4,1.4,uTfShP.w),0.);float d=min(length(q-vec2(0.,.55))-.11,tfCap(q,vec2(0.,.35),vec2(0.,-.4),.17));
  d=min(d,min(tfCap(q,vec2(-.2,.3),vec2(-.24,-.15),.05),tfCap(q,vec2(.2,.3),vec2(.25,-.1),.05)));sh=(1.-smoothstep(-so*2.,so*2.,d))*step(-.01,uTfShP.w)*step(uTfShP.w,1.01);}
 else if(ty<5.5){vec2 d=abs(s.p-uTfBox.xy)/max(uTfBox.zw,vec2(1e-3));sh=(1.-smoothstep(0.,.35,1.-max(d.x,d.y)))*.7+(1.-smoothstep(0.,.25,s.y))*.5;}
 else if(ty<6.5){ // 6 кроны деревьев сверху: пятна тени со световыми прорехами, сдвинуты от солнца (длиннее утром и вечером), качаются от ветра
  float w=uTfShP.w;vec2 q=p+vec2(sin((w-.5)*2.4),.4)*(1.5+3.*abs(w-.5))+tfWind()*sin(uTfTime*.8)*.08*(1.+3.*tfWx.w);
  vec4 v=tfVor(q*.25,tfSeed+515.,.9);float r=.3+.1*tfH(v.zw,tfSeed+516.).x;float can=1.-smoothstep(r-.02,r+.03+so*.25,v.x+.16*tfF(q*.6,tfSeed+518.,4,so*.6)+.05*tfF(q*3.,tfSeed+514.,3,so*3.));
  sh=can*step(.3,tfH(v.zw,tfSeed+519.).y)*(1.-.6*smoothstep(.62,.7,tfF01(q*1.5,tfSeed+520.,4,so*1.5)));}
 else{ // 7 кварталы сверху: тени домов (клетка 20 м); сторона и длина по времени суток uTfShP.w (0 утро, .5 полдень, 1 вечер)
  float w=clamp(uTfShP.w,0.,1.),az=mix(-1.3,1.3,w),el=max(.14,sin(3.1416*w)*1.1);vec2 sd=vec2(sin(az),cos(az));float ct=cos(el)/sin(el);vec2 P=s.p;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 cc=floor(P/20.)+vec2(float(i),float(j));vec3 h=tfH(cc,tfSeed+517.);vec2 o=P-(cc+.5)*20.,hb=vec2(5.+4.*h.x,5.+4.*h.y);
   if(max(abs(o.x)-hb.x,abs(o.y)-hb.y)<0.)continue;vec2 dv=sd*(6.+24.*h.z)*ct,inv=1./(dv+vec2(1e-5));vec2 t1=(-hb-o)*inv,t2=(hb-o)*inv,tn=min(t1,t2),tx=max(t1,t2);
   float a=max(max(tn.x,tn.y),0.),b=min(min(tx.x,tx.y),1.);sh=max(sh,smoothstep(0.,.03,b-a));}}
 return clamp(sh,0.,1.)*uTfSh.y;}

// 16 лучи: светящийся воздух у огней (точная формула света точки в тумане) с полосами; луна и низкое солнце — лучи в просветах туч
vec3 tfRays(vec3 ro,vec3 rd,float th){float ty=tfB2.x;if(ty<.5)return vec3(0);float k=tfB2.y*(.4+tfA1.x*25.),tm=min(th,200.);vec3 o=vec3(0);
 if(ty<2.5){for(int i=0;i<8;i++){vec4 L=uTfL[i];if(L.w<=0.)continue;float kd=uTfLc[i].w;if((ty<1.5)!=(kd<.5))continue;
   vec3 v=ro-L.xyz;float b=dot(rd,v),h=sqrt(max(dot(v,v)-b*b,1e-3)),I=(atan((tm+b)/h)-atan(b/h))/h;
   vec3 pc=ro+rd*clamp(-b,0.,tm)-L.xyz;vec3 dir=kd<.5?vec3(0,-1,0):kd<1.5?normalize(vec3(.05,-.12,1.)):vec3(0,0,-1);
   float co=dot(normalize(pc),dir),near=smoothstep(3.,9.,length(v)),cone=near*(kd<.5?smoothstep(.3,.9,co):kd<1.5?smoothstep(.75,.97,co):.25);
   float sh=.55+.45*tfV(vec2(atan(pc.x,pc.z)*9.,uTfTime*.1),tfSeed+491.+float(i));o+=uTfLc[i].rgb*L.w*I*cone*sh*.16;}}
 else{vec3 md=ty<3.5?tfMoonDir():normalize(vec3(-.6,.12,-.8)),lc=ty<3.5?tfMoonC*.6:vec3(1.,.62,.3);float c=max(dot(rd,md),0.);
  vec3 rt=normalize(cross(md,vec3(0,1,0))),up=cross(rt,md),v=rd-md*dot(rd,md);float phi=atan(dot(v,up),dot(v,rt));
  float sh=smoothstep(.35,.9,tfV(vec2(phi*10.,uTfTime*.03),tfSeed+495.));o+=lc*(pow(c,5.)*sh*(.25+.75*tfCloud(rd,0.))*.7+pow(c,40.)*.3);}
 return o*k;}
// 16 блики: крошечные искры на снегу, льду, мокром. Меняются только от взгляда и света (не мигают сами), вдали гаснут
float tfGlint(vec3 P,vec3 N,vec3 V,vec3 Ld,float fw,float amt){if(amt<=0.)return 0.;vec3 q=P*28.,c=floor(q),h=tfH3(c+tfSeed);vec3 f=fract(q)-.5-(h-.5)*.6;
 float r=max(.12,fw*20.),dt=exp(-dot(f,f)/(r*r))*(.12/r)*(.12/r);vec3 nf=normalize(N+(tfH3(c+17.)-.5)*.9);
 return dt*pow(max(dot(reflect(-Ld,nf),V),0.),300.)*step(h.x,.35)*amt*30.*(1.-smoothstep(.15,.4,fw*28.));}

// 17 пыль на поверхности: плёнка (гуще сверху), мазки пальцами, следы обуви, нанесённая к углам (песок)
void tfDust(inout TFm m,TFs s){float a=uTfDust.x;if(a<=0.)return;float ty=uTfDust.y;vec2 p=s.p;float fw=s.fw;
 float film=a*(.35+.65*max(smoothstep(.3,.9,s.n.y),1.-s.wall*.5))*(.7+.5*tfF01(p*3.,tfSeed+501.,4,fw*3.)),wipe=0.;
 vec3 dc=ty>2.5?vec3(.55,.45,.3):vec3(.42,.4,.37);
 if(ty>.5&&ty<1.5){for(int i=0;i<3;i++){vec3 h=tfH(vec2(float(i),7.),tfSeed+502.);vec2 a0=uTfBox.xy+(h.xy-.5)*uTfBox.zw*1.2,dir=vec2(cos(h.z*6.283),sin(h.z*6.283))*.35;
   for(int j=0;j<4;j++){vec2 o=vec2(-dir.y,dir.x)*(float(j)-1.5)*.045;wipe=max(wipe,1.-tfSt(.014,tfCap(p,a0+o,a0+o+dir*(.8+.2*float(j-j/2*2)),0.),fw));}}}
 else if(ty>1.5&&ty<2.5){for(int k=0;k<6;k++){float fk=float(k),sd=mod(fk,2.)<.5?-1.:1.;vec2 c=uTfBox.xy+vec2(sd*.09+.05*sin(fk*.9),-uTfBox.w*.85+fk*.3);vec2 q=p-c;
   float d=min(length(q*vec2(1.,.5)-vec2(0.,.02))-.05,length((q+vec2(0.,.1))*vec2(1.,.8))-.04);wipe=max(wipe,(1.-tfSt(0.,d,fw))*(.6+.4*step(.5,fract(q.y*60.))));}}
 else if(ty>2.5){vec2 d=abs(p-uTfBox.xy)/max(uTfBox.zw,vec2(1e-3));film*=1.+2.*(1.-smoothstep(0.,.18,1.-max(d.x,d.y)))*(.5+.5*tfF01(p*9.,tfSeed+504.,3,fw*9.));}
 float f=clamp(film*(1.-wipe*.9),0.,1.);m.c=mix(m.c,dc*(.85+.3*tfF01(p*25.,tfSeed+503.,3,fw*25.)),f*.85);m.r=mix(m.r,1.,f);m.wet*=1.-f;m.m*=1.-f*.8;m.c*=1.-wipe*film*.12;}
// 17 пылинки в воздухе: медленно плывут, видны только в свете (glow — сколько света в этом пикселе)
vec3 tfMotes(vec3 rd,float amt,vec3 glow){if(amt<=0.)return vec3(0);vec3 o=vec3(0);vec2 sp=vec2(atan(rd.x,-rd.z),asin(clamp(rd.y,-1.,1.)));
 for(int i=0;i<2;i++){float fi=float(i),sc=60.-fi*25.;vec2 q=sp*sc+vec2(sin(uTfTime*.21+fi),cos(uTfTime*.17+fi*2.))*1.5+tfWind()*tfWx.w*uTfTime*.8;
  vec3 h=tfH(floor(q),tfSeed+505.+fi);vec2 f=fract(q)-.5-(h.yz-.5)*.7;float fw=length(fwidth(q)),r=max(.05,fw*.8);
  o+=exp(-dot(f,f)/(r*r))*(.05/r)*(.05/r)*step(h.x,amt*.6);}
 return o*(glow*6.+.01);}

// 18 паутина в углу рамки uTfBox: колесо с провисшей спиралью и дырами, полотно, свисающие нити с комочками, пыльная.
// Дрожит от сквозняка (порыв tfWx.w), блестит в луче фонаря. Нити тоньше пикселя не рябят — плавно бледнеют.
float tfWebW(vec2 q,float ty,float R,float fw,float g){float r=length(q),an=atan(q.y,q.x),w=0.;
 if(ty<.5||ty>2.5){float N=9.,u=an/1.5708*N;w=tfLn((.5-abs(fract(u)-.5))/N*1.5708*r,max(.0016,fw*.55),fw)*step(r,R);
  float spc=R/16.,rr=r+.015*R*sin(fract(u)*3.1416);w=max(w,tfLn(abs(fract(rr/spc)-.5)*spc,max(.0013,fw*.5),fw)*step(R*.12,r)*step(r,R)*step(.35,tfF01(q*6.,tfSeed+521.,3,0.)));}
 else if(ty<1.5){float n1=abs(tfF(vec2(q.x*30.+q.y*12.,q.y*30.-q.x*8.),tfSeed+522.,3,fw*30.)),n2=abs(tfF(vec2(q.x*9.-q.y*28.,q.y*10.+q.x*25.),tfSeed+523.,3,fw*30.));
  w=(1.-smoothstep(R*.3,R,r+.15*R*sin(an*3.)))*(.5+.6*(tfLn(n1,.05,fw*30.)+tfLn(n2,.05,fw*30.)));}
 else{for(int i=0;i<5;i++){vec3 h=tfH(vec2(float(i),3.),tfSeed+524.);float x0=h.x*R*1.2,L=R*(.4+.9*h.y),dy=q.y;
   float sw=sin(uTfTime*(.8+h.z)+h.x*9.)*(.02+.08*g)*pow(clamp(dy/L,0.,1.),2.);w=max(w,tfLn(abs(q.x-x0-sw),max(.0016,fw*.55),fw)*step(0.,dy)*step(dy,L)*(1.-dy/L*.4));
   w=max(w,1.-smoothstep(.005,.009+fw,length(vec2(q.x-x0-sw,dy-L))));}}
 if(ty>2.5){vec4 v=tfVor(q*60.,tfSeed+525.,1.);w=max(w,(1.-smoothstep(.1,.25,v.x))*step(.7,tfH(v.zw,tfSeed+526.).x)*step(r,R)*.8);}
 return w;}
// 18 паутина в углу рамки uTfBox: нить + её тень на стене (видно и на светлом, и на тёмном). Дрожит от сквозняка, блестит в луче
void tfWeb(inout TFm m,TFs s){float a=uTfWeb.x;if(a<=0.)return;float ty=uTfWeb.y,R=max(uTfWeb.z,.01),ci=uTfWeb.w,fw=s.fw,g=tfWx.w;
 vec2 sg=vec2(mod(ci,2.)<.5?1.:-1.,ci<1.5?-1.:1.),c=uTfBox.xy-uTfBox.zw*sg,q=(s.p-c)*sg;float tw=ty;
 if(ty>3.5){q=s.p-uTfBox.xy;sg=vec2(1.);tw=ty<4.5?0.:1.;} // 4 колесо через весь проём, 5 полотно в траве с росой
 q+=vec2(sin(uTfTime*1.3+q.y*9.),cos(uTfTime*1.1+q.x*8.))*.006*(.3+g)*length(q)/R;
 float fade=a*(1.-smoothstep(0.,.04,fw)),w=clamp(tfWebW(q,tw,R,fw,g)*fade,0.,1.),ws=clamp(tfWebW(q+vec2(.009,.011)*sg,tw,R,fw*2.,g)*fade,0.,1.);
 vec3 wc=ty>2.5?vec3(.55,.53,.5):vec3(.85,.85,.82);
 if(ty>4.5){vec4 v=tfVor(q*45.,tfSeed+527.,1.);float dew=(1.-smoothstep(.1,.22,v.x))*step(.55,tfH(v.zw,tfSeed+528.).x)*clamp(w*3.,0.,1.);m.e+=vec3(.9,.95,1.)*dew*.12;}
 m.c*=1.-ws*.45;m.c=mix(m.c,wc,w*.9);m.e+=wc*w*(.012+s.beam*.3);m.h+=.0003*w;}

// слой погоды на поверхности (вызывается из tfSurface после износа и живых слоёв)
void tfWeather(inout TFm m,TFs s){tfSleet(m,s);tfFrostGlass(m,s);tfDust(m,s);tfWeb(m,s);float sh=tfShade(s);m.c*=1.-sh*.85;m.e*=1.-sh*.6;}
