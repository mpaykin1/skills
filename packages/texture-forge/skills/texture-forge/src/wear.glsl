// ===== Слои износа поверх любого материала. Сила каждого 0..1 (uTfW0, uTfW1). =====
// У каждой детали своя причина: грязь у пола, копоть сверху, потёки вниз, плесень из сырых углов.
float tfBloodSplat(vec2 p,float fw,float pr,out float wetMask){wetMask=0.;vec2 c=floor(p/1.7);vec3 h=tfH(c,tfSeed+41.);if(h.x>pr)return 0.;
 vec2 l=p-c*1.7-.85-(h.yz-.5)*.6;vec2 dir=normalize(tfH(c,tfSeed+42.).xy-.5+1e-3);
 float r=length(l*vec2(1.,1.15))+.12*tfF(p*4.,tfSeed+43.,4,fw*4.);float m=1.-tfSt(.22+.1*h.y,r,fw);
 for(int i=0;i<7;i++){vec3 d=tfH(c+float(i)*.37,tfSeed+44.);vec2 o=dir*(.25+d.x*.55)+(d.yz-.5)*.25;float rr=.012+.035*d.z*d.z;
  m=max(m,1.-tfSt(rr,length((l-o)*vec2(1.,1.)+.0),fw));}
 wetMask=m;return m;}
float tfDrips(vec2 p,float fw,float amt,float t){float x=p.x*9.;float id=floor(x);vec3 h=tfH(vec2(id),tfSeed+51.);if(h.x>amt*.5)return 0.;
 float top=floor(p.y/2.4)*2.4+2.4*(.7+.3*h.y);float len=(.25+1.2*h.z)*min(1.,t);float y0=top-len;
 float dx=abs(fract(x)-.5+(.08*sin(p.y*7.+h.y*9.)))/9.;float w=.004+.006*smoothstep(y0+.05,top,p.y);
 float body=tfLn(dx,w,fw)*step(y0,p.y)*step(p.y,top);float head=1.-tfSt(.008+.002*h.z,length(vec2(dx,(p.y-y0)*.8)),fw);
 return max(body,head);}
float tfClaw(vec2 p,float fw,float pr,out float rim){vec2 c=floor(p/vec2(1.6,1.3));vec3 h=tfH(c,tfSeed+61.);rim=0.;if(h.x>pr)return 0.;
 vec2 l=(p-c*vec2(1.6,1.3)-vec2(.8,.65))*tfRot(-.8+h.y*1.6);float m=0.;
 for(int i=0;i<4;i++){float o=(float(i)-1.5)*.055+.012*tfH(c,tfSeed+62.+float(i)).x;float t=clamp(l.y*1.6+.5,0.,1.);
  float w=.0075*sin(t*3.1416)+.0006;float d=abs(l.x-o-.08*l.y*l.y);float on=step(abs(l.y),.27+.05*h.z);
  m=max(m,tfLn(d,w,fw)*on);rim=max(rim,tfLn(d,w*2.4,fw)*on);}rim-=m;return m;}

