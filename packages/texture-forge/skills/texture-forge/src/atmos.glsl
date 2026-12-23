// ===== Атмосфера и погода: 5 семейств, у каждого виды по зерну =====
// 1 мокрое / лёд / грязь / нефть с отражениями огней   tfWet + tfReflect
// 2 слоистый туман с выплывающими силуэтами           tfFog + tfSkyline
// 3 ореолы у огней и луны                             tfHalo
// 4 живое небо: тучи, луна, звёзды, далёкие вспышки    tfSky
// 5 налипание: снег, иней, грязь, пепел; сдувается     tfAccum
// Числа из зерна: TextureForge.atmos(seed) (JS) или tfAtmosVary(seed) (видеокарта).
uniform vec4 uTfL[8];      // огни: xyz место (мир), w сила (0 = нет огня)
uniform vec4 uTfLc[8];     // цвет огня rgb, w вид: 0 фонарь, 1 фара, 2 красный стоп-сигнал
uniform vec4 uTfA0;        // небо: x облачность, y скорость туч, z место луны, w частота вспышек
uniform vec4 uTfA1;        // туман: x плотность, y высота нижнего пласта, z шаг пластов, w скорость
uniform vec4 uTfA2;        // ореол: x вид (0 мягкий, 1 кольцо 22°, 2 лучи-иней, 3 радужный венец), y размер, z сила; w мокрое: вид 0..4
uniform vec4 uTfA3;        // x фаза луны, y размер луны, z звёзды, w плотность силуэтов
uniform vec3 uTfSkyC, uTfFogC, uTfMoonC;
uniform vec4 uTfWx;        // погода 2: x дождь со снегом 0..1, y фаза (0 льёт и смывает -> 1 подмерзает), z угол ветра, w сила ветра с порывом 0..1
uniform vec4 uTfB0;        // x сияние (0 нет,1 зелёное,2 красное,3 фиолетовое), y луна (0 обычная,1 кровавая,2 затмение), z метель (0 нет,1 волны,2 порывы,3 вихри), w позёмка (0 нет,1 снег,2 пепел,3 песок)
uniform vec4 uTfB1;        // x запас, y трещины льда (0 звезда,1 паутина,2 полосы), z доля живых окон (0 = окна как в 1.1), w пар (0 нет,1 белый,2 густой,3 больной зелёный)
uniform vec4 uTfB2;        // лучи: x вид (0 нет,1 фонари,2 фары,3 луна сквозь тучи,4 низкое солнце), y сила, z пылинки в воздухе 0..1
vec4 tfWx,tfB0,tfB1,tfB2;
uniform vec4 uTfAcc;       // налипание: x сила, y вид (0 снег, 1 иней, 2 грязь, 3 пепел), z скорость 0..1, w угол ветра
vec4 tfA0,tfA1,tfA2,tfA3;vec3 tfSkyC,tfFogC,tfMoonC;
void tfAtmosUse(){tfWx=uTfWx;tfB0=uTfB0;tfB1=uTfB1;tfB2=uTfB2;tfA0=uTfA0;tfA1=uTfA1;tfA2=uTfA2;tfA3=uTfA3;tfSkyC=uTfSkyC;tfFogC=uTfFogC;tfMoonC=uTfMoonC;}
// видеокарта: разные виды погоды по зерну без JS (например, свой туман у каждого района)
void tfAtmosVary(float sd){vec3 a=tfH(vec2(sd,1.),211.),b=tfH(vec2(sd,2.),211.),c=tfH(vec2(sd,3.),211.),d=tfH(vec2(sd,4.),211.);
 tfA0=vec4(.2+.75*a.x,.3+a.y,a.z,b.x*b.x);tfA1=vec4(.004+.03*b.y,-.2+.6*b.z,.7+1.6*c.x,.3+c.y);
 tfA2=vec4(floor(c.z*3.99),.3+.9*d.x,.5+.8*d.y,floor(d.z*4.99));tfA3=vec4(a.y,.4+.8*a.x,b.z,.3+.7*c.y);
 float k=floor(a.x*3.);tfSkyC=k<1.?vec3(.05,.07,.12):k<2.?vec3(.06,.08,.06):vec3(.09,.04,.05);tfFogC=tfSkyC*2.2+.03;tfMoonC=k<2.?vec3(1.,.96,.86):vec3(1.,.45,.3);}

