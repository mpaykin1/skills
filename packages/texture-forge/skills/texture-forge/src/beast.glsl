// ===== Твари и оружие: 6 материалов + слой tfBeast. У каждого семейства много видов по зерну =====
// 15 tf_skin     кожа твари: гладкая бледная (утопленник), бугристая с бородавками, чешуя-пластины, пергамент, рубцовая обожжённая
// 16 tf_fur      шерсть: короткая, длинные пряди, щетина, колтуны, облезлая; плеши с коростой и жилами; иней на кончиках
// 17 tf_fang     зубы и клыки: эмаль в трещинках, гниль, кариес, сколы; P1.y=1 — ряд клыков в пасти (P1.z=1 — и снизу)
// 18 tf_eye      глаза: круглый, щель, козий, гроздь мелких глаз, бельмо, крест; светятся, моргают, смотрят по сторонам
// 19 tf_gunmetal металл оружия: воронёный, паркеризация, сталь, латунь, армейская краска; стёртые грани, ржавчина в щелях,
//                царапины, кривые заклёпки и болты со сколами и трещинами (часть выпала)
// 20 tf_grip     рукояти: дерево приклада, резина с насечкой, изолента, кожаная обмотка, бакелит
// tfBeast — слой поверх ЛЮБОГО материала: вены с пульсом (видно только вблизи), мокрая кожа со стекающими каплями,
//           раны, шрамы и зашитые шрамы (4 вида стежков), гниль и плесень, иней и снег, кровь и грязь с отпечатками пальцев,
//           нагрев ствола (побежалость, красное свечение, пар)
// tfEyesFog (глаза в тумане) — в eyes.glsl: он маленький и всегда в шейдере, чтобы улица не платила за тварей
// Масштаб: s.p в метрах. Мелкое (поры, стежки, капли, насечка) само гаснет по fw — без ряби.
uniform vec4 uTfBs0;    // x вены и пульс, y мокрая кожа и капли, z иней и снег, w гниль, плесень, плеши
// uTfBs1 (x раны, y шрамы, z доля зашитых, w свечение глаз и пасти) объявлен в eyes.glsl
uniform vec4 uTfGun;    // x нагрев ствола 0..1, y кровь, z грязь, w стёртость граней (блеск металла)
float tfBsK;            // рецепт твари сам нарисовал жилы (слой не повторяет)

float tfNear(float fw,float a,float b){return 1.-smoothstep(a,b,fw);}   // деталь видна только вблизи
float tfBx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}

// жилы: ветвистая сеть, удар сердца бежит волной; pul — сколько бьётся здесь (только вблизи)
float tfVeins(vec2 p,float fw,float sd,float rate,out float pul){
 vec2 w=p+.07*vec2(tfF(p*5.,sd,3,fw*5.),tfF(p*5.+4.,sd,3,fw*5.))+.006*vec2(tfF(p*40.,sd+6.,2,fw*40.),tfF(p*40.+2.,sd+6.,2,fw*40.));
 vec4 a=tfVor(w*6.,sd+1.,1.),b=tfVor(w*17.+3.,sd+2.,1.);float g=tfF01(p*2.,sd+3.,2,fw*2.),g2=tfF01(p*5.,sd+5.,2,fw*5.);
 float ph=tfF01(p*.8,sd+4.,2,fw*.8)*5.;pul=pow(.5+.5*sin(uTfTime*rate*6.283-ph*3.),6.)*tfNear(fw,.0012,.005);
 float wv=.5+tfF01(p*14.,sd+7.,2,fw*14.);
 return max(tfLn(a.y/6.,.0026*(1.+.7*pul)*(.4+g)*wv,fw)*smoothstep(.25,.5,g),tfLn(b.y/17.,.001*(1.+.6*pul),fw)*smoothstep(.4,.65,g2)*.85);}
void tfVeinLayer(inout TFm m,TFs s,float k){float pl;float v=tfVeins(s.p,s.fw,tfSeed+781.,.9+.6*fract(tfSeed*.13),pl)*min(k,1.);
 vec3 vc=mix(vec3(.14,.09,.26),vec3(.36,.02,.07),pl);   // синие жилы, в удар наливаются тёмно-красным
 m.c=mix(m.c,m.c*.3+vc*.65,v*(.75+.25*pl));m.h+=.0006*v*(1.+pl);m.wet=max(m.wet,v*pl*.5);}

