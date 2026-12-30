// ===== Кузница изгибов: шейдеры =====
// Поле патча (квадрат RES×RES в своей плоскости):
//   sdf  — расстояние до контура (минус внутри), считается по отрезкам на видеокарте (ровный край при любом увеличении)
//   src  — штрихи: r выпуклость, g впадина, b гребень-складка, a ложбинка-складка (смешивание MAX, без двойного счёта на стыках)
//   sol  — решение уравнения Пуассона многосеткой Якоби: r надувание всего контура (Monster Mash: Δf=-c, f=0 на краю),
//          g мягкие гребни из штрихов, b высота из рисунка (Δh = div G), a купола частей фигуры
//   tgt  — итоговые высоты: r перед, g зад
const SH={};
SH.SDF=`uniform highp sampler2D uSeg;uniform int uN;in vec2 vUv;out vec4 o;
void main(){float d=1e9;int c=0;vec2 p=vUv;
 for(int i=0;i<2048;i++){if(i>=uN)break;vec4 s=texelFetch(uSeg,ivec2(i&511,i>>9),0);vec2 a=s.xy,b=s.zw,ab=b-a,ap=p-a;
  float t=clamp(dot(ap,ab)/max(dot(ab,ab),1e-12),0.,1.);vec2 q=ap-ab*t;d=min(d,dot(q,q));
  if((a.y>p.y)!=(b.y>p.y)){float x=a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y);if(x>p.x)c++;}}
 float s=sqrt(d);o=vec4((c&1)==1?-s:s,0,0,1);}`;
// штрих: экземпляр = отрезок (u0,v0,u1,v1), квадрат вокруг него
SH.VS_BRUSH=`layout(location=0) in vec2 corner;layout(location=1) in vec4 seg;uniform float uW;out vec2 vP;flat out vec4 vSeg;
void main(){vec2 a=seg.xy,b=seg.zw,d=b-a;float l=length(d);vec2 t=l>1e-6?d/l:vec2(1,0),n=vec2(-t.y,t.x);
 vec2 p=mix(a,b,corner.x)+t*(corner.x*2.-1.)*uW+n*corner.y*uW;vP=p;vSeg=seg;gl_Position=vec4(p*2.-1.,0,1);}`;
SH.FS_BRUSH=`in vec2 vP;flat in vec4 vSeg;uniform float uW;uniform vec4 uCh;uniform float uSharp;out vec4 o;
void main(){vec2 a=vSeg.xy,b=vSeg.zw,ab=b-a,ap=vP-a;float t=clamp(dot(ap,ab)/max(dot(ab,ab),1e-12),0.,1.);float d=length(ap-ab*t)/uW;
 float v=uSharp>.5?max(0.,1.-d):exp(-d*d*4.);o=uCh*v;}`;
// Якоби: одна итерация на уровне сетки; первая итерация уровня читает грубый уровень (линейная выборка = продолжение решения)
SH.JACOBI=`uniform sampler2D uPrev,uSdf,uSrc,uImg,uPart;uniform vec2 uTx;uniform float uLod,uH2,uC,uRidge,uHasImg,uHasPart;in vec2 vUv;out vec4 o;
void main(){float s=texture(uSdf,vUv).r;if(s>=0.){o=vec4(0);return;}
 vec4 L=texture(uPrev,vUv-vec2(uTx.x,0.)),R=texture(uPrev,vUv+vec2(uTx.x,0.)),D=texture(uPrev,vUv-vec2(0.,uTx.y)),U=texture(uPrev,vUv+vec2(0.,uTx.y));
 vec4 sm=L+R+D+U;vec4 sr=textureLod(uSrc,vUv,uLod);
 float dv=0.;if(uHasImg>.5){vec2 gx1=textureLod(uImg,vUv+vec2(uTx.x,0.),uLod).xy,gx0=textureLod(uImg,vUv-vec2(uTx.x,0.),uLod).xy,gy1=textureLod(uImg,vUv+vec2(0.,uTx.y),uLod).xy,gy0=textureLod(uImg,vUv-vec2(0.,uTx.y),uLod).xy;
  dv=(gx1.x-gx0.x)/(2.*uTx.x)+.35*(gy1.y-gy0.y)/(2.*uTx.y);}
 float pm=1.;if(uHasPart>.5)pm=step(.02,textureLod(uPart,vUv,0.).r);
 o.r=(sm.r+uH2*uC)*.25;o.g=(sm.g+uH2*uRidge*(sr.r-sr.g))*.25;o.b=(L.b+R.b+.35*(D.b+U.b)-uH2*dv)/2.7;o.a=pm*(sm.a+uH2*uC)*.25;}`;
