// ===== Рецепты материалов. Каждый ~1 КБ. Форма из tfP0/tfP1, цвета из tfC0..tfC2 (всё из зерна). =====
// p в метрах. fw — размер пикселя в метрах. h — высота рельефа в метрах.
TFm tfBase(vec3 c,float r){TFm m;m.c=c;m.r=r;m.m=0.;m.h=0.;m.wet=0.;m.e=vec3(0);m.a=1.;return m;}
vec2 tfO(float k){return tfH(vec2(tfSeed,k),91.).xy*173.;}

// 1 КАМЕНЬ: кладка из неровных камней или скала с пластами (tfP0.z>.6)
TFm tf_stone(TFs s){vec2 p=s.p/tfP0.x+tfO(1.);float fw=s.fw/tfP0.x;
 if(tfP0.z>.6){float l=s.p.y*tfP0.y*3.+tfF(p*.5,tfSeed,3,fw*.5)*1.5;float band=fract(l);float id=floor(l);
  vec3 c=mix(tfC0,tfC1,tfH(vec2(id),tfSeed).x);float d=tfF(p*vec2(3.,9.),tfSeed+3.,5,fw*3.);
  TFm m=tfBase(c*(.8+.35*d),.8);m.h=.02*(smoothstep(0.,.15,band)-.2*band)+.006*d;m.c=mix(m.c,tfC2,tfLn(band,.03,fw)*.6);return m;}
 vec2 w=p+.25*vec2(tfF(p*.7,tfSeed+5.,2,fw),tfF(p*.7+9.,tfSeed+5.,2,fw));
 vec4 v=tfVor(w*vec2(1.,1.+tfP0.y),tfSeed,tfP0.w);float e=v.y;float k=tfH(v.zw,tfSeed).x;
 vec3 c=mix(tfC0,tfC1,k)*(.82+.3*tfF01(p*6.,tfSeed+1.,4,fw*6.));
 float mort=1.-tfSt(.04+.03*tfP1.x,e,fw);TFm m=tfBase(mix(c,tfC2,mort),mix(.75,.95,mort));
 m.h=.015*sqrt(clamp(e*3.,0.,1.))+.003*tfF(p*9.,tfSeed+2.,4,fw*9.)-.006*mort;return m;}

// 2 КИРПИЧ: размер, перевязка (ложковая, 1/3, стопкой, цепная), шов, пережжённые и выпавшие кирпичи
TFm tf_brick(TFs s){vec2 sz=vec2(.25,.065)*tfP0.x*vec2(1.,tfP0.y);vec2 p=s.p/sz;float row=floor(p.y);
 float off=tfP0.z<.4?.5:tfP0.z<.65?fract(row/3.)*1.:tfP0.z<.85?0.:.5*mod(row,2.)+(.25*step(1.,mod(row,2.)));
 p.x+=row*off;vec2 id=floor(p),f=fract(p);vec2 fw=s.fw/sz;
 float mw=tfP0.w;vec2 e=min(f,1.-f)*sz/.01;float ed=min(e.x,e.y)/100.;// метры до шва
 float mort=1.-tfSt(mw*.5,min(f.x*sz.x,(1.-f.x)*sz.x),s.fw)*tfSt(mw*.5,min(f.y*sz.y,(1.-f.y)*sz.y),s.fw);
 vec3 h=tfH(id,tfSeed);vec3 c=mix(tfC0,tfC1,h.x);c=mix(c,tfC2*.6,step(.93-.1*tfP1.y,h.y)*.7);
 vec2 q=s.p+tfO(2.);c*=.82+.3*tfF01(q*20.,tfSeed+4.,4,s.fw*20.);
 float miss=step(1.-tfP1.x*.12,h.z);
 TFm m=tfBase(mix(c,mix(vec3(.42,.4,.37),tfC2,.35),mort),mix(.85,.95,mort));
 m.h=.012*(1.-mort)-.004*mort+.002*tfF(q*30.,tfSeed+5.,3,s.fw*30.);
 if(miss>.5){m.c=mix(m.c*.25,vec3(.03),1.-mort);m.h-=.03*(1.-mort);}return m;}