// заранее объявлено: тела функций — в погоде 2 (atmos2)
vec3 tfSkyX(vec3 rd,vec3 col,float cl);void tfThinIce(inout TFm m,TFs s,float pd,float amt);float tfGust(vec2 p);
vec3 tfMoonDir(){float a=tfA0.z*6.283;return normalize(vec3(cos(a)*.85,.32+.22*sin(a*3.),sin(a)*.85-.4));}
// облака на «потолке» неба
float tfCloud(vec3 rd,float k){vec2 q=rd.xz/(abs(rd.y)+.12)*1.4+vec2(.6,.2)*uTfTime*.02*tfA0.y*k;float fw=length(fwidth(q));
 float c=tfF01(q,tfSeed+300.+k,5,fw);return smoothstep(1.-tfA0.x-.1,1.25-tfA0.x,c);}
// вспышка: раз в несколько секунд, своя сторона неба
vec2 tfFlash(){float P=4.+9.*(1.-tfA0.w);float n=floor(uTfTime/P);vec3 h=tfH(vec2(n,tfSeed),307.);float ph=uTfTime/P-n;
 float f=step(h.x,.35+.6*tfA0.w)*(exp(-ph*P*9.)+.6*exp(-abs(ph*P-.22)*14.));return vec2(f,h.y*6.283);}
vec3 tfSky(vec3 rd){vec3 md=tfMoonDir();float y=rd.y;
 vec3 col=mix(tfFogC*1.1,tfSkyC,smoothstep(-.05,.45,y));
 // звёзды (размер не меньше пикселя -> не мигают)
 vec2 sp=rd.xz/(y+.2)*28.;vec3 sh=tfH(floor(sp),313.);float fw=length(fwidth(sp));float r=max(.05,fw*.6);
 float st=(1.-smoothstep(r*.5,r,length(fract(sp)-.5-(sh.yz-.5)*.6)))*step(1.-.12*tfA3.z,sh.x)*(.05/r)*smoothstep(0.,.15,y);
 // луна с фазой
 float ma=acos(clamp(dot(rd,md),-1.,1.)),mr=.022+.03*tfA3.y;vec3 mt=normalize(cross(md,vec3(0,1,0)));
 float disc=1.-smoothstep(mr*.92,mr,ma);float sh2=1.-smoothstep(mr*.9,mr,length(rd-(md+mt*mr*1.6*(tfA3.x*2.-1.))*1.)/1.);
 float lit=disc*max(1.-sh2*step(.15,abs(tfA3.x-.5)),.06);
 float cl=tfCloud(rd,0.)*smoothstep(-.02,.12,y),cl2=tfCloud(rd*vec3(1.,1.3,1.)+.3,1.)*smoothstep(-.02,.12,y);
 vec3 moonGlow=tfMoonC*(.5*exp(-ma*9.)+.12*exp(-ma*2.5));
 col+=st*vec3(.8,.85,1.)*(1.-cl)+moonGlow*(1.-cl*.6);col=mix(col,tfMoonC*1.6,lit*(1.-cl*.9));
 // тучи: тёмные, с краями, подсвеченными луной
 float silver=pow(max(dot(rd,md),0.),6.);vec3 cc=mix(tfSkyC*.55,tfSkyC*.9+tfMoonC*.25,silver);col=mix(col,cc,cl*.92);col=mix(col,cc*.7,cl2*.5);
 // далёкие вспышки в тучах
 vec2 fl=tfFlash();float az=atan(rd.z,rd.x);float near=exp(-pow(mod(az-fl.y+3.1416,6.283)-3.1416,2.)*4.)*smoothstep(-.05,.3,y);
 col+=vec3(.55,.6,.8)*fl.x*near*(.25+cl*1.4);return tfSkyX(rd,col,cl);}