SH.COPY=`uniform sampler2D uT;in vec2 vUv;out vec4 o;void main(){o=texture(uT,vUv);}`;
// сборка высот: надувание + гребни + складки + рисунок + изгиб листа
SH.COMBINE=`uniform sampler2D uSol,uSdf,uSrc;uniform float uInfl,uBack,uSheet,uFold,uImgK,uPartK,uFront;uniform vec4 uBend[6];uniform float uBendA[6];uniform int uNB;in vec2 vUv;out vec4 o;
void main(){float s=texture(uSdf,vUv).r;vec4 S=texture(uSol,vUv),B=textureLod(uSrc,vUv,0.);
 float infl=sqrt(max(S.r,0.))*uInfl+sqrt(max(S.a,0.))*uPartK;
 float rim=smoothstep(0.,.035,-s);
 float det=S.g*1.0+(B.b-B.a)*uFold*rim+S.b*uImgK;
 float bend=0.;for(int i=0;i<6;i++){if(i>=uNB)break;vec4 l=uBend[i];vec2 d=l.zw-l.xy;vec2 n=normalize(vec2(-d.y,d.x)+1e-6);float q=dot(vUv-l.xy,n);bend+=uBendA[i]*(sqrt(q*q+.0036)-.06);}
 float f=bend+infl*(uSheet>.5?.3:1.)+det+uFront;float b=bend-infl*uBack;
 f=max(f,b+.0015*rim);o=vec4(f,uSheet>.5?f:b,s,1);}`;
