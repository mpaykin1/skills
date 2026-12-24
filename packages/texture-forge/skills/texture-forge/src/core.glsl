// ===== Кузница текстур · ядро (texture-forge core) =====
// Всё считает видеокарта. Узоры в локальных координатах предмета (не ползут).
// Мелкие узоры гаснут по размеру пикселя (fwidth) -> без ряби и муара.
// Хеш: pcg3d (Jarzynski & Olano, JCGT 2020, алгоритм из статьи).
// Идея градиентного шума и бампа без касательных — общеизвестные приёмы
// (Perlin 2002, Mikkelsen 2010). Код написан заново; лицензии источников — references/LICENZII.md.
uniform float uTfTime;
uniform float uTfSeed;          // зерно предмета
uniform vec4 uTfP0, uTfP1;        // параметры рецепта из зерна
uniform vec3 uTfC0, uTfC1, uTfC2;   // палитра из зерна
uniform vec4 uTfW0;             // износ: сколы, трещины, грязь/копоть, осыпание
uniform vec4 uTfW1;             // износ: кровь, когти, плесень, ржавые потёки
uniform int uTfLive;            // битовая маска живых хоррор-текстур
uniform vec4 uTfLv;             // x прогресс «пока не смотрят», y сколько смотрят, z после прохода, w строка текста
uniform vec4 uTfTouch;          // xyz точка касания (локально), w время с касания
uniform vec4 uTfSteps[8];       // xz шаги (локально пола), w возраст шага, сек
uniform sampler2D uTfText;      // строки надписей (белым по чёрному, с мипмапами)
uniform vec2 uTfTxt;            // центр надписи на поверхности (0,0 = место из зерна)

// Рабочие копии чисел рецепта. По умолчанию берутся из uniform (tfUse), но шейдер игры может задать их сам
// на каждый предмет/экземпляр (tfVary): тысяча домов из одного материала — тысяча разных стен без единой строки JS.
float tfSeed;vec4 tfP0,tfP1;vec3 tfC0,tfC1,tfC2;
void tfUse(){tfSeed=uTfSeed;tfP0=uTfP0;tfP1=uTfP1;tfC0=uTfC0;tfC1=uTfC1;tfC2=uTfC2;}
struct TFs { vec2 p; vec3 lp; vec3 n; float fw; float wall; float y; float beam; float ecc; float look; };
// Дальность: при s.fw больше этих чисел (метров на пиксель) мелкие слои не считаются вовсе — экономия вдали
#ifndef TF_FAR_WEAR
#define TF_FAR_WEAR .03
#endif
#ifndef TF_FAR_LIVE
#define TF_FAR_LIVE .06
#endif
struct TFm { vec3 c; float r; float m; float h; float wet; vec3 e; float a; };

uvec3 tfPcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 tfH3(vec3 p){return vec3(tfPcg(uvec3(ivec3(floor(p))+ivec3(1048576))))*(1./4294967296.);}
vec3 tfH(vec2 c,float s){return tfH3(vec3(c,s));}
float tfS(float k){return fract(sin(k*12.9898+tfSeed*78.233)*43758.5453);} // число из зерна (для констант)

// градиентный шум 2D, примерно [-1..1]
float tfN(vec2 p,float s){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 vec2 a=tfH(i,s).xy*2.-1.,b=tfH(i+vec2(1,0),s).xy*2.-1.,c=tfH(i+vec2(0,1),s).xy*2.-1.,d=tfH(i+1.,s).xy*2.-1.;
 return 1.6*mix(mix(dot(a,f),dot(b,f-vec2(1,0)),u.x),mix(dot(c,f-vec2(0,1)),dot(d,f-1.),u.x),u.y);}
// значение-шум 0..1 (дешевле)
float tfV(vec2 p,float s){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
 return mix(mix(tfH(i,s).x,tfH(i+vec2(1,0),s).x,u.x),mix(tfH(i+vec2(0,1),s).x,tfH(i+1.,s).x,u.x),u.y);}
