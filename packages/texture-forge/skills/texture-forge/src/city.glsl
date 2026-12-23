// ===== Город (вид сверху и с улицы): 5 материалов + городской слой. У каждого семейства много видов по зерну =====
// 10 tf_asphalt  асфальт по районам: новый, старый в трещинах и заплатках, брусчатка, бетонные плиты, пыльный промышленный;
//                люки, стёртая разметка (пунктир, двойная, зебра), масляные пятна
// 11 tf_roof     крыши сверху: рубероид полосами, гравий, профнастил, черепица, бетон с лужами; вентиляция, антенны с тенью, мох
// 12 tf_water    порт и вода: тёмная гавань, мутная река, тина, нефть; радужные пятна, мусор, пена у борта и след парома (рамка uTfBox)
// 13 tf_lawn     газоны и парки: стрижка полосами, дикая трава, сухая, парк с клумбами; вытоптанные тропинки, листья
// 14 tf_carpaint краска машины: глянец, металлик, матовая, два цвета; грязь снизу, сколы, ржавчина, дыры от пуль и вмятины (uTfMark)
// tfCity — слой поверх любого материала: граффити, ржавые вывески, следы погонь (шины, гильзы, стекло, кровь, подпалины),
//          сезоны (осень, зима с колеями, весна-слякоть), газеты и листья по ветру, лучи солнца между домами, неон в лужах
// Масштаб: s.p в метрах. Вид сверху на 20–40 м — мелкие детали сами гаснут по fw (без ряби).
uniform vec4 uTfCy0;    // x граффити, y вывески, z плакаты, w следы погонь (густота разбросанных по зерну)
uniform vec4 uTfCy1;    // x сезон (0 нет,1 осень,2 зима,3 весна-слякоть), y сила сезона, z газеты и листья по ветру, w лучи солнца и блики
uniform vec4 uTfCy2;    // x неон в лужах, y подпалины и пыль от взрывов (разбросанные), z грязь на машине, w сколы и ржавчина на машине
uniform vec4 uTfMark[8];// следы на месте событий: xy место (s.p), z вид (0 шины,1 гильзы,2 стекло,3 кровь,4 взрыв,5 пуля,6 вмятина), w время с события (<0 нет)