// ===== Разнообразие износа (uTfVar>0; 0 = как в 1.4). Одна и та же трещина, когти и кровь везде — главный признак «сделано одинаково» =====
uniform float uTfVar;
// трещины: поверх сети — свои в каждом участке: молния с ветками, звезда от удара, ступеньки по швам, сетка волосяных
float tfCrackV(vec2 p,float fw,float amt){vec2 c=floor(p/2.6);vec3 h=tfH(c,tfSeed+71.);float k=mod(c.x+2.*c.y+floor(tfS(70.)*5.),5.);if(h.x>.35+.5*amt)return 0.;
 vec2 o=(c+.5)*2.6+(h.yz-.5)*1.1,q=p-o;float r=0.;
 if(k<1.){vec2 a=vec2(0.,.9),b;float d=1e5;for(int i=0;i<6;i++){vec3 g=tfH(c+float(i)*.13,tfSeed+72.);b=a+vec2((g.x-.5)*.55,-.3-.12*g.y);d=min(d,tfCap(q,a,b,0.));
   if(i==2||i==4){vec2 e=b+vec2((g.z-.5)*.9,-.15-.2*g.y);d=min(d,tfCap(q,b,e,0.)*1.4);}a=b;}r=tfLn(d,.0018,fw);}
 else if(k<2.){float a=atan(q.y,q.x),l=length(q),n=6.+floor(h.y*5.),id=floor(a/6.2832*n);vec3 g=tfH(vec2(id,c.x+c.y*7.),tfSeed+73.);float ac=(id+.5+.5*(g.x-.5))/n*6.2832;
   float ry=abs(l*sin(a-ac+.1*tfN(vec2(l*4.,id),tfSeed)));r=tfLn(ry,.0016*(1.-l/(.5+.6*g.y))+.0004,fw)*step(l,.5+.6*g.y);
   float ring=abs(l-.12-.14*h.z+.02*tfN(vec2(a*3.,1.),tfSeed));r=max(r,tfLn(ring,.0014,fw)*step(.4,g.z)*step(l,.45));r=max(r,(1.-tfSt(.035,l,fw))*.8);}
 else if(k<3.){vec2 bs=vec2(.25,.075);float row=floor(q.y/bs.y),dir=h.y<.5?-1.:1.;float xs=dir*(-row)*bs.x*.5+(tfH(vec2(row,c.x),tfSeed+74.).x-.5)*.06,xs1=dir*(-row-1.)*bs.x*.5;
   float on=step(-1.1,q.y)*step(q.y,.9);r=max(tfLn(abs(q.x-xs),.0018,fw)*on,tfLn(abs(fract(q.y/bs.y))*bs.y,.0016,fw)*step(min(xs,xs1+0.),q.x)*step(q.x,max(xs,xs1))*on);}
 else if(k<4.){vec4 v=tfVor(q*9.,tfSeed+75.,1.);r=tfLn(v.y/9.,.0006,fw)*.55*smoothstep(.9,.2,length(q));}
 else{float l=length(q*vec2(1.,.6)),d=abs(q.y-.25*tfN(vec2(q.x*1.5,h.z),tfSeed))*step(abs(q.x),1.1);r=tfLn(d,.0022*(1.-abs(q.x)/1.1)+.0004,fw);}
 vec2 e=abs(fract(p/2.6)-.5);return r*smoothstep(.5,.42,max(e.x,e.y));}
// когти: 2–5 борозд, разный шаг, длина и изгиб; иногда протащены далеко или два удара крест-накрест
float tfClawV(vec2 p,float fw,float pr,out float rim){vec2 c=floor(p/vec2(1.6,1.3));vec3 h=tfH(c,tfSeed+61.),g=tfH(c,tfSeed+63.);rim=0.;if(h.x>pr)return 0.;
 float m=0.;float n=2.+floor(g.x*4.),sp=.035+.04*g.y,ln=.18+.3*g.z,cu=(h.z-.5)*.5,drag=step(.85,g.x+.1*g.y);if(drag>0.)ln=.55;
 for(int s2=0;s2<2;s2++){if(s2==1&&g.z<.7)break;vec2 l=(p-c*vec2(1.6,1.3)-vec2(.8,.65))*tfRot(-.8+h.y*1.6+float(s2)*1.1);
  for(int i=0;i<5;i++){if(float(i)>=n)break;float o=(float(i)-(n-1.)*.5)*sp+.012*tfH(c,tfSeed+62.+float(i)).x;float t=clamp(l.y/ln*.5+.5,0.,1.);
   float w=(.0075*sin(t*3.1416)+.0006)*(drag>0.?mix(1.,.3,t):1.);float d=abs(l.x-o-cu*l.y*l.y/ln);float on=step(abs(l.y),ln*(.85+.15*tfH(c+float(i),tfSeed+64.).x));
   m=max(m,tfLn(d,w,fw)*on);rim=max(rim,tfLn(d,w*2.4,fw)*on);}}rim-=m;return m;}