// ---------- раны, шрамы, зашитые шрамы ----------
void tfScars(inout TFm m,TFs s,float wnd,float scr,float sti){vec2 p=s.p;float fw=s.fw;
 if(wnd>0.){vec2 cc=floor(p/.42);vec3 h=tfH(cc,tfSeed+701.);
  if(h.x<wnd*.7){vec2 pc=(fract(p/.42)-.5)*.42-(h.yz-.5)*.12;vec2 q=tfRot(h.y*6.283)*pc;
   float L=.06+.09*h.z,Wd=.008+.014*fract(h.y*7.),jag=tfF(q*60.,tfSeed+702.,2,fw*60.)*.004;
   float d=length(q/vec2(L,Wd))-1.+jag/Wd,inn=1.-tfSt(0.,d,fw/Wd),rim=exp(-max(d,0.)*2.5)*(1.-inn),br=exp(-max(d,0.)*.6)*(1.-inn);
   m.c=mix(m.c,m.c*vec3(.72,.55,.7),br*.5);m.c=mix(m.c,vec3(.55,.16,.14),rim*.7);   // синяк и припухший край
   vec3 meat=mix(vec3(.16,.02,.02),vec3(.45,.08,.06),tfF01(q*200.,tfSeed+703.,2,fw*200.));
   m.c=mix(m.c,meat*(.5+.5*smoothstep(1.,0.,abs(q.y)/Wd)),inn);m.wet=max(m.wet,inn*.95+rim*.4);m.h+=.003*rim-.004*inn;m.r=mix(m.r,.3,inn);
   float dl=(.04+.08*h.x)*step(.3,h.z),x0=(h.z-.5)*L*.5;   // потёк вниз
   float dr=tfLn(abs(pc.x-x0+.002*sin(pc.y*80.)),.0025*(1.+pc.y/max(dl,1e-3)),fw)*step(-dl,pc.y)*step(pc.y,0.);
   m.c=mix(m.c,vec3(.3,.02,.02),dr*.85);m.wet=max(m.wet,dr);}}
 if(scr>0.){vec2 sc=floor(p/.55);vec3 g=tfH(sc,tfSeed+711.);
  if(g.x<scr*.8){vec2 q=tfRot(g.y*6.283)*((fract(p/.55)-.5)*.55-(g.yz-.5)*.1);
   float L=.1+.11*g.z,y=q.y-sin(q.x/L*2.+g.y*9.)*.015*g.z,tap=1.-smoothstep(L*.7,L,abs(q.x));
   float w=(.004+.005*fract(g.z*13.))*tap,s1=tfLn(abs(y),w,fw)*step(abs(q.x),L),s2=exp(-y*y/(w*w*9.+1e-7))*tap;
   m.c=mix(m.c,m.c*vec3(.8,.55,.6),s2*.7);m.c=mix(m.c,vec3(.88,.74,.7)*(.75+.25*tfF01(q*300.,tfSeed+714.,2,fw*300.)),s1*.9);   // рубец: бледный, блестящий, вокруг воспалённый
   m.c=mix(m.c,vec3(.4,.15,.2),tfLn(abs(abs(y)-w*1.15),w*.25,fw)*step(abs(q.x),L)*.6);m.h+=.002*s1;m.r=mix(m.r,.3,s1);
   if(fract(g.y*31.)<sti){ // зашит: стежки поперёк, проколы; часть нитей порвана, местами шов разошёлся
    float kd=floor(fract(g.z*53.)*4.),sp=kd>2.5?.02:kd>1.5?.016:.011,xi=floor(q.x/sp);vec3 hs=tfH(vec2(xi,sc.x+sc.y*17.),tfSeed+712.);
    float xs=(fract(q.x/sp)-.5)*sp+(hs.x-.5)*sp*.25,ins=step(abs(q.x),L*.92),lw=kd>2.5?.0016:.0009,ln=w*2.5+.003+.002*hs.y,tw=(hs.z-.5)*.5,thr;
    if(kd<.5)thr=tfLn(abs(xs+y*tw),lw,fw)*step(abs(y),ln);                                                   // простые, кривые
    else if(kd<1.5)thr=max(tfLn(abs(xs-y*.8),lw,fw),tfLn(abs(xs+y*.8),lw,fw))*step(abs(y),ln*.8);          // крестиком
    else if(kd<2.5)thr=max(tfLn(abs(xs),lw*1.5,fw)*step(abs(y),ln),tfLn(abs(abs(y)-ln),lw*1.5,fw)*step(abs(xs),.002)); // скобы
    else thr=tfLn(abs(xs+y*tw*1.5),lw,fw)*step(abs(y),ln*1.2);                                            // толстая бечёвка
    thr*=ins*step(.12,hs.y);float hole=(1.-tfSt(.0011,length(vec2(xs,abs(y)-ln)),fw))*ins;
    vec3 tc=kd>1.5&&kd<2.5?vec3(.55,.55,.58):kd>2.5?vec3(.35,.28,.2):vec3(.06,.04,.04);
    m.c=mix(m.c,vec3(.25,.06,.05),hole*.8);m.c=mix(m.c,tc,thr);m.h+=.0008*thr;if(kd>1.5&&kd<2.5){m.m=mix(m.m,.8,thr);m.r=mix(m.r,.35,thr);}
    float gp=smoothstep(.6,.8,tfF01(vec2(q.x*30.,g.x*9.),tfSeed+713.,2,fw*30.))*tap;m.c=mix(m.c,vec3(.3,.04,.04),tfLn(abs(y),w*.6*gp,fw)*gp);}}}}

// ---------- гниль и плесень ----------
void tfRotMold(inout TFm m,TFs s,float k){vec2 p=s.p;float fw=s.fw;
 float n=tfF01(p*3.,tfSeed+721.,5,fw*3.),r=smoothstep(.6-.22*k,.645-.22*k,n),rim=smoothstep(.5-.22*k,.6-.22*k,n)*(1.-r),deep=smoothstep(.68-.2*k,.85-.2*k,n);
 vec4 v=tfVor(p*35.,tfSeed+722.,1.);vec3 hv=tfH(v.zw,tfSeed+726.);float hole=(1.-tfSt(.15+.2*hv.y,v.x+.08*tfF(p*120.,tfSeed+729.,2,fw*120.),fw*35.))*step(.72,hv.x)*deep;   // губчатые дыры в самой гнили
 vec3 rc=mix(vec3(.24,.19,.08),vec3(.07,.07,.03),deep)*(.75+.45*tfF01(p*25.,tfSeed+723.,3,fw*25.));
 m.c=mix(m.c,m.c*vec3(.95,.8,.42),rim*.75);   // жёлто-бурый край, как у синяка
 m.c=mix(m.c,mix(rc,vec3(.03,.02,.01),hole),r);m.wet=max(m.wet,r*.75);m.h-=.002*r+.002*hole;m.r=mix(m.r,.3,r);m.m*=1.-r;
 float mc=smoothstep(.68-.1*k,.8,tfF01(p*5.+9.,tfSeed+724.,3,fw*5.));   // плесень: колонии гроздьями
 vec4 u=tfVor(p*45.,tfSeed+725.,1.);vec3 hu=tfH(u.zw,tfSeed+727.);float rad=(.2+.22*hu.y)*(1.+.35*tfF(p*110.,tfSeed+730.,2,fw*110.)),col=(1.-tfSt(rad,u.x,fw*45.))*step(.7,hu.x)*mc*min(k*1.3,1.);
 vec3 mcl=mix(vec3(.5,.58,.42),vec3(.84,.86,.78),smoothstep(rad*.2,rad,u.x))*(.85+.25*mix(.5,tfV(p*900.,tfSeed+728.),tfNear(fw,.0004,.0012)));
 if(hu.z>.7)mcl=mix(mcl,vec3(.16,.22,.12),.65);   // часть тёмно-зелёная
 m.c=mix(m.c,mcl,col);m.r=mix(m.r,1.,col);m.wet*=1.-col;m.h+=.0006*col;}

// ---------- мокрое: капли стекают вниз по своим дорожкам ----------
void tfDrops(inout TFm m,TFs s,float k){vec2 p=s.p;float fw=s.fw;m.wet=max(m.wet,k*.75);m.r=mix(m.r,.12,k*.6);
 float nr=tfNear(fw,.001,.003)*k;if(nr<=0.)return;
 float cw=.025,col=floor(p.x/cw);vec3 h=tfH(vec2(col,7.),tfSeed+731.);float sp=.03+.08*h.y,per=.25+.5*h.z;
 float yy=fract((p.y+uTfTime*sp+h.x*per)/per)*per,x=(fract(p.x/cw)-.5)*cw-(h.x-.5)*cw*.4+.002*sin(p.y*40.+h.y*9.);
 float r=.0025+.002*h.z;vec2 dq=vec2(x,(yy-r)*.8);float drop=1.-tfSt(r,length(dq),fw);
 float trail=tfLn(abs(x),r*.35,fw)*smoothstep(per*.9,0.,yy)*step(h.x,.7);
 m.c=mix(m.c,m.c*.7,trail*nr*.6);m.wet=max(m.wet,trail*nr);m.c=mix(m.c,m.c*.5,drop*nr);
 m.h+=.0012*drop*nr*sqrt(max(0.,1.-length(dq)/r));m.r=mix(m.r,.03,drop*nr);
 m.e+=vec3(.9,.95,1.)*.02*drop*nr*(1.-tfSt(.3*r,length(vec2(x+r*.35,yy-r*1.4)),fw));}