// 3 БЕТОН: поры, швы опалубки, отверстия стяжек, подтёки
TFm tf_concrete(TFs s){vec2 p=s.p+tfO(3.);float n=tfF01(p*1.3,tfSeed,6,s.fw*1.3);
 vec3 c=mix(tfC0,tfC1,n)*(.9+.2*tfF01(p*14.,tfSeed+1.,4,s.fw*14.));TFm m=tfBase(c,.9);
 vec4 v=tfVor(p*55.,tfSeed+2.,.9);float pore=(1.-tfSt(.12+.12*tfP0.y,v.x,s.fw*55.))*step(.55,tfH(v.zw,tfSeed).x);
 m.c*=1.-.6*pore;m.h=.004*n-.002*pore;
 vec2 g=s.p/tfP0.zw;vec2 gf=fract(g);float seam=max(tfLn(min(gf.x,1.-gf.x)*tfP0.z,.0015,s.fw),tfLn(min(gf.y,1.-gf.y)*tfP0.w,.0015,s.fw));
 m.c=mix(m.c,tfC2,seam*.7);m.h-=.002*seam;
 vec2 tie=(fract(g*vec2(2.,2.))-.5)*tfP0.zw*.5;float hole=1.-tfSt(.012,length(tie),s.fw);m.c=mix(m.c,tfC2*.4,hole*tfP1.x);m.h-=.008*hole*tfP1.x;
 float st=s.wall*smoothstep(.55,.9,tfV(vec2(p.x*7.,p.y*.4),tfSeed+6.))*tfP1.y;m.c=mix(m.c,m.c*.65,st);return m;}

// 4 ШТУКАТУРКА: мазки шпателем, слой краски, заплатки
TFm tf_plaster(TFs s){vec2 p=s.p+tfO(4.);vec2 w=p+.3*vec2(tfF(p*.8,tfSeed,2,s.fw),tfF(p*.8+5.,tfSeed,2,s.fw));
 float tr=tfF(tfRot(tfP0.x*3.)*w*vec2(2.,9.)*tfP0.y,tfSeed+1.,4,s.fw*9.*tfP0.y);
 float paint=smoothstep(.15+.4*tfP0.z,.35+.4*tfP0.z,tfF01(p*2.5,tfSeed+2.,5,s.fw*2.5));
 vec3 c=mix(tfC1,tfC0,paint)*(.9+.12*tr);TFm m=tfBase(c,mix(.95,.6,paint));
 float ptc=step(.8-.25*tfP0.w,tfF01(p*.6,tfSeed+3.,2,s.fw));m.c=mix(m.c,mix(tfC1,tfC2,.5)*(.95+.1*tr),ptc*.8);
 m.h=.002*tr+.0015*paint+.001*ptc;return m;}

// 5 МЕТАЛЛ: листы со швами и заклёпками, шлифовка по направлению, краска или голый металл
TFm tf_metal(TFs s){vec2 p=s.p+tfO(5.);vec2 g=s.p/tfP0.xy;vec2 f=fract(g),id=floor(g);
 float br=tfF(vec2(p.x*tfP0.z*2.,p.y*tfP0.z*90.),tfSeed,4,s.fw*90.*tfP0.z);
 float painted=step(.5,tfP1.x);vec3 c=mix(tfC0,tfC1,tfH(id,tfSeed).x*.6)*(1.+.08*br);
 TFm m=tfBase(c,mix(.35+.15*br,.6,painted));m.m=1.-painted*.9;
 vec2 e=min(f,1.-f)*tfP0.xy;float seam=tfLn(min(e.x,e.y),.0012,s.fw);m.c*=1.-.6*seam;m.h=-.002*seam;
 vec2 rv=e-.025;vec2 rp=vec2(rv.x,mod(f.y*tfP0.y,.1)-.05);float rv1=min(length(vec2(e.x-.025,mod(f.y*tfP0.y+.05,.1)-.05)),length(vec2(mod(f.x*tfP0.x+.05,.1)-.05,e.y-.025)));
 float riv=(1.-tfSt(.006,rv1,s.fw))*step(.5,tfP0.w);m.h+=.003*riv*sqrt(max(0.,1.-rv1/.006));m.c=mix(m.c,m.c*1.15,riv);
 float dirt=tfF01(p*3.,tfSeed+4.,4,s.fw*3.);m.c*=.85+.25*dirt;return m;}