// кровь: брызги, мазок ладонью, дуга капель, ладонь с потёками пальцев — у соседних пятен вид разный
float tfBloodV(vec2 p,float fw,float pr,float wall){vec2 c=floor(p/1.7);vec3 h=tfH(c,tfSeed+41.);if(h.x>pr)return 0.;float k=mod(c.x+2.*c.y+floor(tfS(76.)*4.),4.);
 vec2 l=p-c*1.7-.85-(h.yz-.5)*.6;float m=0.;
 if(k<1.){float wm;m=tfBloodSplat(p,fw,pr,wm);}
 else if(k<2.){vec2 v=l*tfRot(h.y*3.);float body=step(abs(v.x),.45)*(1.-tfSt(.07+.03*sin(v.x*6.),abs(v.y+.02*tfN(vec2(v.x*5.,1.),tfSeed)),fw));
  m=body*(.35+.65*tfV(vec2(v.x*2.,v.y*120.),tfSeed+77.))*smoothstep(.45,-.2,v.x);}
 else if(k<3.){float a=h.y*3.;for(int i=0;i<9;i++){float f=float(i)/8.;vec2 o=vec2(cos(a+f*1.6),sin(a+f*1.6))*(.25+.2*f)-vec2(cos(a),sin(a))*.25;m=max(m,1.-tfSt(.035*(1.-f*.8)+.004,length(l-o),fw));}}
 else{float hd=tfHand(l*tfRot((h.y-.5)*.6)/(.9+.2*h.z));m=1.-tfSt(0.,hd,fw);if(wall>.5){for(int i=0;i<4;i++){float x=(float(i)-1.5)*.023;float dl=.15+.25*tfH(c+float(i),tfSeed+78.).x;
   m=max(m,tfLn(abs(l.x-x),.006,fw)*step(l.y,.06)*step(-dl,l.y)*smoothstep(-dl,0.,l.y));}}}
 return m;}
