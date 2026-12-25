// ===== Дыры в стенах, фасад с неодинаковыми окнами, ели. Включается glsl({breach:true}) =====
// ПРАВИЛО РАЗНООБРАЗИЯ: у каждой дыры 10 параметров (форма, размер, разрез стены, что торчит, края, что внутри, следы вокруг,
// снег и мусор, жизнь, группа), и у соседей вид и размер никогда не совпадают: номер считается из номера клетки так,
// что сдвиг на клетку по x даёт +1, по y +3 (по модулю 6), а перестановка умножением на 5 сохраняет это различие.
uniform vec4 uTfHo0;  // x сколько дыр, y размер (1 = от кулака до пролома в этаж), z жизнь (пыль, пар, падающие куски), w провода с искрами
uniform vec4 uTfHo1;  // x снег и мусор, y старость краёв (копоть, ржавчина, мох, иней), z что внутри (мебель, свет, кто-то, глаза), w следы вокруг (трещины, кровь, лапа)
uniform vec4 uTfHo2;  // x разрез стены (-1 по зерну; 0 штукатурка и кирпич, 1 бетон, арматура, утеплитель, 2 доски и дранка, 3 два ряда кирпича), y группы, z форма (-1 по зерну, 0..5), w пустые стены для контраста
float tfHoS;
uniform vec4 uTfFc;void tfWallLife(inout TFm m,TFs s);vec3 tfPaintWall(vec3 c,vec2 p,float fw);          // плавное расстояние до края (для слоёв разреза)
float tfHz(float fw,float a,float b){return 1.-smoothstep(a,b,fw);}
// номер вида без повторов у соседей: n видов (n=5,6,7,8), шаг по y — st (взаимно простой с n)
float tfNoRep(vec2 c,float n,float st,float k){return mod(mod(c.x+st*c.y+floor(tfS(k)*n),n)*(n-1.)+floor(tfS(k+1.)*n),n);}

// ---------- форма дыры: <0 внутри (метры) ----------
// 0 рваная, 1 звезда от взрыва, 2 трещина-щель, 3 три полосы когтей, 4 очередь пуль, 5 обвал кирпича ступеньками
float tfHoleD(vec2 q,float R,int k,float sd){float a=atan(q.y,q.x),l=length(q);vec2 dr=vec2(cos(a),sin(a));float d;
 if(k==0){d=l-R*(1.+.22*tfN(dr*1.4+sd*7.,sd)+.08*tfN(dr*5.+sd*3.,sd+1.));tfHoS=d;return d;}
 if(k==1){float n=5.+floor(fract(sd*7.3)*5.),an=a/6.2832*n+sd*3.,sp=pow(abs(cos(an*3.1416)),2.2),sl=tfH(vec2(mod(floor(an+.5),n),sd),79.).x;
  d=(l-R*(.38+.62*sp*(.35+.9*sl))*(1.+.18*tfN(dr*3.+sd,sd)+.08*tfN(dr*9.,sd+2.)))*.8;tfHoS=d;return d;}
 if(k==2){vec2 v=q*tfRot(sd*6.283);float L=R*1.9,x=v.x/L,y=v.y-R*.15*tfN(vec2(x*4.,sd*5.),sd)-R*.06*(abs(fract(x*9.+sd)-.5)-.25);
  d=max(abs(y)-R*.17*(1.-x*x)-R*.012,abs(v.x)-L);tfHoS=d;return d;}
 if(k==3){vec2 v=q*tfRot(-.5+fract(sd*3.1));d=1e5;for(int i=0;i<3;i++){float o=(float(i)-1.)*R*.42,L=R*(1.+.3*fract(sd*float(i+3)*1.7)),t=clamp(v.y/L*.5+.5,0.,1.);
  d=min(d,max(abs(v.x-o-.3*v.y*v.y/R)-R*.13*sin(t*3.1416)-R*.012,abs(v.y)-L));}tfHoS=d;return d;}
 if(k==4){d=l-R*.3*(1.+.12*tfN(dr*4.+sd,sd));float n=3.+floor(fract(sd*5.)*4.);
  for(int i=0;i<7;i++){if(float(i)>=n)break;vec3 h=tfH(vec2(sd*91.,float(i)),77.);vec2 o=(h.xy-.5)*R*1.9;float r=R*(.07+.17*h.z);
   d=min(d,length(q-o)-r*(1.+.15*tfN((q-o)/r*1.3+h.xy*9.,sd)));}tfHoS=d;return d;}
 // обвал: край идёт ступеньками по кирпичам, снизу шире
 vec2 bs=vec2(.25,.075);float row=floor(q.y/bs.y),of=.5*mod(row,2.);vec2 bq=vec2(q.x/bs.x+of,q.y/bs.y),bc=(floor(bq)+.5-vec2(of,0.))*bs,bl=(fract(bq)-.5)*bs;
 float r=R*(1.+.28*tfN(bc/R*1.2+sd*4.,sd))*(1.+.35*smoothstep(0.,R,-bc.y));float be=min(bs.x*.5-abs(bl.x),bs.y*.5-abs(bl.y));
 tfHoS=length(q*vec2(1.,1.2))-r;return length(bc*vec2(1.,1.2))<r?-be:max(be,tfHoS-.04);}

// лапа: подушка и 4 пальца с когтями (~14 см). <0 внутри
float tfPaw(vec2 q){float d=length((q-vec2(0.,-.02))*vec2(1.,1.3))-.035;for(int i=0;i<4;i++){float a=(float(i)-1.5)*.42;vec2 o=vec2(sin(a),cos(a))*.055;
 d=min(d,length(q-o)-.014);d=min(d,tfCap(q,o*1.25,o*1.62,.0035));}return d;}