// 6 РЖАВЧИНА (как материал): язвы, отслоения, окалина
TFm tf_rust(TFs s){vec2 p=s.p+tfO(6.);float n=tfF01(p*2.*tfP0.x,tfSeed,6,s.fw*2.*tfP0.x);
 vec3 c=mix(tfC0,tfC1,smoothstep(.3,.75,n));c=mix(c,tfC2,smoothstep(.7,.9,tfF01(p*7.,tfSeed+1.,4,s.fw*7.)));
 TFm m=tfBase(c,.95);vec4 v=tfVor(p*40.*tfP0.y,tfSeed+2.,1.);float pit=1.-tfSt(.18,v.x,s.fw*40.*tfP0.y);
 pit*=step(.4,tfH(v.zw,tfSeed).x);m.c*=1.-.55*pit;
 float fl=tfF01(p*5.,tfSeed+3.,4,s.fw*5.);float flake=tfSt(.62-.1*tfP0.z,fl,s.fw*5.*.3);
 m.h=.004*n-.0025*pit+.0025*flake;m.c=mix(m.c,m.c*1.25+vec3(.04,.01,0),flake*(1.-flake)*4.*.5);return m;}

// 7 ДЕРЕВО: доски, годовые кольца, волокна, сучки, щели; иногда облезлая краска
TFm tf_wood(TFs s){float pw=tfP0.x;vec2 q=s.p;float row=floor(q.y/pw);vec3 hr=tfH(vec2(row),tfSeed);
 float pl=tfP0.y*(.6+.8*hr.x);float col=floor((q.x+hr.y*pl)/pl);vec3 hb=tfH(vec2(row,col),tfSeed);
 vec2 lq=vec2(q.x+hb.x*30.,(fract(q.y/pw)-.5)*pw);
 float grain=tfF(vec2(lq.x*1.5,lq.y*40.),tfSeed+hb.z,5,s.fw*40.);
 float rr=length(vec2(lq.y+hb.y*.08-.04,(lq.x)*.06))*tfP0.z+grain*.35;// кольца
 vec2 kc=vec2(floor(lq.x/.7)*.7+.35,(hb.z-.5)*pw*.6);vec3 kh=tfH(floor(lq.x/.7)+vec2(row,col)*9.,tfSeed);
 float kd=length((lq-kc-vec2((kh.x-.5)*.3,0.))*vec2(1.,1.6));float knot=step(.55,kh.y)*(1.-smoothstep(.0,.025,kd-.01));
 rr+=step(.55,kh.y)*.25/(1.+kd*30.);
 float ring=fract(rr*8.);vec3 c=mix(tfC0,tfC1,smoothstep(.0,.6,ring)*.7+.3*grain);c*=.85+.3*hb.x;c=mix(c,tfC2,knot*.85);
 float gap=1.-tfSt(.0015*tfP0.w*2.,abs(fract(q.y/pw)-.0)*pw,s.fw)*tfSt(.0015*tfP0.w*2.,(1.-fract(q.y/pw))*pw,s.fw);
 float ex=fract((q.x+hr.y*pl)/pl)*pl;gap=max(gap,1.-tfSt(.0012,min(ex,pl-ex),s.fw));
 TFm m=tfBase(mix(c,vec3(.02,.015,.01),gap),.75);m.h=.0015*grain-.004*gap-.001*ring;
 if(tfP1.x>.5){float pnt=tfSt(.45,tfF01(s.p*3.+tfO(7.),tfSeed+8.,5,s.fw*3.),s.fw*3.);m.c=mix(m.c,tfC2*1.6+.05,pnt*(1.-gap));m.h+=.0008*pnt;m.r=mix(m.r,.55,pnt);}
 return m;}