// ---------- иней и снег ----------
void tfFrostSnow(inout TFm m,TFs s,float k){vec2 p=s.p;float fw=s.fw;float up=s.wall>.5?.35:clamp(s.n.y*.5+.5,0.,1.);
 vec4 v=tfVor(p*160.,tfSeed+741.,1.);float cr=(1.-tfSt(.08,v.y,fw*160.))*tfNear(fw,.0005,.0015);
 float fr=smoothstep(.35,.7,tfF01(p*8.,tfSeed+742.,3,fw*8.)+k*.4-.2);
 m.c=mix(m.c,vec3(.78,.84,.9),fr*k*(.2+.4*cr));m.r=mix(m.r,.55,fr*k);
 m.e+=vec3(.6,.7,.9)*.012*cr*fr*k*step(.93,tfH(v.zw,tfSeed+743.).x);   // редкие искры (неподвижные)
 float sn=smoothstep(.55,.7,tfF01(p*5.,tfSeed+744.,4,fw*5.)*(.6+.6*up)+k*.35-.25);
 m.c=mix(m.c,vec3(.9,.92,.95)*(.92+.08*tfF01(p*60.,tfSeed+745.,2,fw*60.)),sn*k);m.h+=.004*sn*k;m.r=mix(m.r,.85,sn*k);m.wet*=1.-sn*k;m.m*=1.-sn*k;}

// ---------- кровь, грязь, отпечатки пальцев ----------
void tfGrime(inout TFm m,TFs s,float bl,float dt){vec2 p=s.p;float fw=s.fw;
 if(dt>0.){float lo=s.wall>.5?smoothstep(.6,0.,s.y):.5;
  float g=smoothstep(.5,.7,tfF01(p*4.,tfSeed+751.,5,fw*4.)*(.5+.7*lo)+dt*.35-.15+.45*(tfF01(p*60.,tfSeed+759.,3,fw*60.)-.5));
  vec3 gc=mix(vec3(.14,.11,.07),vec3(.32,.27,.18),tfF01(p*30.,tfSeed+752.,3,fw*30.));
  m.c=mix(m.c,gc,g*min(dt*1.3,1.));m.r=mix(m.r,.95,g*dt);m.m*=1.-g*dt*.8;m.h+=.001*g*dt;}
 if(bl>0.){vec2 c=floor(p/.16);vec3 h=tfH(c,tfSeed+753.);
  if(h.x<bl*.8){vec2 q=(fract(p/.16)-.5)*.16-(h.yz-.5)*.05;vec2 dir=vec2(cos(h.y*6.283),sin(h.y*6.283));
   float r0=.006+.012*h.z,d0=length(q)-r0*(1.+.35*tfF(q*90.,tfSeed+754.,2,fw*90.));
   vec4 v=tfVor(p*110.,tfSeed+755.,1.);vec3 hv=tfH(v.zw,tfSeed+756.);
   float sat=(1.-tfSt(.12+.25*hv.y,v.x,fw*110.))*step(hv.x,exp(-length(q)/(r0*2.2))*1.2)*tfNear(fw,.0008,.0025);   // мелкие брызги вокруг
   float al=dot(q,dir),pr=abs(dot(q,vec2(-dir.y,dir.x)));
   float tail=tfLn(pr,.0025*(1.-smoothstep(r0,r0*4.,al)),fw)*step(r0*.6,al)*step(al,r0*4.)*step(.5,hv.z);   // хвосты от удара
   float b=max(max(1.-tfSt(0.,d0,fw),sat),tail),fresh=step(.45,h.y*h.z+h.x);
   m.c=mix(m.c,mix(vec3(.2,.05,.03),vec3(.42,.02,.02),fresh),b*.92);m.wet=max(m.wet,b*fresh*.9);m.r=mix(m.r,.35,b);m.m*=1.-b*.7;}
  vec2 fc=floor(p/.1);vec3 hf=tfH(fc,tfSeed+757.);
  if(hf.x<bl*.55){vec2 q=tfRot(hf.y*6.283)*((fract(p/.1)-.5)*.1-(hf.yz-.5)*.04);float e=length(q/vec2(.0085,.012));
   float rid=.5+.5*sin(length(q*vec2(1.,.8)+vec2(.001,.003))*2600.);   // папиллярные кольца
   float f=(1.-smoothstep(.85,1.,e))*mix(.55,rid,tfNear(fw,.0004,.0012));m.c=mix(m.c,vec3(.3,.04,.03),f*.75);m.r=mix(m.r,.4,f);}}}

// ---------- нагрев ствола: побежалость, красное свечение, пар ----------
void tfHeatGun(inout TFm m,TFs s,float k){vec2 p=s.p;float fw=s.fw,t=uTfTime;
 float band=tfF01(vec2(p.x*6.,p.y*.5),tfSeed+761.,2,fw*6.),tc=fract(band*1.5+p.x*2.);
 vec3 tmp=tc<.33?vec3(.75,.6,.32):tc<.66?vec3(.5,.3,.45):vec3(.25,.35,.6);
 m.c=mix(m.c,m.c*.5+tmp*.45,smoothstep(.1,.6,k)*.4*m.m);   // цвета побежалости: солома, фиолет, синь
 float hot=smoothstep(.35,.75,tfF01(vec2(p.x*7.,p.y*.8),tfSeed+763.,2,fw*7.)),T=k*(.25+.75*hot)*(.85+.15*band);   // горячие кольца, между ними темнее
 m.e+=mix(vec3(.7,.05,0.),vec3(1.,.45,.1),smoothstep(.45,1.,T))*T*T*7.;m.c*=1.-.6*smoothstep(.3,.9,T);
 float wp=tfF01(vec2(p.x*10.+sin(p.y*6.+t*.7)*.6,p.y*3.-t*1.2),tfSeed+762.,3,fw*10.);   // пар поднимается
 float st=smoothstep(.5,.85,wp)*smoothstep(.08,.4,k);m.c=mix(m.c,vec3(.75,.76,.78),st*.55);m.e+=vec3(.6,.55,.5)*st*.05*(.4+k);}

void tfBeast(inout TFm m,TFs s){
 if(uTfBs0.x>0.&&tfBsK<.5)tfVeinLayer(m,s,uTfBs0.x);
 if(uTfBs0.w>0.)tfRotMold(m,s,uTfBs0.w);
 if(uTfBs1.x+uTfBs1.y>0.)tfScars(m,s,uTfBs1.x,uTfBs1.y,uTfBs1.z);
 if(uTfGun.y+uTfGun.z>0.)tfGrime(m,s,uTfGun.y,uTfGun.z);
 if(uTfBs0.y>0.)tfDrops(m,s,uTfBs0.y);
 if(uTfBs0.z>0.)tfFrostSnow(m,s,uTfBs0.z);
 if(uTfGun.x>0.)tfHeatGun(m,s,uTfGun.x);}