SH.MORPH=`uniform sampler2D uA,uB;uniform float uK;in vec2 vUv;out vec4 o;void main(){o=mix(texture(uA,vUv),texture(uB,vUv),uK);}`;
// поверхность патча: сетка, два экземпляра (перед/зад); вершины снаружи контура прилипают к краю по градиенту расстояния
// v1.1 слой «Оживить»: линейное смешивание костей (LBS) в вершинном шейдере; веса — 4 текстуры по 4 кости, до 16 костей на патч
SH.SKIN=`uniform sampler2D uW0,uW1,uW2,uW3;uniform mat4 uB[16];uniform float uSkin;
mat4 skinM(vec2 q){vec4 w[4];w[0]=texture(uW0,q);w[1]=texture(uW1,q);w[2]=texture(uW2,q);w[3]=texture(uW3,q);mat4 M=mat4(0.);float s=0.;
 for(int i=0;i<16;i++){float x=w[i>>2][i&3];if(x>.004){M+=x*uB[i];s+=x;}}return s>.01?M*(1./s):mat4(1.);}
`;
SH.VS_PATCH=`layout(location=0) in vec2 g;${SH.SKIN}uniform sampler2D uTear;out float vTear;out vec3 vRest;uniform sampler2D uDisp,uSdf;uniform vec3 uO,uR,uU,uN;uniform float uS,uT,uCell,uSheet,uSeed;uniform mat4 uVP;
out vec3 vW;out vec3 vNrm;out vec2 vQ;out float vSd;out float vSide;out float vH;
float sd(vec2 p){return texture(uSdf,p).r;}
void main(){int side=gl_InstanceID;vec2 q=g;float s=sd(q);vSd=s;
 if(s>0.){float e=uCell*.5;vec2 gr=vec2(sd(q+vec2(e,0))-sd(q-vec2(e,0)),sd(q+vec2(0,e))-sd(q-vec2(0,e)));q-=normalize(gr+1e-7)*s;}
 float e=uCell;vec4 D=texture(uDisp,q);float z=side==0?D.r:D.g;
 float zx=(side==0?texture(uDisp,q+vec2(e,0)).r-texture(uDisp,q-vec2(e,0)).r:texture(uDisp,q+vec2(e,0)).g-texture(uDisp,q-vec2(e,0)).g)/(2.*e);
 float zy=(side==0?texture(uDisp,q+vec2(0,e)).r-texture(uDisp,q-vec2(0,e)).r:texture(uDisp,q+vec2(0,e)).g-texture(uDisp,q-vec2(0,e)).g)/(2.*e);
 float br=1.+.018*sin(uT*1.25+uSeed)+.008*sin(uT*2.1+q.x*5.+q.y*3.+uSeed);
 z*=br;vH=(D.r-D.g)*br;
 vec3 W=uO+uR*(q.x-.5)*uS+uU*(q.y-.5)*uS+uN*z*uS;
 vec3 n=normalize(cross(uR+uN*zx,uU+uN*zy));if(side==1)n=-n;
 vRest=W;vTear=-1.;if(uSkin>.5){mat4 M=skinM(q);W=(M*vec4(W,1)).xyz;n=normalize(mat3(M)*n);vTear=texture(uTear,q).r;}
 vW=W;vNrm=n;vQ=q;vSide=float(side);gl_Position=uVP*vec4(W,1);}`;
SH.FS_PATCH=`in float vTear;in vec3 vRest;in vec3 vW;in vec3 vNrm;in vec2 vQ;in float vSd;in float vSide;in float vH;uniform vec3 uEye,uCol,uFog;uniform float uT,uCell,uFogD,uFlash,uPick,uId;uniform vec3 uO;out vec4 o;
float h1(float x){return fract(sin(x)*43758.5453);}
void main(){if(vSd>uCell*.7)discard;
 if(vTear>-.5){float st=length(cross(dFdx(vW),dFdy(vW)))/max(length(cross(dFdx(vRest),dFdy(vRest))),1e-12);if(st>(vTear>.05?2.:4.))discard;}// растяжение площади: жёсткий поворот = 1, перепонка ≫ 1
 if(uPick>.5){o=vec4(vW,uId+1.+vSide*.25);return;}
 vec3 n=normalize(vNrm);if(!gl_FrontFacing)n=-n;vec3 V=normalize(uEye-vW);if(dot(n,V)<0.)n=normalize(n+V*(-dot(n,V)*1.02));
 vec3 Lk=normalize(vec3(-.55,.75,.5)),Lr=normalize(vec3(.7,.25,-.65));
 float wrap=pow(dot(n,Lk)*.5+.5,1.7),rim=pow(1.-max(dot(n,V),0.),2.6),bk=max(dot(n,Lr),0.);
 float sp=pow(max(dot(n,normalize(Lk+V)),0.),36.)*.45;
 float ao=smoothstep(-.02,.16,vH);vec3 base=uCol*(.045+1.3*pow(wrap,1.35)*vec3(1.,.92,.8))*(.55+.45*ao)+vec3(.15,.45,.6)*bk*.3+vec3(.25,.85,1.)*rim*.38+sp*vec3(1.,.9,.75);
 // светящиеся линии по поверхности (как штриховка на эскизе), по ним бежит медленная волна
 float x=vQ.y*28.,w=fwidth(x);float ln=1.-smoothstep(.0,1.,abs(fract(x)-.5)/max(w,1e-4)-.5);
 float x2=vQ.x*28.,w2=fwidth(x2);float ln2=1.-smoothstep(.0,1.,abs(fract(x2)-.5)/max(w2,1e-4)-.5);
 float wave=.5+.5*sin(vQ.x*9.-uT*1.6+vQ.y*3.);
 base+=vec3(.35,.85,1.)*(ln*.10*(.45+wave)+ln2*.035)*(.4+rim);
 base+=vec3(1.,.55,.25)*uFlash*rim;
 float dist=length(uEye-vW);float fg=1.-exp(-dist*uFogD);
 o=vec4(mix(base,uFog,fg*.85),1);}`;