// 8 ТКАНЬ: переплетение нитей (вдали в среднем цвете, без муара), клетка/полоса, пятна, потёртость
TFm tf_fabric(TFs s){vec2 p=s.p*tfP0.x*350.;vec2 fw2=vec2(s.fw*tfP0.x*350.);float far=smoothstep(.3,.7,fw2.x);
 vec2 f=fract(p),id=floor(p);float over=mod(id.x+id.y,2.);
 float tx=sin(f.y*3.1416)*(1.-over)+over*.6,ty=sin(f.x*3.1416)*over+(1.-over)*.6;float th=mix(max(tx,ty),.65,far);
 vec2 sp=s.p*tfP0.y*6.;float st=tfP0.z<.5?step(.5,fract(sp.x))*.5+step(.5,fract(sp.y))*.5:step(.7,fract(sp.x+sp.y*.0));
 vec3 c=mix(tfC0,tfC1,st*tfP0.w);c*=.75+.35*th;c*=.9+.15*tfF01(s.p*4.+tfO(8.),tfSeed,4,s.fw*4.);
 TFm m=tfBase(c,.98);m.h=.0006*th*(1.-far);
 float stain=smoothstep(.62,.7,tfF01(s.p*1.8+tfO(9.),tfSeed+1.,5,s.fw*1.8))*tfP1.x;m.c=mix(m.c,m.c*tfC2*1.8,stain);
 float worn=smoothstep(.6,.8,tfF01(s.p*2.5,tfSeed+2.,4,s.fw*2.5))*tfP1.y;m.c=mix(m.c,mix(m.c,vec3(.6),.3),worn);return m;}

// 9 ПЛИТКА: квадрат, кабанчик или шестиугольник; затирка, наклон плиток, сколы углов, выпавшие
TFm tf_tiles(TFs s){vec2 p=s.p/tfP0.x;vec2 id,f;float ed;
 if(tfP0.z>.66){vec2 r=vec2(1.,1.732),hh=r*.5;vec2 a=mod(p,r)-hh,b=mod(p-hh,r)-hh;vec2 gv=dot(a,a)<dot(b,b)?a:b;id=p-gv;vec2 ag=abs(gv);ed=.5-max(dot(ag,normalize(vec2(1.,1.732))),ag.x);f=gv+.5;}
 else{vec2 sz=tfP0.z>.33?vec2(2.,1.):vec2(1.);p/=sz;p.x+=tfP0.z>.33?.5*mod(floor(p.y),2.):0.;id=floor(p);f=fract(p);vec2 e=min(f,1.-f)*sz;ed=min(e.x,e.y);}
 float edm=ed*tfP0.x;vec3 h=tfH(id,tfSeed);float gr=1.-tfSt(tfP0.w*.5,edm,s.fw);
 vec3 c=mix(tfC0,tfC1,step(tfP1.y,h.x));c*=.92+.12*h.y;c*=.95+.08*tfF01(s.p*9.+tfO(10.),tfSeed,4,s.fw*9.);
 TFm m=tfBase(mix(c,tfC2,gr),mix(.18+.15*h.z,.9,gr));m.h=.003*(1.-gr)+.0015*(h.y-.5)*(f.x-.5)*(1.-gr);
 float chip=(1.-gr)*(1.-tfSt(.006+.01*h.z,edm,s.fw))*step(.6,tfF01(s.p*25.,tfSeed+3.,3,s.fw*25.));m.c=mix(m.c,vec3(.55,.52,.48),chip);m.h-=.002*chip;m.r=mix(m.r,.9,chip);
 if(h.z>1.-tfP1.x*.1){m.c=mix(m.c,tfC2*.5*(.8+.4*tfF01(s.p*20.,tfSeed+4.,4,s.fw*20.)),1.-gr);m.h-=.005*(1.-gr);m.r=.95;}
 return m;}

