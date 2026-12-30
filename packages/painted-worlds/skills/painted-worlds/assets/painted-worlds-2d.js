/* =====================================================================
   Painted Worlds — слой «картина» для любой игры (свой код, MIT).
   Подключение:
     Three.js-игра:  const L = PaintedWorlds.attachThree({THREE, renderer, onRenderer:r=>R=r});
     любая canvas-игра (2D/WebGL/ASCII): const L = PaintedWorlds.attachCanvas(canvas);
   Дальше: L.setStyle('impasto'), L.setPalette('starry'), L.setEnabled(false/true).
   Всё рисует видеокарта (2 прохода + копия), никаких пиксельных циклов на CPU.
   Приёмы взяты из разбора эталона Painted Worlds (код эталона не копировался).
   Хэш — «Hash without Sine» (Dave Hoskins, MIT). Шум simplex — webgl-noise
   (Ian McEwan, Stefan Gustavson, Ashima Arts, MIT) — включается только для стилей,
   которым он нужен (реестр LIBS).
   ===================================================================== */
(function (root) {
'use strict';

/* ---------- 17 стилей (имена эталона) — свои параметры ----------
 k  — шаг фильтра Кувахары (сколько пикселей между пробами, 0 — без него)
 cell — размер мазка (px при высоте экрана 1080), 0 — мазков нет
 asp — длина мазка к ширине, cov — сколько мазков покрывает подмалёвок
 brush: 0 круглая, 1 плоская, 2 мазок-клякса, 3 точка, 4 заливка-акварель, 5 мастихин, 6 травинка
 mode: 0 мазки, 1 точки, 2 штрихи, 3 мозаика, 4 золото, 5 ореолы, 6 вихри, 7 волны, 8 гравюра, 9 акварель, 10 пастель
 dir: 0 по контуру, 1 вихрь, 2 волна, 3 вверх
*/
const S = (o) => Object.assign({ k: 2, cell: 14, asp: 2.2, cov: .9, brush: 1, jit: .08, hue: .02, relief: 1, gloss: .6,
  bristle: 1, streak: .35, two: .3, weave: .6, paperAmt: 0, wash: 0, chalk: 0, contour: 0, poster: 0, mode: 0, dir: 0,
  sat: 1.08, con: 1.05, bloom: .25, soft: 0, paper: [.93, .9, .82], ink: [.05, .04, .06], libs: [] }, o);
const STYLES = [
  S({ id: 'impasto', name: 'Импасто', en: 'Impasto', k: 2.5, cell: 17, asp: 2.4, cov: .95, brush: 1, relief: 1.8, gloss: 1.4, bristle: 1.6, streak: .45, two: .5, jit: .12 }),
  S({ id: 'watercolor', name: 'Акварель', en: 'Watercolour', k: 2, cell: 26, asp: 1.8, cov: .55, brush: 4, relief: .25, gloss: 0, bristle: .2, streak: .1, two: .05, weave: .9, paperAmt: 1, wash: .7, soft: .6, mode: 9, sat: .95, con: .95, bloom: .22, libs: ['webgl-noise'] }),
  S({ id: 'gouache', name: 'Гуашь', en: 'Gouache', k: 2.5, cell: 20, asp: 2, cov: .9, brush: 1, relief: .35, gloss: 0, bristle: .45, streak: .12, two: .1, jit: .04, poster: 9, sat: 1.05, con: 1.08, bloom: .18 }),
  S({ id: 'impression', name: 'Впечатление', en: 'Impression', k: 1.5, cell: 9, asp: 1.7, cov: .95, brush: 2, relief: .8, gloss: .85, bristle: 1.2, streak: .35, two: .45, jit: .14, hue: .07, sat: 1.22, bloom: .3 }),
  S({ id: 'pointillist', name: 'Пуантилизм', en: 'Pointillist', k: 1.5, cell: 13, asp: 1, cov: .95, brush: 3, mode: 1, relief: .45, gloss: .5, bristle: .5, jit: .14, hue: .12, paperAmt: .9, weave: 1.1, sat: 1.3 }),
  S({ id: 'points', name: 'Точки', en: 'Points', k: 1, cell: 8, asp: 1, cov: .9, brush: 3, mode: 1, relief: .2, gloss: .3, bristle: .3, jit: .1, hue: .06, paperAmt: .8, weave: 1.3, sat: 1.2 }),
  S({ id: 'knife', name: 'Мастихин', en: 'Palette Knife', k: 4, cell: 26, asp: 1.7, cov: .98, brush: 5, relief: 2.4, gloss: 1.7, bristle: .5, streak: .7, two: .75, jit: .15, weave: .45, con: 1.1 }),
  S({ id: 'woodblock', name: 'Гравюра', en: 'Woodblock', k: 3, cell: 0, mode: 8, relief: .4, gloss: 0, weave: 1, paperAmt: 1, contour: .9, poster: 6, ink: [.025, .035, .07], paper: [.9, .85, .74], sat: 1.02, con: 1.12, bloom: .15 }),
  S({ id: 'inkwash', name: 'Линия и размыв', en: 'Line and Wash', k: 2, cell: 28, asp: 1.8, cov: .5, brush: 4, mode: 9, relief: .25, gloss: 0, bristle: .1, weave: 1.3, paperAmt: 1, wash: .7, soft: .6, contour: .95, ink: [.06, .04, .03], paper: [.95, .92, .85], sat: .9, bloom: .2, libs: ['webgl-noise', 'fxaa'] }),
  S({ id: 'pastel', name: 'Пастель', en: 'Pastel', k: 1.5, cell: 15, asp: 3, cov: .85, brush: 6, mode: 10, chalk: 1, relief: .3, gloss: 0, bristle: .6, streak: .25, two: .22, paperAmt: 1, paper: [.07, .055, .05], weave: .35, sat: 1.12, bloom: .24, libs: ['webgl-noise'] }),
  S({ id: 'hatch', name: 'Штрих', en: 'Hatch', k: 1.5, cell: 0, mode: 2, relief: .85, gloss: 1, weave: .75, paperAmt: .85, paper: [.94, .91, .84], contour: .5, sat: 1.05, libs: ['fxaa'] }),
  S({ id: 'swirl', name: 'Вихри', en: 'Swirl', k: 2, cell: 15, asp: 3.2, cov: .95, brush: 1, mode: 6, dir: 1, relief: 2, gloss: 1.5, bristle: 2, streak: .55, two: .55, jit: .12, sat: 1.25, bloom: .5, libs: ['webgl-noise'] }),
  S({ id: 'waves', name: 'Волны', en: 'Waves', k: 2, cell: 14, asp: 3.4, cov: .95, brush: 1, mode: 7, dir: 2, relief: 1.6, gloss: 1.45, bristle: 2.2, streak: .5, two: .5, jit: .1, contour: .25, libs: ['webgl-noise'] }),
  S({ id: 'halo', name: 'Ореолы', en: 'Halo', k: 2.5, cell: 16, asp: 2.6, cov: .95, brush: 1, mode: 5, relief: 1.8, gloss: 1.45, bristle: 1.8, streak: .32, two: .55, jit: .14, bloom: .7 }),
  S({ id: 'goldleaf', name: 'Сусальное золото', en: 'Gold Leaf', k: 3, cell: 18, asp: 2, cov: .9, brush: 1, mode: 4, relief: .5, gloss: .4, bristle: .5, streak: .1, two: .08, jit: .04, weave: .35, bloom: .3, contour: .3, ink: [.12, .06, .02] }),
  S({ id: 'tile', name: 'Мозаика', en: 'Tile', k: 2, cell: 22, mode: 3, relief: .5, gloss: .9, weave: .45, paper: [.82, .8, .74], sat: 1.12 }),
  S({ id: 'mixed', name: 'Смешанная техника', en: 'Mixed media', k: 3, cell: 19, asp: 2.4, cov: .95, brush: 5, relief: 2, gloss: 1.5, bristle: 1.6, streak: .6, two: .6, jit: .14, contour: .45, ink: [.03, .035, .09], libs: ['fxaa'] }),
];

/* ---------- палитры (имена эталона, свои цвета): тени, середина, свет, сила, экспозиция, виньетка ---------- */
const P = (id, name, s, m, l, k, e, v) => ({ id, name, s, m, l, k, e, v });
const PALETTES = [
  P('game', 'Цвета игры', [0, 0, 0], [.5, .5, .5], [1, 1, 1], 0, 1.12, .18),
  P('starry', 'Звёздная ночь', [.04, .07, .26], [.2, .36, .7], [1, .86, .34], .62, 1.08, .34),
  P('golden', 'Золотой час', [.2, .08, .1], [.85, .45, .25], [1, .9, .62], .5, 1.06, .26),
  P('bluehour', 'Синий час', [.05, .07, .2], [.32, .38, .68], [.98, .78, .62], .55, 1, .3),
  P('ember', 'Тлеющий закат', [.14, .05, .12], [.72, .28, .26], [1, .72, .4], .55, 1.04, .3),
  P('moonlight', 'Лунный свет', [.03, .05, .12], [.28, .38, .52], [.86, .92, 1], .58, 1, .34),
  P('aurora', 'Северное сияние', [.03, .08, .14], [.12, .5, .48], [.7, 1, .78], .55, 1.04, .3),
  P('cosmos', 'Космос', [.04, .03, .14], [.3, .2, .6], [.9, .82, 1], .55, 1.02, .34),
  P('fireflies', 'Ночь светлячков', [.03, .07, .06], [.16, .4, .3], [1, .95, .55], .55, 1.04, .32),
  P('lantern', 'Ночь фонарей', [.07, .04, .1], [.4, .22, .32], [1, .78, .4], .55, 1.04, .32),
  P('meadow', 'Полдень на лугу', [.1, .18, .1], [.45, .66, .38], [1, .98, .82], .45, 1.08, .16),
  P('autumn', 'Осенний огонь', [.16, .07, .05], [.75, .38, .14], [1, .88, .55], .5, 1.05, .22),
  P('blossom', 'Цветение', [.2, .12, .2], [.85, .58, .7], [1, .95, .92], .45, 1.1, .14),
  P('provence', 'Прованс', [.2, .14, .3], [.58, .5, .8], [1, .9, .55], .5, 1.06, .18),
  P('rose', 'Розовый сон', [.24, .1, .2], [.9, .55, .65], [1, .92, .86], .5, 1.08, .16),
  P('saffron', 'Шафрановый двор', [.22, .1, .04], [.9, .6, .2], [1, .95, .7], .5, 1.06, .2),
  P('seaside', 'У моря', [.05, .16, .24], [.3, .62, .74], [1, .97, .88], .45, 1.08, .16),
  P('lagoon', 'Лагуна', [.02, .18, .2], [.15, .66, .62], [.95, 1, .86], .45, 1.06, .16),
  P('winter', 'Зимнее утро', [.16, .2, .3], [.62, .7, .84], [1, .98, .96], .5, 1.1, .14),
  P('fauve', 'Фовизм', [.25, .05, .3], [.95, .3, .2], [1, .9, .2], .6, 1.08, .2),
];

/* ---------- реестр опенсорсов: подгружаются, только когда включён стиль, которому они нужны ---------- */
const LIBS = {
  'webgl-noise': { name: 'webgl-noise (simplex 2D)', license: 'MIT', kb: 1.2, kind: 'glsl', note: 'встроен в слой с лицензией; в шейдер попадает только для акварели, пастели, вихрей, волн' },
  'fxaa': { name: 'three.js FXAAShader', license: 'MIT', kb: 46, kind: 'script', url: () => `https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/FXAAShader.js`, test: () => root.THREE && root.THREE.FXAAShader, maxRev: 147, note: 'сглаживает тонкие линии туши (гравюра, штрих, линия и размыв)' },
  'simplex-noise': { name: 'simplex-noise (jwagner)', license: 'MIT', kb: 17, kind: 'script', url: () => 'https://cdn.jsdelivr.net/npm/simplex-noise@2.4.0/simplex-noise.js', test: () => root.SimplexNoise, note: 'рельеф бесконечного мира (world.js)' },
  'three-sky': { name: 'three.js Sky (Preetham)', license: 'MIT', kb: 7, kind: 'script', url: () => `https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/objects/Sky.js`, test: () => root.THREE && root.THREE.Sky, maxRev: 147, note: 'небо и солнце для бесконечного мира (world.js)' },
};
const loading = {};
function loadLib(id, rev) {
  const L = LIBS[id]; if (!L) return Promise.resolve(false);
  if (L.kind === 'glsl') return Promise.resolve(true);
  if (L.test && L.test()) return Promise.resolve(true);
  if (L.maxRev && rev > L.maxRev) return Promise.resolve(false);
  if (loading[id]) return loading[id];
  return loading[id] = new Promise((res) => {
    const s = document.createElement('script'); s.src = L.url(rev || 128); s.async = true;
    const to = setTimeout(() => res(false), 8000);
    s.onload = () => { clearTimeout(to); res(!!(!L.test || L.test())); };
    s.onerror = () => { clearTimeout(to); res(false); };
    document.head.appendChild(s);
  });
}

/* ---------- GLSL ---------- */
const G_COMMON = `
float h12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 h32(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yzz)*p3.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1.,0.)),f.x),mix(h12(i+vec2(0.,1.)),h12(i+1.),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
`;
const G_SIMPLEX = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 permute(vec3 x){return mod289(((x*34.)+10.)*x);}
float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);
vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;
vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;
m*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}
`;
const G_NOSIMPLEX = `float snoise(vec2 p){return vn(p)*2.-1.;}`;
const VS = `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