vec2 tfRot2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float tfBox2(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float tfFar(float fw,float a,float b){return 1.-smoothstep(a,b,fw);}   // деталь гаснет вдали

// ---------- 10 асфальт ----------
TFm tf_asphalt(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;
 float n=tfF01(p*.15,tfSeed+601.,4,fw*.15),ag=tfF01(p*30.,tfSeed+602.,3,fw*30.);
 vec3 c=mix(tfC0*.8,tfC0*1.3,n)*(.8+.4*mix(.5,ag,tfFar(fw,.01,.04)));TFm m=tfBase(c,.85);
 if(ty>1.5&&ty<2.5){vec4 v=tfVor(p*3.,tfSeed+603.,.7);float st=tfSt(.05,v.y/3.,fw);m.c=mix(tfC2,mix(tfC1,tfC0,tfH(v.zw,tfSeed).x)*(.8+.3*n),st);m.h=.01*st*smoothstep(0.,.3,v.y);}
 else if(ty>2.5&&ty<3.5){vec2 g=p/vec2(4.,3.);vec2 gf=fract(g);float j=max(tfLn(min(gf.x,1.-gf.x)*4.,.012,fw),tfLn(min(gf.y,1.-gf.y)*3.,.012,fw));
  m.c=mix(tfC1*(.85+.25*tfH(floor(g),tfSeed+604.).x),tfC2,j);m.h-=.004*j;}
 else if(ty>3.5){m.c=mix(m.c,tfC1*.95,.45*n);m.c=mix(m.c,vec3(.32,.27,.2),.35*smoothstep(.5,.8,tfF01(p*.4,tfSeed+605.,4,fw*.4)));}
 // трещины «сеткой» в старых районах + продольные
 float cz=smoothstep(.55-.35*tfP0.y,.8,tfF01(p*.25,tfSeed+606.,3,fw*.25));vec4 v=tfVor(p*1.6,tfSeed+607.,.9);
 float cr=tfLn(v.y/1.6,.006,fw)*cz*tfFar(fw,.03,.12);cr=max(cr,tfLn(abs(tfF(p*vec2(.08,.6),tfSeed+608.,4,fw*.6))*.8,.005,fw)*tfP0.y*.8);
 m.c=mix(m.c,tfC2*.6,cr*.85);m.h-=.004*cr;
 // заплатки: прямоугольники свежего чёрного асфальта со швом
 vec2 pc=floor(p/3.5);vec3 ph=tfH(pc,tfSeed+609.);if(ph.x<tfP0.z*.22){vec2 q=(fract(p/3.5)-.5)*3.5-(ph.yz-.5)*.8;float d=tfBox2(q,vec2(.6+ph.y,.4+ph.z*.9),.05);
  float in1=1.-tfSt(0.,d,fw);m.c=mix(m.c,tfC0*.7,in1);m.c=mix(m.c,tfC0*.45,tfLn(abs(d),.02,fw)*.8);m.r=mix(m.r,.7,in1);}
 // разметка: дороги вдоль x через каждые 20 м (середина y=0), две полосы шириной tfP1.w; края сплошные, середина по виду, у перекрёстков зебра
 float mk=tfP0.w,lw=tfP1.w,y=mod(p.y+10.,20.)-10.,wear=tfSt(.35+.3*tfP0.y,tfF01(p*vec2(.8,3.),tfSeed+610.,4,fw*3.),.1);float line=0.;
 float edge=tfLn(abs(abs(y)-lw),.05,fw);float xz=mod(p.x+20.,40.)-20.;
 if(mk>.5&&mk<1.5)line=tfLn(abs(y),.06,fw)*step(.45,fract(p.x/6.));
 else if(mk>1.5&&mk<2.5)line=max(tfLn(abs(y-.1),.05,fw),tfLn(abs(y+.1),.05,fw));
 else if(mk>2.5)line=tfLn(abs(y),.06,fw)*step(.7,fract(p.x/3.));
 line=max(line,edge*step(.5,mk));if(mk>.5)line=max(line,step(abs(xz),1.6)*step(abs(y),lw)*tfSt(0.,abs(fract(y*1.5)-.5)-.22,fw*1.5));
 m.c=mix(m.c,m.c*.8+tfC1*.1,step(lw+.3,abs(y))*.5);  // обочина светлее и пыльнее
 vec3 pc2=mk>1.5&&mk<2.5?vec3(.78,.62,.2):vec3(.82,.8,.74);m.c=mix(m.c,pc2*(.8+.2*ag),line*wear*.85);m.r=mix(m.r,.6,line*wear);
 // люки: круглые крышки с узором
 vec2 hc=floor(p/12.);vec3 hh=tfH(hc,tfSeed+611.);if(hh.x<.35){vec2 q=(fract(p/12.)-.5)*12.-(hh.yz-.5)*6.;float r=length(q),cov=1.-tfSt(.33,r,fw);
  float pat=hh.y<.5?tfLn(abs(fract(atan(q.y,q.x)/6.283*12.)-.5)/12.*6.283*r,.012,fw):tfLn(abs(fract(q.x*6.)-.5)/6.,.01,fw);
  m.c=mix(m.c,vec3(.12,.12,.13)*(1.-.4*pat),cov);m.c=mix(m.c,vec3(.06),tfLn(abs(r-.33),.02,fw));m.m=mix(m.m,.5,cov);m.r=mix(m.r,.5,cov);m.h+=.003*cov*(1.-pat);}
 // масляные пятна: тёмные, с радужным краем
 float oil=smoothstep(.72,.82,tfF01(p*.7+tfH(floor(p*.05),tfSeed+612.).xy*9.,tfSeed+613.,4,fw*.7))*tfP1.y;
 m.c=mix(m.c,m.c*.35,oil);m.e+=(.5+.5*cos(6.283*(tfF01(p*3.,tfSeed+614.,3,fw*3.)*2.+vec3(0.,.33,.67))))*.006*oil*tfFar(fw,.02,.06);m.r=mix(m.r,.25,oil);
 return m;}

// ---------- 11 крыши сверху ----------
TFm tf_roof(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;float n=tfF01(p*.3,tfSeed+621.,4,fw*.3);vec3 c=mix(tfC0,tfC1,n);TFm m=tfBase(c,.9);
 if(ty<.5){float u=fract(p.y);m.c*=.9+.15*smoothstep(.85,1.,u);m.c=mix(m.c,tfC2,tfLn(min(u,1.-u),.012,fw)*.7);
  vec4 v=tfVor(p*5.,tfSeed+622.,1.);m.h+=.002*(1.-smoothstep(.1,.35,v.x))*step(.8,tfH(v.zw,tfSeed).x);}
 else if(ty<1.5){vec4 v=tfVor(p*22.,tfSeed+623.,1.);float pb=tfFar(fw,.015,.05);m.c*=mix(1.,.75+.5*tfH(v.zw,tfSeed+624.).x,pb);m.h+=.002*smoothstep(.0,.3,v.y)*pb;}
 else if(ty<2.5){float r=sin(p.x*6.283*5.);m.h+=.006*r*tfFar(fw,.02,.06);m.c*=.9+.12*r*tfFar(fw,.02,.06);m.m=.6;m.r=.45;
  m.c=mix(m.c,tfC2,tfLn(min(fract(p.y/3.),1.-fract(p.y/3.))*3.,.01,fw));}
 else if(ty<3.5){vec2 q=p*vec2(3.,4.);q.x+=.5*floor(q.y);vec2 f=fract(q);float sc=length((f-vec2(.5,1.))*vec2(1.,1.4));float ed=tfLn(abs(sc-.55)/3.,.008,fw);
  m.c*=.85+.3*tfH(floor(q),tfSeed+625.).x;m.c=mix(m.c,tfC2,ed);m.h+=.003*(1.-f.y);}
 else{vec2 g=fract(p/3.);m.c=mix(m.c,tfC2,max(tfLn(min(g.x,1.-g.x)*3.,.01,fw),tfLn(min(g.y,1.-g.y)*3.,.01,fw))*.6);}
 // лужи
 float pd=smoothstep(.62,.7,tfF01(p*.35,tfSeed+626.,4,fw*.35))*tfP1.x;m.c=mix(m.c,m.c*.4,pd);m.wet=max(m.wet,pd);
 // мох у швов и в низинах
 float ms=smoothstep(.55,.85,tfF01(p*.8,tfSeed+627.,5,fw*.8))*tfP0.y;m.c=mix(m.c,vec3(.17,.24,.1)*(.7+.6*tfF01(p*9.,tfSeed+628.,3,fw*9.)),ms*.85);m.r=mix(m.r,1.,ms);
 // вентиляция: коробки и грибки, у каждого своя тень (солнце сбоку-сверху)
 vec2 sd=vec2(.35,-.25);vec2 cc=floor(p/4.);vec3 h=tfH(cc,tfSeed+629.);
 if(h.x<tfP0.z){vec2 q=(fract(p/4.)-.5)*4.-(h.yz-.5)*2.;vec2 b=vec2(.25+.4*h.y,.25+.3*h.z);float round1=step(.5,h.z);
  float d=round1>.5?length(q)-b.x*.7:tfBox2(q,b,.03),ds=round1>.5?length(q-sd)-b.x*.7:tfBox2(q-sd,b,.03);
  m.c*=1.-.55*(1.-tfSt(0.,ds,fw*2.+.04));float top=1.-tfSt(0.,d,fw);m.c=mix(m.c,vec3(.5,.52,.54)*(.8+.3*h.x),top);m.m=mix(m.m,.6,top);
  m.c=mix(m.c,vec3(.15),tfLn(abs(fract((round1>.5?length(q)*6.:q.x*8.))-.5)/8.,.008,fw)*top);}
 // антенны: тонкие мачты с растяжками и длинной тенью
 vec2 ac=floor(p/7.);vec3 ah=tfH(ac,tfSeed+630.);if(ah.x<tfP0.w){vec2 q=(fract(p/7.)-.5)*7.-(ah.yz-.5)*3.;vec2 dir=normalize(sd);
  float sh=tfLn(abs(dot(q,vec2(-dir.y,dir.x))),.015,fw)*step(0.,dot(q,dir))*step(dot(q,dir),2.5+ah.y*2.);m.c*=1.-.45*sh;
  float mast=1.-tfSt(.05,length(q),fw);float bar=tfLn(abs(q.y),.012,fw)*step(abs(q.x),.5);m.c=mix(m.c,vec3(.25),max(mast,bar));}
 return m;}

// ---------- 12 вода ----------
TFm tf_water(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x,t=uTfTime;vec2 wd=tfWind();
 float w1=tfF(p*.25+wd*t*.05,tfSeed+641.,4,fw*.25),w2=tfF(p*vec2(.9,1.3)-wd*t*.12+3.,tfSeed+642.,3,fw*1.3);
 vec3 c=mix(tfC0,tfC1,.5+.5*w1);TFm m=tfBase(c,.08);m.wet=1.;m.h=.02*w1+.008*w2*tfFar(fw,.03,.1);m.m=0.;
 if(ty>1.5&&ty<2.5){float al=smoothstep(.45,.75,tfF01(p*.3+wd*t*.01,tfSeed+643.,5,fw*.3));m.c=mix(m.c,vec3(.12,.22,.08),al);m.r=mix(m.r,.8,al);m.wet=1.-al*.7;}
 // нефтяные пятна: радуга, тянутся по ветру
 float sl=smoothstep(.6,.75,tfF01((p+wd*t*.15)*vec2(.35,.6),tfSeed+644.,4,fw*.5))*tfP0.y;
 m.e+=(.5+.5*cos(6.283*(tfF01(p*1.5+t*.02,tfSeed+645.,3,fw*1.5)*2.+vec3(0.,.33,.67))))*.03*sl;m.c*=1.-.5*sl;
 // мусор: бутылки, доски, пакеты — медленно дрейфуют
 vec2 q=p-wd*t*.25;vec2 cc=floor(q/3.);vec3 h=tfH(cc,tfSeed+646.);float tr=0.;
 if(h.x<tfP0.z){vec2 l=tfRot2((fract(q/3.)-.5)*3.-(h.yz-.5)*1.5,h.y*6.283+.2*sin(t*.4+h.z*9.));float d=h.z<.5?tfBox2(l,vec2(.12,.04),.03):tfBox2(l,vec2(.5,.07),.01);
  tr=1.-tfSt(0.,d,fw);vec3 tc=h.z<.5?mix(vec3(.15,.35,.2),vec3(.6,.6,.55),fract(h.x*7.)):vec3(.3,.22,.15);m.c=mix(m.c,tc,tr);m.wet*=1.-tr;m.r=mix(m.r,.6,tr);m.c=mix(m.c,vec3(.75),tfLn(abs(d),.015,fw)*.4);}
 // борт парома (рамка uTfBox): пена вдоль борта и расходящийся след за кормой (корма — сторона -x)
 if(uTfBox.z>0.&&tfP0.w>0.){vec2 b=s.p-uTfBox.xy;float d=tfBox2(b,uTfBox.zw,min(uTfBox.z,uTfBox.w)*.6);
  float fo=exp(-max(d,0.)*3.)*step(0.,d);float wk=0.;if(b.x<-uTfBox.z*.5){float x=-b.x-uTfBox.z*.5;wk=exp(-pow((abs(b.y)-x*.35-uTfBox.w*.5)/(.25+x*.06),2.))*exp(-x*.05)+exp(-pow(b.y/(uTfBox.w*.7+x*.05),2.))*exp(-x*.08);}
  float fn=tfF01(p*vec2(2.,4.)-vec2(t*.6,0.),tfSeed+647.,4,fw*4.);float foam=clamp((fo+wk*.55)*smoothstep(.35,.75,fn)*1.3,0.,1.)*tfP0.w*step(0.,d);
  m.c=mix(m.c,vec3(.78,.82,.84),foam);m.wet*=1.-foam*.6;m.r=mix(m.r,.7,foam);m.h+=.01*foam;
  m.c=mix(m.c,vec3(.22,.2,.18)*(.7+.4*tfF01(b*8.,tfSeed+648.,3,fw*8.)),1.-tfSt(0.,d,fw));m.wet*=tfSt(0.,d,fw);}
 if(ty>2.5){m.c*=.6;m.e*=2.;}else if(ty>.5&&ty<1.5){m.c=mix(m.c,vec3(.25,.22,.14),.55);m.r=.3;}
 return m;}

// ---------- 13 газоны и парки ----------
TFm tf_lawn(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;float ht=tfF01(p*.5,tfSeed+661.,5,fw*.5);
 vec3 c=mix(tfC0,tfC1,ht);if(ty>1.5&&ty<2.5)c=mix(c,vec3(.55,.48,.25),.65);if(ty>.5&&ty<1.5)c*=.75+.4*tfF01(p*2.,tfSeed+662.,4,fw*2.);
 float bl=tfF01(p*vec2(28.,40.)+vec2(sin(p.y*2.+uTfTime*.8*tfWx.w)*.3,0.),tfSeed+663.,3,fw*40.);c*=mix(1.,.7+.5*bl,tfFar(fw,.008,.03));
 if(ty<.5){float st=step(.5,fract(p.x/tfP1.y));c*=.9+.16*st;}
 TFm m=tfBase(c,.95);m.h=.004*ht+.002*bl;
 // тропинки «напрямик»: извилистые полосы вытоптанной земли
 for(int i=0;i<2;i++){float fi=float(i);vec2 q=tfRot2(p,tfS(fi+3.)*3.14);float yy=q.y+3.*tfF(vec2(q.x*.05,fi),tfSeed+664.+fi,3,0.)+fi*7.;float d=abs(yy)-(.35+.25*tfS(fi));
  float path=(1.-tfSt(0.,d,fw+.15*(.5+.5*tfF(q*.8,tfSeed+665.,2,0.))))*tfP0.y;m.c=mix(m.c,vec3(.33,.27,.19)*(.8+.4*tfF01(q*6.,tfSeed+666.,3,fw*6.)),path);m.h-=.003*path;m.r=mix(m.r,1.,path);}
 // клумбы и цветы
 float fl=step(.78,tfF01(p*.6,tfSeed+667.,3,fw*.6))*tfP0.z;vec4 v=tfVor(p*14.,tfSeed+668.,1.);float dot1=(1.-smoothstep(.2,.35,v.x))*fl*tfFar(fw,.015,.04);
 vec3 h=tfH(v.zw,tfSeed+669.);m.c=mix(m.c,h.x<.33?vec3(.8,.15,.2):h.x<.66?vec3(.9,.8,.2):vec3(.6,.4,.9),dot1*step(.4,h.y));
 // опавшие листья
 vec4 lv=tfVor(p*6.,tfSeed+670.,1.);float lf=(1.-smoothstep(.15,.3,lv.x))*step(1.-tfP0.w,tfH(lv.zw,tfSeed+671.).x)*tfFar(fw,.02,.06);
 m.c=mix(m.c,mix(vec3(.6,.32,.08),vec3(.7,.55,.15),tfH(lv.zw,tfSeed+672.).y),lf);
 return m;}

// ---------- 14 краска машины ----------
TFm tf_carpaint(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;vec3 c=tfC0;
 if(ty>2.5){vec2 b=s.p-uTfBox.xy;c=mix(tfC0,tfC1,step(0.,b.y-uTfBox.w*.1));}
 TFm m=tfBase(c,ty>1.5&&ty<2.5?.75:.22);m.m=ty>.5&&ty<1.5?.55:.1;
 if(ty>.5&&ty<1.5){vec4 v=tfVor(p*120.,tfSeed+681.,1.);m.e+=vec3(.9)*(1.-smoothstep(.0,.2,v.x))*step(.85,tfH(v.zw,tfSeed).x)*.03*tfFar(fw,.002,.006);}
 vec2 b=s.p-uTfBox.xy;float body=tfBox2(b,uTfBox.zw,min(uTfBox.z,uTfBox.w)*.55),edge=clamp(-body/min(uTfBox.z,uTfBox.w),0.,1.);
 // силуэт сверху (если tfP1.y=1): стёкла спереди и сзади, крыша, фары
 if(tfP1.y>.5){float gl1=tfBox2(b-vec2(0.,uTfBox.w*.32),vec2(uTfBox.z*.72,uTfBox.w*.13),.08),gl2=tfBox2(b+vec2(0.,uTfBox.w*.42),vec2(uTfBox.z*.68,uTfBox.w*.09),.06);
  float gl=1.-tfSt(0.,min(gl1,gl2),fw);m.c=mix(m.c,vec3(.04,.05,.06),gl);m.r=mix(m.r,.05,gl);m.m*=1.-gl;
  m.c=mix(m.c,m.c*.75,tfLn(abs(tfBox2(b-vec2(0.,-uTfBox.w*.05),vec2(uTfBox.z*.75,uTfBox.w*.25),.1)),.015,fw));
  float lamp=1.-tfSt(.08,length(vec2(abs(b.x)-uTfBox.z*.65,b.y-uTfBox.w*.93)),fw);m.c=mix(m.c,vec3(.9,.9,.8),lamp);
  float out1=tfSt(0.,body,fw);m.c=mix(m.c,vec3(.09,.09,.1)*(.8+.4*tfF01(p*8.,tfSeed+688.,3,fw*8.)),out1);m.r=mix(m.r,.9,out1);m.m*=1.-out1;m.e*=1.-out1;
  m.c*=1.-.5*(1.-smoothstep(0.,.25,body))*out1;}  // мягкая тень машины на асфальте
 // грязь снизу и по краям, сколы до грунта, ржавчина вокруг сколов и по кромкам (только на кузове)
 float onB=tfP1.y>.5?1.-tfSt(0.,body,fw):1.;
 float dirt=onB*uTfCy2.z*clamp((1.-edge)*1.4+(1.-smoothstep(0.,.4,s.y))*.8,0.,1.)*tfF01(p*3.,tfSeed+682.,4,fw*3.);m.c=mix(m.c,vec3(.25,.2,.14),dirt*.9);m.r=mix(m.r,.95,dirt);m.m*=1.-dirt;
 vec4 cv=tfVor(p*18.,tfSeed+683.,1.);float chip=onB*(1.-tfSt(.12,cv.x,fw*18.))*step(1.-uTfCy2.w*.35,tfH(cv.zw,tfSeed+684.).x);
 float rust=onB*uTfCy2.w*clamp((1.-smoothstep(.0,.3+.2*tfF01(p*4.,tfSeed+685.,4,fw*4.),edge))*.8+(1.-smoothstep(.12,.3,cv.x))*step(1.-uTfCy2.w*.35,tfH(cv.zw,tfSeed+684.).x)*.9,0.,1.);
 m.c=mix(m.c,tfC2*(.7+.5*tfF01(p*20.,tfSeed+686.,3,fw*20.)),rust*.85);m.r=mix(m.r,.9,rust);m.m*=1.-rust;m.c=mix(m.c,vec3(.55,.55,.52),chip);
 // попадания: дыры от пуль (тёмная дыра, светлый ободок металла, отлетевшая краска, рыжий подтёк) и вмятины (тень и блик кольцом)
 for(int i=0;i<8;i++){vec4 M=uTfMark[i];if(M.w<0.||M.z<4.5)continue;vec2 d=p-M.xy;float r=length(d);
  if(M.z<5.5){if(r>.3)continue;float hole=1.-tfSt(.012,r,fw),ring=tfLn(abs(r-.018),.005,fw),fl=(1.-tfSt(.045+.02*tfN(d*60.,tfSeed+687.),r,fw))*(1.-hole);
   float st=tfLn(abs(d.x),.006,fw)*step(d.y,0.)*step(-.25*min(M.w*.05,1.),d.y);m.c=mix(m.c,vec3(.55,.55,.53),fl*.8);m.c=mix(m.c,vec3(.45,.2,.08),st*.7);m.c=mix(m.c,vec3(.75),ring);m.c=mix(m.c,vec3(.01),hole);m.h-=.004*hole;}
  else{float R=.35;if(r>R)continue;float k=1.-r/R;m.h-=.02*k*k;m.c*=1.-.25*k*k*max(0.,-d.y/R);}}
 // блик-полоса по стёклам и кузову (солнце, uTfCy1.w): плавно гуляет
 m.e+=vec3(1.,.95,.85)*uTfCy1.w*.12*exp(-pow(dot(b,normalize(vec2(1.,.6)))-sin(uTfTime*.3)*uTfBox.w,2.)*6.)*(1.-tfSt(0.,body,fw));
 return m;}

// ---------- городской слой ----------
// граффити: в клетке 3×1.6 м — надпись из «букв»-капсул (пузыри, теги, трафарет, два цвета), с обводкой и потёками
float tfGraf(vec2 q,vec3 h,float fw,out vec3 col){col=vec3(0);float d=9.;float sty=floor(h.x*4.);float n=4.+floor(h.y*3.);float wid=sty<.5?.13:sty<1.5?.03:sty<2.5?.06:.11;
 for(int i=0;i<7;i++){if(float(i)>=n)break;vec3 r=tfH(vec2(float(i),h.z*97.),tfSeed+701.);float x0=-1.+float(i)*2.2/n;vec2 a=vec2(x0+.05,-.25+r.x*.2),b2=vec2(x0+.3*r.y+.05,.3-r.z*.15),c2=vec2(x0+.32,-.2+r.y*.4);
  if(sty>1.5&&sty<2.5){d=min(d,tfBox2(q-vec2(x0+.17,.02),vec2(.12,.26),.0)-.0);continue;}
  d=min(d,min(tfCap(q,a,b2,wid),tfCap(q,b2,c2,wid)));}
 vec3 pa=.5+.5*cos(6.283*(h.z+vec3(0.,.33,.67)));vec3 pb=.5+.5*cos(6.283*(h.z+.5+vec3(0.,.33,.67)));
 float fill=1.-tfSt(0.,d,fw),ow=(sty<.5||sty>2.5)?1.:0.,out1=tfLn(abs(d),.02,fw)*ow;col=sty>2.5?mix(pa,pb,step(0.,q.y)):pa;if(sty>1.5&&sty<2.5){col=vec3(.08);fill*=step(.3,fract(q.x*6.));}
 float drip=tfLn(abs(fract(q.x*7.)-.5)/7.,.004,fw)*step(q.y,-.2)*step(-.2-.4*tfH(vec2(floor(q.x*7.),3.),tfSeed+702.).x,q.y)*step(.6,tfH(vec2(floor(q.x*7.),5.),tfSeed+703.).x);
 col=mix(col,vec3(.02),out1);return clamp(max(fill,out1)+drip*.8,0.,1.);}
void tfCity(inout TFm m,TFs s){vec2 p=s.p;float fw=s.fw,t=uTfTime;
 // граффити (стены)
 if(uTfCy0.x>0.){vec2 cc=floor(p/vec2(3.,1.6));vec3 h=tfH(cc,tfSeed+705.);if(h.x<uTfCy0.x){vec2 q=(fract(p/vec2(3.,1.6))-.5)*vec2(3.,1.6)*.75;vec3 gc;float g=tfGraf(q,h,fw*.75,gc);
  float age=.55+.45*tfF01(p*3.,tfSeed+706.,4,fw*3.);m.c=mix(m.c,gc*(.7+.3*age),g*age*tfFar(fw,.04,.12));}}
 // ржавые вывески: прямоугольник с выцветшей краской, «буквы» полосками, болты и рыжие подтёки вниз
 if(uTfCy0.y>0.){vec2 cc=floor(p/vec2(4.,3.));vec3 h=tfH(cc,tfSeed+707.);if(h.x<uTfCy0.y){vec2 q=(fract(p/vec2(4.,3.))-.5)*vec2(4.,3.)-vec2(0.,.4);vec2 bs=vec2(.8+h.y*.9,.3+h.z*.3);
  float round1=step(.85,h.y),d=round1>.5?length(q)-bs.y*1.4:tfBox2(q,bs,.04),in1=1.-tfSt(0.,d,fw);vec3 sc=.4+.4*cos(6.283*(h.z*2.+vec3(0.,.33,.67)));
  float fade=tfF01(q*2.,tfSeed+708.,4,fw*2.);sc=mix(sc,vec3(.5,.48,.44),fade*.6);
  float letters=step(.5,fract(q.x*3.5+.3))*step(abs(q.y),bs.y*.45)*step(.35,tfH(vec2(floor(q.x*3.5),h.z),tfSeed+709.).x)*(1.-round1);
  float rs=smoothstep(.5,.8,tfF01(q*4.,tfSeed+710.,4,fw*4.)+(1.-smoothstep(0.,.08,-d))*.4);vec3 cc2=mix(sc,vec3(.42,.2,.08),rs);cc2=mix(cc2,vec3(.9,.88,.8)*(.6+.4*fade),letters*(1.-rs));
  float bolt=1.-tfSt(.02,length(abs(q)-bs+.07),fw);m.c=mix(m.c,cc2,in1);m.c=mix(m.c,vec3(.2),bolt*in1);m.c=mix(m.c,vec3(.12),tfLn(abs(d),.012,fw));m.m=mix(m.m,.4,in1);
  float streak=tfLn(abs(fract(q.x*5.)-.5)/5.,.008,fw)*step(q.y,-bs.y)*step(-bs.y-.6*tfH(vec2(floor(q.x*5.),h.y),tfSeed+711.).x,q.y)*step(abs(q.x),bs.x);m.c=mix(m.c,vec3(.4,.18,.06),streak*.7);}}
 // плакаты: слоями, рваные края, выцветшие
 if(uTfCy0.z>0.){vec2 cc=floor(p/vec2(1.6,2.));vec3 h=tfH(cc,tfSeed+712.);if(h.x<uTfCy0.z){vec2 q=(fract(p/vec2(1.6,2.))-.5)*vec2(1.6,2.);float tear=.06*tfF(q*8.,tfSeed+713.,3,fw*8.);
  float d=tfBox2(q,vec2(.45,.6),0.)+tear+(.3*step(.5,h.z))*max(0.,q.y-.1)*tfF01(q*3.,tfSeed+714.,2,0.);float in1=1.-tfSt(0.,d,fw);
  vec3 pc=mix(.45+.4*cos(6.283*(h.y+vec3(0.,.33,.67))),vec3(.75,.72,.65),.45+.3*tfF01(q*2.,tfSeed+715.,3,fw*2.));pc*=1.-.5*step(abs(q.y-.35),.08)*step(abs(q.x),.35);
  m.c=mix(m.c,pc,in1);m.r=mix(m.r,.9,in1);}}
 // следы погонь, разбросанные по зерну (густота uTfCy0.w) + в точках событий uTfMark
 float cd=uTfCy0.w;
 for(int k=0;k<9;k++){vec2 q;float ty,age;
  if(k<8){vec4 M=uTfMark[k];if(M.w<0.||M.z>4.5)continue;q=p-M.xy;ty=M.z;age=M.w;}
  else{if(cd<=0.)continue;vec2 cc=floor(p/6.);vec3 h=tfH(cc,tfSeed+720.);if(h.x>cd)continue;q=(fract(p/6.)-.5)*6.-(h.yz-.5)*2.;ty=floor(fract(h.y*13.)*5.);age=99.;}
  vec3 hh=tfH(floor(p/6.)+ty,tfSeed+721.);
  if(ty<.5){vec2 l=tfRot2(q,hh.x*6.283);float cur=l.y-.18*l.x*l.x*(hh.y-.5);float tr=0.;for(int w=0;w<2;w++){float o=float(w)*1.5-.75;tr=max(tr,tfLn(abs(cur-o),.1,fw)*(.6+.4*step(.5,fract(l.x*12.)))*step(abs(l.x),2.5+hh.z*2.)*(1.-smoothstep(1.5,3.5+hh.z*2.,abs(l.x))));}
   m.c=mix(m.c,vec3(.03),tr*.75);m.r=mix(m.r,.4,tr);}
  else if(ty<1.5){vec4 v=tfVor(q*9.,tfSeed+722.,1.);vec3 vh=tfH(v.zw,tfSeed+723.);float near=1.-smoothstep(.3,1.2,length(q));vec2 l=tfRot2(fract(q*9.)-.5-(vh.xy-.5)*.5,vh.z*6.283)/9.;
   float cs=(1.-tfSt(0.,tfBox2(l,vec2(.012,.004),.003),fw))*step(.6,vh.x)*near*tfFar(fw,.006,.02);m.c=mix(m.c,vec3(.75,.58,.25),cs);m.m=mix(m.m,1.,cs);m.r=mix(m.r,.3,cs);}
  else if(ty<2.5){vec4 v=tfVor(q*14.,tfSeed+724.,1.);float near=1.-smoothstep(.2,1.,length(q)+.3*tfF(q*2.,tfSeed+725.,2,0.));float sh=tfLn(v.y/14.,.004,fw)*near*step(.3,tfH(v.zw,tfSeed+726.).x);
   m.c=mix(m.c,vec3(.6,.7,.72),sh*.8);m.r=mix(m.r,.05,sh);m.e+=vec3(.5)*sh*.02*tfFar(fw,.005,.02);}
  else if(ty<3.5){float d=length(q*vec2(1.,1.3))-.45-.15*tfF(q*3.,tfSeed+727.,3,fw*3.);float dr=tfLn(abs(q.y+.1*sin(q.x*3.)),.15,fw)*step(0.,q.x)*step(q.x,2.)*(1.-q.x/2.)*tfF01(q*6.,tfSeed+728.,3,fw*6.);
   float bl=max(1.-tfSt(0.,d,fw),dr);vec3 bc=mix(vec3(.3,.01,.01),vec3(.12,.02,.02),smoothstep(0.,60.,age));m.c=mix(m.c,bc,bl*.9);m.wet=max(m.wet,bl*(1.-smoothstep(10.,120.,age)));}
  else{float r=length(q),R=1.2+.6*hh.x,sc=(1.-smoothstep(R*.4,R,r+.25*tfF(q*2.,tfSeed+729.,3,fw*2.)))*(.6+.4*tfLn(abs(fract(atan(q.y,q.x)/6.283*14.)-.5)/14.*6.283*r,.05,fw+.02));
   float ring=exp(-pow((r-R*1.15)/(.3*R),2.))*.6;m.c=mix(m.c,vec3(.04,.035,.03),sc);m.c=mix(m.c,vec3(.55,.5,.42),ring*.5);m.r=mix(m.r,1.,sc);
   m.e+=vec3(1.,.35,.08)*exp(-r*r*6.)*.08*(1.-smoothstep(0.,8.,age));}}
 // разбросанные подпалины и пыль от взрывов
 if(uTfCy2.y>0.){vec2 cc=floor(p/9.);vec3 h=tfH(cc,tfSeed+730.);if(h.x<uTfCy2.y){vec2 q=(fract(p/9.)-.5)*9.-(h.yz-.5)*3.;float r=length(q),R=1.+h.y;
  float sc=1.-smoothstep(R*.3,R,r+.3*tfF(q*2.,tfSeed+731.,3,fw*2.));float ds=exp(-pow((r-R*1.3)/(.5*R),2.))*tfF01(q*3.,tfSeed+732.,3,fw*3.);m.c=mix(m.c,vec3(.05,.045,.04),sc*.9);m.c=mix(m.c,vec3(.5,.47,.4),ds*.5);}}
 // сезоны
 float se=uTfCy1.x,sa=uTfCy1.y;
 if(se>.5&&sa>0.){float lanes=smoothstep(.15,.5,abs(fract(p.y/1.6)-.5)*2.);
  if(se<1.5){vec4 lv=tfVor(p*2.,tfSeed+740.,1.);vec3 lh=tfH(lv.zw,tfSeed+741.);vec2 l=tfRot2(fract(p*2.)-.5-(lh.xy-.5)*.5,lh.z*6.283)/2.;
   float lf=(1.-tfSt(0.,length(l*vec2(1.,1.8))-.09,fw))*step(1.-sa*.8,lh.x)*tfFar(fw,.05,.15);m.c=mix(m.c,mix(vec3(.65,.28,.06),vec3(.75,.6,.12),lh.y),lf);m.c=mix(m.c,m.c*.9+vec3(.03,.015,0.),sa*.4*(1.-tfFar(fw,.015,.05)));}
  else if(se<2.5){float up=s.wall>.5?0.:1.;float sn=sa*up*(.75+.25*tfF01(p*1.5,tfSeed+742.,4,fw*1.5))*mix(1.,lanes,.6);
   m.c=mix(m.c,vec3(.82,.85,.9)*(.9+.1*tfF01(p*20.,tfSeed+743.,3,fw*20.)),clamp(sn,0.,1.));m.r=mix(m.r,.8,sn);m.wet*=1.-sn;m.m*=1.-sn;
   float ice=sa*(1.-lanes)*.6;m.c=mix(m.c,m.c*.7+vec3(.06,.08,.1),ice);m.wet=max(m.wet,ice);}
  else{float sl=sa*smoothstep(.4,.7,tfF01(p*.5,tfSeed+744.,4,fw*.5));m.c=mix(m.c,vec3(.32,.3,.27)*(.8+.3*tfF01(p*6.,tfSeed+745.,3,fw*6.)),sl*.8);m.wet=max(m.wet,sl);}}
 // газеты и листья по ветру: катятся, переворачиваются; в порыв — быстрее
 if(uTfCy1.z>0.){vec2 wd=tfWind();float g=tfGust(p);vec2 q=p-wd*t*(.6+2.5*g);
  for(int i=0;i<2;i++){float fi=float(i),sc=2.5+fi*1.5;vec2 cc=floor(q/sc+fi*.37);vec3 h=tfH(cc,tfSeed+750.+fi);if(h.x>uTfCy1.z)continue;
   vec2 l=(fract(q/sc+fi*.37)-.5)*sc-(h.yz-.5)*sc*.6;l=tfRot2(l,h.y*6.283+t*(1.+2.*g)*(h.z-.5)*3.);float flip=abs(sin(t*(2.+3.*g)+h.x*20.));
   float d=fi<.5?tfBox2(l*vec2(1.,1./max(flip,.25)),vec2(.4,.28),.01):length(l*vec2(1.,1.9/max(flip,.3)))-.13;float it=1.-tfSt(0.,d,fw);
   vec3 ic=fi<.5?vec3(.72,.7,.64)*(1.-.4*step(.5,fract(l.y*20.))*step(abs(l.x),.18)):mix(vec3(.6,.3,.06),vec3(.5,.45,.1),h.z);m.c=mix(m.c,ic,it);m.c*=1.-.35*(1.-tfSt(0.,d+.04,fw*3.+.05))*(1.-it);}}
 // лучи солнца между домами: тёплые полосы по земле, косые, с разрывами (дома)
 if(uTfCy1.w>0.){vec2 sd=normalize(vec2(1.,.45));float u=dot(p,vec2(-sd.y,sd.x));float gap=step(.45,tfH(vec2(floor(u/7.),2.),tfSeed+760.).x);
  float band=smoothstep(.0,.25,fract(u/7.))*(1.-smoothstep(.55,.8,fract(u/7.)))*gap;m.c*=mix(1.-.25*uTfCy1.w,1.+.55*uTfCy1.w,band);m.c+=vec3(.06,.035,0.)*band*uTfCy1.w;}
 // неон в лужах: в мокрых пятнах — размытые отражения вывесок (розовый, бирюзовый, жёлтый)
 if(uTfCy2.x>0.){float pd=max(m.wet,smoothstep(.5,.6,tfF01(p*.22,tfSeed+770.,4,fw*.22)));m.c=mix(m.c,m.c*.35,pd*uTfCy2.x);vec2 cc=floor(p/5.);vec3 h=tfH(cc,tfSeed+771.);
  vec3 nc=h.x<.33?vec3(1.,.15,.6):h.x<.66?vec3(.1,.9,1.):vec3(1.,.8,.2);float sign1=exp(-pow((fract(p.x/5.)-.5-(h.y-.5)*.5)/.09,2.))*(.5+.5*smoothstep(.3,.7,tfF01(vec2(p.x*.3,p.y*.15),tfSeed+772.,3,fw*.3)));
  sign1+=.5*exp(-pow((fract(p.x/5.+.37)-.5)/.05,2.))*step(.5,h.z);
  float flick=.85+.15*sin(t*.7+h.z*30.);m.e+=nc*sign1*pd*uTfCy2.x*.6*flick;m.wet=max(m.wet,pd*uTfCy2.x);}
}
