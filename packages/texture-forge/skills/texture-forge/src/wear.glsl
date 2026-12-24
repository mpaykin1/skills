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

void tfWear(inout TFm m,TFs s){vec2 p=s.p+tfO(30.);float fw=s.fw;bool near=fw<TF_FAR_WEAR;
 // сколы: краска отлетела, под ней старый слой
 if(uTfW0.x>.01&&near){float n=tfF01(p*3.2,tfSeed+31.,5,fw*3.2);float ch=tfSt(.8-.2*uTfW0.x,n,fw*3.2*.5);
  float rim=tfSt(.775-.2*uTfW0.x,n,fw)-ch;m.c=mix(m.c,mix(vec3(.38,.36,.33),m.c*.35,.4)*(.85+.3*tfF01(p*30.,tfSeed,3,fw*30.)),ch);m.c+=rim*.05;m.h-=.0015*ch;m.r=mix(m.r,.95,ch);}
 // трещины: тонкие ломаные линии, сеть растёт с силой износа
 if(uTfW0.y>.01&&near){vec2 q=p*1.4+.2*vec2(tfF(p*3.,tfSeed+32.,3,fw*3.),tfF(p*3.+4.,tfSeed+32.,3,fw*3.));
  float zone=smoothstep(.62-.3*uTfW0.y,.72-.3*uTfW0.y,tfF01(p*.5,tfSeed+34.,3,fw*.5));float cr=0.;if(zone>0.){vec4 v=tfVor(q,tfSeed+33.,.95);cr=tfLn(v.y/1.4,.0012+.0018*zone,fw)*zone;}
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
 if(uTfW1.x>.01){float wm;float b=tfBloodSplat(p*.9,fw*.9,.1+.25*uTfW1.x,wm);
  b=max(b,s.wall*tfDrips(p,fw,uTfW1.x,1.)*step(.15,s.y));
  vec2 hc=floor(p/1.9);vec3 hh=tfH(hc,tfSeed+45.);if(hh.x<.08*uTfW1.x){vec2 l=(p-hc*1.9-.95)*tfRot(hh.y*1.2-.6);float hd=tfHand(l/(.9+.2*hh.z));
   float hm=(1.-tfSt(0.,hd,fw))*(.55+.45*tfF01(p*60.,tfSeed+46.,3,fw*60.));b=max(b,hm*.9);}
  if(s.wall<.5){float y=p.y+.35*tfF(vec2(p.x*.35,0.),tfSeed+47.,3,fw);float band=fract(y/4.)*4.-2.;float drag=(1.-tfSt(.12,abs(band),fw))*step(.6,tfV(vec2(p.x*.3,floor(y/4.)),tfSeed+48.));
   drag*=.4+.6*tfV(vec2(p.x*3.,y*40.),tfSeed+49.);b=max(b,drag*uTfW1.x);}
  vec3 bc=mix(vec3(.30,.012,.01),vec3(.09,.005,.004),tfF01(p*8.,tfSeed+50.,3,fw*8.));m.c=mix(m.c,bc,b*.93);m.wet=max(m.wet,b*.85);m.r=mix(m.r,.15,b*.8);m.h+=.0004*b;}
 // когти: 4 борозды с тёмным дном и светлым краем
 if(uTfW1.y>.01&&near){float rim;float cl=tfClaw(p,fw,.15+.3*uTfW1.y,rim);m.c=mix(m.c,vec3(.012,.008,.006),cl*.96);m.c+=rim*.1;m.h-=.004*cl;m.r=mix(m.r,.95,cl);}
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