// ---------- слой дыр поверх любого материала стены ----------
void tfHoles(inout TFm m,TFs s){tfWallLife(m,s);if(uTfHo0.x<=0.||s.wall<.5)return;
 float CS=3.4*clamp(uTfHo0.y,.4,2.5),fw=s.fw,t=uTfTime;vec2 p=s.p+tfO(41.);vec2 c=floor(p/CS);
 vec3 h=tfH(c,tfSeed+1201.),h2=tfH(c,tfSeed+1202.),h3=tfH(c,tfSeed+1203.),h4=tfH(c,tfSeed+1204.),h5=tfH(c,tfSeed+1208.);
 // 10 группы: пустые участки стены для контраста и редкие клетки без дыр
 if(h.x>.08+.9*uTfHo0.x||tfV(c*.37+tfSeed,tfSeed+1205.)<uTfHo2.w*.7)return;
 // 1 форма: у соседей всегда разная
 int k=uTfHo2.z>=0.?int(uTfHo2.z):int(tfNoRep(c,6.,3.,5.));
 // 2 размер: у соседей всегда другой класс — от кулака до пролома в этаж
 float sc=mod(2.*c.x+c.y+floor(tfS(7.)*5.),5.),R=CS*mix(.035,.4,pow(sc/4.,1.5))*(.85+.3*h.y);if(k==5)R=max(R,CS*.16);if(k==4)R=max(R,CS*.09);
 int G=uTfHo2.y<=0.?0:h2.x<.3*uTfHo2.y?2:h2.x<.75*uTfHo2.y?1:0;if(G==1)R=max(R,CS*.12);
 float ext=R*(G==1?2.5:k==2?2.:1.7)+.1;vec2 ctr=(c+.5)*CS+(h.yz-.5)*max(CS-2.*ext,0.),q=p-ctr;float sd=h3.x*7.+h3.y;
 float d=tfHoleD(q,R,k,sd),ds=tfHoS,Rn=R;
 // 10 группы: большая с мелкими вокруг или цепочка от очереди
 if(G==1){for(int i=0;i<5;i++){vec3 g=tfH(c+float(i)*.31,tfSeed+1206.);float a=g.x*6.283,r=R*(.1+.22*g.z);vec2 o=vec2(cos(a),sin(a))*R*(1.35+.9*g.y);
   float di=tfHoleD(q-o,r,i==2?1:0,sd+float(i));if(di<d){d=di;ds=tfHoS;Rn=r;}}}
 if(G==2){float a=h2.y*3.1416,n=5.+floor(h2.z*4.);vec2 u=vec2(cos(a),sin(a)),v=vec2(-u.y,u.x);
  for(int i=0;i<9;i++){if(float(i)>=n)break;vec3 g=tfH(c+float(i)*.17,tfSeed+1207.);float r=max(.025,R*(.06+.07*g.x));vec2 o=u*(float(i)-n*.5)*R*.6+v*(sin(float(i)*1.7+sd)*.15+.1*(g.y-.5))*R;
   float di=length(q-o)-r*(1.+.18*tfN((q-o)/r+g.xy*9.,sd));if(di<d){d=di;ds=di;Rn=r;}}}
 float W=clamp(Rn*.2,.02,.22),ins=1.-tfSt(0.,d,fw),nr=tfHz(fw,.004,.02),age=uTfHo1.y,mk=uTfHo1.w;int ek=int(h3.z*4.);
 vec3 c0=m.c;
 // ===== снаружи =====
 if(d>-fw){float ro=exp(-max(d,0.)/(Rn*.35+.02));
  // 5 края: осыпающиеся кирпичи и крошка
  vec2 bq=p/vec2(.25,.075);bq.x+=.5*mod(floor(bq.y),2.);vec3 bh=tfH(floor(bq),tfSeed+1210.);float lo=step(bh.x,.3+.25*tfF01(p*2.,tfSeed+1209.,2,fw*2.))*smoothstep(W*(1.+1.5*bh.z),0.,d)*nr;
  m.c=mix(m.c,mix(vec3(.22,.08,.05),vec3(.27,.25,.22),bh.y)*(.5+.5*bh.z),lo*.8);m.h-=.004*lo*bh.y;
  // 5 края по возрасту: 0 копоть вверх, 1 ржавые потёки вниз, 2 мох, 3 иней
  if(ek==0){float so=exp(-max(d,0.)/(Rn*.9+.05))*smoothstep(-Rn*.8,Rn*1.5,q.y)*(.6+.4*tfF01(p*3.,tfSeed+1211.,3,fw*3.));m.c*=1.-.85*so*age;}
  else if(ek==1){float x=q.x/max(Rn,.05),st=smoothstep(.55,.85,tfV(vec2(p.x*7.,p.y*.25),tfSeed+1212.))*step(abs(x),1.)*step(q.y,0.)*smoothstep(-Rn*3.5,-Rn*.6,q.y);
   m.c=mix(m.c,vec3(.25,.09,.03)*(.6+.8*tfF01(p*14.,tfSeed+1213.,3,fw*14.)),st*age*.85);}
  else if(ek==2){float mo=smoothstep(.45,.75,tfF01(p*5.,tfSeed+1214.,4,fw*5.))*ro*smoothstep(Rn*.6,-Rn,q.y);m.c=mix(m.c,vec3(.1,.16,.06)*(.6+.6*tfF01(p*30.,tfSeed+1215.,3,fw*30.)),mo*age);m.r=mix(m.r,1.,mo*age);}
  else{float fr=ro*smoothstep(.4,.7,tfF01(p*9.,tfSeed+1216.,4,fw*9.));m.c=mix(m.c,vec3(.75,.8,.86),fr*age*.8);}
  // 7 следы вокруг: трещины лучами от удара
  if(mk>0.&&(k<2||k>3)){float a=atan(q.y,q.x),l=length(q),na=5.+floor(h2.y*6.),id=floor(a/6.2832*na+h4.x*9.);vec3 rh=tfH(vec2(id,sd),1217.);
   float ac=(id+.5+.6*(rh.x-.5)-h4.x*9.)/na*6.2832,Lr=R*(1.4+1.8*rh.y)*mk,ry=abs(l*sin(a-ac+.12*tfN(vec2(l*3./R,id),sd)));
   float cr=tfLn(ry,.004*(1.-l/max(Lr,.01))+.001,fw)*step(R*.85,l)*step(l,Lr)*step(.2,rh.z);m.c*=1.-.8*cr*nr;m.h-=.002*cr;}
  // 7 кровь на краю и потёки вниз
  if(mk>0.&&h4.y<.35*mk){float bl=smoothstep(Rn*.4,0.,d)*step(q.y,-Rn*.15)*(.5+.5*tfF01(p*9.,tfSeed+1218.,3,fw*9.));float dx=q.x*7.,di=floor(dx);vec3 dh=tfH(vec2(di,sd),1219.);
   bl=max(bl,tfLn(abs(fract(dx)-.5)/7.,.004+.004*dh.x,fw)*step(q.y,-Rn*.3)*step(-Rn*(1.+2.5*dh.y),q.y)*step(abs(q.x),Rn*.8)*step(.45,dh.z));
   m.c=mix(m.c,vec3(.14,.008,.006),bl*.9);m.wet=max(m.wet,bl*.8);m.r=mix(m.r,.2,bl);}
  // 7 отпечаток лапы рядом
  if(mk>0.&&h4.z<.3*mk){float a=h5.x*6.283;vec2 o=vec2(cos(a),sin(a))*(Rn*1.4+.12);float pw=tfPaw((q-o)*tfRot(a+1.6)/(1.+.6*h4.x));
   float pm=(1.-tfSt(0.,pw,fw))*nr;m.c=mix(m.c,ek==3?vec3(.6,.64,.7):vec3(.03,.02,.015),pm*.8);}
  // 8 мусор под дырой у земли: обломки, битое стекло, снег сверху
  float px=q.x/(Rn*1.5+.2),ph=(.12+.35*min(Rn,1.))*(1.-px*px)*(1.+.25*tfN(vec2(p.x*3.,sd),sd));
  if(abs(px)<1.&&s.y<ph&&uTfHo1.x>0.){vec4 v=tfVor(p*9.,tfSeed+1220.,.9);vec3 rc=mix(vec3(.25,.23,.21),vec3(.35,.14,.09),step(.6,tfH(v.zw,1221.).x))*(.5+.6*tfH(v.zw,1222.).y);
   rc*=.55+.45*smoothstep(0.,.08,v.y);float gl=step(.93,tfH(v.zw,1223.).z)*nr;rc+=vec3(.5,.6,.65)*gl;m.e+=vec3(.25,.3,.35)*gl*(.5+.5*sin(t*2.+v.z));
   float snw=smoothstep(ph-.06*uTfHo1.x,ph,s.y);rc=mix(rc,vec3(.78,.82,.88),snw*uTfHo1.x);m.c=mix(m.c,rc,uTfHo1.x>.05?1.:0.);m.h+=.01*(1.-v.y);m.r=mix(m.r,.9,.5);}
  // 9 жизнь: пар или дым из верхнего края
  if(uTfHo0.z>0.&&h4.x<.5*uTfHo0.z){float y=q.y-Rn*.6,wd=Rn*(.4+.5*y/max(Rn,.05)),sw=Rn*.3*sin(t*.4+sd+y*1.5);float pl=smoothstep(wd,0.,abs(q.x-sw))*step(0.,y)*exp(-y/(Rn*3.+.3));
   float dn=tfF01(vec2((q.x-sw)*2.5/Rn,(y-t*.55)*2./Rn),tfSeed+1224.,4,fw*3./Rn);vec3 sc2=ek==0?vec3(.03,.03,.03):vec3(.62,.64,.68);m.c=mix(m.c,sc2,pl*smoothstep(.3,.8,dn)*.65*uTfHo0.z);}
 }
 // ===== внутри =====
 if(d<fw){float tq=max(-ds,0.),u=tq/W;vec3 ic;float ir=.95;
  int sec=uTfHo2.x>=0.?int(uTfHo2.x):int(floor(tfS(8.)*4.));
  // 3 глубина: разрез стены слоями
  u=tq/(W*(.45+1.1*tfF01(p*4./max(Rn,.12)+sd,tfSeed+1229.,3,fw*4./max(Rn,.12))));
  if(u<1.){float sh=(1.-.65*u)*(.55+.45*tfF01(p*18.,tfSeed+1228.,3,fw*18.));
   if(sec==0){float mo=tfLn(abs(fract(p.y/.075+.5*step(.5,fract(p.x*2.)))-.5),.07,fw/.075);ic=u<.18?vec3(.36,.34,.31)*(.8+.3*tfF01(p*40.,tfSeed+1230.,3,fw*40.)):mix(vec3(.27,.1,.06),vec3(.34,.32,.29),mo)*(.75+.4*tfH(floor(p/vec2(.25,.075)),1231.).x);}
   else if(sec==1){if(u<.62){ic=vec3(.3,.3,.29)*(.75+.4*tfF01(p*25.,tfSeed+1232.,3,fw*25.));ic=mix(ic,vec3(.25),step(.82,tfF01(p*60.,tfSeed+1233.,2,fw*60.)));}
    else if(u<.88)ic=vec3(.5,.42,.15)*(.75+.35*smoothstep(.3,.7,tfVor(p*70.,tfSeed+1234.,1.).x));else ic=vec3(.02);}
   else if(sec==2){if(u<.22)ic=vec3(.3,.2,.12)*(.7+.4*tfF01(vec2(p.x*3.,p.y*60.),tfSeed+1235.,3,fw*30.));
    else if(u<.6){float sl=step(.35,fract(p.y/.045));ic=mix(vec3(.01),vec3(.42,.32,.2)*(.7+.4*tfH(vec2(floor(p.y/.045),2.),1236.).x),sl);}
    else if(u<.88)ic=vec3(.62,.5,.42)*(.7+.4*tfF01(p*50.,tfSeed+1237.,3,fw*50.));else ic=vec3(.015);}
   else{float mo=tfLn(abs(fract(p.y/.075)-.5),.07,fw/.075);ic=(u<.38||(u>.48&&u<.85))?mix(vec3(.28,.1,.06),vec3(.34,.32,.29),mo)*(.75+.4*tfH(floor(p/vec2(.25,.075)),1238.).x):vec3(.012);}
   ic*=sh;m.h=-.012*u;}
  else{// 6 что внутри: темнота комнаты, мебель, мигающий свет, кто-то ходит, глаза
   vec2 iq=q/max(R,.05);ic=vec3(.006,.006,.008)*(.7+.6*tfF01(p*2.,tfSeed+1239.,3,fw*2.));ir=1.;m.h=-.015;
   float ik=h5.x/max(uTfHo1.z,.001);
   if(ik<.25&&R>.25){float f=0.;int fk=int(h3.y*4.);if(fk==0)f=step(abs(iq.x+.35),.22)*step(abs(iq.y+.1),.55);else if(fk==1)f=step(abs(iq.x-.25),.16)*step(-.75,iq.y)*step(iq.y,-.05)+step(abs(iq.x-.13),.03)*step(iq.y,.35)*step(-.05,iq.y);
    else if(fk==2)f=tfLn(abs(iq.x-.1),.012,fw/R)*step(.15,iq.y)+(1.-tfSt(.09,length(iq-vec2(.1,.12)),fw/R));else f=step(abs(iq.y+.6),.12)*step(abs(iq.x),.7);ic=mix(ic,vec3(.03,.028,.026),f);}
   else if(ik<.5){float fl=step(.25,tfV(vec2(t*3.,sd),1240.))*(.6+.4*sin(t*13.+sd*9.));vec3 lc=fract(sd)<.5?vec3(1.,.62,.3):vec3(.45,.6,1.);float g=exp(-length(iq-vec2(.2,.3))*2.2);
    m.e+=lc*fl*g*.35;ic+=lc*fl*g*.04;}
   else if(ik<.75&&R>.2){float x=sin(t*.23+sd)*1.3,bd=min(length(iq-vec2(x,.15))-.16,length((iq-vec2(x,-.4))*vec2(.8,1.))-.38);float sil=1.-tfSt(0.,bd,fw/R);m.e+=vec3(.6,.45,.3)*.06*(1.-sil)*exp(-length(iq-vec2(-.3,.2))*1.6);ic*=1.-.6*sil;}
   else if(ik<1.){float op=1.-tfBlink(t,sd*13.);vec3 gc=tfGlowC(floor(fract(sd*3.)*4.));vec2 e0=vec2(.15*sin(t*.3+sd),.05);float sz=clamp(.03/R,.012,.08);
    for(int i=0;i<2;i++){float sg=float(i)*2.-1.;float e=length((iq-e0-vec2(sg*sz*2.6,-sg*sz*.4))*vec2(1.,2.2))/sz;m.e+=gc*(smoothstep(1.,.3,e)*2.+exp(-e*.6)*.3)*op;}}}
  // 4 что торчит: арматура
  if(sec==1||h3.y<.25){float n=3.+floor(h2.z*3.);for(int i=0;i<6;i++){if(float(i)>=n)break;vec3 g=tfH(vec2(float(i),sd),1241.);float a=g.x*6.283;vec2 d0=vec2(cos(a),sin(a)),s0=d0*R*1.02,s1=s0-d0*R*(.2+.25*g.y),s2=s1-tfRot((g.z-.5)*2.2)*d0*R*(.15+.3*g.y);
    float rd=min(tfCap(q,s0,s1,.007),tfCap(q,s1,s2,.006));float rm=(1.-tfSt(0.,rd,fw))*nr*step(d,W*.5);ic=mix(ic,vec3(.22,.1,.05)*(.7+.5*g.z),rm);m.h+=.006*rm;}}
  // 4 доски поперёк дыры (часть сломана)
  if((sec==2||h3.y>.8)&&R>.2){float n=1.+step(.5,h2.y);for(int i=0;i<2;i++){if(float(i)>=n)break;vec3 g=tfH(vec2(float(i)+3.,sd),1242.);vec2 v=(q-vec2(0.,(g.x-.5)*R))*tfRot((g.y-.5)*1.2);
    float hw=.05+.04*g.z,L=R*(g.z<.3?.6+.3*g.x:1.25);float bd=max(abs(v.y)-hw,abs(v.x)-L-.03*tfN(vec2(v.y*40.,g.x),9.));float bm=1.-tfSt(0.,bd,fw);
    vec3 wc=vec3(.32,.22,.13)*(.6+.5*tfF01(vec2(v.x*2.,v.y*70.),tfSeed+1243.,3,fw*30.));wc*=1.-.7*(1.-tfSt(.006,length(vec2(abs(v.x)-L+.06,v.y)),fw));
    m.c=mix(m.c,wc,bm*(1.-ins));ic=mix(ic,wc,bm);}}
  // 4 труба внутри, с неё капает
  if(h4.x>.7&&R>.3){float py=R*(.1+.4*(h2.z-.5));float pm=1.-tfSt(.04,abs(q.y-py),fw);ic=mix(ic,vec3(.18,.17,.16)*(.6+.5*(1.-abs(q.y-py)/.04)),pm*step(W,-d));
   float fr=fract(t*.45+sd),dy=py-.04-fr*fr*R*1.5;float dp=1.-tfSt(.006,length((q-vec2(R*.2,dy))*vec2(1.,.6)),fw);ic+=vec3(.25,.3,.35)*dp*step(W,-d);}
  // 8 снег на нижнем срезе
  if(uTfHo1.x>0.){float sn=step(q.y,-Rn*.2)*(1.-tfSt(W*(.35+.6*tfF01(vec2(p.x*6.,0.),tfSeed+1244.,3,fw*6.))*uTfHo1.x,tq,fw));ic=mix(ic,vec3(.8,.84,.9)*(.85+.2*tfF01(p*40.,tfSeed+1245.,2,fw*40.)),sn);}
  // 5 сосульки сверху в старых дырах
  if(ek==3&&age>.2){float x=q.x/.06+h2.x*9.,ix=floor(x);vec3 g=tfH(vec2(ix,sd),1246.);float Li=(.05+.25*g.x)*age;float wd=.012*(1.-tq/max(Li,.01));
   float ice=tfLn(abs(fract(x)-.5)*.06,max(wd,0.),fw)*step(tq,Li)*step(Rn*.25,q.y)*step(.35,g.y);ic=mix(ic,vec3(.7,.78,.86),ice*.9);}
  // 9 жизнь: пыль сыплется с верхнего края, иногда падает кусок
  if(uTfHo0.z>0.){float on=smoothstep(.6,.75,fract(t*.07+sd))*(1.-smoothstep(.9,1.,fract(t*.07+sd)));float du=tfF01(vec2(q.x*9.,q.y*2.+t*1.8),tfSeed+1247.,3,fw*9.)*smoothstep(Rn*.4,0.,abs(q.x-R*.15*(h2.x-.5)));
   ic+=vec3(.35,.33,.3)*du*on*.25*uTfHo0.z*step(-.2*R,q.y);}
  m.c=mix(m.c,ic,ins);m.r=mix(m.r,ir,ins);m.wet*=1.-ins;}
 // 9 падает кусок края (виден и на стене под дырой)
 if(uTfHo0.z>0.&&h5.y<.6*uTfHo0.z){float T=5.+7.*h2.x,ph=fract(t/T+sd);if(ph<.3){float tt=ph*T;vec2 o=vec2(R*.4*(h2.y-.5),R*.8-4.9*tt*tt);
   float ck=1.-tfSt(.035+.02*h2.z,length((q-o)*vec2(1.,1.3)+.01*tfN(q*60.,sd)),fw);m.c=mix(m.c,vec3(.32,.3,.28),ck*step(0.,s.y-q.y+o.y));}}
 // 4 провода с искрами: свисают с верхнего края, конец то и дело бьёт искрой
 if(uTfHo0.w>0.&&h2.z<.85*uTfHo0.w&&k!=4){float n=1.+floor(h4.y*3.);
  for(int i=0;i<3;i++){if(float(i)>=n)break;vec3 g=tfH(vec2(float(i)+7.,sd),1250.);float a=.6+1.9*g.x;vec2 s0=vec2(cos(a),sin(a))*Rn*.95;float L=Rn*(.5+.8*g.y),sw=sin(t*(1.1+g.z)+float(i)*2.)*Rn*.06;
   vec2 s1=s0+vec2(sw+(g.z-.5)*Rn*.5,-L*.55),s2=s0+vec2(sw*1.8+(g.z-.5)*Rn*.7,-L);
   float wd=min(tfCap(q,s0,s1,.005),tfCap(q,s1,s2,.0045));float wm=(1.-tfSt(0.,wd,fw))*step(d,.06);
   vec3 wc=g.z<.33?vec3(.02):g.z<.66?vec3(.22,.02,.02):vec3(.03,.06,.18);m.c=mix(m.c,wc,wm);m.h+=.003*wm;
   float fr=1.-tfSt(.012,length(q-s2),fw);m.c=mix(m.c,vec3(.6,.32,.12),fr);
   // искра: вспышки пачками, у каждого провода свой ритм; свет ложится на стену вокруг
   float bt=t*(4.+3.*g.x)+g.y*20.,on=step(.78,tfH(vec2(floor(bt),float(i)+sd),1251.).x)*step(fract(bt),.55);
   float dl=length(q-s2);vec3 spc=vec3(.65,.8,1.);m.e+=spc*on*(exp(-dl/.02)*3.+exp(-dl/(.15+Rn*.3))*.35);
   for(int j=0;j<3;j++){vec3 sg=tfH(vec2(floor(bt),float(j)+float(i)*5.),1252.);float ft=fract(bt)*.6;vec2 sp=s2+vec2((sg.x-.5)*.4*ft,-ft*ft*1.4+sg.y*.05*ft);
    m.e+=vec3(1.,.85,.5)*on*(1.-tfSt(.006,length(q-sp),fw))*4.;}}}
 // тонкий светлый скол по краю дыры
 float rim=tfLn(abs(d),.005+.004*h2.y,fw)*nr*(.4+.6*tfF01(p*12.,tfSeed+1227.,2,fw*12.));m.c+=rim*.035;
}