// светящиеся ленты штрихов: лежат на поверхности (высота берётся из поля) или на экране, если патча ещё нет
SH.VS_RIB=`${SH.SKIN}layout(location=0) in vec2 corner;layout(location=1) in vec4 seg;layout(location=2) in vec2 meta;
uniform sampler2D uDisp,uTear;uniform vec3 uO,uR,uU,uN;uniform float uS,uScreen,uW,uT;uniform mat4 uVP;uniform vec2 uView;out float vSide;out float vKind;out float vAge;
vec3 gR,gW;
vec4 P(vec2 q){if(uScreen>.5)return vec4(q,0,1);vec4 D=texture(uDisp,q);float z=meta.x<.5?(D.r+D.g)*.5:D.r+.006;vec3 W=uO+uR*(q.x-.5)*uS+uU*(q.y-.5)*uS+uN*z*uS;gR=W;if(uSkin>.5)W=(skinM(q)*vec4(W,1)).xyz;gW=W;return uVP*vec4(W,1);}
void main(){vec4 a=P(seg.xy);vec3 ra=gR,wa=gW;vec4 b=P(seg.zw);
 // разрыв: отрезок ленты через место, где части только касаются, не тянется нитью
 if(uSkin>.5&&length(gW-wa)>(max(texture(uTear,seg.xy).r,texture(uTear,seg.zw).r)>.05?2.:3.5)*length(gR-ra)+.002*uS){gl_Position=vec4(2,2,2,1);vSide=0.;vKind=0.;vAge=0.;return;}
vec2 sa=a.xy/a.w,sb=b.xy/b.w;vec2 d=(sb-sa)*uView;float l=length(d);vec2 n=l>1e-5?vec2(-d.y,d.x)/l:vec2(0,1);
 vec4 c=mix(a,b,corner.x);c.xy+=n/uView*corner.y*uW*c.w;if(uScreen<.5)c.z-=.0006*c.w;vSide=corner.y;vKind=meta.x;vAge=meta.y;gl_Position=c;}`;
SH.FS_RIB=`in float vSide;in float vKind;in float vAge;uniform float uT,uA;out vec4 o;
void main(){vec3 c=vKind<.5?vec3(.35,.9,1.):vKind<1.5?vec3(1.,.55,.2):vKind<2.5?vec3(.25,.55,1.):vKind<3.5?vec3(1.,.3,.7):vKind<4.5?vec3(.65,.35,1.):vec3(.3,1.,.6);
 float g=exp(-vSide*vSide*5.);float fresh=exp(-max(uT-vAge,0.)*1.2);float a=uA*(vKind<.5?.35:.55)+fresh*.9;o=vec4(c*g*a,1);}`;