/* проход 1: подмалёвок — фильтр Кувахары (4 сектора, мягкое смешивание по разбросу) */
const FS_PAINT = `
uniform sampler2D tScene;uniform vec2 uSrcPx;uniform float uStep;varying vec2 vUv;
${G_COMMON}
void main(){
  if(uStep<.01){vec3 c=texture2D(tScene,vUv).rgb;gl_FragColor=vec4(c,lum(c));return;}
  vec3 m0=vec3(0.),m1=vec3(0.),m2=vec3(0.),m3=vec3(0.),s0=vec3(0.),s1=vec3(0.),s2=vec3(0.),s3=vec3(0.);
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    vec3 c=texture2D(tScene,vUv+vec2(float(i),float(j))*uSrcPx*uStep).rgb;vec3 c2=c*c;
    if(i<=0&&j<=0){m0+=c;s0+=c2;} if(i>=0&&j<=0){m1+=c;s1+=c2;}
    if(i<=0&&j>=0){m2+=c;s2+=c2;} if(i>=0&&j>=0){m3+=c;s3+=c2;}
  }
  m0/=9.;m1/=9.;m2/=9.;m3/=9.;
  float v0=dot(abs(s0/9.-m0*m0),vec3(1.)),v1=dot(abs(s1/9.-m1*m1),vec3(1.)),v2=dot(abs(s2/9.-m2*m2),vec3(1.)),v3=dot(abs(s3/9.-m3*m3),vec3(1.));
  float w0=1./pow(1.+v0*160.,6.),w1=1./pow(1.+v1*160.,6.),w2=1./pow(1.+v2*160.,6.),w3=1./pow(1.+v3*160.,6.);
  vec3 c=(m0*w0+m1*w1+m2*w2+m3*w3)/(w0+w1+w2+w3);
  gl_FragColor=vec4(c,lum(c));
}`;