// силуэты домов на расстоянии D (кольцо вокруг камеры): крыши-скаты, редкие окна. t<0 = нет попадания
float tfSkyline(vec3 ro,vec3 rd,float D,float k,out vec3 win){win=vec3(0);float hl=length(rd.xz);if(hl<1e-3)return -1.;float t=D/hl;
 float az=atan(rd.z,rd.x)*D/9.;float id=floor(az);vec3 h=tfH(vec2(id,k),331.);if(h.x>tfA3.w+.15)return -1.;
 float f=fract(az),H=6.+16.*h.y*h.y,roof=h.z>.5?(1.-abs(f-.5)*2.)*4.*h.z:0.;float y=ro.y+rd.y*t;
 if(y>H+roof||f<.04||f>.96)return -1.;
 vec2 wq=vec2(f*7.,y/2.6);vec3 wh=tfH(floor(wq)+id*13.,k+333.);float fr=step(.2,fract(wq.x))*step(fract(wq.x),.75)*step(.3,fract(wq.y))*step(fract(wq.y),.8)*step(y,H-1.);
 if(tfB1.z<=0.){win=vec3(1.,.72,.38)*step(.86,wh.x)*fr*(.6+.4*sin(uTfTime*.2+wh.y*20.));return t;}
 // живые окна: у каждого свой срок, зажигаются по очереди снизу вверх и плавно гаснут (без мигания)
 float per=7.+38.*wh.z,ph=fract(uTfTime/per+wh.y+floor(wq.y)*.07+id*.13);float on=step(wh.x,tfB1.z)*smoothstep(0.,.03,ph)*(1.-smoothstep(.58,.62,ph));
 win=(wh.y>.82?vec3(.45,.6,1.):wh.y>.7?vec3(1.,.4,.25):vec3(1.,.72,.38))*fr*on*(.8+.2*sin(uTfTime*.15+wh.y*20.));return t;}

// слоистый туман: до 4 пластов, каждый ползёт со своей скоростью и в свою сторону. rgb свет тумана, a пропускание
vec4 tfFog(vec3 ro,vec3 rd,float tm){vec3 acc=vec3(0);float T=1.;tm=min(tm,400.);
 for(int i=0;i<4;i++){float fi=float(i);float h0=tfA1.y+fi*tfA1.z,th=.9+.7*fi;
  float t0=0.,t1=tm;if(abs(rd.y)>1e-4){float a=(h0-ro.y)/rd.y,b=(h0+th-ro.y)/rd.y;t0=max(min(a,b),0.);t1=min(max(a,b),tm);}else if(ro.y<h0||ro.y>h0+th)continue;
  float L=max(t1-t0,0.);if(L<=0.)continue;vec3 pm=ro+rd*(t0+min(L,60.)*.5);
  vec2 w=vec2(cos(fi*2.1+1.),sin(fi*2.1+1.))*uTfTime*(.25+.45*fi)*tfA1.w;
  float n=tfF01(pm.xz*(.05+.025*fi)+w*.06,tfSeed+341.+fi,3,0.);float dn=tfA1.x*(.35+1.3*n*n)*(1.-.18*fi);
  float a=exp(-dn*L);acc+=T*(1.-a)*tfFogC*(1.1-.15*fi);T*=a;}
 return vec4(acc,T);}

// ореолы: мягкий, кольцо 22°, лучи-иней, радужный венец. Свет в воздухе, а не ровное пятно
vec3 tfHaloOne(vec3 rd,vec3 dir,float dist,vec3 c,float I){float k=clamp(dot(rd,dir),-1.,1.),ang=acos(k);float w=(.25+.9*tfA2.y)/max(dist,1.)+.004;
 float fogK=.35+tfA1.x*18.;vec3 o=c*I*(.07/(1.+pow(ang/w,2.))+.012*exp(-ang/(w*5.)))*fogK;
 float ty=tfA2.x;vec3 right=normalize(cross(dir,vec3(0,1,0))+1e-5),up=cross(right,dir);vec3 v=rd-dir*k;float phi=atan(dot(v,up),dot(v,right));
 if(ty>.5&&ty<1.5)o+=c*I*.012*exp(-pow((ang-.38)/.016,2.))*vec3(1.1,.95,.85)*fogK;
 else if(ty>1.5&&ty<2.5)o+=c*I*.06*pow(abs(cos(phi*2.)),90.)*exp(-ang/(w*3.))*fogK;
 else if(ty>2.5)o+=c*I*.03*(.5+.5*cos(6.283*(ang/(w*1.5)+vec3(0.,.33,.67))))*exp(-ang/(w*2.5))*fogK;
 return o*tfA2.z;}