// фон: туман, далёкие огни, пол с кругами
SH.BG=`uniform mat4 uIVP;uniform vec3 uEye;uniform float uT,uFloor;uniform vec3 uCtr;in vec2 vUv;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
void main(){vec4 q=uIVP*vec4(vUv*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w-uEye);
 float y=d.y;vec3 sky=mix(vec3(.035,.05,.09),vec3(.02,.025,.05),smoothstep(-.1,.6,y));
 sky+=vec3(.08,.22,.3)*exp(-abs(y-.02)*9.)*.55;
 float az=atan(d.x,d.z);float f=fbm(vec2(az*2.5+uT*.012,y*6.-uT*.02));sky+=vec3(.05,.12,.16)*f*smoothstep(.5,-.1,y);
 vec2 gc=vec2(az*40.,y*60.);vec2 ci=floor(gc);float st=h(ci);if(st>.985&&y>.02){vec2 fp=fract(gc)-.5;float tw=.6+.4*sin(uT*(1.+st*3.)+st*40.);sky+=vec3(1.,.7,.45)*exp(-dot(fp,fp)*30.)*tw*.5;}
 if(d.y<-.001){float t=(uFloor-uEye.y)/d.y;vec3 P=uEye+d*t;vec2 r=P.xz-uCtr.xz;float R=length(r);
  float ring=exp(-pow(fract(R*2.2-uT*.05)-.5,2.)*180.)*exp(-R*.35);float glow=exp(-R*R*.5);
  vec3 fl=vec3(.02,.03,.05)+vec3(.12,.4,.55)*ring*.35+vec3(.25,.18,.12)*glow*.25;
  float fog=1.-exp(-t*.12);sky=mix(fl,sky,clamp(fog,0.,1.));}
 o=vec4(sky,1);}`;
SH.VS_DUST=`layout(location=0) in vec3 s;uniform mat4 uVP;uniform float uT,uPx;uniform vec3 uCtr;out float vA;
void main(){vec3 p=uCtr+(s-.5)*vec3(9.,5.,9.);p.y+=mod(uT*.05*(.3+s.x)+s.y*5.,5.)-2.5-(s.y-.5)*5.;p.x+=sin(uT*.21+s.z*20.)*.25;p.z+=cos(uT*.17+s.x*17.)*.25;
 vec4 c=uVP*vec4(p,1);gl_Position=c;gl_PointSize=clamp(uPx*(1.2+s.z*2.)/c.w,1.,9.);vA=(.25+.75*s.x)*smoothstep(12.,2.,c.w);}`;
SH.FS_DUST=`in float vA;out vec4 o;void main(){vec2 c=gl_PointCoord-.5;float g=exp(-dot(c,c)*14.);o=vec4(vec3(.5,.75,1.)*g*vA*.35,1);}`;
// рисунок, из которого строится форма: на плоскости в мире, чернила светятся, лист тает
SH.VS_IMG=`layout(location=0) in vec2 p;uniform mat4 uVP;uniform vec3 uO,uR,uU;uniform vec2 uWH;out vec2 vUv;
void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);vec3 W=uO+uR*p.x*uWH.x*.5+uU*p.y*uWH.y*.5;gl_Position=uVP*vec4(W,1);}`;
SH.FS_IMG=`uniform sampler2D uImg;uniform float uA,uPaper;in vec2 vUv;out vec4 o;void main(){vec3 c=texture(uImg,vUv).rgb;float l=dot(c,vec3(.3,.59,.11));float ink=clamp((uPaper-l)/(uPaper*.8),0.,1.);
 o=vec4(vec3(.35,.85,1.)*ink*uA*1.4+vec3(.9,.85,.75)*uA*.06,1);}`;
// разбор рисунка на видеокарте
// доводчик, шаг 1: лист выравнивается по местной яркости (тень от руки и телефона уходит), чернила = насколько темнее листа
SH.INK=`uniform sampler2D uImg;uniform float uLp;in vec2 vUv;out vec4 o;float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){float l=L(texture(uImg,vUv).rgb);float p=0.;for(int i=0;i<5;i++){vec2 d=vec2(i==1?.06:i==2?-.06:0.,i==3?.06:i==4?-.06:0.);p=max(p,L(textureLod(uImg,vUv+d,uLp).rgb));}
 p=max(max(p*1.1,l),.25);o=vec4(clamp((p-l)/(p*.8),0.,1.),0,0,1);}`;