// ---------- 15 кожа твари ----------
TFm tf_skin(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;tfBsK=1.;
 float n=tfF01(p*3.,tfSeed+801.,5,fw*3.),n2=tfF01(p*14.,tfSeed+802.,3,fw*14.),nr=tfNear(fw,.0006,.0025);
 vec3 c=mix(tfC0,tfC1,n);c=mix(c,c*vec3(1.08,.86,.86),smoothstep(.55,.85,n2)*.5);float bl=tfF01(p*1.2,tfSeed+815.,4,fw*1.2);
 c=mix(c,c*vec3(.78,.66,.88),smoothstep(.55,.8,bl)*.6);c=mix(c,c*vec3(.85,.95,.62),smoothstep(.62,.85,1.-bl)*.45);   // трупные синие и зелёные пятна
 vec4 cw=tfVor(p*28.,tfSeed+816.,1.);c*=1.-.3*tfLn(cw.y/28.,.0005,fw)*tfNear(fw,.0008,.003);   // складочки, как на тыльной стороне ладони
 TFm m=tfBase(c,.55);m.h=.0008*n2;
 if(ty<.5){ // гладкая бледная: морщинки и поры
  float wr=abs(tfF(p*vec2(30.,90.),tfSeed+803.,3,fw*90.))/120.;m.c*=1.-.25*tfLn(wr,.0004,fw)*tfNear(fw,.0005,.002);
  vec4 v=tfVor(p*500.,tfSeed+804.,1.);float po=(1.-tfSt(.12,v.x,fw*500.))*nr;m.c*=1.-.3*po;m.h-=.0002*po;m.r=.35;}
 else if(ty<1.5){ // бугристая с бородавками
  vec4 v=tfVor(p*45.,tfSeed+805.,1.);vec3 hv=tfH(v.zw,tfSeed+806.);float b=smoothstep(.5,0.,v.x)*step(.55,hv.x);
  m.h+=.004*b*(.5+hv.y);m.c=mix(m.c,m.c*mix(vec3(.75,.7,.6),vec3(1.15,1.1,1.),hv.z),b);
  vec4 u=tfVor(p*160.,tfSeed+807.,1.);float bu=smoothstep(.55,0.,u.x)*tfNear(fw,.0004,.0012);m.h+=.0008*bu;m.c*=.9+.15*bu;m.r=.7;}
 else if(ty<2.5){ // чешуя-пластины: трещины, часть выпала (под ней мясо)
  vec4 v=tfVor(p*vec2(22.,30.),tfSeed+808.,.85);vec3 hv=tfH(v.zw,tfSeed+809.);float ed=tfLn(v.y/26.,.001,fw),lost=step(.965,hv.x),dm=smoothstep(0.,.35,v.y);
  vec2 cq=(p*vec2(22.,30.)-v.zw-.5);float ov=clamp(.5-cq.y*.8,0.,1.);   // чешуя внахлёст: верх светлее, низ в тени следующей
  m.c=mix(mix(m.c*(.4+.35*hv.y)*(.55+.5*dm)*(.7+.5*ov),tfC2*.5,(1.-dm)*.5),vec3(.15,.02,.03),lost);m.c=mix(m.c,tfC2*.25,ed*.9);
  m.h+=.0015*dm*(1.-lost);m.r=mix(.55,.3,lost);m.wet=max(m.wet,lost*.8);
  m.c=mix(m.c,tfC2*.5,tfLn(abs(tfF(p*40.,tfSeed+810.,3,fw*40.))/60.,.0005,fw)*step(.7,hv.z)*(1.-lost));}
 else if(ty<3.5){ // пергамент: туго обтянута, складки, жилы проступают
  float f=tfF(tfRot(tfP0.y*6.)*p*vec2(9.,22.)+tfF(p*3.,tfSeed+811.,2,fw*3.)*2.5,tfSeed+812.,4,fw*22.);
  m.h+=.0015*f;m.c*=.9+.15*f;m.c=mix(m.c,tfC2,tfLn(abs(f)/30.,.0005,fw)*.45);m.r=.8;m.c=mix(m.c,m.c*vec3(1.1,1.02,.82),smoothstep(.6,.9,n)*.4);}
 else { // рубцовая обожжённая: блестящие тяжи, розовые и белые пятна, обугленное
  float rr=pow(1.-abs(tfF(p*vec2(9.,4.),tfSeed+813.,4,fw*9.)),3.);
  m.c=mix(m.c,mix(vec3(.75,.42,.4),vec3(.85,.78,.72),n2),rr*.75);m.h+=.003*rr;m.r=mix(.6,.25,rr);
  m.c=mix(m.c,vec3(.12,.06,.05),smoothstep(.7,.9,tfF01(p*5.,tfSeed+814.,3,fw*5.))*.7);}
 float vk=max(uTfBs0.x,tfP0.y*.65)*(ty>2.5&&ty<3.5?1.4:1.);if(vk>0.)tfVeinLayer(m,s,vk);
 return m;}

// ---------- 16 шерсть ----------
// мазки: 3 слоя сеток, в каждой клетке один волос (или прядь) от корня к кончику, поздние слои ложатся сверху.
// q.x — вдоль волоса. Ответ: x покрытие, y доля к кончику, z оттенок мазка
vec4 tfStrokes(vec2 q,float ln,float wd,float sd,float fw,float taper){vec4 r=vec4(0.,.5,.5,0.);
 for(int L=0;L<3;L++){vec2 o=vec2(.37,.61)*float(L),g=q/vec2(ln,wd)+o,c=floor(g);
  for(int k=0;k<2;k++){vec2 cc=c-vec2(float(k),0.);vec3 h=tfH(cc,sd+float(L)*13.);vec2 d=g-cc-vec2(.5*h.x,.35+.3*h.y);
   float len=.6+.5*h.z,u=d.x/len,y=(d.y-(h.z-.5)*.3*u*u)*wd,w=wd*(.22*taper*(1.-u*u*.85)+.06*(1.-taper));
   r=mix(r,vec4(1.,u,h.y,0.),tfLn(abs(y),max(w,1e-5),fw)*step(0.,u)*step(u,1.));}}
 return r;}