// ---------- 21 СТЕНА С ДЫРАМИ: штукатурка, бетон, доски или кирпич + слой дыр ----------
TFm tf_holewall(TFs s){vec2 p=s.p+tfO(21.);float fw=s.fw;int ty=int(tfP0.x);vec3 c;
 if(ty==1){c=mix(tfC0,tfC1,tfF01(p*.7,tfSeed+1260.,4,fw*.7))*(.8+.3*tfF01(p*20.,tfSeed+1261.,3,fw*20.));c*=1.-.25*tfLn(abs(fract(p.y/.6)-.5)*.6,.003,fw);}
 else if(ty==2){float b=floor(p.y/.16);c=mix(tfC0,tfC1,tfH(vec2(b,3.),tfSeed).x)*(.7+.4*tfF01(vec2(p.x*2.,p.y*50.),tfSeed+1262.,4,fw*30.));c*=1.-.6*tfLn(abs(fract(p.y/.16)-.03),.006,fw);}
 else if(ty==3){float row=floor(p.y/.075);vec2 b=vec2(p.x/.25+.5*mod(row,2.),p.y/.075);c=mix(tfC0,tfC1,tfH(floor(b),tfSeed+3.).x)*(.8+.3*tfF01(p*30.,tfSeed+1263.,3,fw*30.));
  vec2 f=abs(fract(b)-.5);c=mix(c,tfC2,max(tfLn(.5-f.x,.04,fw/.25),tfLn(.5-f.y,.1,fw/.075))*.9);}
 else{c=mix(tfC0,tfC1,tfF01(p*.5,tfSeed+1264.,5,fw*.5))*(.85+.25*tfF01(p*12.,tfSeed+1265.,3,fw*12.));c=tfPaintWall(c,p,fw);}
 TFm m=tfBase(c,.85);m.h=.002*tfF(p*8.,tfSeed+1266.,3,fw*8.);return m;}