vec3 tfHalo(vec3 ro,vec3 rd,float tm){vec3 s=vec3(0);
 for(int i=0;i<8;i++){vec4 L=uTfL[i];if(L.w<=0.)continue;vec3 d=L.xyz-ro;float dist=length(d);if(dist>tm+.6)continue;s+=tfHaloOne(rd,d/dist,dist,uTfLc[i].rgb,L.w);}
 s+=tfHaloOne(rd,tfMoonDir(),60.,tfMoonC,.35)*(1.-tfCloud(rd,0.)*.8)*step(tm,1e3);return s;}

// мокрая поверхность: 0 дождь, 1 лужи, 2 чёрный лёд, 3 грязь, 4 нефтяная плёнка. Ставит m.wet и рельеф ряби
void tfWet(inout TFm m,TFs s,float amt){if(amt<=0.)return;float ty=tfA2.w;vec2 p=s.p;float fw=s.fw;
 float pd=tfSt(.62-.25*amt,tfF01(p*.35,tfSeed+351.,5,fw*.35),fw*.35*.5);
 if(ty<.5){m.wet=max(m.wet,.75*amt);m.c*=1.-.3*amt;}
 else if(ty<1.5){m.wet=max(m.wet,mix(.5*amt,1.,pd));m.c=mix(m.c,m.c*.35,pd);m.h=mix(m.h,0.,pd);}
 else if(ty<2.5){float ice=max(pd,.5*amt);m.wet=max(m.wet,ice);m.c=mix(m.c,mix(m.c*.4,vec3(.16,.19,.23),.5),ice);m.h*=1.-ice;
  vec4 v=tfVor(p*3.,tfSeed+352.,.9);float cr=tfLn(v.y/3.,.0008,fw)*ice;m.c=mix(m.c,vec3(.75,.82,.9),cr*.7);
  float fr=smoothstep(.55,.8,tfF01(p*9.,tfSeed+353.,4,fw*9.))*ice;m.c=mix(m.c,vec3(.7,.75,.8),fr*.35);m.r=mix(m.r,.5,fr);}
 else if(ty<3.5){float mud=max(pd,.4*amt);m.c=mix(m.c,vec3(.13,.09,.06)*(.7+.5*tfF01(p*8.,tfSeed+354.,4,fw*8.)),mud);m.wet=max(m.wet,mud*.8);m.h+=.003*mud*tfF(p*14.,tfSeed+355.,3,fw*14.);}
 else if(ty<4.5){m.wet=max(m.wet,.85*amt);float th=tfF01(p*1.2,tfSeed+356.,4,fw*1.2);m.e+=(.5+.5*cos(6.283*(th*2.+vec3(0.,.33,.67))))*.022*pd;m.c*=.45;}
 else tfThinIce(m,s,pd,amt); // 5 тонкий лёд на лужах (погода 2)
 // рябь от капель: кольца расходятся, у каждого своё время
 vec2 cid=floor(p*3.);vec3 rh=tfH(cid,tfSeed+357.);float ph=fract(uTfTime*.7+rh.x);vec2 lc=(fract(p*3.)-.5-(rh.yz-.5)*.5)/3.;
 float rr=length(lc),ring=exp(-pow((rr-ph*.12)/.006,2.))*(1.-ph)*step(ty,1.5)*m.wet;m.h+=.0012*ring;
 // порыв ветра морщит лужи пятнами, пятна бегут по ветру
 if(tfWx.w>0.&&ty<1.5){vec2 wd=vec2(cos(tfWx.z),sin(tfWx.z));m.h+=.0016*m.wet*tfGust(p)*tfN(p*7.-wd*uTfTime*4.,tfSeed+358.)*(1.-smoothstep(.02,.08,fw));}}