// доводчик, шаг 2: замыкание жирных линий (расширить, затем сузить) — разрывы контура срастаются
SH.MORPHO=`uniform sampler2D uT;uniform vec2 uTx;uniform float uR,uMax;in vec2 vUv;out vec4 o;void main(){float m=uMax>.5?0.:1e3;int R=int(uR);
 for(int i=-6;i<=6;i++)for(int j=-6;j<=6;j++){if(abs(i)>R||abs(j)>R||i*i+j*j>R*R+1)continue;float v=texture(uT,vUv+vec2(i,j)*uTx).r;m=uMax>.5?max(m,v):min(m,v);}o=vec4(m,0,0,1);}`;
// доводчик, шаг 3 (картинка «стало»): чистый лист, жирный замкнутый контур, достроенная сетка по форме частей
SH.FINISH=`uniform sampler2D uSdf,uSol,uInk,uConf;uniform vec4 uAff;uniform float uAxis;in vec2 vUv;out vec4 o;
void main(){vec2 p=uAff.xy+vUv*uAff.zw;float ink=texture(uInk,p).r,cf=texture(uConf,p).y;float s=texture(uSdf,vUv).r;vec4 S=texture(uSol,vUv);
 vec3 c=vec3(.965,.955,.93);if(s<0.){c=mix(c,vec3(.15),ink*.8);
  float h=sqrt(max(S.r,0.))+sqrt(max(S.a,0.))*.5;vec2 ax=vec2(cos(uAxis),sin(uAxis));vec2 q=vec2(dot(vUv,ax),dot(vUv,vec2(-ax.y,ax.x)));
  float a=q.y*36.+h*14.,b=q.x*36.;float la=1.-smoothstep(.0,1.2,abs(fract(a)-.5)/fwidth(a)),lb=1.-smoothstep(0.,1.2,abs(fract(b)-.5)/fwidth(b));
  float need=1.-smoothstep(.08,.3,cf);c=mix(c,vec3(.1,.42,.5),max(la,lb*.6)*need*.75);}
 float band=smoothstep(.009,.004,abs(s+.004));c=mix(c,vec3(.04),band);o=vec4(c,1);}`;
SH.BLUR=`uniform sampler2D uT;uniform vec2 uD;uniform float uSig;in vec2 vUv;out vec4 o;void main(){vec4 s=vec4(0);float w=0.;for(int i=-12;i<=12;i++){float x=float(i);float k=exp(-x*x/(2.*uSig*uSig));s+=texture(uT,vUv+uD*x)*k;w+=k;}o=s/w;}`;
// признаки линий: тонкие почти горизонтальные (форма), косые короткие (тень)
SH.FEAT=`uniform sampler2D uInk,uThick;uniform vec2 uTx;uniform float uThr;in vec2 vUv;out vec4 o;
float th(vec2 p){float k=texture(uThick,p).r;return texture(uInk,p).r*(1.-smoothstep(uThr*.55,uThr*.85,k));}
void main(){float gx=(th(vUv+vec2(uTx.x,0))-th(vUv-vec2(uTx.x,0)))*.5,gy=(th(vUv+vec2(0,uTx.y))-th(vUv-vec2(0,uTx.y)))*.5;
 float ax=abs(gx),ay=abs(gy);float hw=step(ax*2.,ay);float r=ax/max(ay,1e-6);float dw=step(.45,r)*step(r,2.2);
 o=vec4(gy*gy*hw,gx*gy*hw,(gx*gx+gy*gy)*dw,(gx*gx+gy*gy));}`;
