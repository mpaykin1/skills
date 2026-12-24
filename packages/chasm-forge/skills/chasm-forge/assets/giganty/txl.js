/* ===== КУЗНИЦА ТЕКСТУР: 22 детали кодом — слой поверх игры (v2). Шейдеры игры не переписаны: вставки ${TXL.*} в нужных местах. =====
   Всё рисует видеокарта в шейдерах; картинок нет; узор по зерну (seed) — копии разные; мелкие узоры гаснут вдали (без ряби). */
const TXL=(()=>{
// ---------- мир: дорога, лёд, овраг, лужи, кора, фонарь, плащ, шляпа ----------
const gH=`uniform vec4 uTxH,uTxP[6];
vec2 txVo(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+vec2(hash(i+g),hash(i+g+17.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}
float txLn(float d,float w,float fw){return (1.-smoothstep(w,w+fw*1.5,d))*min(1.,w/max(fw*.7,1e-4)+.25);}
`;
const gM=`{float fw=length(fwidth(wp));float dl=length(lamp-wp);
if(uPlay>.5&&mat==M_road){/*7 мокрая наледь: фонарь отражается во льду*/
 float ice=smoothstep(.60,.66,.66*no(wp.xz*vec2(.36,.22)+vec2(11.,3.))+.34*no(wp.xz*vec2(.9,.55)+4.));
 if(ice>0.){vec3 rf=reflect(-V,vec3(0,1,0));vec2 v=txVo(wp.xz*2.4);float cr=txLn(v.y-v.x,.012,fw*2.4)*step(.8,hash(floor(wp.xz*2.4)+5.))*(1.-smoothstep(.01,.04,fw));
  vec3 ic=c*.55+vec3(1.,.72,.46)*roadShine(lamp,.42)*.9+sky(rf)*.22+vec3(.95,.68,.44)*pow(max(0.,dot(rf,L)),120.)*.8*exp(-.06*dl);
  ic+=vec3(.10,.105,.115)*cr*(.35+.65*key);float edge=1.-smoothstep(.0,.35,ice*(1.-ice)*4.);ic=mix(ic,vec3(.17,.175,.18),.35*(1.-edge)*ice);
  c=mix(c,ic,ice);}}
if(uPlay>.5&&mat==M_snow&&yarnU<-5.){/*20 дно оврага: мёрзлая глина, корни, кости; 17 лужи под коркой льда*/
 float fl=smoothstep(.55,.85,n.y),gn=fb(wp.xz*2.3+wp.y*.7),lit=.34+.42*max(0.,n.y)+1.1*key*exp(-dl*.12);
 vec3 clay=vec3(.118,.074,.052)*(.6+.62*gn)*(.84+.3*no(vec2(wp.y*9.,dot(wp.xz,vec2(.7))*1.3)))*lit;
 c=mix(clay,c,smoothstep(.55,.78,fb(wp.xz*1.3+5.))*(.35+.4*fl));
 c+=vec3(.42,.46,.52)*pow(hash(floor(wp.xz*55.+wp.y*31.)),42.)*(.3+key)*(1.-smoothstep(.01,.03,fw));
 float rt=abs(fb(vec2(dot(wp.xz,vec2(.8,-.6))*1.7,wp.y*2.6)+7.)-.5),rt2=abs(fb(wp.xz*1.9+wp.y*1.4+19.)-.5);
 float root=max(txLn(rt,.014,fw),txLn(rt2,.010,fw)*fl*step(.5,no(wp.xz*.7)));c=mix(c,vec3(.045,.028,.017)*(.7+1.2*key),root*.9);
 {vec2 g=wp.xz*.8,id=floor(g);float hb=hash(id+31.);if(hb>.66&&fl>.4){vec2 f=fract(g)-.5;float an=hash(id+5.)*6.283,cs=cos(an),sn=sin(an);f=vec2(cs*f.x-sn*f.y,sn*f.x+cs*f.y);float Lb=.10+.16*hash(id+9.);
  vec2 q=abs(f);q.x=max(q.x-Lb,0.);float bd=length(q)-.02;bd=min(bd,min(length(f-vec2(Lb,0.)),length(f+vec2(Lb,0.)))-.035);
  if(hb>.88){for(int i=0;i<3;i++){vec2 rq=f-vec2(-.1+.1*float(i),0.);bd=min(bd,abs(length(rq*vec2(1.,.7))-.16)-.012+step(0.,rq.y)*9.);}}
  float bone=1.-smoothstep(0.,fw*.9+.004,bd);c=mix(c,vec3(.44,.42,.36)*(.55+.45*no(f*30.))*lit,bone*.92);}}
 float pm=0.;for(int i=0;i<6;i++){if(uTxP[i].w<.5)continue;vec2 q=wp.xz-uTxP[i].xy;pm=max(pm,1.-smoothstep(uTxP[i].z*.82,uTxP[i].z,length(q)*(1.+.22*(no(q*3.+float(i)*7.)-.5))));}
 pm*=fl;if(pm>0.){vec3 rf=reflect(-V,vec3(0,1,0));vec2 v=txVo(wp.xz*5.);float cr=txLn(v.y-v.x,.012,fw*5.)*.45*(1.-smoothstep(.01,.04,fw));
  vec3 ic=vec3(.030,.034,.040)+sky(rf)*.35+vec3(1.,.72,.46)*roadShine(lamp,.55)*.9+vec3(.95,.70,.45)*pow(max(0.,dot(rf,L)),90.)*1.1*exp(-.05*dl);
  float r=length(wp.xz-uTxH.xy),ag=tm-uTxH.z,on=uTxH.w*(1.-smoothstep(9.,16.,ag));float sp=clamp(ag*3.,0.,1.)*1.1;
  if(on>0.&&r<sp+.2){vec2 v2=txVo(wp.xz*13.+3.);float brk=(1.-smoothstep(sp*.6,sp,r))*on;ic=mix(ic,vec3(.010,.012,.015)+sky(rf)*.2,brk*step(.55,hash(floor(wp.xz*13.+3.)))*.8);cr=max(cr,txLn(v2.y-v2.x,.03,fw*13.)*brk*1.3);}
  ic+=vec3(.36,.38,.42)*cr*(.4+.6*key);c=mix(c,ic,pm);}}
if(mat==M_bark||mat==M_twig){/*14 кора в инее с наветренной стороны*/
 float fr=(smoothstep(.05,.6,dot(n,normalize(vec3(-.55,.15,.82))))*.75+smoothstep(.5,.9,n.y)*.5)*smoothstep(.35,.66,no(wp.xy*7.+wp.zy*5.));
 c=mix(c,vec3(.30,.31,.335)*(.5+.6*key)+vec3(.20,.13,.07)*key*exp(-.3*dl),fr*.62)+vec3(.6,.62,.68)*pow(hash(floor(wp.xz*90.+wp.y*40.)),30.)*fr*(.3+key)*(1.-smoothstep(.008,.025,fw));}
if(mat==M_lampiron){/*5 ржавчина и иней на фонаре*/
 vec3 ls=localSurface;float st=fb(vec2(dot(ls.xz,vec2(31.,27.)),ls.y*1.6))*.7+.3*no(vec2(dot(ls.xz,vec2(80.,60.)),ls.y*28.));
 c=mix(c,vec3(.17,.068,.026)*(.6+.8*no(ls.xy*70.))*(.55+.8*key),smoothstep(.48,.72,st)*.78);
 c=mix(c,vec3(.42,.44,.48)*(.5+.6*key),smoothstep(.3,.8,n.y)*smoothstep(.4,.6,no(ls.xz*90.+ls.y*20.))*.85);}
if(mat==M_glasswarm){/*5 иней на стекле фонаря: папоротники*/
 vec3 ls=localSurface*55.;float fe=abs(fb(ls.xy+ls.z)-.5),fern=1.-smoothstep(.0,.06,fe),fr=smoothstep(.35,.7,fb(ls.xy*.5+ls.zx*.3));
 c=mix(c,vec3(.80,.76,.72),fr*.32)+vec3(.10,.09,.07)*fern*fr;c*=1.-.22*fr*(1.-fern);}
if(mat==M_wool&&coatHem>=0.){/*4 рваный мокрый плащ*/
 float low=1.-smoothstep(.1,.75,coatHem),hn=.62*no(vec2(yarnU*23.,coatHem*13.)+5.)+.38*no(vec2(yarnU*51.,coatHem*29.)+2.);
 if(hn>.80-.05*low&&coatHem<.72&&no(vec2(yarnU*140.,coatHem*90.))>.32)discard;
 c*=1.-.55*smoothstep(.72,.80-.05*low,hn);
 float wt=smoothstep(.38,.72,no(localSurface.xy*7.+localSurface.zy*5.+3.))*(.35+.65*low);c*=1.-.24*wt;
 c+=vec3(.55,.40,.28)*pow(max(0.,dot(n,normalize(L+V))),48.)*wt*.55*exp(-.04*dl)+vec3(.06,.065,.07)*pow(max(0.,dot(n,normalize(V+vec3(0,1,0)))),30.)*wt*.3;
 c+=vec3(.7,.55,.4)*pow(hash(floor(localSurface.xy*140.+localSurface.z*90.)),60.)*wt*(.2+key)*(1.-smoothstep(.003,.012,fw));}
if(mat==M_felt){/*4 снег на полях шляпы*/
 float sn=smoothstep(.3,.7,n.y*(mirror>0.?-1.:1.))*smoothstep(.25,.5,no(localSurface.xz*38.+7.));
 c=mix(c,vec3(.36,.37,.40)*(.45+.65*key)+vec3(.25,.15,.08)*key*exp(-.2*dl),sn*.9)+vec3(.8,.7,.6)*pow(hash(floor(localSurface.xz*300.)),40.)*sn*(1.-smoothstep(.002,.008,fw));}
}`;
// ---------- небо: рваные тучи и луна ----------
const sky=`{vec3 mo=normalize(vec3(-.36,.22,-.91));float md=dot(dir,mo),hi=smoothstep(.0,.22,dir.y);
 vec2 cp=dir.xz/(max(dir.y,0.)+.16)*1.1+vec2(tm*.05,tm*.018);float cl=no(cp*1.25)*.62+no(cp*3.3+5.-tm*.02)*.38,rag=smoothstep(.40,.58,cl);
 vec3 ax=normalize(cross(mo,vec3(0,1,0)));vec2 mp=vec2(dot(dir,ax),dot(dir,cross(ax,mo)))*95.;float disk=smoothstep(.99962,.99978,md);
 vec3 moon=disk>0.?vec3(.62,.61,.57)*(.68+.42*fb(mp*1.2+3.))*disk:vec3(0.);float halo=pow(max(0.,md),1400.)*.32+pow(max(0.,md),80.)*.06;
 vec3 gap=c*1.06+moon*(1.-rag*.95)+vec3(.55,.55,.58)*halo*(1.-rag*.6);
 vec3 cc=c*mix(.72,1.08,smoothstep(.62,.95,cl))+vec3(.30,.30,.32)*pow(max(0.,md),28.)*(1.-smoothstep(.45,.75,cl))*smoothstep(.40,.48,cl);
 c=mix(c,mix(gap,cc,rag*.85),hi);}`;
// ---------- монстры из листвы: гиганты, птицы, листья ----------
const lH=`uniform vec4 uTxK;out vec4 vTx;out vec2 vTf;
float txN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));return mix(mix(mix(h(n),h(n+1.),f.x),mix(h(n+57.),h(n+58.),f.x),f.y),mix(mix(h(n+113.),h(n+114.),f.x),mix(h(n+170.),h(n+171.),f.x),f.y),f.z);}
`;
const lB=`if(uTxK.y>.5&&bone<.5&&kd<1.5){/*10 взъерошенные перья*/vec3 j=vec3(h(ph+.71),h(ph+.83),h(ph+.97))-.5;dir=normalize(dir+j*(.55+.35*sin(t*7.+ph*33.)));sd*=.7;sz*=1.3;}
`;
const lC=`if(bone<.5){
 if(uTxK.x>.5){/*1 у каждого гиганта своя кожа: шрамы, мох, снег на плечах*/vec3 q=(P-uCe)/max(uS,1.);float s=uTxK.z;
  C*=mix(vec3(1.3,1.02,.8),vec3(.8,.98,1.25),h(s*7.1))*(.8+.55*h(s*3.3));
  float lm=max(0.,dot(n,uMo));float mo=smoothstep(.56,.70,txN(q*(3.+2.*h(s))+s*10.));C=mix(C,vec3(.020,.034,.016)+vec3(.05,.07,.03)*sp+vec3(.02,.03,.01)*lm,mo*.85);
  float sc=(1.-smoothstep(.0,.035,abs(txN(q*vec3(2.,5.5,2.)+s*3.)-.5)))*step(.55,txN(q*1.3+s+9.));C=mix(C,vec3(.12,.08,.07)*(.45+.8*lm),sc*.8);
  float sn=smoothstep(-.3,.02,q.y)*smoothstep(.12,.55,rd.y)*step(.3,h(ph*5.3));C=mix(C,vec3(.42,.43,.46)*(.45+.65*lm)+vec3(.3,.3,.32)*sp,sn*.88);}
 if(uTxK.y>.5){/*10 иней на крыльях птиц, глаза горят*/float fr=smoothstep(.0,.5,rd.y)*step(.42,h(ph*9.1));C=mix(C,vec3(.30,.34,.41)*(.5+.6*max(0.,dot(n,uMo)))+vec3(.5,.55,.62)*sp*.7,fr*.72);
  for(int i=0;i<2;i++){float q=distance(P,uEy[i].xyz)/max(.3,uSc*.3);C+=uEc*uEy[i].w*exp(-q*q*30.)*.25;}}}
vTx=vec4(m.x,m.y,ph,bone>.5?1.:(kd>1.5||ph>.93||uK.w>0.)?2.:0.);
`;
const lV=`vTf=vec2(clamp(f,0.,1.),0.);`;
const lF=`in vec3 vC;in vec4 vTx;in vec2 vTf;out vec4 o;uniform float uT;uniform vec4 uTxK;
float tH(float n){return fract(sin(n*91.7)*4375.5);}
void main(){vec3 c=vC;
 if(vTx.w<.5||vTx.w>1.5){/*2,9 прожилки, у каждого листа свой рисунок, обгоревший и тлеющий край*/
  float x=vTx.x,y=vTx.y,ph=vTx.z,hw=x<.36?.40*x/.36:.40*(1.-x)/.64,e=1.-abs(y)/max(hw,.002),fx=fwidth(x),sm=1.-smoothstep(.10,.32,fx);
  float N=3.+floor(tH(ph*13.)*4.),ang=.6+1.1*tH(ph*7.),cu=.25*(tH(ph*11.)-.5);
  float mid=(1.-smoothstep(.008,.024+fx,abs(y-cu*x*(1.-x))))*step(.04,x)*step(x,.95);
  float sv=abs(fract((x-abs(y)*ang)*N+tH(ph*3.))-.5),side=(1.-smoothstep(.025,.07+fx*N,sv))*smoothstep(.06,.32,e);
  float burn=vTx.w>1.5?1.:step(.5,tH(ph*5.)),ch=(1.-smoothstep(.0,.30,e))*burn;
  c=mix(c,vec3(.014,.008,.004),ch*.7*sm)+vec3(.022,.008,.003)*max(mid,side*.7)*sm*(1.-vTf.x);
  float pulse=.5+.5*sin(uT*(1.6+tH(ph*17.)*3.)+ph*61.),em=(1.-smoothstep(.0,.11+fx*2.,e))*burn*sm*step(.62,tH(ph*29.))*(.3+.7*pulse);
  c+=vec3(1.,.34,.06)*em*.55*(1.-vTf.x*.8);}
 o=vec4(pow(c,vec3(.86)),1.);}`;
// глаза монстров: радужка с трещинами, в зрачке отражается фонарь (19); у птиц горят ярче (10)
const eH=`uniform vec4 uTxK;`;
const eM=`{float an=atan(p.y,p.x-uLk.x*.45),rq=length(p),sec=floor(an*1.59+3.);float cr=abs(fract(an*1.59+.12*sin(rq*7.+sec))-.5);
 c*=1.-.7*(1.-smoothstep(.02,.075,cr))*smoothstep(.18,.42,a)*(1.-sl)*core*step(.35,fract(sin(sec*43.1+uTxK.z*7.)*437.5));
 c*=1.-.35*smoothstep(.88,.98,a)*core;vec2 rp=(p-vec2(uLk.x*.45-.04,.30))*vec2(3.4,2.);c+=vec3(1.,.86,.62)*exp(-dot(rp,rp)*9.)*(.35+.65*sl)*1.7;
 if(uTxK.y>.5)c*=1.35;}`;
// ---------- меч: огненные руны бегут, сколы и зазубрины, блеск стали отражает фонари (3) ----------
const sw=`{float sid=floor(u.y*46.+(u.x>0.?7.3:0.)),fy=fract(u.y*46.),nk=step(.80,hash(vec2(sid,u.x>0.?3.:9.)))*step(.06,u.y)*step(u.y,.9);
 float bite=ed*nk*smoothstep(.26,.0,abs(fy-.5));c=mix(c,vec3(.03,.028,.026)+env*.15,bite*.85)+vec3(.35,.3,.25)*bite*(1.-bite)*2.*max(0.,dot(n,L));
 if(abs(u.x)>.93&&nk>.5&&abs(fy-.5)<.2)discard;
 float sp=pow(max(0.,dot(r,L)),6.);c+=vec3(1.,.8,.55)*(pow(max(0.,dot(r,L)),70.)*2.4+exp(-pow((u.y-.5-.38*dot(V,L))*8.,2.))*.35*sp);
 if(m==1){float rd=rune(vec2(u.x*1.45,u.y*21.)),fl=no(vec2(u.x*9.,u.y*60.-tm*8.));float fire=(1.-smoothstep(.02,.11+.09*fl,rd))*step(.045,u.y)*step(u.y,.67);
  c+=vec3(1.,.45,.12)*fire*fl*(.55+.9*(.5+.5*sin(tm*5.-u.y*30.)))*.9;}}`;
// ---------- пропасти: камни у края (15), островки с мхом и сосульками (6), дно бездны тлеет (11) ----------
const wl=`{float fwv=length(fwidth(wp));
 if(d<1.6){float rim=1.-smoothstep(.0,1.6,d);float li=smoothstep(.64,.74,no(wp.xz*4.+wp.y*3.+31.))*rim;c=mix(c,vec3(.20,.21,.15)*(.45+.8*key)+vec3(.04,.05,.025),li*.7);
  c*=1.-.6*(1.-smoothstep(.01,.025+fwv,abs(no(vec2(q*2.3,wp.y*4.))-.5)))*rim;
  float fr=smoothstep(.5,.9,n.y+.3*no(wp.xz*20.))*rim;c=mix(c,vec3(.36,.38,.42)*(.5+.7*key),fr*.6);c+=vec3(.5,.55,.6)*pow(hash(floor(wp.xz*70.+wp.y*50.)),40.)*rim*(1.-smoothstep(.01,.03,fwv))*(.3+key);}
 float isl=0.;for(int i=0;i<8;i++){if(uTxI[i].w<.5)break;isl=max(isl,1.-smoothstep(uTxI[i].z+.2,uTxI[i].z+.7,length(wp.xz-uTxI[i].xy)));}
 if(isl>.01){float mo=smoothstep(.55,.7,no(wp.xz*3.+wp.y*2.+7.))*exp(-d*.35)*isl;c=mix(c,vec3(.030,.048,.026)*(.6+.9*key)+vec3(.02,.03,.015),mo*.85);
  float co=q*7.,ci=floor(co),cf=fract(co)-.5,ln=(.25+1.6*hash(vec2(ci,5.)))*step(.3,hash(vec2(ci,9.)));float ic=(1.-smoothstep(.0,.08+fwv*7.,abs(cf)-.42*(1.-d/max(ln,.01))))*step(d,ln)*isl;
  c=mix(c,vec3(.50,.56,.64)*(.4+.8*key)+vec3(.25,.15,.08)*key*exp(-dl*.2),ic*.8)+vec3(.7,.75,.8)*ic*pow(max(0.,dot(reflect(-L,n),V)),20.)*.5;}
 c+=uEm*.35*smoothstep(uDepth*.5,uDepth,d)*(.6+.4*sin(tm*.8+q*.7));}`;
const mB=`float th=.75+.25*sin(tm*.9+fb(w*.3)*6.);o=vec4(uEm*(.08+.95*r*smoothstep(.35,.65,no(w*.7+t))+.22*smoothstep(.45,.8,fb(w*.25-t)))*th,1.);return;}`;


// ---------- новые предметы: столбы и провода с сосульками (13), знаки и ограждения (12), газеты и афиши (21), чёрные листья на ветвях (14), камни у пропастей (15) ----------
const PV=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 nr;layout(location=2)in vec4 a;layout(location=3)in vec3 sw;
uniform vec3 eye,rr,uu,ff;uniform vec2 dims,pp;uniform float focal,tm;out vec3 wp,nn;out vec4 va;
void main(){vec3 q=p;float w=sw.x,ph=sw.y;
 if(sw.z>.5){float g=.6+.4*sin(tm*.37+ph*.1);q.xz+=w*vec2(sin(tm*1.9+ph),cos(tm*1.45+ph*1.3))*(sw.z<1.5?.06:sw.z<2.5?.05:.45)*g;if(sw.z>2.5)q.y+=w*.02*sin(tm*1.1+ph);}
 wp=q;nn=nr;va=a;vec3 d=q-eye;float dst=dot(d,ff);gl_Position=vec4(2.*focal/dims*vec2(dot(d,rr),dot(d,uu))+(2.*pp/dims-1.)*dst,1.0006*dst-.064,dst);}`;
const PF=`in vec3 wp,nn;in vec4 va;out vec4 o;uniform vec3 uFP,uFC;uniform vec4 uTxS;
void main(){vec3 n=normalize(nn),V=normalize(eye-wp);if(dot(n,V)<0.)n=-n;vec3 L=normalize(lamp-wp);float dl=length(lamp-wp),key=max(0.,dot(n,L)),fw=length(fwidth(wp));
 int k=int(va.z+.5);float s=va.w;vec2 uv=va.xy;vec3 c;float lit=.30+.30*max(0.,n.y)+1.5*key*exp(-dl*.13);
 if(k==0){c=vec3(.055,.045,.037)*(.7+.6*no(vec2(uv.x*4.,uv.y*30.+s)));float fr=smoothstep(.1,.7,dot(n,normalize(vec3(-.55,.1,.82))))*smoothstep(.4,.6,no(wp.xz*30.+wp.y*12.));c=mix(c,vec3(.33,.34,.37),fr*.55);
  float br=smoothstep(.93,.95,uv.y)*(1.-smoothstep(.97,.99,uv.y));c=mix(c,vec3(.16,.07,.03)*(.6+.8*no(uv*80.)),br);}
 else if(k==1){c=mix(vec3(.06,.06,.065),vec3(.50,.52,.56),smoothstep(.3,.55,no(vec2(uv.x*70.,s)))*.8);}
 else if(k==2){c=vec3(.34,.40,.48)*(.55+.55*uv.y)+vec3(.7,.75,.85)*pow(max(0.,dot(reflect(-L,n),V)),24.)*.9;}
 else if(k==3||k==4){vec3 pa=k==3?mix(vec3(.58,.55,.48),mix(vec3(.46,.10,.07),vec3(.56,.43,.10),step(.5,fract(s*3.1))),step(.35,fract(s*7.7))):mix(vec3(.50,.48,.42),vec3(.42,.36,.12),step(.6,fract(s*5.3)));
  if(k==3){vec2 r=uv-.5;float sh=fract(s*2.3);if(sh<.33&&length(r)>.5)discard;if(sh>.66&&(r.y>.36-1.6*abs(r.x)||r.y<-.42))discard;}
  vec2 pu=uv*vec2(k==3?1.:7.,1.);float peel=smoothstep(.60,.66,fb(pu*5.+s*13.));vec3 mt=vec3(.13,.068,.034)*(.6+.8*no(pu*40.));
  float stk=smoothstep(.5,.8,no(vec2(pu.x*18.,s*9.)))*smoothstep(.0,.9,uv.y)*(.5+.5*no(vec2(pu.x*40.,pu.y*3.)));c=mix(pa,mt,peel);c=mix(c,vec3(.21,.085,.03),stk*.72*(1.-peel*.5));
  if(k==3){vec2 gq=(uv-.5)*vec2(7.,5.);float wr=smoothstep(.3,.7,fb(uv*9.+s));float lt=step(.5,hash(floor(gq*vec2(1.,2.))+s*17.))*step(abs(gq.y),.9)*step(abs(gq.x),2.6)*(1.-wr);
   float fr2=1.-smoothstep(.0,.03+fw*3.,abs(max(abs(uv.x-.5),abs(uv.y-.5))-.42));c=mix(c,vec3(.04,.035,.03),max(lt*.8,fr2*.6)*(1.-peel));}}
 else if(k==5){vec2 g=uv*vec2(3.,1.);float col=step(.1,fract(g.x))*step(fract(g.x),.92);float ln=step(.45,fract(uv.y*40.))*col*step(uv.y,.8)*step(.06,uv.y)*step(.3,hash(floor(vec2(g.x,uv.y*40.))+s));
  float hd=step(.84,uv.y)*step(uv.y,.95)*step(.08,uv.x)*step(uv.x,.92)*step(.4,hash(floor(vec2(uv.x*9.,1.))+s));float tf=1.-smoothstep(.002,.006,fw);
  c=vec3(.46,.44,.39)*(.8+.3*no(uv*20.+s));c=mix(c,vec3(.15,.15,.15),(ln*.5*tf+hd*.8));c*=1.-.3*smoothstep(.55,.75,fb(uv*4.+s*3.));
  c=mix(c,vec3(.31,.32,.34),smoothstep(.5,.72,fb(wp.xz*3.5+s))*.9+smoothstep(.12,.0,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*.4);}
 else if(k==6){float ed=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));if(ed<.14*fb(uv*9.+s*5.)||uv.y>.55+.4*no(vec2(uv.x*4.,s*9.)))discard;
  vec3 hu=mix(vec3(.36,.13,.09),mix(vec3(.40,.32,.14),vec3(.17,.22,.22),step(.5,fract(s*5.7))),step(.4,fract(s*3.3)));vec2 r=uv-vec2(.5,.3);
  c=mix(vec3(.45,.43,.38),hu,step(length(r),.22+.05*fract(s*9.))*.85+step(.08,uv.y)*step(uv.y,.14)*.9);c=mix(c,vec3(.10,.09,.08),step(.6,hash(floor(uv*vec2(10.,30.))+s))*step(.6,uv.y)*.5);
  c*=1.-.35*smoothstep(.45,.7,fb(uv*5.+s));}
 else if(k==7){float x=uv.x,y=uv.y;if(abs(y)>pow(max(0.,sin(3.1416*x)),.7)*.9)discard;float e=1.-abs(y)/max(.01,pow(max(0.,sin(3.1416*x)),.7)*.9);
  c=vec3(.020,.018,.016)*(1.+.6*(1.-smoothstep(.0,.06,abs(y))));c=mix(c,vec3(.33,.35,.40),(1.-smoothstep(.0,.25,e))*.55);}
 else{float b=fb(wp.xz*6.+wp.y*4.);c=vec3(.10,.10,.10)*(.6+.8*b);float li=smoothstep(.6,.68,fb(wp.xz*9.+wp.y*7.+s));c=mix(c,vec3(.25,.26,.15),li*.75);
  c*=1.-.6*(1.-smoothstep(.01,.02+fw,abs(fb(wp.xy*5.+wp.zy*3.)-.5)));float fr=smoothstep(.45,.85,n.y+.25*no(wp.xz*25.));c=mix(c,vec3(.36,.38,.42),fr*.7);
  c+=vec3(.5,.55,.6)*pow(hash(floor(wp.xz*80.+wp.y*60.)),40.)*fr*(1.-smoothstep(.01,.03,fw))*(.3+key);}
 c*=lit;if(k==2){float fr=pow(1.-max(0.,dot(n,V)),2.);c=vec3(.30,.35,.42)*(.5+.5*va.y)*(.55+.9*key*exp(-dl*.1))+vec3(.22,.25,.30)*fr+vec3(.8,.85,.95)*pow(max(0.,dot(reflect(-L,n),V)),24.)*.7;}
 if(k<2){float sd=length(wp-uTxS.xyz);c+=vec3(.75,.88,1.)*uTxS.w*exp(-sd*sd*40.)*4.;}
 vec3 e=uFP-wp;c+=uFC*exp(-dot(e,e)*.09)*(c*1.7+.012);float fog=smoothstep(3.,31.,dot(wp-eye,ff));o=vec4(mix(c,sky(-V),fog*.7),1.);}`;

const DBG={};let PP=null,vao=null,cnt=0,lastG=null,G=null,FXr=null,v3r=null,lastT=0,bT=0,spT=2,stT=0,tarT=0,wires=[],steam=[],pud=[],TXH=[0,0,-99,0],SPK=[0,-99,0,0],sparkT=-9;
const PUD=new Float32Array(24),ISL=new Float32Array(32);
const hs=s=>{let a=7;s=String(s);for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);return a>>>0};
const rnd=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};const MR=rnd(9241);
// построение сетки предметов (раз в ночь)
function build(gl,GM,W){for(const k in DBG)delete DBG[k];const N=GM.GND,HG=N.height,R=rnd(hs(N.o.seed||'x')+17),V=[],push=(p,n,u,v,k,s,w=0,ph=0,mode=0)=>V.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,k,s,w,ph,mode);
 const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
 const solid=(x,z,m=.6)=>N.edge(x,z)>m;
 // труба от a до b, k сторон; w — вес раскачки на каждом конце
 const tube=(a,b,r0,r1,sides,k,s,wa=0,wb=0,ph=0,mode=0)=>{const ax=nrm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),t1=nrm(crs(ax,Math.abs(ax[1])<.9?[0,1,0]:[1,0,0])),t2=crs(ax,t1);
  for(let i=0;i<sides;i++){const A=i/sides*6.2832,B=(i+1)/sides*6.2832,da=add3(mul(t1,Math.cos(A)),mul(t2,Math.sin(A))),db=add3(mul(t1,Math.cos(B)),mul(t2,Math.sin(B)));
   const p0=add3(a,mul(da,r0)),p1=add3(a,mul(db,r0)),p2=add3(b,mul(db,r1)),p3=add3(b,mul(da,r1)),u0=i/sides,u1=(i+1)/sides;
   push(p0,da,u0,0,k,s,wa,ph,mode);push(p1,db,u1,0,k,s,wa,ph,mode);push(p2,db,u1,1,k,s,wb,ph,mode);push(p0,da,u0,0,k,s,wa,ph,mode);push(p2,db,u1,1,k,s,wb,ph,mode);push(p3,da,u0,1,k,s,wb,ph,mode);}};
 // четырёхугольник: центр, ось вправо (полуширина), ось вверх (полувысота)
 const quad=(c,ra,ua,k,s,w=[0,0,0,0],ph=0,mode=0,uv=[[0,0],[1,0],[1,1],[0,1]])=>{const n=nrm(crs(ra,ua)),P=[add3(c,add3(mul(ra,-1),mul(ua,-1))),add3(c,add3(ra,mul(ua,-1))),add3(c,add3(ra,ua)),add3(c,add3(mul(ra,-1),ua))];
  for(const i of[0,1,2,0,2,3])push(P[i],n,uv[i][0],uv[i][1],k,s,w[i],ph,mode);};
 const box=(c,ax,ay,az,k,s)=>{for(const[f,a,b]of[[ax,az,ay],[mul(ax,-1),mul(az,-1),ay],[az,mul(ax,-1),ay],[mul(az,-1),ax,ay],[ay,ax,mul(az,-1)],[mul(ay,-1),ax,az]])quad(add3(c,f),a,b,k,s);};
 // дорога: ряды по 21 точке
 const rp=W.groups[15].p,rows=[];for(let r=0;r*63+62<rp.length;r++){const a=[rp[r*63],rp[r*63+1],rp[r*63+2]],b=[rp[r*63+60],rp[r*63+61],rp[r*63+62]];rows.push({a,b,c:mul(add3(a,b),.5)});}
 rows.sort((p,q)=>p.c[2]-q.c[2]);
 const edgeAt=(i,side)=>{const r=rows[Math.max(0,Math.min(rows.length-1,i))],e=side>0?r.b:r.a,o=side>0?r.a:r.b,d=nrm([e[0]-o[0],0,e[2]-o[2]]);return{e,d}};
 const far=(x,z)=>Math.hypot(x-3.15,z+9.4)>2.2&&Math.hypot(x,z-1.2)>2.4;
 // 13 столбы и провода
 wires=[];const side=R()<.5?1:-1;let last=null;
 for(let i=2;i<rows.length-2;){const{e,d}=edgeAt(i,side),off=1.4+R()*.6,x=e[0]+d[0]*off,z=e[2]+d[2]*off;i+=5+(R()*3|0);
  if(!solid(x,z)||!far(x,z)){last=null;continue}const y=HG(x,z)-.1,h=5.8+R()*1.2,lx=(R()-.5)*.12,lz=(R()-.5)*.12,top=[x+lx,y+h,z+lz],s=R();
  tube([x,y,z],top,.11,.085,6,0,s);const cr=nrm([-d[2],0,d[0]]),c1=add3(top,[0,-.35,0]),aL=add3(c1,mul(cr,-.75)),aR=add3(c1,mul(cr,.75));
  box(c1,mul(cr,.8),[0,.05,0],mul(nrm(d),.05),0,s);
  if(R()<.55){const pd=add3([x,y+1.4+R()*.8,z],mul(d,-.12));const fr=nrm([-d[0],0,-d[2]]);quad(pd,mul(nrm(crs([0,1,0],fr)),.2+R()*.08),[0,.27+R()*.1,0],6,R());}
  if(last){for(const[a,b]of[[last.aL,aL],[last.aR,aR]]){const sg=.35+R()*.3,ph=R()*6.28,pts=[];for(let j=0;j<=10;j++){const t=j/10;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sg*4*t*(1-t),a[2]+(b[2]-a[2])*t,Math.sin(Math.PI*t)])}
    for(let j=0;j<10;j++)tube(pts[j],pts[j+1],.022,.022,3,1,R(),pts[j][3],pts[j+1][3],ph,1);
    wires.push(pts);const ni=3+(R()*5|0);for(let j=0;j<ni;j++){const t=.08+R()*.84,jj=Math.floor(t*10),q=pts[jj],L=.08+R()*.32,ip=R()*6.28,w0=q[3];
     tube([q[0],q[1]-.01,q[2]],[q[0],q[1]-L,q[2]],.02+L*.04,.002,4,2,R(),w0,w0+L*1.6,ph,1);}}}
  last={aL,aR};}
 // 12 знаки и ограждения
 for(let n=0,tr=0;n<4&&tr<40;tr++){const i=2+(R()*(rows.length-4)|0),sd=R()<.5?1:-1,{e,d}=edgeAt(i,sd),x=e[0]+d[0]*.9,z=e[2]+d[2]*.9;if(!solid(x,z)||!far(x,z))continue;n++;
  const y=HG(x,z)-.05,h=2.0+R()*.5,s=R(),fwd=nrm([-d[0],0,-d[2]]),rt=nrm(crs([0,1,0],fwd)),lean=[(R()-.5)*.15,0,(R()-.5)*.15];
  (DBG.sign=DBG.sign||[]).push([x,z]);tube([x,y,z],add3([x,y+h,z],lean),.035,.03,5,4,s);quad(add3(add3([x,y+h-.05,z],lean),mul(fwd,.04)),mul(rt,.33),[0,.33,0],3,s);quad(add3(add3([x,y+h-.05,z],lean),mul(fwd,.035)),mul(rt,-.33),[0,.33,0],4,s);}
 for(let n=0,tr=0;n<3&&tr<40;tr++){const i=3+(R()*(rows.length-12)|0),sd=R()<.5?1:-1,s=R(),np=4+(R()*4|0);let prev=null;
  for(let j=0;j<np;j++){const{e,d}=edgeAt(i+j,sd),x=e[0]+d[0]*.6,z=e[2]+d[2]*.6;if(!solid(x,z,.3)||!far(x,z)){prev=null;continue}const y=HG(x,z);
   (DBG.fence=DBG.fence||[]).push([x,z]);box([x,y+.45,z],[.05,0,0],[0,.48,0],[0,0,.05],4,s);if(prev){for(const hh of[.55,.82]){const a=[prev[0],prev[1]+hh,prev[2]],b=[x,y+hh,z],m=mul(add3(a,b),.5),ax=mul([b[0]-a[0],b[1]-a[1],b[2]-a[2]],.5),up=[0,.07,0];quad(add3(m,mul(nrm(crs(ax,up)),.03)),ax,up,4,s);quad(add3(m,mul(nrm(crs(ax,up)),-.03)),mul(ax,-1),up,4,s);}}
   prev=[x,y,z];}if(prev)n++;}
 // 21 газеты в снегу
 for(let n=0,tr=0;n<12&&tr<80;tr++){const i=1+(R()*(rows.length-2)|0),sd=R()<.5?1:-1,{e,d}=edgeAt(i,sd),o=.3+R()*2.8,x=e[0]+d[0]*o,z=e[2]+d[2]*o;if(!solid(x,z,.4)||!far(x,z)||N.sample(N.rav,x,z)>.05)continue;n++;
  (DBG.paper=DBG.paper||[]).push([x,z]);const y=HG(x,z)+.025,a=R()*6.28,ra=[Math.cos(a)*.22,0,Math.sin(a)*.22],ua=[-Math.sin(a)*.3,0,Math.cos(a)*.3],cu=(R()-.3)*.06,s=R(),c=[x,y,z];
  quad(add3(c,mul(ua,-.5)),ra,mul(ua,.5),5,s,[0,0,0,0],0,0,[[0,0],[1,0],[1,.5],[0,.5]]);quad(add3(add3(c,mul(ua,.5)),[0,cu,0]),ra,add3(mul(ua,.5),[0,cu,0]),5,s,[0,0,0,0],0,0,[[0,.5],[1,.5],[1,1],[0,1]]);}
 // 14 чёрные листья висят на голых ветвях
 const TR=GM.TREES||[];for(const gi of[19,24]){const g=W.groups[gi];if(!g)continue;const p=g.p,nv=p.length/3;for(let n=0,tr=0;n<(gi===19?190:80)&&tr<1500;tr++){const j=R()*nv|0,x=p[j*3],y=p[j*3+1],z=p[j*3+2];if(y<2.2)continue;
  if(!TR.some(t=>Math.hypot(t[0]-x,t[1]-z)<3.2))continue;n++;const L=.07+R()*.07,a=R()*6.28,ra=[Math.cos(a)*L*.35,0,Math.sin(a)*L*.35],top=[x,y,z],ph=R()*6.28;
  quad(add3(top,[0,-L*.5-.03,0]),ra,[0,-L*.5,0],7,R(),[.03,.03,L+.03,L+.03],ph,3,[[0,-1],[0,1],[1,1],[1,-1]]);}}
 // 15 камни у пропастей
 const ic=[[0,1,.618],[0,-1,.618],[0,1,-.618],[0,-1,-.618],[1,.618,0],[-1,.618,0],[1,-.618,0],[-1,-.618,0],[.618,0,1],[-.618,0,1],[.618,0,-1],[-.618,0,-1]].map(nrm),
  F=[[0,8,4],[0,5,9],[0,4,10],[0,10,5],[0,9,8],[1,4,8],[1,9,5],[1,8,9],[1,6,4],[1,5,7],[2,10,4],[2,5,10],[2,4,6],[2,7,5],[2,6,11],[2,11,7],[3,6,1],[3,1,7],[3,11,6],[3,7,11]];
 const rocks=[];for(let tr=0;tr<900&&rocks.length<36;tr++){const x=-36+R()*58,z=-36+R()*48,e=N.edge(x,z);if(e<.06||e>.32||rocks.some(r=>Math.hypot(r[0]-x,r[1]-z)<1.4))continue;rocks.push([x,z]);DBG.rocks=rocks;
  const y=HG(x,z),sz=.14+R()*.3,sq=.5+R()*.35,s=R(),ph=[R()*6,R()*6,R()*6],bump=v=>{const k=1+.16*Math.sin(v[0]*3.1+ph[0])*Math.sin(v[1]*2.7+ph[1])+.1*Math.sin(v[2]*4.3+v[0]*2.+ph[2]);return[x+v[0]*sz*k,y+v[1]*sz*sq*k+sz*.12,z+v[2]*sz*k]};
  for(const f of F)for(const i of[f[0],f[2],f[1]]){const v=ic[i];push(bump(v),nrm([v[0],v[1]/sq,v[2]]),0,0,8,s);}}
 // 6 островки: список для шейдера стен + настоящие сосульки по краю
 ISL.fill(0);{const L=[...(N.islands||[]),...(N.steps||[]).flat()].slice(0,8);L.forEach((q,i)=>{ISL.set([q.x,q.z,q.r,1],i*4);const y=HG(q.x,q.z)-.04,n=8+(q.r*7|0);
  for(let j=0;j<n;j++){if(R()<.3)continue;const a=j/n*6.283+R()*.3,rr=q.r*(.93+R()*.1),x=q.x+Math.cos(a)*rr,z=q.z+Math.sin(a)*rr;if(N.edge(x,z)>.15)continue;const Lc=.15+R()*.7,ph=R()*6.28;
   tube([x,y,z],[x+Math.cos(a)*.03,y-Lc,z+Math.sin(a)*.03],.025+Lc*.05,.003,4,2,R(),0,Lc*.6,ph,2);}})}
 // лужи на дне оврагов (17) и места пара над бездной (11)
 pud=[];PUD.fill(0);for(let tr=0;tr<700&&pud.length<6;tr++){const x=-36+R()*58,z=-36+R()*48;if(N.sample(N.rav,x,z)<.55||pud.some(p=>Math.hypot(p[0]-x,p[1]-z)<2))continue;const r=.6+R()*.6;PUD.set([x,z,r,1],pud.length*4);pud.push([x,z,r]);}
 for(let i=pud.length;i<6;i++)PUD.set([999,999,0,0],i*4);
 steam=[];for(let tr=0;tr<1200&&steam.length<60;tr++){const x=-36+R()*58,z=-36+R()*48;if(N.edge(x,z)<-.35)steam.push([x,z]);}
 // в видеопамять один раз
 const data=new Float32Array(V);cnt=V.length/13;DBG.tris=cnt/3;if(!vao){vao=gl.createVertexArray();vao.b=gl.createBuffer()}gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vao.b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 for(const[l,s,o]of[[0,3,0],[1,3,12],[2,4,24],[3,3,40]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,52,o);gl.vertexAttribDivisor(l,0);}gl.bindVertexArray(null);}
const U={};const uloc=(gl,p,n)=>(U[n]===undefined?U[n]=gl.getUniformLocation(p,n):U[n]);
const ML=new Map();const mloc=(gl,p)=>{let l=ML.get(p);if(l===undefined){l=gl.getUniformLocation(p,'uTxK');ML.set(p,l)}return l};
return{DBG,get pud(){return pud},gH,gM,sky,lH,lB,lC,lV,lF,eH,eM,sw,wl,mB,
 // эффекты: смола, брызги, пар изо рта, искры, пар из бездны
 fx(P){const D=Math.PI/180,TAR=['#090705','#14100c'];return{
  txTar:{layers:[{sprite:'splat',mode:'ground',n:2,size:[.35,.75],life:15,color:TAR,alpha:.9,ease:9},{sprite:'drop',mode:'streak',n:10,size:[.03,.07],speed:[1.2,3.6],life:[.4,.8],gravity:9.8,drag:.5,color:TAR,stretch:.03,hemi:1,ease:1},
   P.smoke(3,[.10,.22],[.1,.4],{color:['#2b2825','#4a4540'],alpha:[.16,.28],life:[1.6,3],delay:[.2,1],hemi:1,aim:'up'})],after:[{play:'txTarSmoke',at:2.6},{play:'txTarSmoke',at:5.4},{play:'txTarSmoke',at:8.6},{play:'txTarSmoke',at:12}]},
  txTarSmoke:{hidden:1,layers:[P.smoke(2,[.08,.18],[.1,.35],{color:['#2b2825','#4a4540'],alpha:[.12,.22],life:[1.6,2.8],hemi:1,r:.25})]},
  txSplash:{layers:[{sprite:'drop',mode:'streak',n:9,size:[.02,.045],speed:[1,2.6],life:[.3,.6],gravity:9.8,drag:.6,color:['#9aa3ad','#4c545c'],stretch:.02,hemi:1,ease:1},
   P.wave(.7,['#a9b4c0','#4a535c'],.5,{alpha:.35}),P.solid('glass',4,[.02,.05],[.6,1.6],['#a9c6d6','#dcecf4'],{up:[.8,1.8]})]},
  txBreath:{layers:[P.smoke(2,[.07,.12],[.2,.55],{color:['#d6d2cb','#a6a19a'],alpha:[.24,.4],life:[.7,1.2],gravity:-.25,grow:3.2,drag:2.8,aim:'dir',spread:22*D,wind:1,turb:.2})]},
  txSpark:{layers:[P.sparks(12,[1,4],{color:['#f4fbff','#8fc4ff'],life:[.2,.6],gravity:9}),{sprite:'flash',n:1,size:[.25,.4],life:.08,color:['#f2fbff','#6fb4ff'],glow:1,bright:1.4,grow:1.3}]},
  txSteam:{layers:[P.smoke(1,[.3,.55],[.3,.9],{color:['#5a5450','#8a8078'],alpha:[.14,.24],life:[2.2,3.4],gravity:-1,grow:2,drag:1.2,aim:'up',spread:25*D,wind:1.2,turb:.3})]}}},
 cf(gl,p){let l=ML.get(p);if(l===undefined){l=gl.getUniformLocation(p,'uTxI');ML.set(p,l)}if(l)gl.uniform4fv(l,ISL)},
 geo(gl,lH,lP){if(lH)gl.uniform4fv(lH,TXH);if(lP)gl.uniform4fv(lP,PUD)},
 mon(gl,p,m){const l=mloc(gl,p);if(l)gl.uniform4f(l,m.big?1:0,m.M&&m.M.fly?1:0,((m.sd||0)*.137+m.S*.71)%1,0)},
 tar(FX,v3,p,HG){if(!FX||G&&G.T-tarT<.12)return;tarT=G?G.T:0;try{FX.play('txTar',v3(p[0],HG(p[0],p[2])+.02,p[2]))}catch(_){}},
 step(FX,v3,x,y,z){const N=G&&G.GND;if(!N||!pud.length)return;for(const q of pud)if(Math.hypot(x-q[0],z-q[1])<q[2]*.85){TXH=[x,z,G.T,1];if(FX)try{FX.play('txSplash',v3(x,y+.03,z))}catch(_){}return}},
 frame(gl,VP,GM,W,v3,prog,common){G=GM;const T=GM.T,dt=Math.min(.1,Math.max(0,T-lastT));lastT=T;
  if(GM.GND!==lastG){lastG=GM.GND;try{build(gl,GM,W)}catch(e){cnt=0;console.warn('TXL',e)}}
  const FX=GM.FX,H=GM.H;
  // 18 пар изо рта: гуще при беге и в бою
  if((bT-=dt)<0){const run=H.sp>2.2,fight=/^(A|B|C|Ar|Br)$/.test(H.st);bT=fight?.38:run?.55:1.5+MR()*.6;const f=[Math.sin(H.yaw),0,Math.cos(H.yaw)];
   try{FX.play('txBreath',v3(H.p[0]+f[0]*.17,H.p[1]+1.68,H.p[2]+f[2]*.17),{dir:v3(f[0],.1,f[2]),scale:fight||run?1.5:1})}catch(_){}}
  for(const m of GM.mons){if(m.dead||!m.o||!m.o.eyes||!m.o.eyes.length)continue;if((m._txb=(m._txb??MR()*1.5)-dt)>0)continue;const e=m.o.eyes,F=m.o.F||[1,0,0],dx=e[0][0]-H.p[0],dz=e[0][2]-H.p[2];
   m._txb=(m.atk>0?.5:1.5)+MR()*.6;if(dx*dx+dz*dz>100)continue;const ex=(e[0][0]+(e[1]||e[0])[0])/2,ey=(e[0][1]+(e[1]||e[0])[1])/2,ez=(e[0][2]+(e[1]||e[0])[2])/2,s=m.o.s||1;
   try{FX.play('txBreath',v3(ex+F[0]*.25*s,ey-.12*s,ez+F[2]*.25*s),{dir:v3(F[0],-.05,F[2]),scale:Math.min(4,.8*s*(m.atk>0?1.6:1))})}catch(_){}}
  // 13 провода искрят
  if((spT-=dt)<0&&wires.length){spT=1.6+MR()*3.5;const w=wires[MR()*wires.length|0],q=w[2+(MR()*7|0)];if(Math.hypot(q[0]-H.p[0],q[2]-H.p[2])<22){SPK=[q[0],q[1],q[2],1];sparkT=T;try{FX.play('txSpark',v3(q[0],q[1],q[2]))}catch(_){}}}
  SPK[3]=Math.max(0,1-(T-sparkT)*5)*(.6+.4*Math.sin(T*90));
  // 11 клочья пара тянутся вверх из бездны
  if((stT-=dt)<0&&steam.length){stT=1.4;for(let i=0;i<6;i++){const q=steam[MR()*steam.length|0];if(Math.hypot(q[0]-H.p[0],q[1]-H.p[2])<11){try{FX.play('txSteam',v3(q[0],(GM.GND.o.base(q[0],q[1])||0)-3-MR()*3,q[1]))}catch(_){}break}}}
  // предметы — один вызов отрисовки
  if(!cnt)return;if(!PP){PP=prog(PV,'#version 300 es\n'+common+PF);PP.__uid=77}GM.shared(PP);gl.uniform4fv(uloc(gl,PP,'uTxS'),SPK);
  {const F=FX.light;gl.uniform3f(uloc(gl,PP,'uFP'),F.position.x,F.position.y,F.position.z);gl.uniform3fv(uloc(gl,PP,'uFC'),GM.FLC())}
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,cnt);gl.bindVertexArray(null);}};
})();