/* проход 1б: поле направлений мазков (четверть экрана): по контуру, вихрь, волна или вверх; z — насколько мелкая деталь */
const FS_FIELD = `
uniform sampler2D tPaint;uniform vec2 uRes,uView,uPx;uniform float uTime;uniform vec4 uE;varying vec2 vUv;
${G_COMMON}
void main(){
  float RS=uRes.y/1080.;vec2 s=vUv*uRes/RS+uView;
  float l0=texture2D(tPaint,vUv).a,lx=texture2D(tPaint,vUv+vec2(uPx.x*2.,0.)).a,ly=texture2D(tPaint,vUv+vec2(0.,uPx.y*2.)).a;
  vec2 g=vec2(lx-l0,ly-l0);float m=length(g);
  vec2 fb;
  if(uE.w<.5) fb=vec2(.997,.08);
  else if(uE.w<1.5){vec2 q=s*.0045+vec2(uTime*.02,0.);float e=.6;float n0=vn(q),nx=vn(q+vec2(e,0.)),ny=vn(q+vec2(0.,e));fb=normalize(vec2(ny-n0,-(nx-n0))+1e-4);}
  else if(uE.w<2.5) fb=normalize(vec2(1.,.9*cos(s.x*.012+s.y*.004+uTime*.15)+.3*sin(s.y*.03)));
  else fb=normalize(vec2(.3,1.));
  vec2 cd=vec2(-g.y,g.x);vec2 dir=fb;
  if(m>1e-5){cd/=m;if(dot(cd,fb)<0.)cd=-cd;float k=uE.w>.5&&uE.w<2.5?.35:1.;dir=normalize(mix(fb,cd,smoothstep(.01,.07,m)*k));}
  gl_FragColor=vec4(dir*.5+.5,smoothstep(.025,.14,m),1.);
}`;