// наклон линий → G (поле градиента высоты); высокие частоты относительно крупного среднего
SH.SLOPE=`uniform sampler2D uF;in vec2 vUv;out vec4 o;void main(){vec4 f=texture(uF,vUv);float s=-f.g/max(f.r,1e-7);float c=f.r/(f.r+.25*f.a+1e-7);float sh=f.b/(f.a+1e-7);float e=step(1e-6,f.a);o=vec4(s*c*e,c*e,sh*e,e);}`;
SH.GFIELD=`uniform sampler2D uS;uniform float uLod,uBeta;in vec2 vUv;out vec4 o;void main(){vec4 a=texture(uS,vUv),L=textureLod(uS,vUv,uLod);
 float s=a.x/max(a.y,1e-4),sL=L.x/max(L.y,1e-4);float c=clamp(a.y*1.6,0.,1.);float shL=L.z/max(L.w,1e-4),sh=a.z/max(a.w,1e-4);
 float gu=-(s-sL)*c;float gsh=-uBeta*(sh-shL)*step(.01,a.w);o=vec4(gu+gsh*.7071,-gsh*.7071,0,1);}`;
// поле G из картинки → в координаты патча (картинка: y вниз; патч: v вверх; знаки уже учтены в GFIELD)
SH.RESAMPLE=`uniform sampler2D uT;uniform vec4 uAff;in vec2 vUv;out vec4 o;void main(){vec2 p=uAff.xy+vUv*uAff.zw;o=(p.x<0.||p.y<0.||p.x>1.||p.y>1.)?vec4(0):texture(uT,p);}`;
SH.GRES=`uniform sampler2D uT,uSdf;uniform vec4 uAff;uniform float uFade;in vec2 vUv;out vec4 o;void main(){vec2 p=uAff.xy+vUv*uAff.zw;float s=texture(uSdf,vUv).r;vec4 g=(p.x<0.||p.y<0.||p.x>1.||p.y>1.)?vec4(0):texture(uT,p);o=vec4(clamp(g.xy,-.8,.8)*smoothstep(uFade*.25,uFade,-s),0,1);}`;
SH.DOWN8=`uniform sampler2D uT;uniform vec2 uTx;in vec2 vUv;out vec4 o;void main(){float m=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)m=max(m,texture(uT,vUv+vec2(i,j)*uTx*.5).r);float k=texture(uT,vUv).g;o=vec4(m,k,0,1);}`;
// запекание для экспорта: два значения по 16 бит в RGBA8
SH.BAKE=`uniform sampler2D uDisp,uSdf;uniform float uMode;in vec2 vUv;out vec4 o;vec2 pk(float v){v=clamp(v,0.,1.)*65535.;return vec2(floor(v/256.),mod(floor(v),256.))/255.;}
void main(){vec4 D=texture(uDisp,vUv);float s=texture(uSdf,vUv).r;if(uMode<.5)o=vec4(pk((D.r+2.)/4.),pk((D.g+2.)/4.));else o=vec4(pk((s+1.)/2.),0,0);}`;
SH.BRIGHT=`uniform sampler2D uT;in vec2 vUv;out vec4 o;void main(){vec3 c=texture(uT,vUv).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.55,1.,l)*1.3,1);}`;
SH.POST=`uniform sampler2D uS,uBl;uniform float uT,uAb,uGrain,uGl,uBloom;uniform vec2 uRes;in vec2 vUv;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 uv=vUv;float row=floor(uv.y*70.);float gg=step(.82,h(vec2(row,floor(uT*18.))))*uGl;uv.x+=(h(vec2(row,floor(uT*30.)))-.5)*.04*gg;
 vec2 c=uv-.5;float r2=dot(c,c);vec2 off=c*r2*uAb;
 vec3 col=vec3(texture(uS,uv+off).r,texture(uS,uv).g,texture(uS,uv-off).b);col+=texture(uBl,uv).rgb*uBloom;
 col*=mix(1.,smoothstep(.85,.2,length(c*vec2(1.,.85))),.75);
 col=col*(1.+col*.12)/(1.+col);col=pow(col,vec3(.92));
 col+=(h(vUv*uRes+fract(uT*7.))-.5)*uGrain;o=vec4(col,1);}`;