TFm tf_fur(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;tfBsK=1.;
 float an=tfP0.y*6.283+1.1*tfF(p*2.,tfSeed+821.,2,fw*2.);vec2 dr=vec2(cos(an),sin(an)),q=vec2(dot(p,dr),dot(p,vec2(-dr.y,dr.x)));   // x вдоль волоса
 float ln=ty<.5?.016:ty<1.5?.05:ty<2.5?.02:ty<3.5?.03:.015,cl=ty<.5?.006:ty<1.5?.014:ty<2.5?.006:ty<3.5?.02:.005,hs=max(cl*.16,.0007);   // длина пряди, ширина, волосок
 vec2 qw=q+vec2(0.,.35*cl*tfF(q/ln*.7,tfSeed+833.,2,fw/ln*.7));
 float nl=tfNear(fw/cl,.12,.4),ns=tfNear(fw/hs,.35,.8);vec4 lk=tfStrokes(qw,ln*2.,cl,tfSeed+822.,fw,1.),hr=tfStrokes(q,ln*.8,hs,tfSeed+832.,fw,.3);
 float under=ty>1.5&&ty<2.5?0.:1.,sh=mix(.62,mix(.22*under,.42+.62*lk.y,lk.x),nl),str=mix(.5,mix(.35,.55+.55*hr.y,hr.x),ns),tip=mix(.5,lk.y,nl),vol=mix(.6,lk.x,nl);
 float fl=tfF01(vec2(q.x/ln*.35,q.y/cl*.35),tfSeed+834.,3,max(fw/ln*.35,fw/cl*.35));sh*=.7+.6*fl;   // полосы потока, видны и издалека
 TFm m=tfBase(mix(tfC0,tfC1,mix(.5,lk.z,nl)*.6+str*.3+.2*fl)*sh*(.7+.5*str),.85);m.h=.002*sh*(ty>.5&&ty<1.5?2.:1.)+.0004*str*ns;
 if(ty>1.5&&ty<2.5)m.c=mix(tfC2*(.75+.25*tfF01(p*20.,tfSeed+825.,3,fw*20.)),m.c,mix(.5,max(lk.x,hr.x*.8),nl));   // щетина, между ней кожа
 if(ty>2.5&&ty<3.5){float mt=smoothstep(.4,.7,tfF01(p*14.,tfSeed+826.,4,fw*14.));m.c=mix(m.c,m.c*.55+vec3(.03,.025,.015),mt);m.h+=.003*mt;m.r=.95;}   // колтуны
 float bk=uTfBs0.w*.8+(ty>3.5?.55:0.)+tfP0.z*.15;   // плеши: кожа, корка, красный край, жилы
 if(bk>0.){float b=smoothstep(.72-.3*bk,.86-.3*bk,tfF01(p*4.,tfSeed+827.,5,fw*4.));
  if(b>0.){vec3 sk=tfC2*(.8+.35*tfF01(p*30.,tfSeed+828.,3,fw*30.));float cr=smoothstep(.62,.7,tfF01(p*22.,tfSeed+829.,4,fw*22.))*smoothstep(.3,.7,b);   // корка пятнами
   sk=mix(sk,vec3(.28,.1,.06),cr*.85);sk=mix(sk,vec3(.6,.22,.2),b*(1.-b)*2.4);float pl;float vv=tfVeins(p,fw,tfSeed+831.,1.2,pl)*(.6+.6*uTfBs0.x);
   sk=mix(sk,sk*.5+mix(vec3(.18,.08,.22),vec3(.35,.04,.1),pl)*.5,vv*.7);m.c=mix(m.c,sk,b);m.h=mix(m.h,.001*cr+.001*vv,b);m.r=mix(m.r,.5,b);m.wet=max(m.wet,cr*b*.4);}}
 float fk=uTfBs0.z;if(fk>0.){m.c=mix(m.c,vec3(.84,.88,.94),smoothstep(.55,.9,tip*(.6+.6*str)+fk*.25)*fk*(.5+.5*vol));m.r=mix(m.r,.6,fk*.5);}   // иней на кончиках прядей
 return m;}

// ---------- 17 зубы и клыки ----------
// эмаль: продольные полосы, сетка трещинок, бурая гниль от корня, чёрные дырки кариеса; tip 0 у корня, 1 у кончика
void tfEnamel(inout TFm m,vec2 p,float fw,float tip,float rot){
 float st=tfF01(vec2(p.x*90.,p.y*5.),tfSeed+841.,3,fw*90.);vec3 c=mix(tfC0,tfC1,.3*st+.45*(1.-tip));
 vec4 v=tfVor(p*vec2(40.,22.),tfSeed+843.,1.);c=mix(c,tfC2,tfLn(v.y/32.,.0005,fw)*.55);
 float rt=smoothstep(.6,.95,tfF01(p*9.,tfSeed+844.,4,fw*9.)*.8+(1.-tip)*.6*rot)*min(rot*1.4,1.);c=mix(c,mix(vec3(.35,.22,.08),vec3(.18,.1,.04),rt),rt*.85);
 vec4 u=tfVor(p*18.,tfSeed+845.,1.);vec3 hu=tfH(u.zw,tfSeed+846.);float rr=.15+.2*hu.y,hole=(1.-tfSt(rr,u.x,fw*18.))*step(1.-rot*.16,hu.x)*step(.35,rot);
 m.c=mix(c,mix(vec3(.25,.14,.05),vec3(.03,.02,.01),smoothstep(rr,rr*.3,u.x)),hole);m.h-=.002*hole;m.r=mix(.3,.7,rt);}