// отражения огней в мокрой поверхности: вытянутые столбы света (как на мокром асфальте) + небо
vec3 tfReflect(vec3 P,vec3 N,vec3 V,float rough,float wet){vec3 R=reflect(-V,N);float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);
 vec3 c=(R.y>0.?tfSky(R):tfFogC*.5)*fr*(.25+.75*wet);vec3 up=normalize(vec3(0,1,0)-R*R.y+1e-5);
 float wh=.012+rough*.12,wv=wh*(2.5+9.*wet);
 for(int i=0;i<8;i++){vec4 L=uTfL[i];if(L.w<=0.)continue;vec3 d=L.xyz-P;float dist=length(d);vec3 l=d/dist;vec3 dl=l-R;float dv=dot(dl,up),dh=length(dl-up*dv);
  c+=uTfLc[i].rgb*L.w*exp(-(dh*dh/(wh*wh)+dv*dv/(wv*wv)))*(.35+.65*fr)*wet*9./(1.+dist*dist*.015);}
 // окна домов отражаются вытянутыми столбами
 if(tfB1.z>0.){vec3 w1;vec3 Rr=normalize(vec3(R.x,R.y*.5,R.z));float t1=tfSkyline(P,Rr,48.,1.,w1);if(t1>0.)c+=w1*(fr+.15)*(.3+wet)*2.2;}
 return c;}

// налипание: снег (на верхних гранях и выступах), иней (узоры по краям и везде тонко), грязь (снизу брызгами), пепел (серой пылью сверху)
// Nw — нормаль ПОСЛЕ рельефа в мире: снег ложится на верх кирпичей и выступов сам. На скорости сдувается полосами по ветру.
void tfAccum(inout TFm m,TFs s,vec3 Nw){float a=uTfAcc.x;if(a<=0.)return;float ty=uTfAcc.y,sp=clamp(uTfAcc.z,0.,1.);vec2 p=s.p;float fw=s.fw;
 vec2 wd=vec2(cos(uTfAcc.w),sin(uTfAcc.w));float streak=tfV(vec2(dot(p,wd)*1.5,dot(p,vec2(-wd.y,wd.x))*25.)+uTfTime*sp*vec2(3.,0.),tfSeed+361.);
 float blow=sp*(.55+.45*streak);
 if(ty<.5){float up=Nw.y+.35*(tfF01(p*2.,tfSeed+362.,4,fw*2.)-.5);float sn=tfSt(.75-.6*a,up,fw*4.+.02)*(1.-blow);
  sn=max(sn,(1.-blow)*a*.35*smoothstep(.2,.6,Nw.y));
  m.c=mix(m.c,vec3(.82,.86,.92)*(.85+.2*tfF01(p*20.,tfSeed+363.,3,fw*20.)),sn);m.r=mix(m.r,.75,sn);m.m*=1.-sn;m.wet*=1.-sn;m.h+=.004*sn;}
 else if(ty<1.5){float n=tfF(p*6.,tfSeed+364.,5,fw*6.);float fern=tfLn(abs(n),.01+.02*a,fw*6.)*.7+smoothstep(.2,.7,tfF01(p*2.,tfSeed+365.,4,fw*2.))*a*.6;
  float fr=clamp(fern*(1.-sp*.5),0.,1.);m.c=mix(m.c,vec3(.78,.84,.9),fr*.85);m.m*=1.-fr;m.r=mix(m.r,.6,fr);m.a=max(m.a,fr*.8);}
 else if(ty<2.5){float low=1.-smoothstep(0.,.5+.6*a,s.y);vec4 v=tfVor(p*9.,tfSeed+366.,1.);float sp2=(1.-tfSt(.12+.2*a,v.x,fw*9.))*step(.5,tfH(v.zw,tfSeed).x);
  float md=clamp(low*a*1.2*(1.+sp)+sp2*low*1.5,0.,1.)*tfSt(.35,tfF01(p*4.,tfSeed+367.,4,fw*4.)+low*.4,fw*4.);m.c=mix(m.c,vec3(.12,.08,.05),md);m.m*=1.-md;m.wet=max(m.wet,md*.6);m.h+=.002*md;}
 else{float ash=smoothstep(.3,.8,Nw.y+.4*a)*a*(1.-blow)*(.6+.4*tfF01(p*14.,tfSeed+368.,4,fw*14.));m.c=mix(m.c,vec3(.32,.31,.3),ash*.85);m.r=mix(m.r,1.,ash);m.m*=1.-ash;}
}