void tfWear(inout TFm m,TFs s){vec2 p=s.p+tfO(30.);float fw=s.fw;bool near=fw<TF_FAR_WEAR;
 // сколы: краска отлетела, под ней старый слой
 if(uTfW0.x>.01&&near){float n=tfF01(p*3.2,tfSeed+31.,5,fw*3.2);float ch=tfSt(.8-.2*uTfW0.x,n,fw*3.2*.5);
  float rim=tfSt(.775-.2*uTfW0.x,n,fw)-ch;m.c=mix(m.c,mix(vec3(.38,.36,.33),m.c*.35,.4)*(.85+.3*tfF01(p*30.,tfSeed,3,fw*30.)),ch);m.c+=rim*.05;m.h-=.0015*ch;m.r=mix(m.r,.95,ch);}
 // трещины: тонкие ломаные линии, сеть растёт с силой износа
 if(uTfW0.y>.01&&near){vec2 q=p*1.4+.2*vec2(tfF(p*3.,tfSeed+32.,3,fw*3.),tfF(p*3.+4.,tfSeed+32.,3,fw*3.));
  float zone=smoothstep(.62-.3*uTfW0.y,.72-.3*uTfW0.y,tfF01(p*.5,tfSeed+34.,3,fw*.5));float cr=0.;if(zone>0.){vec4 v=tfVor(q,tfSeed+33.,.95);cr=tfLn(v.y/1.4,.0012+.0018*zone,fw)*zone;}if(uTfVar>0.)cr=max(cr*(.35+.65*tfF01(p*.21,tfSeed+79.,2,fw)),tfCrackV(p,fw,uTfW0.y));
  m.c*=1.-.88*cr;m.h-=.002*cr;}
 // грязь у пола, копоть сверху, потёки вниз
 if(uTfW0.z>.01){float low=1.-smoothstep(.0,.5+.4*uTfW0.z,s.y);float st=s.wall*smoothstep(.45,.95,tfV(vec2(p.x*6.,p.y*.35),tfSeed+35.))*uTfW0.z;
  float sm=tfF01(p*.9,tfSeed+36.,4,fw*.9);float g=clamp(low*.8*uTfW0.z+st*.6+smoothstep(.55,.9,sm)*.5*uTfW0.z,0.,1.);
  m.c=mix(m.c,m.c*.35+vec3(.02,.018,.015),g);m.r=mix(m.r,.95,g*.5);}
 // осыпание: штукатурка отвалилась кусками у пола и пятнами, внизу крошка
 if(uTfW0.w>.01&&near){float low=1.-smoothstep(.0,1.2,s.y);float n=tfF01(p*1.7,tfSeed+37.,5,fw*1.7)+.22*low*s.wall;float cr=tfSt(.84-.22*uTfW0.w,n,fw*1.7*.6);
  float lip=tfSt(.815-.22*uTfW0.w,n,fw)-cr;m.c=mix(m.c,vec3(.17,.13,.11)*(.7+.6*tfF01(p*40.,tfSeed+38.,3,fw*40.)),cr);m.h-=.006*cr;m.c*=1.-.35*lip;
  float crumb=(1.-s.wall)*step(.82,tfF01(p*35.,tfSeed+39.,3,fw*35.))*uTfW0.w*(1.-tfSt(.25,tfF01(p*.8,tfSeed+40.,2,fw),fw));m.c=mix(m.c,vec3(.32,.29,.26),crumb*.8);m.h+=.002*crumb;}
 // кровь: брызги, потёки по стенам, кровавые ладони, след волочения по полу
 if(uTfW1.x>.01){float wm;float b=uTfVar>0.?tfBloodV(p*.9,fw*.9,.1+.25*uTfW1.x,s.wall):tfBloodSplat(p*.9,fw*.9,.1+.25*uTfW1.x,wm);
  b=max(b,s.wall*tfDrips(p,fw,uTfW1.x,1.)*step(.15,s.y));
  vec2 hc=floor(p/1.9);vec3 hh=tfH(hc,tfSeed+45.);if(hh.x<.08*uTfW1.x){vec2 l=(p-hc*1.9-.95)*tfRot(hh.y*1.2-.6);float hd=tfHand(l/(.9+.2*hh.z));
   float hm=(1.-tfSt(0.,hd,fw))*(.55+.45*tfF01(p*60.,tfSeed+46.,3,fw*60.));b=max(b,hm*.9);}
  if(s.wall<.5){float y=p.y+.35*tfF(vec2(p.x*.35,0.),tfSeed+47.,3,fw);float band=fract(y/4.)*4.-2.;float drag=(1.-tfSt(.12,abs(band),fw))*step(.6,tfV(vec2(p.x*.3,floor(y/4.)),tfSeed+48.));
   drag*=.4+.6*tfV(vec2(p.x*3.,y*40.),tfSeed+49.);b=max(b,drag*uTfW1.x);}
  vec3 bc=mix(vec3(.30,.012,.01),vec3(.09,.005,.004),tfF01(p*8.,tfSeed+50.,3,fw*8.));m.c=mix(m.c,bc,b*.93);m.wet=max(m.wet,b*.85);m.r=mix(m.r,.15,b*.8);m.h+=.0004*b;}
 // когти: 4 борозды с тёмным дном и светлым краем
 if(uTfW1.y>.01&&near){float rim;float cl=uTfVar>0.?tfClawV(p,fw,.15+.3*uTfW1.y,rim):tfClaw(p,fw,.15+.3*uTfW1.y,rim);m.c=mix(m.c,vec3(.012,.008,.006),cl*.96);m.c+=rim*.1;m.h-=.004*cl;m.r=mix(m.r,.95,cl);}
 // чёрная плесень: от пола и из сырых пятен, медленно «дышит»
 if(uTfW1.z>.01){float low=1.-smoothstep(.0,1.5,s.y);vec2 q=p*1.3+.04*vec2(sin(uTfTime*.11+p.y*2.),cos(uTfTime*.09+p.x*1.7));
  float n=tfF01(q*1.25,tfSeed+52.,6,fw*1.6)+.22*low*s.wall-.06*(1.-s.wall)+.03*sin(uTfTime*.35+p.x*2.);float mo=tfSt(.88-.25*uTfW1.z,n,fw*1.6*.5);
  float sz=smoothstep(.7-.25*uTfW1.z,.86-.25*uTfW1.z,n),spots=sz>0.?(1.-tfSt(.15,tfVor(p*22.,tfSeed+53.,1.).x,fw*22.))*sz:0.;
  mo=max(mo,spots);m.c=mix(m.c,vec3(.014,.015,.013)*(.7+.6*tfV(p*30.,tfSeed)),mo*.95);m.h+=.0008*mo;m.r=mix(m.r,1.,mo);}
 // ржавые потёки вниз от точек
 if(uTfW1.w>.01){float st=s.wall*smoothstep(.55,.85,tfV(vec2(p.x*10.,p.y*.3),tfSeed+54.))*smoothstep(.4,.7,tfF01(p*vec2(1.,.4),tfSeed+55.,3,fw));
  float sp=1.-smoothstep(.55,.75,tfF01(p*3.,tfSeed+56.,4,fw*3.));float r=clamp(st*uTfW1.w*1.6+(1.-sp)*.5*uTfW1.w,0.,1.);
  m.c=mix(m.c,vec3(.24,.085,.03)*(.6+.8*tfF01(p*15.,tfSeed+57.,3,fw*15.)),r*.8);m.r=mix(m.r,.9,r);}
}