TFm tf_fang(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x,t=uTfTime;float rot=clamp(tfP0.y+uTfBs0.w+(ty>.5&&ty<1.5?.5:0.),0.,1.);
 if(tfP1.y<.5){TFm m=tfBase(tfC0,.35);tfEnamel(m,p,fw,fract(p.y*3.),rot);return m;}   // просто эмаль (на модель зуба)
 // пасть: тёмное горло, десны, ряд клыков сверху (и снизу), слюна
 float th=length((p-vec2(0.,.8))*vec2(.8,1.3));vec3 mc=mix(vec3(.13,.015,.02),vec3(.03,0.,.005),smoothstep(.1,.7,th));
 TFm m=tfBase(mc,.25);m.wet=.9;m.e+=vec3(1.,.15,.05)*uTfBs1.w*.25*exp(-th*th*6.)*(.8+.2*sin(t*1.1));
 for(int jw=0;jw<2;jw++){if(jw==1&&tfP1.z<.5)break;float up=jw==0?1.:-1.,G=jw==0?1.32:.3;float N=ty>2.5&&ty<3.5?10.:5.+floor(tfS(3.+float(jw))*3.);
  float sw=1.44/N,xs=p.x+.72-(jw==1?sw*.5:0.),i=floor(xs/sw);vec3 h=tfH(vec2(i,float(jw)),tfSeed+851.);
  float gum=G+up*(.02+.035*tfF01(vec2(p.x*9.,G*7.),tfSeed+857.,3,fw*9.)+.012*cos((fract(xs/sw)-.5)*6.283));   // край десны: неровные бугры
  float big=ty>3.5&&abs(i-floor(N*.5))<.5?1.:0.;
  float li=(ty>3.5?.1+.12*h.y:.18+.38*h.y*h.y)+big*.45+(ty>2.5&&ty<3.5?.05:0.),wi=sw*.5*(ty>2.5&&ty<3.5?.45:.55+.4*h.z)*(1.+big*.4);
  float brk=(ty>1.5&&ty<2.5?.6:.15)>h.x?.45+.3*h.z:1.;   // сломан: верх срезан неровно
  float d=up*(G+.05*up-p.y),tf=d/li,cv=(h.x-.5)*sw*.6*tf*tf;float cx=(i+.5)*sw-.72+(jw==1?sw*.5:0.)+cv;
  float hw=wi*pow(max(1.-tf,0.),.55+.3*h.y),dx=p.x-cx;float cut=brk+.05*tfF(vec2(dx*80.,h.y*9.),tfSeed+852.,2,fw*80.);
  float chip=step(.7,h.z)*smoothstep(.3,.5,tfF(vec2(d*12.,i),tfSeed+853.,2,fw*12.))*.3;   // сколы по краю
  float inT=step(0.,d)*step(tf,cut)*(1.-tfSt(0.,abs(dx)-hw*(1.-chip),fw));
  if(inT>0.){TFm e=tfBase(tfC0,.35);tfEnamel(e,vec2(dx,p.y)+h.xy*3.,fw,tf,rot*(.6+.6*h.y));float sh=sqrt(max(0.,1.-dx*dx/(hw*hw+1e-6)));
   e.c*=.45+.65*sh;e.c=mix(e.c,e.c*.6,smoothstep(.85,1.,tf/cut)*step(cut,.99));   // слом темнее
   float ck=step(.55,fract(h.y*17.))*tfLn(abs(dx-(h.z-.5)*hw*.8+.004*tfF(vec2(tf*20.,i),tfSeed+854.,2,fw*20.)),.0012,fw)*step(tf,.85*cut);   // трещина вдоль клыка
   e.c=mix(e.c,vec3(.1,.06,.03),ck*.85);e.e=vec3(1.)*.06*exp(-pow((dx/hw+.35)*4.,2.))*(.4+.6*sh)*(1.-ck);   // мокрый блик
   e.c=mix(e.c,vec3(.4,.05,.04),smoothstep(.12,0.,tf)*.6);m=e;m.wet=.7;m.h=.004*sh;}
  float gy=up*(p.y-gum);   // десна: опухшая, тёмная, в пятнах и крови; закрывает корни
  if(gy>0.&&gy<.16){vec3 gc=mix(vec3(.26,.06,.08),vec3(.1,.02,.04),smoothstep(0.,.12,gy))*(.7+.45*tfF01(p*vec2(25.,40.),tfSeed+855.,4,fw*40.));
   gc=mix(gc,vec3(.1,.06,.08),smoothstep(.6,.8,tfF01(p*12.,tfSeed+858.,3,fw*12.))*.6);gc=mix(gc,vec3(.4,.02,.02),smoothstep(.025,0.,gy)*.75);
   m=tfBase(gc*(.75+.35*smoothstep(0.,.025,gy)),.3);m.wet=.85;m.h=.003*smoothstep(0.,.03,gy);}}
 // нитки слюны между челюстями
 if(tfP1.z>.5){float sx=floor(p.x/.11);vec3 hs=tfH(vec2(sx,5.),tfSeed+856.);if(hs.x<.45){float x0=(sx+.5)*.11+(hs.y-.5)*.05,yy=(p.y-.55)/.65,sag=.02*(1.-4.*(yy-.5)*(yy-.5))*sin(t*.6+hs.z*6.)+.03*hs.z;
  float sl=tfLn(abs(p.x-x0-sag),.0015+.003*hs.y*(1.-abs(yy-.5)*2.),fw)*step(0.,yy)*step(yy,1.);m.c=mix(m.c,vec3(.55,.5,.45),sl*.55);m.e+=vec3(.6)*.03*sl;}}
 return m;}

// ---------- 18 глаза ----------
void tfEyeOne(inout TFm m,vec2 q,float R,float ty,float sd,vec3 gc,float glow,float fw,float win){float t=uTfTime;
 float bl=tfBlink(t,sd),open=(1.-bl)*(.75+.25*tfP0.z),x=q.x/R,ax=abs(x),lidH=.62*R*max(1.-x*x,0.)*open;
 float sock=exp(-pow(length(q/vec2(R*1.25,R*.95)),2.)*1.3)*win;m.c*=1.-.55*sock;   // тень глазницы, складки век
 m.c=mix(m.c,m.c*.45,tfLn(abs(abs(q.y)-lidH*1.25-.06*R),.012*R,fw)*step(ax,1.)*.6);m.c=mix(m.c,vec3(.45,.1,.1),exp(-pow((abs(q.y)-lidH)/(R*.08),2.))*step(ax,1.)*.6);   // воспалённый край век
 float inE=(1.-tfSt(0.,abs(q.y+.05*R*x)-lidH,fw))*step(ax,1.);
 m.e+=gc*glow*.14*exp(-pow(length(q/vec2(R*1.6,R*1.2)),2.))*(1.-bl*.8)*win;   // свет из щели ложится на кожу
 if(inE<=0.)return;
 vec2 lk=vec2(sin(t*.37+sd*5.),sin(t*.23+sd*3.)*.4)*R*.18,iq=q-lk;float ri=R*(.42+.1*fract(sd*7.3)),d=length(iq);   // взгляд блуждает
 vec3 sc=tfC1*(.55+.35*(1.-ax));sc=mix(sc,sc*vec3(1.,.7,.6),smoothstep(.4,1.,ax)*.6);vec4 vs=tfVor(q/R*vec2(5.,7.)+9.,sd+871.,1.);sc=mix(sc,vec3(.55,.05,.04),tfLn(vs.y*R/6.,.01*R,fw)*smoothstep(.15,.9,ax)*.85);   // склера: жёлтая, в красных жилках
 float fib=.5+.5*sin(atan(iq.y,iq.x)*(18.+floor(fract(sd*3.1)*14.))+tfF(iq/R*8.,sd+872.,2,fw/R*8.)*3.);fib=mix(.5,fib,tfNear(fw/R,.02,.06));
 vec3 ic=gc*(.35+.65*fib)*(.6+.6*smoothstep(ri,ri*.3,d));float irisM=1.-tfSt(ri,d,fw),ring=tfLn(abs(d-ri),ri*.06,fw);
 float dil=.8+.2*sin(t*.5+sd*2.),pu;   // зрачок по виду, дышит
 if(ty<.5)pu=d-ri*.35*dil;else if(ty<1.5)pu=length(iq/vec2(.18*dil,1.))-ri*.85;else if(ty<2.5)pu=length(iq/vec2(1.,.28*dil))-ri*.8;
 else if(ty<3.5)pu=d-ri*.3*dil;else if(ty<4.5)pu=d-ri*.5;else pu=min(tfBx(iq,vec2(ri*.75,ri*.12)),tfBx(iq,vec2(ri*.12,ri*.75)));
 float pm=1.-tfSt(0.,pu,fw);vec3 col=mix(sc,ic,irisM);col=mix(col,vec3(.02,0.,0.),ring*.8*irisM);col=mix(col,vec3(0.),pm*irisM*(ty>3.5&&ty<4.5?.4:1.));
 if(ty>3.5&&ty<4.5)col=mix(col,vec3(.72,.76,.7),.6*smoothstep(ri*1.2,0.,d));   // бельмо
 float hl=1.-tfSt(R*.07,length(q-vec2(-R*.22,R*.18)),fw);   // мокрый блик
 m.c=mix(m.c,col,inE);m.r=mix(m.r,.08,inE);m.wet=max(m.wet,inE*.9);
 m.e+=(gc*glow*(.85+.15*sin(t*1.3+sd*4.))*irisM*(1.-pm*(ty>3.5&&ty<4.5?.3:1.))*(.5+.5*fib)+vec3(1.)*hl*(.15+glow*.12))*inE;}