// фрактальный шум с гашением мелких октав по размеру пикселя fw (в тех же единицах, что p)
// TF_LITE (glsl({lite:true})): первый кадр — не больше 3 октав шума и клетки в один проход
float tfF(vec2 p,float s,int oc,float fw){float a=.5,r=0.;
#ifdef TF_LITE
 oc=min(oc,3);
#endif

 for(int i=0;i<7;i++){if(i>=oc||fw>.6)break;r+=a*tfN(p,s+float(i)*17.)*(1.-smoothstep(.25,.6,fw));p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;fw*=2.;a*=.5;}return r;}
float tfF01(vec2 p,float s,int oc,float fw){return clamp(tfF(p,s,oc,fw)*.75+.5,0.,1.);}
// клеточный шум: x=до центра, y=до края клетки, zw=номер клетки
vec4 tfVor(vec2 p,float s,float jit){vec2 n=floor(p),f=fract(p),mr=vec2(0),mg=vec2(0);float md=8.;
#ifdef TF_LITE
 float m2=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.5+(tfH(n+g,s).xy-.5)*jit-f;float d=dot(r,r);if(d<md){m2=md;md=d;mg=g;}else if(d<m2)m2=d;}
 return vec4(sqrt(md),(sqrt(m2)-sqrt(md))*.5,n+mg);
#endif

 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.5+(tfH(n+g,s).xy-.5)*jit-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 float ed=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(i,j),r=g+.5+(tfH(n+g,s).xy-.5)*jit-f;vec2 dd=r-mr;if(dot(dd,dd)>1e-6)ed=min(ed,dot(.5*(mr+r),normalize(dd)));}
 return vec4(sqrt(md),ed,n+mg);}
// линия без ряби: d расстояние, w полуширина, fw размер пикселя. Тонкая линия бледнеет, а не мигает.
float tfLn(float d,float w,float fw){float aa=max(fw,1e-6),we=max(w,aa*.5);return clamp((we-d)/aa+.5,0.,1.)*(w/we);}
// гладкая ступень с учётом пикселя
float tfSt(float e,float x,float fw){return clamp((x-e)/max(fw,1e-6)+.5,0.,1.);}
float tfCap(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float tfSmin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
mat2 tfRot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// отпечаток ладони (~19 см), ладонь в 0, пальцы вверх. <0 внутри
float tfHand(vec2 q){float d=length((q-vec2(0.,-.015))*vec2(1.,.82))-.043;
 d=tfSmin(d,tfCap(q,vec2(-.038,-.012),vec2(-.083,.03),.012),.012);
 d=tfSmin(d,tfCap(q,vec2(-.024,.028),vec2(-.03,.098),.0095),.008);
 d=tfSmin(d,tfCap(q,vec2(-.004,.032),vec2(-.005,.113),.0098),.008);
 d=tfSmin(d,tfCap(q,vec2(.016,.03),vec2(.021,.103),.0094),.008);
 d=tfSmin(d,tfCap(q,vec2(.033,.02),vec2(.045,.077),.0082),.008);return d;}
// бамп без касательных: возмущает нормаль по высоте h (метры)
vec3 tfBump(vec3 pos,vec3 n,float h){vec3 dx=dFdx(pos),dy=dFdy(pos),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
 vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g*1.);}
// координаты поверхности из локальной точки и нормали (стены: вдоль стены и вверх; пол: xz)
vec2 tfPlanar(vec3 lp,vec3 ln,out float wall){vec3 a=abs(ln);wall=step(a.y,max(a.x,a.z));
 return wall>.5?(a.x>a.z?vec2(lp.z*sign(ln.x)*-1.,lp.y):vec2(lp.x*sign(ln.z),lp.y)):lp.xz;}
vec3 tfHsv(vec3 c){vec4 K=vec4(1.,2./3.,1./3.,3.);vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www);return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y);}