// 10 СТЕКЛО: прозрачность, плёнка грязи, потёки, царапины
TFm tf_glass(TFs s){vec2 p=s.p+tfO(11.);TFm m=tfBase(tfC0,.06);m.a=.18+.1*tfP0.x;
 float dirt=tfF01(p*1.5,tfSeed,5,s.fw*1.5);float film=smoothstep(.35,.85,dirt)*tfP0.y;
 float streak=s.wall*smoothstep(.5,.9,tfV(vec2(p.x*12.,p.y*.5+dirt),tfSeed+1.))*tfP0.z;
 float sc=0.;for(int i=0;i<3;i++){vec2 r=tfRot(tfS(float(i))*6.28)*p*vec2(1.,40.);sc=max(sc,tfLn(abs(fract(r.y)-.5)/40.,.0004,s.fw)*step(.85,tfV(r*vec2(.4,0.025),tfSeed+float(i))));}
 float k=max(film,streak*.8);m.c=mix(tfC0,tfC1,k);m.a=min(1.,m.a+.55*k+.3*sc);m.r=mix(.06,.7,k);m.c=mix(m.c,vec3(.8),sc*.5);return m;}

// Зерно на видеокарте: те же пределы формы, что в JS (TextureForge.params), цвета — сдвиг от палитры материала.
float tfR(float k,float a,float b){return mix(a,b,tfH(vec2(tfSeed,k),131.).x);}
void tfVary(int r,float seed){tfSeed=seed;vec3 h=tfH(vec2(seed),137.);
 float v=.86+.28*h.x,w=(h.y-.5)*.08;tfC0=clamp(tfC0*v+vec3(w,w*.5,-w*.5),0.,1.);tfC1=clamp(tfC1*v+vec3(w,w*.5,-w*.5),0.,1.);tfC2*=.9+.2*h.z;
 if(r==0){tfP0=vec4(tfR(1.,.18,.45),tfR(2.,0.,.8),tfR(3.,0.,1.),tfR(4.,.6,1.));tfP1.x=tfR(5.,0.,1.);}
 else if(r==1){tfP0=vec4(tfR(1.,.85,1.25),tfR(2.,.9,1.35),tfR(3.,0.,1.),tfR(4.,.006,.016));tfP1.xy=vec2(tfR(5.,0.,1.),tfR(6.,0.,1.));}
 else if(r==2){tfP0=vec4(0.,tfR(2.,0.,1.),tfR(3.,1.2,2.4),tfR(4.,.6,1.2));tfP1.xy=vec2(step(.4,tfR(5.,0.,1.)),tfR(6.,.3,1.));}
 else if(r==3){tfP0=vec4(tfR(1.,0.,1.),tfR(2.,.6,1.6),tfR(3.,0.,1.),tfR(4.,0.,1.));}
 else if(r==4){tfP0=vec4(tfR(1.,.8,2.),tfR(2.,.6,1.6),tfR(3.,.5,2.),step(.4,tfR(4.,0.,1.)));tfP1.x=step(.45,tfR(5.,0.,1.));}
 else if(r==5){tfP0=vec4(tfR(1.,.6,1.6),tfR(2.,.7,1.4),tfR(3.,0.,1.),0.);}
 else if(r==6){tfP0=vec4(tfR(1.,.09,.2),tfR(2.,1.2,3.),tfR(3.,4.,12.),tfR(4.,.5,1.5));tfP1.x=step(.7,tfR(5.,0.,1.));}
 else if(r==7){tfP0=vec4(tfR(1.,.6,1.4),tfR(2.,.5,2.),tfR(3.,0.,1.),tfR(4.,0.,1.));tfP1.xy=vec2(tfR(5.,0.,1.),tfR(6.,0.,1.));}
 else if(r==8){tfP0=vec4(tfR(1.,.1,.3),0.,tfR(3.,0.,1.),tfR(4.,.003,.008));tfP1.xy=vec2(tfR(5.,0.,1.),tfR(6.,.7,1.));}
 else{tfP0=vec4(tfR(1.,0.,1.),tfR(2.,.3,1.),tfR(3.,0.,1.),0.);}}