TFm tf_eye(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x,R=tfP0.w;vec3 gc=tfC0;float glow=.25+uTfBs1.w*1.6;
 TFm m=tfBase(tfC2*(.8+.3*tfF01(p*20.,tfSeed+861.,4,fw*20.)),.7);m.c*=1.-.2*tfLn(abs(tfF(p*vec2(25.,70.),tfSeed+862.,3,fw*70.))/90.,.0006,fw);
 if(ty>2.5&&ty<3.5){float cs=R*.75;vec2 id=floor(p/cs);vec3 h=tfH(id,tfSeed+863.);   // гроздь мелких глаз, каждый моргает сам
  vec2 fq=fract(p/cs)-.5,oc=(h.yz-.5)*.25;float win=smoothstep(.5,.22,length(fq));
  if(length((id+.5+oc)*cs)<R*2.2&&h.x<.8)tfEyeOne(m,(fq-oc)*cs,cs*(.2+.17*h.y),3.,tfSeed+h.z*50.+id.x*7.+id.y*13.,gc,glow,fw,win);}
 else tfEyeOne(m,p,R,ty,tfSeed,gc,glow,fw,1.);
 return m;}

// ---------- 19 металл оружия ----------
void tfRivet(inout TFm m,vec2 q,float r,float ty,vec3 h,float fw){vec2 rq=tfRot(h.y*6.283)*q;float d;
 if(ty>.5&&ty<1.5){vec2 a=abs(rq);d=max(a.x*.866+a.y*.5,a.y)-r;}else d=length(q)-r;   // шестигранник или круг
 float in1=1.-tfSt(0.,d,fw),halo=exp(-max(d,0.)/(r*.8))*(1.-in1);vec3 rc=vec3(.38,.16,.06);
 m.c=mix(m.c,rc,halo*.55*step(.3,h.z));m.c=mix(m.c,rc,tfLn(abs(q.x+.0006*sin(q.y*900.)),r*.25,fw)*step(q.y,0.)*step(-r*5.*h.z,q.y)*step(.6,h.x)*.6);   // ржавый ореол и потёк
 if(ty>3.5){float hd=length(q);m.c=mix(m.c,vec3(.03,.02,.02),1.-tfSt(0.,hd-r*.55,fw));m.c=mix(m.c,rc,tfLn(abs(hd-r*.7),r*.2,fw)*.8);m.h-=.001*in1;return;}   // выпал: дыра
 float dome=sqrt(max(0.,1.-dot(q,q)/(r*r)));vec3 hc=vec3(.5)*(.55+.45*dome)*(.85+.2*h.x);
 float chip=step(.55,h.z)*step(abs(fract(atan(rq.y,rq.x)/6.283+h.x)-.5),.12)*smoothstep(r*.45,r*.8,length(q));   // скол шляпки
 float crack=step(.7,fract(h.z*9.))*tfLn(abs(rq.y+r*.15*sin(rq.x/r*7.+h.x*9.)),r*.06,fw);   // трещина поперёк
 float sl=ty>1.5&&ty<2.5?tfLn(abs(rq.y),r*.13,fw)*step(abs(rq.x),r*.85):ty>2.5?max(tfLn(abs(rq.y),r*.12,fw)*step(abs(rq.x),r*.6),tfLn(abs(rq.x),r*.12,fw)*step(abs(rq.y),r*.6)):0.;
 hc*=1.-chip*.35;hc=mix(hc,vec3(.05),sl);hc=mix(hc,vec3(.04),crack);if(ty>.5&&ty<1.5)hc*=.75+.35*step(0.,rq.x+rq.y);
 m.c=mix(m.c,m.c*.5,halo*.4);m.c=mix(m.c,hc,in1);m.h+=(.0012*(ty<.5?dome:1.)*(1.-chip*.6)-.0004*sl-.0003*crack)*in1;m.m=mix(m.m,1.,in1);m.r=mix(m.r,.3+.3*chip,in1);}