/* проход 2: картина — мазки, холст, рельеф краски, тушь, ореолы, палитра */
const FS_COMP = (full) => `
uniform sampler2D tScene,tPaint,tDepth,tPrev,tField;
uniform vec2 uRes,uView;uniform float uTime,uHasDepth,uFront,uNear,uFar,uOn;
uniform vec4 uA,uB,uC,uD,uE,uF;uniform vec3 uPaper,uInk,uPalS,uPalM,uPalL;uniform vec4 uPalK;
varying vec2 vUv;
${G_COMMON}
#ifdef PW_SIMPLEX
${G_SIMPLEX}
#else
${G_NOSIMPLEX}
#endif
float RS;
vec2 toUV(vec2 s){return (s-uView)*RS/uRes;}
vec3 sat(vec3 c,float s){float l=lum(c);return max(vec3(0.),mix(vec3(l),c,s));}
vec3 hueShift(vec3 c,float a){const vec3 k=vec3(.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca);}
float weave(vec2 p){p*=.3;float a=abs(sin(p.x))*.5+abs(sin(p.y))*.5;float t=step(.5,fract((floor(p.x/3.1416)+floor(p.y/3.1416))*.5));
  return mix(a,1.-a,t*.35)*.7+vn(p*.7)*.3;}
#ifdef PW_FULL
/* форма кисти: u — координаты внутри мазка (x вдоль, y поперёк, -1..1); gu — наклон краски (для рельефа) */
float brushM(vec2 u,float type,float seed,float bri,out vec2 gu){
  float b1=vn(vec2(u.y*3.2+seed*31.,u.x*1.1+seed*7.)),b2=vn(vec2(u.y*7.5+seed*13.,u.x*1.6)),br=mix(b1,b2,.4);
  float r;
  if(type<.5) r=length(u);
  else if(type<1.5) r=pow(pow(abs(u.x),4.)+pow(abs(u.y),3.),.27);
  else if(type<2.5) r=length(u)*(.9+.2*b1);
  else if(type<3.5) r=length(u);
  else if(type<4.5) r=length(u)*(.85+.3*vn(u*2.+seed*9.));
  else if(type<5.5) r=max(abs(u.x)*.96,abs(u.y));
  else r=length(vec2(u.x,u.y/max(.08,1.-.85*abs(u.x))));
  float edge=type>2.5&&type<3.5?.08:(type>3.5&&type<4.5?.5:.16);
  float m=1.-smoothstep(1.-edge,1.,r+(br-.5)*.32*bri*smoothstep(.2,1.,abs(u.x)));
  m*=mix(1.,smoothstep(.12,.42,br+.55*(1.-smoothstep(.35,1.,u.x))),min(1.,bri*.45));
  // рельеф: купол краски + бороздки щетины вдоль мазка + накопленная краска в конце + валики мастихина
  float fr=7.+seed*4.;
  gu=-1.6*u*(1.-smoothstep(.75,1.,r));
  gu.y+=cos(u.y*fr+b1*5.)*fr*.06*bri;
  gu.x+=.35;
  if(type>4.5&&type<5.5) gu.y+=sign(u.y)*smoothstep(.55,.95,abs(u.y))*3.;
  return m;
}
#endif
void main(){
  RS=uRes.y/1080.;vec2 uv=vUv;vec2 SP=gl_FragCoord.xy/RS+uView;
  vec3 orig=texture2D(tScene,uv).rgb;
  if(uOn<.5){gl_FragColor=vec4(orig,1.);return;}
  float sky=0.;
  if(uHasDepth>.5){float d=texture2D(tDepth,uv).r;sky=smoothstep(.9992,.99995,d);}
  float mode=uE.z;
  vec2 wuv=uv;
#ifdef PW_FULL
#if PW_MODE==6
  {float a=snoise(SP*.0035+vec2(uTime*.025,-uTime*.01))*3.1416;wuv+=vec2(cos(a),sin(a))*(.004+.01*sky);}
#endif
#endif
  vec4 PB=texture2D(tPaint,wuv);vec3 base=PB.rgb;
  vec3 col=base;float cover=1.;vec2 RG=vec2(0.);
  float cell=uA.y;
#ifdef PW_FULL
#if PW_MODE==0||PW_MODE==4||PW_MODE==5||PW_MODE==6||PW_MODE==7||PW_MODE==9||PW_MODE==10
  {
   if(cell>.5){
    // 3×3 соседних клетки, у каждой свой мазок; рисуем верхний. Дорогое (форма, щетина, второй цвет) — только для него
    vec2 g=SP/cell;vec2 ci=floor(g);float bz=-1.;vec2 bctr=vec2(0.),bdir=vec2(1.,0.),bsz=vec2(1.);vec3 bh=vec3(0.),bpc=base;
    float maxL=cell*.62*uA.z*1.25;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 c=ci+vec2(float(i),float(j));vec3 h=h32(c);
      vec2 ctr=(c+.15+.7*h.xy)*cell;vec2 d=SP-ctr;
      if(h.z<=bz||dot(d,d)>maxL*maxL) continue;
      vec2 cu=toUV(ctr);vec4 F=texture2D(tField,cu);vec2 dir=normalize(F.xy*2.-1.);
      dir=normalize(dir+vec2(-dir.y,dir.x)*(h.z-.5)*.7*(1.-F.z));vec2 pr=vec2(-dir.y,dir.x);
      float sz=mix(1.,.42,F.z); // мелкие детали — мелкая кисть
      vec2 ls=vec2(cell*.62*uA.z*(.75+.5*h.x),cell*.62*(.75+.45*h.y))*sz;
      vec2 u=vec2(dot(d,dir),dot(d,pr))/ls;
      if(abs(u.x)>1.05||abs(u.y)>1.05) continue;
      vec3 pc=texture2D(tPaint,cu).rgb;
      if(length(pc-base)>.26) continue; // мазок не переходит через край предмета
      bz=h.z;bctr=ctr;bdir=dir;bsz=ls;bh=h;bpc=pc;
    }
    if(bz>=0.){
      vec2 pr=vec2(-bdir.y,bdir.x);vec2 d=SP-bctr;vec2 q=vec2(dot(d,bdir),dot(d,pr));
      vec2 gu;float m=brushM(q/bsz,uB.x,bh.z,uC.y,gu);
      m*=1.-smoothstep(.09,.26,length(bpc-base));
      vec3 cc=bpc*(1.+(bh.x-.5)*uB.y)+(bh.x-.5)*uB.y*.06;cc=hueShift(cc,(bh.y-.5)*uB.z*6.2832);
      float st=vn(vec2(q.y/bsz.y*3.+bh.z*40.,q.x/bsz.x*1.2));
      vec3 c2=texture2D(tPaint,toUV(bctr+bdir*bsz.x*.6)).rgb;
      cc=mix(cc,c2,smoothstep(.45,.85,st)*uC.w);cc*=1.+(st-.5)*uC.z;
      float cv=m*uA.w;col=mix(base,cc,cv);RG=(bdir*gu.x/bsz.x+pr*gu.y/bsz.y)*m*uA.w;
      if(uD.y>.5) cover=mix(.25,1.,cv);
    }else if(uD.y>.5) cover=.25;
   }
  }
#endif
#if PW_MODE==1
  { // точки (пуантилизм): две решётки
    cover=0.;vec3 acc=vec3(0.);
    for(int k=0;k<2;k++){
      vec2 o=vec2(float(k)*.5,float(k)*.37);vec2 g=SP/cell+o;vec2 ci=floor(g);vec3 h=h32(ci+float(k)*17.);
      vec2 ctr=(ci+.25+.5*h.xy-o)*cell;vec3 pc=texture2D(tPaint,toUV(ctr)).rgb;
      pc=sat(pc*(1.+(h.z-.5)*uB.y),1.25);if(h.x>.82)pc=hueShift(pc,.5+h.y);else pc=hueShift(pc,(h.y-.5)*uB.z*6.28);
      float rad=cell*(.58+.14*h.z);float r=length(SP-ctr)/rad;float m=1.-smoothstep(.75,1.,r+(vn((SP-ctr)*.6)-.5)*.3);
      acc=mix(acc,pc,m*(1.-cover*.35));if(m>cover)RG=-(SP-ctr)/rad/rad*2.*m;cover=max(cover,m);
    }
    col=mix(base*.7+uPaper*.1,acc,cover*.97);cover=mix(.15,1.,cover);
  }
#endif
#if PW_MODE==2
  { // штрих (яркость подстраивается под кадр: тёмная игра тоже рисуется на светлой бумаге)
    float avg=lum(texture2D(tPaint,vec2(.5),12.).rgb);float L=pow(clamp(lum(base)/max(avg*2.,.04),0.,1.),.6);float t=1.-L;float sp=12.;
    vec2 a1=vec2(.7071,.7071),a2=vec2(.7071,-.7071),a3=vec2(1.,.12);
    float w=vn(SP*.05)*.3;
    float f1=abs(fract(dot(SP,a1)/sp+w)-.5)*2.,f2=abs(fract(dot(SP,a2)/sp+w*.7)-.5)*2.,f3=abs(fract(dot(SP,a3)/(sp*.8)+w)-.5)*2.;
    float w1=clamp(t*.38,0.,.4),w2=clamp((t-.42)*.55,0.,.35),w3=clamp((t-.68)*.7,0.,.3);
    float l1=1.-smoothstep(w1,w1+.18,f1),l2=1.-smoothstep(w2,w2+.18,f2),l3=1.-smoothstep(w3,w3+.18,f3);
    l1*=step(.08,t)*step(.32,vn(vec2(floor(dot(SP,a1)/sp)*7.3,dot(SP,a2)/38.)));l2*=step(.4,t)*step(.3,vn(vec2(floor(dot(SP,a2)/sp)*5.1,dot(SP,a1)/30.)));l3*=step(.68,t); // штрихи рвутся, как от руки
    float ink=max(l1,max(l2,l3))*(.8+.2*vn(SP*.3));
    vec3 paperT=mix(uPaper,sat(base,1.5)*1.8+.12,.28);
    col=mix(paperT,base*.45+uInk*.35+.05,ink*.85);cover=mix(.3,1.,ink);
  }
#endif
#if PW_MODE==3
  { // мозаика
    vec2 g=SP/cell;vec2 ci=floor(g);float d1=9.,d2=9.;vec2 best=ci;vec2 bp=g;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=ci+vec2(float(i),float(j));vec2 p=c+.5+.4*(h32(c).xy-.5);float d=length(g-p);
      if(d<d1){d2=d1;d1=d;best=c;bp=p;}else if(d<d2)d2=d;}
    vec3 h=h32(best);vec3 pc=texture2D(tPaint,toUV(bp*cell)).rgb;pc*=.92+.16*h.z;
    float grout=smoothstep(.04,.12,d2-d1);col=mix(uPaper*.5,pc,grout);RG=(g-bp)*(-.8)*grout/cell*6.;cover=1.;
  }
#endif
#if PW_MODE==4
  { // сусальное золото: светлое и небо — листы металла
    float L=lum(base);float gm=smoothstep(.45,.75,L)*(.55+.45*sky)+sky*.4;gm=clamp(gm,0.,1.);
    vec2 leaf=floor(SP/34.);vec3 h=h32(leaf);float crack=smoothstep(.0,.06,min(fract(SP.x/34.),fract(SP.y/34.)));
    float sheen=.55+.45*sin(uView.x*.01+h.x*6.2832+SP.y*.004);
    vec3 gold=mix(vec3(.55,.36,.1),vec3(1.,.86,.45),sheen*(.75+.25*h.y));gold*=.85+.3*vn(SP*.15);
    col=mix(col,mix(gold*.6,gold,crack),gm);RG*=1.-gm;
  }
#endif
#if PW_MODE==5||PW_MODE==6
  { // ореолы вокруг огней: кольца по изолиниям свечения
    float b=lum(texture2D(tPaint,uv,4.).rgb);float rings=smoothstep(.32,.5,abs(fract(b*(mode>5.5?5.:8.)-uTime*.08)-.5));
    float msk=smoothstep(.16,.38,b)*(mode>5.5?.5:1.);col=mix(col,col*1.25+vec3(.25,.2,.05)*b,rings*msk*.6);
  }
#endif
#if PW_MODE==7
  { // волны: тонкие изолинии как на гравюре
    float L=lum(base);float bands=abs(fract(L*7.+snoise(SP*.01)*.15)-.5);col=mix(col,col*.55,smoothstep(.06,.0,bands)*.6);
  }
#endif
#if PW_MODE==8
  { // гравюра: плоские цвета, древесное волокно
    float L=max(base.r,max(base.g,base.b));float st=uE.y;float qv=max((floor(sqrt(L)*st)+.5)/st,.3);col=base*(qv*qv)/max(L,1e-3);
    float grain=vn(vec2(SP.x*.02,SP.y*.35))*.6+vn(SP*.3)*.4;col*=.92+.12*grain;
    cover=mix(.6,1.,smoothstep(.2,.6,grain+.3));
  }
#endif
#if PW_MODE==9
  { // акварель: прозрачный слой на бумаге, тёмный край, грануляция, растекание
    vec3 bl=texture2D(tPaint,uv,1.5).rgb;vec3 pig=mix(col,bl,uF.w*.6);
    pig=pow(clamp(pig*1.6,0.,1.),vec3(.8));pig=mix(pig,vec3(1.),.22); // акварель светлее: бумага светит сквозь краску
    float gran=.5+.5*snoise(SP*.03);gran=mix(gran,.5+.5*snoise(SP*.09+7.),.3);
    vec3 trans=mix(vec3(1.),clamp(pig/max(uPaper,vec3(.05)),0.,1.2),.82+.2*gran);
    vec2 o=1.5*RS/uRes;float ed=abs(texture2D(tPaint,uv+vec2(o.x,0.)).a-texture2D(tPaint,uv-vec2(o.x,0.)).a)+abs(texture2D(tPaint,uv+vec2(0.,o.y)).a-texture2D(tPaint,uv-vec2(0.,o.y)).a);
    col=uPaper*trans*(1.-.35*smoothstep(.02,.15,ed));col*=.96+.08*vn(SP*.06);
    col=mix(col,uPaper,smoothstep(.82,.98,lum(base))*.8);cover=.4;
  }
#endif
#if PW_MODE==10
  { // пастель: мел по зубу тёмной бумаги
    float tooth=vn(SP*.7)*.6+vn(SP*1.9)*.4;float press=lum(base)*.6+.45;
    float m=smoothstep(.0,.18,press+tooth*.9-.85);col=mix(uPaper*1.2+base*.15,sat(col,1.15),m);cover=mix(.2,1.,m);
  }
#endif
#endif
  /* холст и рельеф краски (наклон считаем сами — без ступенек от производных) */
  float wv=weave(SP);vec2 WG=vec2(weave(SP+vec2(1.,0.))-wv,weave(SP+vec2(0.,1.))-wv);
  if(uD.y>.01) col=mix(col,col*mix(1.,.86+.24*wv,1.-cover),uD.y);
  vec2 grad=RG*uB.w*5.+WG*uD.x*1.6*(1.15-cover*.7);
  vec3 n=normalize(vec3(-grad,1.));
  vec3 Lt=normalize(vec3(-.5,.62,.6));float rl=clamp(dot(n,Lt)-Lt.z,-.4,.5);
  float gl=pow(max(dot(n,normalize(Lt+vec3(0.,0.,1.))),0.),40.)*.05*uC.x;
  col=col*(1.+rl*.8)+gl*(.3+1.2*sqrt(max(col,0.)));
  /* тушь по краям */
  if(uE.x>.01){
    float lap;vec2 o=1.6*RS/uRes;
    if(uHasDepth>.5){
      float zc=texture2D(tDepth,uv).r,zl=texture2D(tDepth,uv-vec2(o.x,0.)).r,zr=texture2D(tDepth,uv+vec2(o.x,0.)).r,zu=texture2D(tDepth,uv+vec2(0.,o.y)).r,zd=texture2D(tDepth,uv-vec2(0.,o.y)).r;
      float nf=uNear*uFar;float fn=uFar-uNear;
      float lc=log2(nf/(uFar-zc*fn)),ll=log2(nf/(uFar-zl*fn)),lr=log2(nf/(uFar-zr*fn)),lu=log2(nf/(uFar-zu*fn)),ld=log2(nf/(uFar-zd*fn));
      lap=max(abs(ll+lr-2.*lc),abs(lu+ld-2.*lc));lap=smoothstep(.06,.22,lap);
    }else lap=0.;
    float ll2=texture2D(tPaint,uv-vec2(o.x,0.)).a,lr2=texture2D(tPaint,uv+vec2(o.x,0.)).a,lu2=texture2D(tPaint,uv+vec2(0.,o.y)).a,ld2=texture2D(tPaint,uv-vec2(0.,o.y)).a;
    float ll3=abs(ll2+lr2+lu2+ld2-4.*PB.a);lap=max(lap,smoothstep(.05,.16,ll3));
    lap*=.75+.25*vn(SP*.4);
    col=mix(col,uInk,lap*uE.x);
  }
  /* свечение */
  vec3 b1=texture2D(tPaint,uv,3.).rgb,b2=texture2D(tPaint,uv,5.).rgb;
  col+=max(b1*.6+b2*.4-.42,0.)*uF.z*1.8;
  /* палитра и цвет */
  col*=uPalK.y;
  float L=lum(col);
  vec3 pm=L<.5?mix(uPalS,uPalM,L*2.):mix(uPalM,uPalL,L*2.-1.);
  col=mix(col,pm*(.6+.8*L)+col*.25,uPalK.x);
  col=sat(col,uF.x);
  col*=pow(max(lum(col),.001)/.25,(uF.y-1.)*(1.-smoothstep(.2,.9,lum(col))));
  if(uE.y>.5&&mode<7.5){float m0=max(col.r,max(col.g,col.b));float qv=(floor(sqrt(m0)*uE.y)+.5)/uE.y;col*=(qv*qv)/max(m0,1e-4);}
  float mx=max(col.r,max(col.g,col.b));if(mx>.7){float xs=(mx-.7)/.3;float k=.7+.3*xs/(1.+xs);col*=k/mx;}
  vec2 q=uv-.5;col*=1.-uPalK.z*smoothstep(.2,.9,length(q*vec2(1.08,1.33)));
  /* смена стиля: новая краска ложится кольцом от центра */
  if(uFront<.999){vec3 pv=texture2D(tPrev,uv).rgb;float r=length((uv-.5)*vec2(uRes.x/uRes.y,1.))*1.15;
    float fr=uFront*1.25-r+(vn(SP*.03)-.5)*.18+(vn(SP*.25)-.5)*.06;col=mix(pv,col,smoothstep(0.,.05,fr));}
  col+=(h12(gl_FragCoord.xy+fract(uTime))-.5)/255.;
  gl_FragColor=vec4(col,1.);
}`;