// ---------- 22 ФАСАД: окна не повторяются — размер, форма, состояние, подоконник и снег у каждого свои ----------
float tfBoxW(vec2 q,vec2 b){vec2 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float tfWinD(vec2 q,vec2 hs,int sh){if(sh==1)return min(tfBoxW(q-vec2(0.,-hs.x*.3),vec2(hs.x,hs.y-hs.x*.3)),length(q-vec2(0.,hs.y-hs.x*1.3+hs.x*.3))-hs.x);
 if(sh==2)return min(tfBoxW(q-vec2(hs.x*.52,0.),vec2(hs.x*.4,hs.y)),tfBoxW(q+vec2(hs.x*.52,0.),vec2(hs.x*.4,hs.y)));if(sh==3)return tfBoxW(q,vec2(hs.x*.8));if(sh==4)return length(q)-hs.x*.8;return tfBoxW(q,hs);}
TFm tf_housefront(TFs s){vec2 p=s.p;float fw=s.fw,t=uTfTime;
 float fl=2.8+.6*tfP0.x,bw=2.3+1.3*tfP0.y,ruin=tfP0.z,st=floor(tfP0.w*5.);
 float fy=floor(p.y/fl),fx=floor((p.x+tfO(22.).x)/bw);vec2 lq=vec2(fract((p.x+tfO(22.).x)/bw)-.5,fract(p.y/fl))*vec2(bw,fl);
 vec3 fh=tfH(vec2(fy,3.),tfSeed+1301.),ch=tfH(vec2(fx,9.),tfSeed+1302.),wh=tfH(vec2(fx,fy),tfSeed+1303.),w2=tfH(vec2(fx,fy),tfSeed+1304.);
 // стена: у каждого этажа свой оттенок, пояса между этажами, кирпич или штукатурка
 vec3 c=mix(tfC0,tfC1,.35*fh.x+.65*tfF01(p*.4,tfSeed+1305.,5,fw*.4))*(.85+.25*tfF01(p*9.,tfSeed+1306.,3,fw*9.));
 if(tfP1.w>.5){float row=floor(p.y/.075);vec2 b=vec2(p.x/.25+.5*mod(row,2.),p.y/.075);vec2 f=abs(fract(b)-.5);c*=.85+.3*tfH(floor(b),tfSeed+1307.).x;c=mix(c,tfC2,max(tfLn(.5-f.x,.04,fw/.25),tfLn(.5-f.y,.1,fw/.075))*.7);}
 float band=1.-tfSt(.12,lq.y,fw);c=mix(c,c*.7,band);c=mix(c,vec3(.75,.8,.86),tfLn(lq.y-.12,.012,fw)*tfP1.x);
 c=tfPaintWall(c,p,fw);TFm m=tfBase(c,.88);m.h=-.01*band;
 if(ch.x<.09||fy<0.)return m;   // глухая колонка
 bool stair=ch.x<.2;
 // размер и форма: у дома свой стиль, у окна — свой разброс; верхний этаж и лестница другие
 vec2 hs=vec2(bw*(.15+.07*fract(tfSeed*.37))*(.92+.16*wh.x),fl*(.22+.06*fract(tfSeed*.71))*(.93+.14*wh.y));
 int sh=st<4.?int(st):int(w2.x*5.);if(fy>=3.&&fh.y<.4)sh=1+int(fh.z*2.)*3;if(stair){hs*=vec2(.55,.75);sh=0;}
 vec2 wc=vec2((wh.z-.5)*.08,fl*.55+(stair?fl*.35*(mod(fx+fy,2.)-.5):0.)+(wh.x-.5)*.06);
 if(fy==0.){if(ch.y<.35){hs=vec2(bw*.42,fl*.33);sh=0;}else if(ch.y<.6){hs=vec2(.5,1.05);wc.y=1.07;sh=0;}}
 vec2 q=(lq-wc)*tfRot((wh.y-.5)*.03);float d=tfWinD(q,hs,sh),fr=.045+.03*w2.y,ins=1.-tfSt(0.,d,fw);
 // подоконник: у кого есть, у кого отломан; снег разной высоты, сосульки
 float sl=step(.15,w2.y)*step(abs(q.x),hs.x+.07)*step(-hs.y-.06,q.y)*step(q.y,-hs.y)*(1.-ins);
 float sn=tfP1.x*(.015+.06*wh.z)*(.6+.6*tfF01(vec2(p.x*4.,fy),tfSeed+1308.,3,fw*4.));float snm=step(abs(q.x),hs.x+.07)*step(-hs.y,q.y)*step(q.y,-hs.y+sn)*(1.-ins)*step(.15,w2.y);
 m.c=mix(m.c,vec3(.5,.52,.54)*.6,sl);m.c=mix(m.c,vec3(.8,.84,.9),snm);
 if(w2.z<.4*tfP1.x){float x=q.x/.05+wh.x*9.,ix=floor(x);vec3 g=tfH(vec2(ix,fy),1309.);float y=-hs.y-.06-q.y,Li=.04+.22*g.x;float ice=tfLn(abs(fract(x)-.5)*.05,.008*(1.-y/Li),fw)*step(0.,y)*step(y,Li)*step(abs(q.x),hs.x)*step(.4,g.y);m.c=mix(m.c,vec3(.7,.78,.86),ice);}
 if(ins<=0.)return m;
 // состояние: у соседей всегда разное (8 видов); при малой разрухе битые и заколоченные становятся целыми
 int ws=int(tfNoRep(vec2(fx,fy),8.,3.,30.));if(ws>=3&&ws<=6&&w2.z>ruin)ws=int(mod(float(ws)+5.,3.));
 vec3 fc=mix(tfC2,vec3(.42,.4,.36),step(.75,wh.z));float fm=1.-tfSt(-fr,d,fw);
 vec2 g=q/hs;vec3 ic;float ir=.06;vec3 ie=vec3(0);float mu=floor(wh.z*4.);
 // стекло: отражение неба под своим углом, переплёт у каждого свой
 vec3 gl=mix(vec3(.02,.025,.035),vec3(.12,.14,.17),smoothstep(-1.,1.,g.y*.8+g.x*(wh.x-.5)*1.4))*(.7+.6*w2.x);
 float mull=mu==1.?max(tfLn(q.x,.012,fw),tfLn(q.y-hs.y*.3,.012,fw)):mu==2.?tfLn(q.x,.014,fw):mu==3.?max(tfLn(abs(q.x)-hs.x*.33,.01,fw),tfLn(abs(q.y)-hs.y*.33,.01,fw)):0.;
 if(ws==0){ic=gl;}
 else if(ws==1){float fold=.5+.5*sin(q.x*40./(1.+wh.y)+tfN(vec2(q.y*3.,fx),9.));vec3 cc=tfHsv(vec3(fract(wh.y*3.+tfSeed),.4,.35))*(.5+.6*fold);float gap=step(abs(q.x),.04+hs.x*.3*w2.x)*step(.5,wh.x);ic=mix(cc,gl,gap);}
 else if(ws==2){float k=fract(wh.x*7.);vec3 lc=k<.45?vec3(1.,.62,.3):k<.8?vec3(.95,.85,.6):vec3(.45,.6,1.);float tv=k>.8?.7+.3*sin(t*7.+wh.y*90.)*sin(t*2.3):1.;
  float on=step(.3,fract(t*(.004+wh.y*.02)+wh.z*7.));float fur=step(g.y,-.45+.4*tfH(vec2(floor(g.x*2.5),fx+fy),1310.).x);ic=lc*.12;ie=lc*on*tv*(.5+.4*smoothstep(-1.,1.,g.y))*(1.-.8*fur);}
 else if(ws==3){float hd=tfHoleD(q,min(hs.x,hs.y)*.85,int(w2.x*2.),wh.x*9.);float hole=1.-tfSt(0.,hd,fw);float cr=pow(abs(sin(atan(q.y,q.x)*6.+tfN(q*9.,wh.y)*2.)),60.)*(1.-hole);ic=mix(gl+cr*.25,vec3(.004),hole);}
 else if(ws==4){ic=vec3(.008);float n=2.+floor(w2.x*3.);for(int i=0;i<4;i++){if(float(i)>=n)break;vec3 b=tfH(vec2(float(i),fx+fy*7.),1311.);vec2 v=(q-vec2(0.,(float(i)/(n-1.)-.5)*hs.y*1.5))*tfRot((b.x-.5)*.5);
   float bm=1.-tfSt(0.,max(abs(v.y)-.05-.03*b.y,abs(v.x)-hs.x-.08),fw);ic=mix(ic,vec3(.3,.21,.13)*(.6+.5*tfF01(vec2(v.x*2.,v.y*70.),tfSeed+1312.,3,fw*30.))*(.7+.4*b.z),bm);}}
 else if(ws==5){vec2 b=vec2(q.x/.25+.5*mod(floor(q.y/.075),2.),q.y/.075);vec2 f=abs(fract(b)-.5);ic=mix(tfC1*.7*(.8+.4*tfH(floor(b),1313.).x),vec3(.45,.43,.4),max(tfLn(.5-f.x,.05,fw/.25),tfLn(.5-f.y,.12,fw/.075)));ir=.9;}
 else if(ws==6){ic=vec3(.005,.005,.007);float x=sin(t*.19+wh.x*9.)*.8;float bd=min(length(g-vec2(x,.2))-.17,length((g-vec2(x,-.45))*vec2(.85,1.))-.4);ic=mix(ic+vec3(.01,.012,.016),ic,1.-tfSt(0.,bd,fw/hs.x));mull=0.;}
 else{float sl2=step(.5,fract(q.y/.05));vec3 shc=fc*(.6+.3*sl2);float hang=step(.5,wh.y);vec2 v=(q-vec2(hs.x*.5,hs.y))*tfRot(hang*.35)+vec2(hs.x*.5,hs.y);
  float right=step(0.,v.x)*step(abs(v.x-hs.x*.5),hs.x*.5)*step(abs(v.y),hs.y);ic=mix(gl,shc,max(step(q.x,0.),right));}
 ic=mix(ic,fc*.8,mull*step(float(ws),2.5));
 m.c=mix(m.c,ic,ins);m.r=mix(m.r,ir,ins);m.e+=ie*ins;m.h=mix(m.h,-.03,ins);
 m.c=mix(m.c,fc*(.7+.4*tfF01(q*30.,tfSeed+1314.,3,fw*30.)),fm*ins);m.h+=.012*fm*ins;return m;}

// ---------- 23 ЕЛЬ (карточка с прозрачностью): ни одна не похожа на соседку ----------
// сломанная верхушка, наклон, сухие нижние ветки, редкая или густая, двойной ствол, снег шапками, сухая рыжая
float tfFill(float w,float x,float fw){return w>0.?clamp((w-abs(x))/max(fw,1e-6)+.5,0.,1.)*min(w/max(fw*.5,1e-6),1.):0.;}
TFm tf_fir(TFs s){float H=4.+8.*tfP0.x,fw=s.fw/H;vec2 q=s.p/H;float y=q.y,x=q.x;
 float lean=(tfP1.x-.5)*.3;x-=lean*y*y;float top=1.-step(.7,tfP0.w)*(.12+.15*fract(tfSeed*3.7));
 float nt=5.+floor(tfP0.y*6.),tier=fract(y*nt+tfS(3.)),dn=.4+.6*tfP0.z,ws=.3+.14*tfS(4.);
 float w=(top-y)*ws*(.45+.55*(1.-tier))*smoothstep(.06,.16,y)*step(y,top);
 float br=tfF01(vec2(x*22.+tfSeed,y*26.),tfSeed+1320.,4,fw*22.);float e=w*(.55+.85*br);
 float gap=step(tfV(vec2(floor(y*nt+tfS(3.)),2.),tfSeed+1321.),1.-dn)*.6;e*=1.-gap;
 float dead=step(y,.32*tfP1.z+.05)*step(.4,tfP1.z);
 float crown=tfFill(e,x,fw)*(1.-dead);
 // сухие нижние ветки: голые палки
 float sticks=0.;if(dead>0.){float r=floor(y*28.),fy=fract(y*28.)-.5;vec3 g=tfH(vec2(r,1.),tfSeed+1322.);float L=w*(.6+.6*g.x);float sx=abs(x)/max(L,.001);
  sticks=tfLn(fy-(sx*.25-.1)*(g.y-.3)*2.,.06,fw*28.)*step(sx,1.)*step(.35,g.z);}
 float trunk=tfFill(.012*(1.2-y),x,fw)*step(0.,y)*step(y,top+.02);
 // второй ствол рядом
 float tw=0.;if(tfP1.y>.8){float x2=x-.13,y2=y/.75;float w2=(1.-y2)*ws*.8*(.45+.55*(1.-fract(y2*nt)))*smoothstep(.06,.16,y2)*step(y2,1.);tw=tfFill(w2*(.55+.85*br),x2,fw)+tfFill(.009,x2,fw)*step(0.,y2)*step(y2,1.);}
 // обломанная верхушка висит вниз
 float snap=0.;if(top<1.){vec2 v=vec2(x,y-top)*tfRot(2.4);snap=tfFill(.02*(1.-v.y*3.),v.x,fw)*step(0.,v.y)*step(v.y,.2);}
 float a=clamp(max(max(crown,tw),max(max(trunk,sticks),snap)),0.,1.);
 bool brown=tfP1.w>.85;vec3 ndl=brown?vec3(.22,.12,.05):mix(tfC0,tfC1,tfS(5.));
 vec3 c=ndl*(.55+.9*tfF01(q*vec2(30.,38.),tfSeed+1323.,3,fw*30.))*(.6+.7*(1.-tier));
 float sn=smoothstep(.5,.72,tfF01(vec2(x*9.+tfSeed,y*24.),tfSeed+1324.,3,fw*9.)+.3*(1.-tier)-.1);
 c=mix(c,vec3(.78,.82,.88),sn*tfP1.z*.9);c=mix(c,vec3(.16,.1,.06),max(trunk*(1.-crown),max(sticks,snap*.5)));
 TFm m=tfBase(c,.95);m.a=a;return m;}

// ===== Лица в сырости, детские рисунки, краска домов: 10 параметров у каждого, у соседей не совпадают =====
// uTfFc: x лица в пятнах сырости, y детские рисунки, z краска домов (0 нет; 0..1 по зерну; 1+N краска номер N из 12), w старость рисунков
// ---------- краска домов: 12 красок, у соседних секций и домов никогда не одна ----------
vec3 tfPaintC(float i){i=mod(i,12.);return i<1.?vec3(.62,.5,.3):i<2.?vec3(.62,.42,.38):i<3.?vec3(.44,.56,.48):i<4.?vec3(.42,.5,.6):i<5.?vec3(.56,.31,.22):i<6.?vec3(.67,.63,.52):
 i<7.?vec3(.47,.47,.46):i<8.?vec3(.45,.46,.31):i<9.?vec3(.5,.44,.56):i<10.?vec3(.5,.24,.2):i<11.?vec3(.25,.37,.3):vec3(.72,.71,.68);}
vec3 tfPaintAt(vec2 p,float fw){float z=uTfFc.z,sw=8.+9.*tfS(42.),sx=p.x+tfO(43.).x,sec=floor(sx/sw);vec3 hs=tfH(vec2(sec,1.),tfSeed+1451.);
 float i=mod((z>=1.?z-1.:floor(tfS(41.)*12.))+sec*5.,12.);vec3 c=tfPaintC(i);          // 1 цвет: соседняя секция +5 по кругу из 12 — всегда другой
 c=mix(c,vec3(dot(c,vec3(.333))),hs.x*.55);c*=.8+.35*hs.y;                              // 2 выгорание и 3 светлее или темнее
 c*=1.-.18*smoothstep(.2,.9,tfF01(vec2(p.x*.4,p.y*.1),tfSeed+1454.,3,fw*.4))*(.5+hs.z);   // 4 пятнами выгорело на солнце
 float plh=.4+1.4*hs.z;vec3 pl=mix(tfPaintC(i+3.+floor(hs.x*5.))*.5,vec3(.2,.19,.18),.5);   // 5 цоколь своей краской и своей высоты
 c=mix(c,pl,1.-tfSt(plh,p.y,fw));c=mix(c,c*.6,tfLn(abs(p.y-plh),.03,fw));
 vec2 pc=floor((p+tfO(44.))/vec2(2.3,1.6));vec3 ph=tfH(pc,tfSeed+1452.);                // 6 заплатки перекраски другим оттенком
 if(ph.x<.1+.12*hs.z)c*=vec3(.88+.24*ph.y,.88+.24*ph.z,.9+.15*ph.y);
 vec3 fh=tfH(vec2(sec,floor(p.y/2.9)),tfSeed+1455.);if(fh.x<.12)c=mix(c,tfPaintC(i+6.),.75);  // 7 один этаж покрасил сосед по-своему
 float pe=tfF01(p*1.2+tfO(45.),tfSeed+1453.,4,fw*1.2);c=mix(c,tfPaintC(i+7.)*.8,tfSt(.66-.12*hs.x,pe,fw*3.));   // 8 облезло до старой краски
 c=mix(c,vec3(.43,.41,.38)*(.8+.3*tfF01(p*9.,tfSeed+1456.,3,fw*9.)),tfSt(.77-.1*hs.x,pe,fw*3.));                // и до штукатурки
 float sd=abs(fract(sx/sw)-.5)*sw;c=mix(c,vec3(.08,.08,.08),(1.-tfSt(.09,sw*.5-sd,fw))*.8);                        // 9 водосток на стыке секций
 float rs=smoothstep(.6,.9,tfV(vec2(p.x*6.,p.y*.25)+hs.xy*9.,tfSeed+1457.))*smoothstep(.4,.8,tfF01(p*vec2(1.,.3),tfSeed+1458.,3,fw));
 return mix(c,c*vec3(.55,.45,.38),rs*.6);}                                                                             // 10 потёки вниз
vec3 tfPaintWall(vec3 c,vec2 p,float fw){if(uTfFc.z<=0.)return c;float t=dot(c,vec3(.333))/max(dot(mix(tfC0,tfC1,.5),vec3(.333)),.05);return tfPaintAt(p,fw)*clamp(t,.3,1.8);}

// ---------- детские рисунки ----------
vec3 tfCrayon(float i){i=mod(i,8.);return i<1.?vec3(.82,.12,.08):i<2.?vec3(.12,.25,.72):i<3.?vec3(.14,.52,.2):i<4.?vec3(.93,.76,.1):i<5.?vec3(.03):i<6.?vec3(.45,.15,.55):i<7.?vec3(.93,.45,.08):vec3(.88,.42,.56);}
float tfHeart(vec2 q,float r){vec2 p=q/(r*1.7)+vec2(0.,.55);p.x=abs(p.x);vec2 a=p-vec2(.25,.75),b=p-vec2(0.,1.),e=p-.5*max(p.x+p.y,0.);float d=p.y+p.x>1.?length(a)-.3536:sqrt(min(dot(b,b),dot(e,e)))*sign(p.x-p.y);return d*r*1.7;}
vec4 tfKidV(vec2 p,float fw,float ecc){vec2 CS=vec2(1.15,1.25),c=floor(p/CS);vec3 h=tfH(c,tfSeed+1401.),g=tfH(c,tfSeed+1402.),q=tfH(c,tfSeed+1403.);
 if(h.x>.66)return vec4(0);                                                                  // 9 пустые места между рисунками
 float sz=1.05+.28*mod(2.*c.x+c.y+floor(tfS(31.)*5.),5.)*(.85+.3*g.z);                         // 2 размер: у соседей другой класс
 vec2 l=(p-(c+.5)*CS-(h.yz-.5)*vec2(.3,.2))/sz;l=tfRot((g.x-.5)*.55)*l;                    // 5 наклон
 l+=(.004+.012*g.y)*vec2(tfN(l*23.+c,tfSeed+1404.),tfN(l*23.+c+7.,tfSeed+1405.));             // 6 рука дрожит по-своему
 int k=int(tfNoRep(c,8.,3.,33.)),tool=int(q.x*5.);                                          // 1 сюжет: у соседей всегда другой; 4 чем нарисовано
 if(tool==3)l.y+=.05*max(0.,tfN(vec2(l.x*24.,c.x),tfSeed+1406.))*step(l.y,.1);              //   пальцем краской — потекло вниз
 float c1=tfNoRep(c,7.,3.,35.),c2=mod(c1+2.+floor(q.y*5.),8.);if(k==0&&q.y<.6)c1=3.;        // 3 цвета у соседей разные
 float d=1e5,d2=1e5,dk=1e5,fill=1e5,tall=1e5;
 if(k==0){float r=length(l);int n=6+int(g.z*7.);d=abs(r-.075);for(int i=0;i<13;i++){if(i>=n)break;float a=float(i)/float(n)*6.283+g.x;vec2 v=vec2(cos(a),sin(a));d=min(d,tfCap(l,v*.1,v*(.15+.05*fract(float(i)*.37+g.y)),0.));}
  if(q.z>.5){dk=min(length(l-vec2(-.025,.02)),length(l-vec2(.025,.02)))-.008;dk=min(dk,abs(length(l-vec2(0.,.01))-.04)+step(-.01,l.y)*.1);}}   // солнце, иногда с лицом
 else if(k==1){vec2 a=abs(l-vec2(0.,-.06));d=abs(max(a.x-.12,a.y-.09));d=min(d,tfCap(l,vec2(-.15,.03),vec2(0.,.15),0.));d=min(d,tfCap(l,vec2(.15,.03),vec2(0.,.15),0.));
  vec2 dr=abs(l-vec2(-.04,-.1));d=min(d,abs(max(dr.x-.025,dr.y-.05)));vec2 w=abs(l-vec2(.06,-.03));d2=abs(max(w.x-.03,w.y-.03));d2=min(d2,max(min(w.x,w.y),max(w.x,w.y)-.03));
  if(q.z>.6)dk=length(l-vec2(.06,-.025))-.012;d2=min(d2,abs(length(l-vec2(.09,.19+.03*sin(l.x*60.)))-.02));}                                   // дом, в окне кто-то
 else if(k==2){int n=2+int(g.z*3.);for(int i=0;i<4;i++){if(i>=n)break;float hk=.75+.35*fract(float(i)*.61+g.y);d=min(d,tfStick(l-vec2(-.15+float(i)*.09,-.08),hk));}
  tall=tfStick(l-vec2(.17,-.1),1.9+.4*g.x);if(q.z>.7)dk=min(tfCap(l,vec2(-.2,-.12),vec2(-.1,.05),0.),tfCap(l,vec2(-.2,.05),vec2(-.1,-.12),0.));}  // семья; рядом высокий чёрный; кто-то зачёркнут
 else if(k==3){d=tfCap(l,vec2(0.,-.18),vec2(0.,-.02),0.);if(g.z<.5)d2=abs(length((l-vec2(0.,.06))*vec2(1.,1.2))-.1+.012*sin(atan(l.y-.06,l.x)*9.));
  else{vec2 t=l-vec2(0.,-.04);float y=fract(t.y*9.);d2=abs(abs(t.x)-(.18-t.y)*.5*(.55+.45*y))+step(.2,t.y)+step(t.y,-.02);}}                     // дерево или ёлка
 else if(k==4){vec2 b=abs(l-vec2(0.,-.06));d=abs(max(b.x-.16,b.y-.04));vec2 cb=abs(l-vec2(-.03,.0));d=min(d,abs(max(cb.x-.08,cb.y-.035)));
  dk=min(abs(length(l-vec2(-.1,-.11))-.03),abs(length(l-vec2(.1,-.11))-.03));fill=tfHeart(l-vec2(.0,.14),.06);c2=0.;}                             // машина, над ней сердце
 else if(k==5){float r=length(l*vec2(1.,1.2));d=abs(r-.14-.025*sin(atan(l.y,l.x)*7.+g.x*6.));float ty=-.04;
  d2=abs(l.y-ty-.025*abs(fract(l.x*25.)-.5)*4.)+step(.1,abs(l.x));int ne=1+int(g.z*4.);for(int i=0;i<5;i++){if(i>=ne)break;vec2 e=vec2(-.06+float(i)*.12/max(float(ne-1),1.),.05+.02*fract(float(i)*.7));dk=min(dk,length(l-e)-.014);}
  for(int i=0;i<4;i++){float x=-.1+float(i)*.067;d=min(d,tfCap(l,vec2(x,-.12),vec2(x+.03*sign(x),-.22),0.));}c1=q.y<.5?4.:5.;}                 // чудовище: зубы, много глаз, лапы
 else if(k==6){int n=1+int(g.z*3.);for(int i=0;i<3;i++){if(i>=n)break;vec2 o=vec2(-.1+.1*float(i),.03*sin(float(i)*2.+g.x));fill=min(fill,tfHand((l-o)*tfRot(.3*float(i)-.2)/1.7)*1.7);}}  // ладошки краской
 else{float r=length(l-vec2(0.,-.14));for(int i=0;i<4;i++){float w=abs(r-.2+float(i)*.035)-.012;if(w<.0&&l.y>-.14){return vec4(tfCrayon(float(i)*2.+c1),(1.-h.y*uTfFc.w*.7)*.85);}}} // радуга
 // 8 кто-то зачиркал рисунок чёрным
 if(q.z>.86){float a=atan(l.y,l.x),r=length(l);dk=min(dk,max(abs(fract(r*30.-a/6.283*3.)-.5)/30.*5.,r-.13));}
 // 9 подпись волной внизу
 if(g.z>.55)d=min(d,abs(l.y+.24-.012*sin(l.x*70.))+step(.09,abs(l.x+.05)));
 float w=tool==1?.01:tool==2?.0055:tool==3?.016:tool==4?.0028:.0065,fwl=fw/sz;
 float tex=tool==0?.6+.4*step(.33,tfV(p*vec2(300.,60.),tfSeed+72.)):tool==1?.35+.35*tfV(p*220.,tfSeed+1407.):tool==4?.5:.95;
 vec3 col1=tfCrayon(c1),col2=tfCrayon(c2);if(tool==4){col1=mix(col1,vec3(.25),.5);col2=mix(col2,vec3(.25),.5);}if(tool==1){col1=mix(col1,vec3(.85),.35);col2=mix(col2,vec3(.85),.35);}
 float a1=tfLn(d,w,fwl),a2=tfLn(d2,w,fwl),af=1.-tfSt(0.,fill,fwl),ak=tfLn(dk,w*1.2,fwl),at=tfLn(tall,w*1.3,fwl)*mix(.15,1.,smoothstep(.3,.75,ecc)); // 10 высокий чёрный — краем глаза
 vec3 col=mix(col1,col2,max(a2,af));float a=max(max(a1,a2),af);col=mix(col,vec3(.02),max(ak,at));a=max(a,max(ak,at));
 float age=h.y*uTfFc.w;a*=tex*(1.-.6*age)*step(.25+.5*age,tfF01(p*3.+c,tfSeed+1408.,3,fw*3.)+.4);   // 7 старость: выцвело и стёрлось кусками
 return vec4(col,a);}

// ---------- лица в пятнах сырости ----------
float tfFaceHead(vec2 l,int sh){vec2 a=l;if(sh==1)a*=vec2(1.3,.78);else if(sh==2)a*=vec2(.82,1.15);
 float d=length(a*vec2(1.,.82))-.5;if(sh==3)d=min(length((l-vec2(0.,.1))*vec2(1.,.95))-.42,tfBoxW(l-vec2(0.,-.3),vec2(.19,.15))-.05);
 if(sh==4)d=length(l)-.46;if(sh==5)d=max(d,l.x-.08+.2*l.y);return d;}
void tfFaceW(inout TFm m,TFs s,vec2 p,float fw,float amt){float t=uTfTime,CS=2.6;vec2 c=floor(p/CS);vec3 h=tfH(c,tfSeed+1421.),g=tfH(c,tfSeed+1422.),q=tfH(c,tfSeed+1423.);
 float st=tfF01(p*.55+tfO(48.),tfSeed+1424.,5,fw*.55);
 int G=h.x<.4?0:h.x<.72?1:h.x<.87?2:3;                                                           // 8 группа: пустое пятно, одно лицо, двое, толпа мелких
 if(h.y>.25+.7*amt)G=0;float own=G>0?1.:0.;
 float R=CS*(.17+.06*mod(2.*c.x+c.y+floor(tfS(51.)*5.),5.))*(.85+.3*g.z);                         // 2 размер: у соседей другой
 vec2 ctr=(c+.5)*CS+(h.yz-.5)*CS*.22;vec2 dv=p-ctr;float rr=length(dv)+R*.5*tfN(dv/R*1.1+c*3.,tfSeed+1428.)+R*.12*tfN(dv/R*3.,tfSeed+1429.);
 float sv=st*.75+.65*own*(1.-smoothstep(R*.4,min(R*1.6,CS*.44),rr)),stain=smoothstep(.4,.9,sv);
 int tint=int(tfNoRep(c,5.,2.,52.));vec3 tc=tint==0?vec3(.55,.47,.36):tint==1?vec3(.33,.38,.3):tint==2?vec3(.6,.4,.26):tint==3?vec3(.4,.38,.42):vec3(.5,.5,.46);  // 6 цвет пятна
 float br=1.+.06*sin(t*.21+g.x*9.);stain*=amt;float tide=tfLn(abs(sv-.52),.025,fw*2.)*amt;m.c=mix(m.c,m.c*tc,stain*.65*br);m.c=mix(m.c,m.c*tc*.6,tide*.55);m.wet=max(m.wet,stain*.35);
 if(tint==4)m.c=mix(m.c,vec3(.8,.79,.74),tfLn(abs(st-.47),.012,fw*2.)*amt*.6);                    //   соляной белый ободок
 if(G==0)return;
 int sh=int(tfNoRep(c,6.,3.,53.)),ey=int(tfNoRep(c,5.,2.,54.)),mo=int(tfNoRep(c,5.,2.,55.));         // 1 форма головы, 4 глаза, 3 рот: у соседей разные
 int vk=int(q.x*3.);float vis=vk==0?smoothstep(.3,.7,s.ecc):vk==1?.35+.65*s.ecc:.25+.75*(1.-smoothstep(.003,.015,fw)); // 9 когда видно
 vis=clamp(vis,0.,1.);float dark=0.;
 for(int j=0;j<5;j++){int nf=G==1?1:G==2?2:3+int(g.y*2.99);if(j>=nf)break;
  vec3 fj=tfH(c+float(j)*7.,tfSeed+1425.);float Rj=G==3?R*(.3+.25*fj.x):G==2&&j==1?R*.72:R;
  vec2 o=G==3?(fj.yz-.5)*R*1.6:G==2&&j==1?vec2(R*.95,-R*.15):vec2(0.);
  vec2 l=(p-ctr-o)/Rj;l=tfRot((g.x-.5)*.8+(G==2&&j==1?.45:0.))*l;l.x*=.85+.3*g.y;                 // 5 наклон и сплющено
  l+=.05*vec2(tfN(l*3.+c,tfSeed+1426.),tfN(l*3.+c+5.,tfSeed+1427.));
  int shj=G==3?4:sh;float hd=tfFaceHead(l,shj);if(hd>.15)continue;float head=1.-smoothstep(-.12,.08,hd);
  float blink=step(.025,fract(t*.06+fj.x));float open=.55+.45*sin(t*.11+fj.y*6.);                  // 10 живое: моргает, рот медленно открывается
  float e=1e5;int ej=G==3?0:ey;vec2 E=vec2(.18,.1);
  if(ej==0)e=min(length(l-E*vec2(1,1)),length(l-E*vec2(-1,1)))-.08*blink;
  else if(ej==1)e=length(l-vec2(.0,.1))-.11*blink;
  else if(ej==2)e=min(min(length(l-E),length(l-E*vec2(-1,1))),length(l-vec2(0.,.28)))-.065*blink;
  else if(ej==3)e=min(tfCap(l,vec2(.1,.1),vec2(.26,.13),0.),tfCap(l,vec2(-.1,.1),vec2(-.26,.13),0.))-.018;
  else e=min(length((l-E)*vec2(1.,.8)),length((l-E*vec2(-1,1))*vec2(1.,.8)))-.13;
  float mm=1e5;int mj=G==3?0:mo;
  if(mj==0)mm=length((l-vec2(0.,-.24))*vec2(1.,.55/open))-.07;
  else if(mj==1)mm=abs(length(l-vec2(0.,-.05))-.25)+step(-.18,l.y)*.2+step(.16,abs(l.x))*.2-.012;
  else if(mj==2)mm=abs(length(l-vec2(0.,-.48))-.22)+step(l.y,-.3)*.2+step(.15,abs(l.x))*.2-.012;
  else if(mj==3)mm=tfBoxW(l-vec2(0.,-.3-.15*open),vec2(.05,.12+.15*open));
  else mm=max(abs(l.y+.25)-.01,abs(l.x)-.14);
  float tear=0.;if(ej==4||q.z>.6){float tx=min(abs(l.x-.18),abs(l.x+.18));tear=tfLn(tx-.01*sin(l.y*30.),.015,fw/Rj)*step(l.y,.05)*(1.-smoothstep(-.1,-.7-.3*fj.z,l.y));}  // 7 потёки из глаз
  float sf=.05+.05*fj.x,gr=.7+.6*tfF01(l*5.+c,tfSeed+1430.,3,fw/Rj*5.);float f=max(1.-smoothstep(-sf,sf,e),.85*(1.-smoothstep(-sf,sf,mm)));f=max(f,tear*.5);f*=head*gr;dark=max(dark,f*(.6+.35*fj.z)+head*.12*gr);}
 dark*=amt*vis*smoothstep(.3,.7,stain/max(amt,.01)+.3);m.c=mix(m.c,m.c*.18,clamp(dark,0.,1.)*.85);m.wet=max(m.wet,dark*.3);}

// ---------- на любой стене: лица, рисунки на высоте ребёнка ----------
void tfWallLife(inout TFm m,TFs s){if(s.wall<.5||(uTfFc.x<=0.&&uTfFc.y<=0.))return;
 if(uTfFc.y>0.){vec4 k=tfKidV(s.p+tfO(46.),s.fw,s.ecc);k.a*=clamp(uTfFc.y*1.5,0.,1.)*tfSt(.12,s.p.y,s.fw)*(1.-tfSt(1.75,s.p.y,s.fw));m.c=mix(m.c,k.rgb,k.a);m.r=mix(m.r,.95,k.a);}
 if(uTfFc.x>0.)tfFaceW(m,s,s.p+tfO(47.),s.fw,uTfFc.x);}
vec4 tfKidX(vec2 p,float fw,float ecc){return uTfVar>0.?tfKidV(p,fw,ecc):tfKid(p,fw);}
void tfFaceX(inout TFm m,TFs s,vec2 p,float fw){if(uTfVar>0.)tfFaceW(m,s,p,fw,1.);else tfFace0(m,s,p,fw);}