TFm tf_gunmetal(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;vec2 ps=tfP0.yz,g=p/ps,id=floor(g),f=fract(g);vec3 hp=tfH(id,tfSeed+881.);
 float vs=step(.45,tfH(vec2(id.x,floor(id.y*.5)),tfSeed+894.).x);   // вертикальные швы не везде
 float e=min(mix(1.,min(f.x,1.-f.x)*ps.x,vs),min(f.y,1.-f.y)*ps.y),n=tfF01(p*6.,tfSeed+882.,4,fw*6.);   // e — до шва, м
 vec3 c=mix(tfC0,tfC1,.35*n+.25*hp.x)*(.92+.12*tfF01(vec2(p.x*8.,p.y*900.),tfSeed+883.,2,fw*900.));   // следы обработки
 TFm m=tfBase(c,.42+.2*n);m.m=ty>3.5?0.:.9;
 if(ty<.5){m.c+=vec3(0.,.01,.03)*(.5+.5*n);m.r=.32;}   // воронение с синевой
 else if(ty<1.5){vec4 v=tfVor(p*400.,tfSeed+886.,1.);m.c*=.9+.15*tfH(v.zw,tfSeed).x*tfNear(fw,.0004,.0015);m.r=.75;}   // паркеризация, зерно
 else if(ty<2.5){m.r=.5;m.c=mix(m.c,m.c*vec3(.85,.8,.7),smoothstep(.5,.8,tfF01(p*3.,tfSeed+884.,4,fw*3.))*.5);}   // старая сталь, патина
 else if(ty<3.5){m.r=.3;m.c=mix(m.c,vec3(.2,.28,.18),smoothstep(.62,.85,tfF01(p*5.,tfSeed+885.,4,fw*5.))*.6);}   // латунь зеленеет
 float seam=tfLn(e,.0006,fw);m.c*=.7+.3*smoothstep(0.,.006,e);m.c=mix(m.c,tfC2,seam*.9);m.h-=.0008*seam;   // в шве темно, рядом грязь
 // стёртые грани: у швов голый блестящий металл; у краски — сколы
 float wk=tfP1.x*.7+uTfGun.w,wn=tfF01(p*40.,tfSeed+887.,3,fw*40.);
 float worn=(1.-smoothstep(0.,.0012+.003*wk,e-.0008-wn*.003*wk))*step(.0007,e)*min(wk*1.5,1.)*smoothstep(.35,.6,tfF01(p*vec2(12.,25.),tfSeed+895.,3,fw*25.));
 if(ty>3.5)worn=max(worn,smoothstep(.62-.25*wk,.66-.25*wk,tfF01(p*14.,tfSeed+888.,5,fw*14.)));
 m.c=mix(m.c,vec3(.62,.63,.64)*(.9+.15*wn),worn);m.r=mix(m.r,.18,worn);m.m=mix(m.m,1.,worn);
 // царапины: короткие светлые, в две сетки (мелкие и длинные)
 for(int k=0;k<2;k++){float cs=k==0?.035:.12;vec2 sc=floor(p/cs);vec3 h=tfH(sc,tfSeed+889.+float(k)*7.);
  if(h.x<tfP0.w*(.7+.3*float(k))){vec2 q=tfRot(h.y*6.283)*((fract(p/cs)-.5)*cs-(h.yz-.5)*cs*.2);
   float sr=tfLn(abs(q.y),.00025,fw)*step(abs(q.x),cs*(.25+.15*h.z))*tfNear(fw,.0006,.002);m.c=mix(m.c,vec3(.7),sr*.8);m.r=mix(m.r,.25,sr);m.m=mix(m.m,1.,sr);}}
 // ржавчина в щелях и потёки вниз от швов
 float rs=tfP1.y,rn=tfF01(p*30.,tfSeed+890.,4,fw*30.),rse=(1.-smoothstep(0.,.002+.005*rs,e))*smoothstep(.62-.3*rs,.85,rn);
 vec3 hc=tfH(vec2(floor(p.x/.008),id.y),tfSeed+891.);float dn=(1.-f.y)*ps.y,rl=(.01+.05*hc.y)*rs,tl=1.-dn/(rl+1e-4);
 float run=tfLn(abs((fract(p.x/.008)-.3-.4*hc.z)*.008+.0005*sin(dn*300.)),.0012*tl+.0002,fw)*step(dn,rl)*step(.72,hc.x)*tl;   // тонкий потёк, сужается книзу
 vec3 rc=mix(vec3(.35,.14,.05),vec3(.55,.25,.08),rn);
 m.c=mix(m.c,rc,max(rse,run*.6));m.r=mix(m.r,.95,rse);m.m*=1.-rse*.8;
 // заклёпки и болты рядом со швами: кривые, разные, со сколами и трещинами, часть выпала
 float rk=floor(g.y+.5),sy=rk*ps.y;vec3 hr=tfH(vec2(rk,3.),tfSeed+892.);
 if(hr.x<tfP1.z){float sp=.028+.022*hr.y,j=floor(p.x/sp);vec3 hb=tfH(vec2(j,rk),tfSeed+893.);
  vec2 bq=vec2((fract(p.x/sp)-.5)*sp-(hb.x-.5)*sp*.3,p.y-sy-(.009+.004*hr.z)*(hr.z>.5?1.:-1.)-(hb.y-.5)*.005);
  tfRivet(m,bq,.003+.003*hb.z,floor(fract(hb.x*7.1+hr.y)*4.99),hb,fw);}
 return m;}

// ---------- 20 рукояти ----------
TFm tf_grip(TFs s){vec2 p=s.p;float fw=s.fw,ty=tfP0.x;float n=tfF01(p*5.,tfSeed+901.,4,fw*5.);TFm m;
 if(ty<.5){ // дерево приклада: волокна, масло, трещины
  vec2 w=p+.02*vec2(tfF(p*vec2(3.,30.),tfSeed+902.,3,fw*30.),0.);float gr=tfF01(vec2(w.x*3.,w.y*160.),tfSeed+903.,3,fw*160.);
  m=tfBase(mix(tfC2*1.6,tfC1,gr)*(.8+.3*n),.45);m.h=.0004*gr;m.c*=1.-.35*tfLn(abs(fract(w.y*55.+gr*.6)-.5)/55.,.0004,fw)*tfNear(fw,.0005,.0015);   // тёмные волокна
  float ck=tfLn(abs(tfF(p*vec2(2.,25.),tfSeed+904.,3,fw*25.))/35.,.0005,fw)*step(.6,n);m.c=mix(m.c,tfC2,ck);m.h-=.001*ck;}
 else if(ty<1.5){ // резина с насечкой ромбами; где держат — стёрта до гладкого
  vec2 q=tfRot(.785)*p*350.;vec2 f=abs(fract(q)-.5);float py=min(f.x,f.y)*2.,nk=tfNear(fw*350.,.25,.6),wo=smoothstep(.5,.75,tfF01(p*vec2(3.,7.),tfSeed+905.,3,fw*7.));
  m=tfBase(tfC0*(.6+1.3*mix(.5,py,nk*(1.-wo*.8)))+.02,.8-.4*wo);m.h=.0006*py*nk*(1.-wo);m.c=mix(m.c,m.c*1.25+.03,wo*.5);}
 else if(ty<2.5){ // изолента виток к витку: нахлёст, отклеилась, липкая грязь
  float tw=.019;vec2 q=tfRot(.18)*p;float b=q.y/tw,bi=floor(b),bf=fract(b);vec3 hb=tfH(vec2(bi,1.),tfSeed+906.);
  m=tfBase(tfC0*(.85+.2*hb.x)*(.9+.1*smoothstep(0.,.2,bf)),.35+.3*hb.y);m.h=.0003*bf;m.c=mix(m.c,m.c*.5,tfLn(bf*tw,.0003,fw));
  float pe=step(.75,hb.z)*smoothstep(.65,.9,tfF01(vec2(q.x*20.,bi),tfSeed+907.,2,fw*20.))*step(.75,bf);m.c=mix(m.c,vec3(.12,.1,.08),pe);m.h+=.0006*pe;
  m.c=mix(m.c,m.c*.6+vec3(.04,.035,.02),smoothstep(.5,.85,tfF01(p*12.,tfSeed+908.,3,fw*12.))*.6);}
 else if(ty<3.5){ // кожаная обмотка с прошивкой
  float tw=.025;vec2 q=tfRot(-.5)*p;float bf=fract(q.y/tw);vec4 v=tfVor(p*700.,tfSeed+909.,1.);float pb=smoothstep(0.,.4,v.y)*tfNear(fw*700.,.3,.6);
  m=tfBase(tfC0*(.75+.3*n)*(.92+.1*pb),.6-.25*smoothstep(.6,.9,n));m.h=.0002*pb;m.c=mix(m.c,tfC2,tfLn(min(bf,1.-bf)*tw,.0005,fw));
  m.c=mix(m.c,tfC1,tfLn(abs(bf*tw-.004),.0006,fw)*step(.5,fract(q.x/.006))*step(.15,tfF01(q*40.,tfSeed+910.,2,fw*40.)));}
 else { // бакелит: разводы, сколы
  float sw=tfF01(p*vec2(4.,12.)+tfF(p*6.,tfSeed+911.,3,fw*6.),tfSeed+912.,4,fw*12.);m=tfBase(mix(tfC0,tfC1,smoothstep(.3,.7,sw)),.3);
  float ch=smoothstep(.78,.82,tfF01(p*9.,tfSeed+913.,4,fw*9.));m.c=mix(m.c,tfC2,ch);m.h-=.0008*ch;m.r=mix(m.r,.8,ch);}
 return m;}