const FS_BLIT = `uniform sampler2D tSrc;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tSrc,vUv).rgb,1.);}`;

/* маленький препроцессор: в видеокарту уходит только код включённого приёма (короткий шейдер собирается быстрее, iPhone не отказывает) */
function strip(src, defs) {
  const out = [], st = []; let on = true;
  const val = (e) => e.split('||').some((t) => { const m = t.trim().match(/^(\w+)==(\d+)$/); return m ? String(defs[m[1]]) === m[2] : false; });
  for (const line of src.split('\n')) {
    const t = line.trim(); let m;
    if ((m = t.match(/^#ifdef\s+(\w+)/))) { st.push(on); on = on && (m[1] in defs); st.push(on); continue; }
    if ((m = t.match(/^#if\s+(.+)$/))) { st.push(on); on = on && val(m[1]); st.push(on); continue; }
    if (t.startsWith('#else')) { const cur = st.pop(), parent = st[st.length - 1]; on = parent && !cur; st.push(on); continue; }
    if (t.startsWith('#endif')) { st.pop(); on = st.pop(); continue; }
    if (on) out.push(line);
  }
  return out.join('\n');
}
/* ---------- общая логика: стиль, палитра, переходы, качество ---------- */
function Core() {
  const c = { styleIdx: 0, palIdx: 0, on: true, front: 1, frontT0: 0, quality: (root.matchMedia && matchMedia('(pointer:coarse)').matches) ? 0.65 : 0.8, stage: 0, t0: performance.now(), fps: 60, _acc: 0, _n: 0, listeners: [] };
  c.style = () => STYLES[c.styleIdx]; c.pal = () => PALETTES[c.palIdx];
  c.u = () => {
    const s = c.style(), p = c.pal(), st = c.stage;
    return {
      uA: [st >= 1 ? s.k : 0, st >= 2 ? s.cell * (s.mode === 1 || s.mode === 3 ? 1 : 1.45) * (c.cellK || 1) : 0, s.asp, s.cov], uB: [s.brush, s.jit, s.hue, s.relief], uC: [s.gloss, s.bristle, s.streak, s.two],
      uD: [s.weave, s.paperAmt, s.wash, s.chalk], uE: [s.contour, s.poster, st >= 2 ? s.mode : (s.mode === 8 || s.mode === 9 ? s.mode : 0), s.dir], uF: [s.sat, s.con, s.bloom, s.soft],
      uPaper: s.paper, uInk: s.ink, uPalS: p.s, uPalM: p.m, uPalL: p.l, uPalK: [p.k, p.e, p.v, 0],
    };
  };
  c.emit = () => c.listeners.forEach((f) => { try { f(c); } catch (e) {} });
  c.tick = (dt) => {
    const t = (performance.now() - c.t0) / 1000;
    // тяжёлое включается постепенно: 0 — только цвет и холст, 1 — подмалёвок, 2 — мазки
    const ns = t < .35 ? 0 : t < .9 ? 1 : 2; if (ns !== c.stage) { c.stage = ns; c.emit(); }
    if (c.front < 1) c.front = Math.min(1, (performance.now() - c.frontT0) / 1400);
    c._acc += dt; c._n++;
    if (c._acc > 2) { c.fps = c._n / c._acc; c._acc = 0; c._n = 0;
      if (c.autoQ !== false && t > 4) { if (c.fps < 40 && c.quality > .5) { c.quality = Math.max(.5, c.quality - .1); c.resized = true; }
        else if (c.fps > 57 && c.quality < .8) { c.quality = Math.min(.8, c.quality + .05); c.resized = true; } } }
  };
  return c;
}
function pot(n) { return Math.max(64, Math.min(2048, Math.pow(2, Math.round(Math.log2(n))))); }

/* =====================  ВАРИАНТ 1: Three.js  ===================== */
function attachThree(opt) {
  const THREE = opt.THREE || root.THREE; const rev = parseInt(THREE.REVISION, 10) || 128;
  const core = Core(); const L = { core, mode: 'three' };
  let R = opt.renderer, orig, rtScene, rtPaint, rtField, matField, rtComp, rtPrev, matPaint, matLite, matFull, matBlit, matFxaa, scn, ocam, quad, W = 0, H = 0;
  let lastPersp = null, pending = false, simplexOn = false, fxaaOn = false, fullReady = false, viewYaw = 0, viewPitch = 0;
  const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false };
  function mkMat(fs, uni, defs) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: uni, defines: defs || {}, depthTest: false, depthWrite: false, toneMapped: false, extensions: {} }); }
  function build() {
    scn = new THREE.Scene(); ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; scn.add(quad);
    matPaint = mkMat(FS_PAINT, { tScene: { value: null }, uSrcPx: { value: new THREE.Vector2() }, uStep: { value: 0 } });
    matField = mkMat(FS_FIELD, { tPaint: { value: null }, uRes: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uE: { value: new THREE.Vector4() } });
    const cu = () => ({ tScene: { value: null }, tPaint: { value: null }, tField: { value: null }, tDepth: { value: null }, tPrev: { value: null }, uRes: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2() },
      uTime: { value: 0 }, uHasDepth: { value: 0 }, uFront: { value: 1 }, uNear: { value: .1 }, uFar: { value: 200 }, uOn: { value: 1 },
      uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uE: { value: new THREE.Vector4() }, uF: { value: new THREE.Vector4() },
      uPaper: { value: new THREE.Vector3() }, uInk: { value: new THREE.Vector3() }, uPalS: { value: new THREE.Vector3() }, uPalM: { value: new THREE.Vector3() }, uPalL: { value: new THREE.Vector3() }, uPalK: { value: new THREE.Vector4() } });
    matLite = mkMat(strip(FS_COMP(false), {}), cu()); matFull = null; fullReady = false; for (const k in fullCache) delete fullCache[k];
    matBlit = mkMat(FS_BLIT, { tSrc: { value: null } });
    rtScene = rtPaint = rtField = rtComp = rtPrev = null; W = H = 0;
  }
  const fullCache = {};
  function makeFull() { // свой короткий шейдер на каждый приём: короче, быстрее собирается и рисует
    const mode = core.style().mode, key = mode + (simplexOn ? 's' : ''); if (fullCache[key]) return fullCache[key];
    const defs = { PW_FULL: '', PW_MODE: mode }; if (simplexOn) defs.PW_SIMPLEX = '';
    const m = mkMat(strip(FS_COMP(true), defs), matLite.uniforms, {});
    // компиляция в фоне кадра: сначала один раз на крошечной цели
    m._key = key; fullCache[key] = m; return m;
  }
  function size() {
    const v = new THREE.Vector2(); R.getDrawingBufferSize(v); const w = v.x, h = v.y;
    if (w === W && h === H && !core.resized && rtScene) return; core.resized = false; W = w; H = h;
    const q = core.quality, sw = Math.max(2, Math.floor(w * q)), sh = Math.max(2, Math.floor(h * q));
    [rtScene, rtPaint, rtField, rtComp, rtPrev].forEach((r) => r && r.dispose());
    rtScene = new THREE.WebGLRenderTarget(sw, sh, Object.assign({}, lin, { depthBuffer: true }));
    if (L._directDepth !== false) { rtScene.depthTexture = new THREE.DepthTexture(sw, sh); rtScene.depthTexture.type = THREE.UnsignedIntType; }
    rtPaint = new THREE.WebGLRenderTarget(Math.max(2, sw >> 1), Math.max(2, sh >> 1), Object.assign({}, lin, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }));
    rtField = new THREE.WebGLRenderTarget(Math.max(2, sw >> 2), Math.max(2, sh >> 2), lin);
    rtComp = new THREE.WebGLRenderTarget(sw, sh, lin); rtPrev = null; // копия для смены стиля — только на время смены
  }
  function setU(m) {
    const u = m.uniforms, o = core.u();
    for (const k of ['uA', 'uB', 'uC', 'uD', 'uE', 'uF', 'uPalK']) u[k].value.fromArray(o[k]);
    for (const k of ['uPaper', 'uInk', 'uPalS', 'uPalM', 'uPalL']) u[k].value.fromArray(o[k]);
  }
  function compose() {
    pending = false; const _t0 = performance.now(); size();
    const now = performance.now(); core.tick(Math.min(.1, (now - (L._last || now)) / 1000)); L._last = now;
    if (core.stage >= 2 && (!matFull || matFull._key !== core.style().mode + (simplexOn ? 's' : ''))) { matFull = makeFull(); fullReady = false; }
    const m = (core.stage >= 2 && matFull) ? matFull : matLite;
    const keep = R.getRenderTarget(), ac = R.autoClear; R.autoClear = true;
    // глубина: своя (если игра рисует прямо на экран) или из цели игры
    let dtex = null, cam = lastPersp;
    if (L._directDepth) dtex = rtScene.depthTexture; else if (L._gameRT && L._gameRT.depthTexture) dtex = L._gameRT.depthTexture;
    const view = new THREE.Vector2();
    if (cam) { // мазки «приклеены» к картине: поворачиваются вместе с видом
      const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); viewYaw += angDiff(e.y, viewYaw); viewPitch = e.x;
      const vf = cam.fov * Math.PI / 180, ref = rtComp.width / (rtComp.height / 1080);
      view.set(-viewYaw / (vf * cam.aspect) * ref, viewPitch / vf * 1080);
    }
    if (!core.on && core.front >= 1) { // «до»: картина выключена — просто показываем игру, без лишних проходов
      quad.material = matBlit; matBlit.uniforms.tSrc.value = rtScene.texture; R.setRenderTarget(null); orig(scn, ocam); R.setRenderTarget(keep); R.autoClear = ac; L.frames = (L.frames || 0) + 1; L.ms = performance.now() - _t0; return; }
    // 1. подмалёвок
    quad.material = matPaint; matPaint.uniforms.tScene.value = rtScene.texture;
    matPaint.uniforms.uSrcPx.value.set(1 / rtScene.width, 1 / rtScene.height); matPaint.uniforms.uStep.value = core.u().uA[0];
    R.setRenderTarget(rtPaint); orig(scn, ocam);
    // 1б. поле направлений (только когда есть мазки)
    const uo = core.u();
    if (core.stage >= 2 && uo.uA[1] > 0) { const f = matField.uniforms; f.tPaint.value = rtPaint.texture; f.uRes.value.set(rtComp.width, rtComp.height); f.uView.value.copy(view);
      f.uPx.value.set(1 / rtPaint.width, 1 / rtPaint.height); f.uTime.value = (now - core.t0) / 1000; f.uE.value.fromArray(uo.uE); quad.material = matField; R.setRenderTarget(rtField); orig(scn, ocam); }
    // 2. картина
    setU(m); const u = m.uniforms;
    u.tScene.value = rtScene.texture; u.tPaint.value = rtPaint.texture; u.tField.value = rtField.texture; u.tPrev.value = rtPrev ? rtPrev.texture : rtPaint.texture; if (rtPrev && core.front >= 1 && L._prevT && now - L._prevT > 500) { rtPrev.dispose(); rtPrev = null; } if (core.front < 1) L._prevT = now; u.tDepth.value = dtex;
    u.uHasDepth.value = dtex ? 1 : 0; if (cam) { u.uNear.value = cam.near; u.uFar.value = cam.far; }
    u.uRes.value.set(rtComp.width, rtComp.height); u.uTime.value = (now - core.t0) / 1000; u.uFront.value = core.front; u.uOn.value = core.on ? 1 : 0;
    u.uView.value.copy(view);
    quad.material = m; R.setRenderTarget(rtComp); orig(scn, ocam);
    if (m === matFull && !fullReady) { fullReady = true; core.emit(); }
    // 3. на экран (FXAA, если стиль с тонкими линиями и библиотека подгрузилась)
    const useF = fxaaOn && matFxaa && core.on;
    quad.material = useF ? matFxaa : matBlit;
    if (useF) { matFxaa.uniforms.tDiffuse.value = rtComp.texture; matFxaa.uniforms.resolution.value.set(1 / rtComp.width, 1 / rtComp.height); }
    else matBlit.uniforms.tSrc.value = rtComp.texture;
    R.setRenderTarget(null); orig(scn, ocam);
    R.setRenderTarget(keep); R.autoClear = ac;
    L.frames = (L.frames || 0) + 1; L.ms = performance.now() - _t0;
  }
  function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function wrap() {
    orig = R.render.bind(R);
    R.render = function (scene, camera) {
      const tgt = R.getRenderTarget();
      if (tgt === null) {
        if (camera && camera.isPerspectiveCamera) { lastPersp = camera; L._directDepth = true; if (rtScene && !rtScene.depthTexture) core.resized = true; }
        size();
        R.setRenderTarget(rtScene); orig(scene, camera); R.setRenderTarget(null);
        if (!pending) { pending = true; Promise.resolve().then(compose); }
        return;
      }
      if (camera && camera.isPerspectiveCamera) {
        lastPersp = camera; if (L._directDepth !== false && rtScene && rtScene.depthTexture) core.resized = true; L._directDepth = false;
        if (!tgt.depthTexture && !tgt.isWebGLCubeRenderTarget && !tgt._pwTried) { // добавляем глубину в цель игры (без лишнего рисования сцены)
          tgt._pwTried = true; try { tgt.dispose(); tgt.depthTexture = new THREE.DepthTexture(tgt.width, tgt.height); tgt.depthTexture.type = THREE.UnsignedIntType; tgt.depthBuffer = true; } catch (e) {}
        }
        L._gameRT = tgt;
      }
      orig(scene, camera);
    };
  }
  /* нет чёрного экрана: при потере контекста — новый canvas и renderer за ~0,3 с */
  function guard(cv) {
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); L.lost = (L.lost || 0) + 1; setTimeout(revive, 250); }, false);
  }
  function revive() {
    const old = R.domElement, nc = document.createElement('canvas');
    nc.className = old.className; nc.width = old.width; nc.height = old.height;
    const place = () => { const cs = getComputedStyle(old), r = old.getBoundingClientRect(); // повторяем место старого холста
      nc.style.cssText = `position:${cs.position === 'static' ? 'absolute' : cs.position};left:${r.left + (cs.position === 'fixed' ? 0 : scrollX)}px;top:${r.top + (cs.position === 'fixed' ? 0 : scrollY)}px;width:${r.width}px;height:${r.height}px;display:block;z-index:${cs.zIndex === 'auto' ? 0 : cs.zIndex}`; };
    place(); addEventListener('resize', place);
    old.parentNode.insertBefore(nc, old); old.style.opacity = '0'; // старый остаётся сверху прозрачным: ловит пальцы игры
    try { old.width = 1; old.height = 1; } catch (e) {} // и почти ничего не стоит видеокарте
    const pr = R.getPixelRatio(), sz = new THREE.Vector2(); R.getSize(sz);
    const nr = new THREE.WebGLRenderer(Object.assign({ canvas: nc }, opt.rendererParams || { antialias: false, powerPreference: 'high-performance' }));
    nr.setPixelRatio(pr); nr.setSize(sz.x, sz.y, false);
    R = nr; build(); wrap(); guard(nc); if (L._gameRT) L._gameRT._pwTried = false;
    if (opt.onRenderer) opt.onRenderer(nr);
    L.revived = (L.revived || 0) + 1; core.emit();
  }
  build(); wrap(); guard(R.domElement);
  function libsFor(s) {
    const need = s.libs || []; simplexOn = simplexOn || need.includes('webgl-noise');
    fxaaOn = need.includes('fxaa');
    need.forEach((id) => loadLib(id, rev).then((ok) => {
      (L.libState = L.libState || {})[id] = ok;
      if (id === 'fxaa' && ok && !matFxaa && THREE.FXAAShader) { const sh = THREE.FXAAShader; matFxaa = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(sh.uniforms), vertexShader: sh.vertexShader, fragmentShader: sh.fragmentShader, depthTest: false, depthWrite: false }); }
      core.emit();
    }));
  }
  L.snapshot = () => { if (!rtComp) return; if (!rtPrev) rtPrev = new THREE.WebGLRenderTarget(rtComp.width, rtComp.height, lin); const k = quad.material, kt = R.getRenderTarget(); quad.material = matBlit; matBlit.uniforms.tSrc.value = rtComp.texture; R.setRenderTarget(rtPrev); orig(scn, ocam); R.setRenderTarget(kt); quad.material = k; core.front = 0; core.frontT0 = performance.now(); };
  L.setStyle = (id) => { const i = typeof id === 'number' ? id : STYLES.findIndex((s) => s.id === id); if (i < 0 || i === core.styleIdx) return; L.snapshot(); core.styleIdx = i; libsFor(STYLES[i]); core.emit(); };
  L.setPalette = (id) => { const i = typeof id === 'number' ? id : PALETTES.findIndex((p) => p.id === id); if (i < 0) return; L.snapshot(); core.palIdx = i; core.emit(); };
  L.setEnabled = (on) => { L.snapshot(); core.on = !!on; core.emit(); };
  L._revive = revive; L.renderer = () => R; L.loseContextTest = () => { const ext = R.getContext().getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); };
  L.onChange = (f) => core.listeners.push(f);
  L.info = () => ({ ms: +(L.ms || 0).toFixed(1), style: core.style().id, palette: core.pal().id, stage: core.stage, full: fullReady, fps: Math.round(core.fps), quality: core.quality, frames: L.frames || 0, libs: L.libState || {}, lost: L.lost || 0, revived: L.revived || 0, depth: !!(L._directDepth || (L._gameRT && L._gameRT.depthTexture)) });
  libsFor(STYLES[0]);
  return L;
}

/* =====================  ВАРИАНТ 2: любой canvas (2D, WebGL, ASCII) без Three.js  ===================== */
function attachCanvas(src, opt) {
  opt = opt || {}; const core = Core(); const L = { core, mode: 'canvas' };
  let progCache = {}, cv, gl, progPaint, progField, progLite, progFull, progBlit, buf, tScene, fbPaint, fbField, fbComp, fbPrev, W = 0, H = 0, simplexOn = false, capturePending = false;
  function mkCanvas() {
    cv = document.createElement('canvas'); const r = src.getBoundingClientRect();
    cv.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:${opt.z || 5}`;
    (opt.parent || document.body).appendChild(cv);
    gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    gl.getExtension('OES_standard_derivatives');
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); L.lost = (L.lost || 0) + 1; setTimeout(() => { cv.remove(); init(); L.revived = (L.revived || 0) + 1; }, 250); });
  }
  function sh(type, s) { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); } return o; }
  function prog(fs, defs) {
    const pre = 'precision highp float;\n' + (defs || '');
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec3 position;' + VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, pre + fs));
    gl.bindAttribLocation(p, 0, 'position'); gl.linkProgram(p); p.u = {}; return p;
  }
  function loc(p, n) { return p.u[n] !== undefined ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)); }
  function tex(w, h, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); t.w = w; t.h = h; return t; }
  function fb(t) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); f.t = t; return f; }
  function init() {
    progCache = {}; mkCanvas(); progPaint = prog(FS_PAINT); progField = prog(FS_FIELD); progLite = prog(strip(FS_COMP(false), {})); progFull = null; progBlit = prog(FS_BLIT);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
    W = H = 0;
  }
  function size() {
    const r = src.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.left = r.left + 'px'; cv.style.top = r.top + 'px'; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    const w = Math.max(2, Math.floor(r.width * dpr * core.quality)), h = Math.max(2, Math.floor(r.height * dpr * core.quality));
    if (w === W && h === H && !core.resized) return; core.resized = false; W = w; H = h; cv.width = w; cv.height = h;
    tScene = tex(2, 2, false); fbPaint = fb(tex(pot(w / 2), pot(h / 2), true)); fbField = fb(tex(Math.max(2, w >> 2), Math.max(2, h >> 2), false)); fbComp = fb(tex(w, h, false)); fbPrev = fb(tex(w, h, false));
  }
  function draw(p, target, w, h) { gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function bindT(p, name, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc(p, name), unit); }
  function frame() {
    capturePending = false; if (!gl || gl.isContextLost()) return; size();
    const now = performance.now(); core.tick(Math.min(.1, (now - (L._last || now)) / 1000)); L._last = now;
    const key = core.style().mode + (simplexOn ? 's' : '');
    if (core.stage >= 2 && (!progFull || progFull.key !== key)) { progFull = progCache[key] || (progCache[key] = prog(strip(FS_COMP(true), Object.assign({ PW_FULL: 1, PW_MODE: core.style().mode }, simplexOn ? { PW_SIMPLEX: 1 } : {})))); progFull.key = key; }
    gl.bindTexture(gl.TEXTURE_2D, tScene); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (e) {}
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.useProgram(progPaint); bindT(progPaint, 'tScene', 0, tScene); gl.uniform2f(loc(progPaint, 'uSrcPx'), 1 / Math.max(2, src.width), 1 / Math.max(2, src.height)); gl.uniform1f(loc(progPaint, 'uStep'), core.u().uA[0]);
    draw(progPaint, fbPaint, fbPaint.t.w, fbPaint.t.h); gl.bindTexture(gl.TEXTURE_2D, fbPaint.t); gl.generateMipmap(gl.TEXTURE_2D);
    const o = core.u();
    if (core.stage >= 2 && o.uA[1] > 0) { gl.useProgram(progField); bindT(progField, 'tPaint', 0, fbPaint.t); gl.uniform2f(loc(progField, 'uRes'), W, H); gl.uniform2f(loc(progField, 'uView'), L.viewX || 0, L.viewY || 0);
      gl.uniform2f(loc(progField, 'uPx'), 1 / fbPaint.t.w, 1 / fbPaint.t.h); gl.uniform1f(loc(progField, 'uTime'), (now - core.t0) / 1000); gl.uniform4fv(loc(progField, 'uE'), o.uE); draw(progField, fbField, fbField.t.w, fbField.t.h); }
    const p = (core.stage >= 2 && progFull) ? progFull : progLite; gl.useProgram(p);
    bindT(p, 'tScene', 0, tScene); bindT(p, 'tPaint', 1, fbPaint.t); bindT(p, 'tPrev', 2, fbPrev.t); bindT(p, 'tDepth', 3, tScene); bindT(p, 'tField', 4, fbField.t);
    gl.uniform2f(loc(p, 'uRes'), W, H); gl.uniform2f(loc(p, 'uView'), (L.viewX || 0), (L.viewY || 0)); gl.uniform1f(loc(p, 'uTime'), (now - core.t0) / 1000);
    gl.uniform1f(loc(p, 'uHasDepth'), 0); gl.uniform1f(loc(p, 'uFront'), core.front); gl.uniform1f(loc(p, 'uOn'), core.on ? 1 : 0); gl.uniform1f(loc(p, 'uNear'), .1); gl.uniform1f(loc(p, 'uFar'), 100);
    for (const k of ['uA', 'uB', 'uC', 'uD', 'uE', 'uF', 'uPalK']) gl.uniform4fv(loc(p, k), o[k]);
    for (const k of ['uPaper', 'uInk', 'uPalS', 'uPalM', 'uPalL']) gl.uniform3fv(loc(p, k), o[k]);
    draw(p, fbComp, W, H);
    gl.useProgram(progBlit); bindT(progBlit, 'tSrc', 0, fbComp.t); draw(progBlit, null, W, H);
    src.style.opacity = core.on ? '0' : '1'; cv.style.display = core.on ? 'block' : 'none';
    L.frames = (L.frames || 0) + 1;
  }
  // захват сразу после кадра игры (у WebGL-холста буфер иначе успевает очиститься)
  const rAF = root.requestAnimationFrame.bind(root);
  root.requestAnimationFrame = (cb) => rAF((t) => { cb(t); if (!capturePending) { capturePending = true; Promise.resolve().then(frame); } });
  init();
  L.snapshot = () => { if (!fbComp) return; gl.useProgram(progBlit); bindT(progBlit, 'tSrc', 0, fbComp.t); draw(progBlit, fbPrev, W, H); core.front = 0; core.frontT0 = performance.now(); };
  L.setStyle = (id) => { const i = typeof id === 'number' ? id : STYLES.findIndex((s) => s.id === id); if (i < 0) return; L.snapshot(); core.styleIdx = i; const s = STYLES[i]; if ((s.libs || []).includes('webgl-noise') && !simplexOn) { simplexOn = true; } core.emit(); };
  L.setPalette = (id) => { const i = typeof id === 'number' ? id : PALETTES.findIndex((p) => p.id === id); if (i < 0) return; L.snapshot(); core.palIdx = i; core.emit(); };
  L.setEnabled = (on) => { core.on = !!on; core.emit(); };
  L.setView = (x, y) => { L.viewX = x; L.viewY = y; };
  L.loseContextTest = () => { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); };
  L.onChange = (f) => core.listeners.push(f);
  L.info = () => ({ style: core.style().id, palette: core.pal().id, stage: core.stage, fps: Math.round(core.fps), quality: core.quality, frames: L.frames || 0, lost: L.lost || 0, revived: L.revived || 0 });
  return L;
}

root.PaintedWorlds = { attachThree, attachCanvas, STYLES, PALETTES, LIBS, loadLib, version: '1.0' };
})(typeof window !== 'undefined' ? window : this);
