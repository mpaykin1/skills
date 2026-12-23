// ЖИВЫЕ МАССЫ — поля, стаи, потоки и толпы на видеокарте. WebGL2, без библиотек.
// Все движения взяты из AtlasLivingWorlds и расширены. Правило: ../../01-stil-i-grafika/ZHIVYE_MASSY.md
// Процессор ничего не считает по штукам: он передаёт время, ветер, камеру и место касания.

// Движения. 1–17 — из атласа (windVS), 18–22 — оттуда же (world VS), 30–36 — частицы, 40+ — расширенные.
export const MOTION = {
  still: 0, grass: 1, flag: 2, river: 3, lamp: 4, hull: 5, sail: 6, rise: 7, bird: 8, orbit: 9, rope: 10, drop: 11,
  wake: 12, fish: 13, cloud: 14, leafFall: 15, mill: 16, torch: 17,
  sea: 18, banner: 19, fire: 20, web: 21, rock: 22,
  ember: 30, smoke: 31, snow: 32, dust: 33, firefly: 34, mist: 35, rain: 36,
  flock: 40, school: 41, herd: 42, stream: 43, jelly: 44, belt: 45, kelp: 46, fleet: 47, vortex: 48, butterfly: 49,
  ground: 50, sunward: 51, leap: 52, firework: 37, splash: 38, walker: 53, spark: 39,
};
// Живые поверхности: 1–19 из атласа, остальное для новых миров.
export const LOOK = {
  plain: 0, leaf: 1, water: 2, lava: 3, ice: 4, sand: 5, cloth: 6, metal: 7, flame: 8, portal: 9, rune: 10, glowLeaf: 11,
  snow: 12, wetRock: 13, waterfall: 14, web: 15, stone: 16, flicker: 17, meadow: 18, seabed: 19,
  windows: 20, street: 21, soft: 22, streak: 23, light: 24, cloud: 25, aurora: 26, wing: 27, bloom: 28, fish: 29, halo: 30, beam: 31, blend: 32,
};

// Атлас бликов: две ячеистые картинки, считаются один раз при запуске.
export function causticAtlas(size = 128, cells = 7, seed = 31971) {
  let s = seed >>> 0;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const make = () => Array.from({ length: cells * cells }, () => [0.12 + 0.76 * rand(), 0.12 + 0.76 * rand()]);
  const fields = [make(), make()], data = new Uint8Array(size * size * 4), wrap = x => ((x % cells) + cells) % cells;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) * cells / size, v = (y + 0.5) * cells / size, ix = Math.floor(u), iy = Math.floor(v);
    const k = 4 * (y * size + x);
    for (let f = 0; f < 2; f++) {
      let a = 1e9, b = 1e9;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const p = fields[f][wrap(iy + j) * cells + wrap(ix + i)], dx = ix + i + p[0] - u, dy = iy + j + p[1] - v;
        const d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      const z = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 0.19);
      data[k + f] = Math.round(255 * (1 - z * z * (3 - 2 * z)));
    }
    data[k + 3] = 255;
  }
  return { data, size };
}

// Картинка волн: сумма 46 бегущих в разные стороны волн. rg — наклон, b — высота. Без клеток и полос.
export function waveAtlas(size = 128) {
  let s = 9127; const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const waves = Array.from({ length: 46 }, () => {
    const a = rand() * 6.283, k = 1.5 + 13 * rand() * rand(), x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k);
    return x || y ? [x, y, rand() * 6.283, 1 / Math.pow(Math.hypot(x, y), 1.15)] : [1, 2, 0, 0.4];
  });
  const raw = new Float32Array(size * size * 3), top = [0, 0, 0], data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    for (const [x, y, f, h] of waves) {
      const q = 6.28318 * (x * (i % size) + y * Math.floor(i / size)) / size + f, c = Math.cos(q) * h;
      raw[i * 3] += c * x; raw[i * 3 + 1] += c * y; raw[i * 3 + 2] += Math.sin(q) * h;
    }
    for (let k = 0; k < 3; k++) top[k] = Math.max(top[k], Math.abs(raw[i * 3 + k]));
  }
  for (let i = 0; i < size * size; i++) { for (let k = 0; k < 3; k++) data[i * 4 + k] = 127.5 + 127.5 * raw[i * 3 + k] / top[k]; data[i * 4 + 3] = 255; }
  return { data, size };
}

export const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform float t, lens, uL, uWater, uHill, uRiver, uFog, uLight, uStars, uRidge, uSpeed;
uniform vec2 res; uniform vec3 eye, fw, rt, up, uHaze, uTop, uSun, uSunCol; uniform vec4 uHero, uWind; uniform vec2 uFocus; uniform int look;
uniform vec3 uTint, uMoon, uSunAt; uniform float uNight, uMoonOn, uDisc;
uniform sampler2D uCausticAtlas, uWaves;
// Карта смешанных миров (игра «Смешай миры»): A — что было, B — что принесли. Каналы: море, песок, снег, лава.
uniform float uMix; uniform sampler2D uMapA, uMapB; const float MAP=192.;
// ---- функции атласа без изменений ----
float lsCaustic(vec2 p,float t,vec2 flow,float scale){
  vec2 q=p*scale; vec2 wob=.035*vec2(sin(q.y*6.2+t*.8),cos(q.x*5.7-t*.65));
  float a=texture(uCausticAtlas,q+wob-t*(flow*scale+vec2(.022,.014))).r;
  float b=texture(uCausticAtlas,mat2(.8,.6,-.6,.8)*(q*1.12-wob-t*flow*scale)+t*vec2(.017,-.024)).g;
  return min(a,b)*.76+max(a,b)*.24;
}
float lsBottomLight(vec2 p,float t,vec2 flow,float scale,float depth,float visibility){
  return lsCaustic(p,t,flow,scale)*exp(-max(0.,depth)*.65)*clamp(visibility,0.,1.);
}
float lsQuantize(float v,float levels){return floor(clamp(v,0.,1.)*max(1.,levels)+.5)/max(1.,levels);}
float lsShoreFoam(float shoreDistance,vec2 p,float t,vec2 flow,float scale){
  float d=shoreDistance-.11*sin(t*1.7+p.y*.6);
  float band=exp(-abs(d)*5.5)*smoothstep(-.25,.02,shoreDistance);
  return band*(.22+.78*smoothstep(.12,.55,lsCaustic(p,t,flow,scale)));
}
float lsRipple(vec2 p,vec2 center,float age,float speed,float strength){
  if(age<0.||age>6.)return 0.; float r=length(p-center),d=r-age*speed;
  return strength*exp(-age*.65)*exp(-d*d*18.)*cos(d*19.);
}
float lsEmission(vec2 p,float t,vec2 flow,float scale){return pow(lsCaustic(p,t,flow,scale),2.);}
float lsGlint(vec2 p,float t,vec2 flow,float scale){
  return smoothstep(.48,.72,lsCaustic(p,t,flow,scale))*(.75+.25*sin(t*2.+p.x*2.));
}
float raHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float raNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(raHash(i),raHash(i+vec2(1,0)),f.x),mix(raHash(i+vec2(0,1)),raHash(i+vec2(1,1)),f.x),f.y);
}
// Порыв ветра идёт волной по миру. xy — сдвиг, z — сила порыва (для блеска).
vec3 raWind(vec2 worldXZ,float seconds,vec2 direction,float scale,float speed){
  vec2 dir=direction/max(length(direction),.0001); vec2 p=worldXZ*max(scale,.0001)-dir*seconds*speed;
  float n=.5*(raNoise(p)+raNoise(p*2.+vec2(17.3,9.1))); float g=smoothstep(.15,.95,n); g*=g;
  return vec3(dir*n*g,g);
}
// Корень стоит, верхушка гнётся: сдвиг растёт как квадрат высоты.
vec3 raBend(vec3 p,vec3 wind,float h,float amplitude,float stiffness){
  h=clamp(h,0.,1.); vec2 d=wind.xy*amplitude*h*h/max(stiffness,.1); return p+vec3(d.x,0.,d.y);
}
// Поверхность воды: 4 размера волн идут в разные стороны, ветер ходит пятнами (гладь и рябь рядом). Рисунок не повторяется.
vec3 waterNormal(vec2 p,float t,vec2 flow){
  vec2 w=raNoise(p*.021+3.)*vec2(5.,-4.); p+=w; float gust=smoothstep(.25,.75,raNoise(p*.033-t*.05)*.65+raNoise(p*.011+9.)*.35);
  vec2 n=(texture(uWaves,p*.017+t*(flow*.06+vec2(.004,.002))).rg-.5)*.55;
  n+=(texture(uWaves,mat2(.8,.6,-.6,.8)*p*.047+t*(flow*.12+vec2(-.007,.006))).rg-.5)*.5*(.5+gust);
  n+=(texture(uWaves,mat2(.31,.95,-.95,.31)*p*.139+t*(flow*.2+vec2(.013,.011))).rg-.5)*.5*gust;
  n+=(texture(uWaves,mat2(-.6,.8,-.8,-.6)*p*.41+t*(flow*.4+vec2(.021,-.026))).rg-.5)*.34*gust*gust;
  return normalize(vec3(n.x*.62,1.,n.y*.62));
}
// Световая сетка на дне: мягко изогнута, разной величины в разных местах, местами пропадает.
float lightNet(vec2 p,float t,vec2 flow){
  vec2 q=p+(texture(uWaves,p*.037+t*.003).rg-.5)*5.+(texture(uWaves,p*.13-t*.006).rg-.5)*1.2; float big=smoothstep(.35,.65,raNoise(p*.06+5.));
  return mix(lsCaustic(q,t,flow,.15),lsCaustic(mat2(.57,.82,-.82,.57)*q,t*.8,flow,.085),big)*(.25+.75*smoothstep(.3,.7,raNoise(p*.11-t*.04)));
}
float fb(vec2 p){return .55*raNoise(p)+.28*raNoise(p*2.03+7.)+.12*raNoise(p*4.17-3.)+.05*raNoise(p*8.3);}
// ---- земля, одинаковая для травы, стад и камеры (копия в groundHeight ниже) ----
float rowCurve(float x){return 5.*sin(x*.035)+2.*sin(x*.081);} // ряды цветов плавно изгибаются
float riverD(vec2 p){float z=p.y-6.*sin(p.x*.05)-3.*sin(p.x*.13);return abs(mod(z+80.,160.)-80.);}
float mixH(vec2 p){
  vec4 A=textureLod(uMapA,p/MAP+.5,0.), B=textureLod(uMapB,p/MAP+.5,0.); float wet=dot(A,vec4(B.x+0.,B.x,B.x,0.))+A.w*B.w+A.z*B.w*.95; // море, озеро, полынья, лава, горячий источник
  float hill=(textureLod(uWaves,p*.012,0.).b-.4)*1.5+(textureLod(uWaves,p*.05,0.).b-.5)*.4; return mix(-2.2,.65+max(0.,hill)*smoothstep(.1,.0,wet),smoothstep(.68,.32,wet));
}
float groundH(vec2 p){
  if(uMix>.5)return mixH(p);
  float h=uHill*(.5*sin(p.x*.11+sin(p.y*.07)*1.3)+.3*cos(p.y*.17-p.x*.05)+.2*sin(p.x*.23+p.y*.19));
  return uRiver>.5?mix(-1.7,h+1.2,smoothstep(3.,15.,riverD(p))):h;
}
float starLayer(vec3 d,float k,float rare,float size){
  vec2 g=vec2(atan(d.z,d.x)*k,d.y*k*1.1); vec2 id=floor(g); float r=raHash(id+k);
  vec2 at=fract(g)-.5-.5*(vec2(raHash(id+3.),raHash(id+9.))-.5); float l=length(at), tw=.72+.28*sin(t*(1.+r*3.)+r*90.);
  float ray=max(0.,1.-abs(at.x)*18.)*max(0.,1.-abs(at.y)*3.)+max(0.,1.-abs(at.y)*18.)*max(0.,1.-abs(at.x)*3.);
  return step(rare,r)*tw*(smoothstep(size,size*.25,l)*1.6+exp(-l*l*60.)*.5+ray*.35*step(k,40.));
}
// Огромная луна: моря, кратеры, край темнее, ореол
vec3 moonLight(vec3 d,out float cover){
  vec3 R=normalize(cross(uMoon,vec3(0,1,0))), U=cross(R,uMoon); vec2 m=vec2(dot(d,R),dot(d,U))/.2; float l=length(m), front=step(0.,dot(d,uMoon));
  cover=smoothstep(1.,.985,l)*front*uMoonOn; float z=sqrt(max(0.,1.-l*l)); vec2 q=m/(1.+z*.6);
  float seas=smoothstep(.42,.66,fb(q*2.1+vec2(3.7,1.2))), dirt=fb(q*9.); vec2 cr=texture(uCausticAtlas,q*.55+.3).rg;
  vec3 c=mix(vec3(1.2,1.17,1.14),vec3(.66,.66,.84),seas*.9)*(.82+.32*dirt)+cr.x*cr.y*.2; c*=.7+.34*z;
  float glow=exp(-max(0.,l-1.)*2.2)*.6+exp(-max(0.,l-1.)*.7)*.16; return mix(vec3(.62,.66,1.)*glow*front*uMoonOn,c,cover);
}
vec3 skyAt(vec3 d,float stars){
  vec3 c=mix(uHaze,uTop,smoothstep(-.05,.65,d.y)); float s=max(dot(d,uSunAt),0.);
  vec3 R=normalize(cross(uSunAt,vec3(0,1,0))), U=cross(R,uSunAt); float an=atan(dot(d,U),dot(d,R)); // лучи вокруг солнца
  float low=1.-smoothstep(.05,.4,uSunAt.y), ray=.5+.5*sin(an*14.+sin(an*5.)*1.5);
  c+=uDisc*uSunCol*(pow(s,700.)*1.6+pow(s,60.)*(.1+.42*low*ray)+pow(s,8.)*(.14+.3*low));
  vec2 p=d.xz/max(.06,d.y+.16); float cl=smoothstep(.49,.72,fb(p*1.7+vec2(t*.025,-t*.012)));
  c=mix(c,uHaze*.8+uSunCol*uDisc*.2,cl*smoothstep(.0,.14,d.y)*.7*(1.-uStars*.85));
  float cover=0.; vec3 m=uMoonOn>0.?moonLight(d,cover):vec3(0);
  if(uStars*stars>0.){
    float milk=exp(-pow(dot(d,normalize(vec3(.5,-.62,.6)))*3.4,2.))*smoothstep(.25,.8,fb(d.xz/(.5+d.y)*2.6));
    float st=starLayer(d,120.,.93,.16)+starLayer(d,62.,.94,.13)*1.3+starLayer(d,24.,.93,.075)*2.;
    vec3 tone=mix(vec3(1.,.86,.7),vec3(.75,.86,1.),raNoise(d.xz*9.));
    c+=uStars*smoothstep(-.02,.12,d.y)*(1.-cover)*(tone*st*1.25+vec3(.34,.3,.55)*milk*.6);
    float e=floor(t/5.), k=fract(t/5.)*5.; vec2 a=vec2(raHash(vec2(e,1.))-.5,.35+.35*raHash(vec2(e,2.))); // падающая звезда
    vec2 v=vec2(dot(d,rt),d.y)-a-vec2(.9,-.38)*k*.55, dir=normalize(vec2(.9,-.38)); float al=dot(v,dir);
    c+=uStars*step(k,1.)*(1.-k)*step(al,0.)*exp(al*11.)*smoothstep(.005,.0,abs(dot(v,vec2(-dir.y,dir.x))))*1.5*step(0.,dot(d,fw));
  }
  return mix(c+m*(1.-cover),m,cover);
}
vec3 sky(vec3 d){return skyAt(d,1.);}
vec3 horizon(vec3 d,vec3 col){ // на горизонте всегда горы и башни развалин
  if(uRidge<=0.||d.y>.4*uRidge)return col; float a=atan(d.z,d.x), x=a*26., id=floor(x), r=raHash(vec2(id,4.)), w=abs(fract(x)-.5);
  float tower=step(.72,r)*(.03+.05*r)*step(w,.17+.1*r)*(1.+.5*smoothstep(.17,.0,w));
  float far=uRidge*(.03+.07*raNoise(vec2(a*7.,1.))+.03*raNoise(vec2(a*21.,2.))), near_=uRidge*(.012+.045*raNoise(vec2(a*13.+9.,1.))+tower);
  if(d.y<far)col=mix(uHaze,uTop*.6+uHaze*.3,.35)+uDisc*uSunCol*pow(max(dot(d,uSunAt),0.),30.)*.25; if(d.y<near_)col=mix(uHaze,uTop*.35+uHaze*.22,.6); return col;
}
vec4 project(vec3 p){
  vec3 d=p-eye; float z=dot(d,fw); return vec4(dot(d,rt)*lens*res.y/res.x,dot(d,up)*lens,z*1.0008-.3,z);
}
`;

const VERTEX = COMMON + `
layout(location=0) in vec4 p; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1;
uniform int mode, place; uniform vec3 c0, c1, c2; uniform float uPatch, uFrom, uTo, uShadow; uniform vec4 uBase, uTopW; uniform float uRim;
// Высота нарисованной земли (треугольники сетки), чтобы ноги и тени касались её точно.
float meshH(vec2 p){
  if(uMix>.5)return groundH(p);
  vec2 g=floor(p/4.)*4., f=(p-g)/4.; float a=groundH(g), d=groundH(g+4.);
  return f.y>f.x?a+f.y*(groundH(g+vec2(0,4))-a)+f.x*(d-groundH(g+vec2(0,4))):a+f.x*(groundH(g+vec2(4,0))-a)+f.y*(d-groundH(g+vec2(4,0)));
}
out vec3 world, rest, color; out float gust, life; flat out float seed; out vec2 uv;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float wave(vec2 q){return .065*sin(q.x*2.1+q.y*.9-t*1.7)+.035*sin(q.y*4.3-q.x*.8+t*2.3);}
float seaWave(vec2 q){return .055*sin(q.x*1.5+q.y*.9-t*1.7)+.032*sin(q.y*2.3+t*1.1);}
// Бесконечность: каждый экземпляр сам перескакивает на другую сторону квадрата вокруг камеры.
vec2 wrapXZ(vec2 a){return a+uL*floor((eye.xz-a)/uL+.5);}
// Нос по направлению движения.
vec3 face(vec3 v,vec3 f){f=normalize(f);vec3 r=normalize(cross(vec3(0,1,0),f));return r*v.x+cross(f,r)*v.y+f*v.z;}
// Стая: общий путь, но каждый летит с задержкой, поэтому по стае бежит волна и она тянется лентой.
vec3 flockAt(vec3 o,float s,float g,float R,float T,float high,float flat_){
  float q=T-(o.x*.9+o.z*.6)*R*.09;
  bool near_=look==27||look==29||look==30; vec2 f=near_?mix(uFocus,eye.xz,look==27?.4:.3):uFocus; float far=look==27?11.:near_?10.:26.; // бабочки держатся ближе к зрителю
  vec3 c=vec3(f.x+far*sin(q*.17+g*2.1),high+2.5*sin(q*.31+g),f.y+far*cos(q*.13+g*1.7));
  float breathe=.75+.35*sin(q*.6+g*3.); o.xz=rot(q*.35*(1.3-length(o)*.5)+g)*o.xz;
  o+=.16*vec3(sin(T*1.3+s*40.),sin(T*1.7+s*71.),cos(T*1.1+s*57.));
  return c+o*R*vec3(breathe,flat_*(1.5-breathe),breathe);
}
void main(){
  vec3 v=p.xyz*i0.w, a=i0.xyz; float h=clamp(p.w,0.,1.), f, s=i1.y, scale=i0.w, str=i1.z, ext=i1.w;
  seed=s; gust=0.; life=1.; rest=p.xyz; uv=look==31?p.ww:p.xy; float T=t*uSpeed; bool bill=mode>=30&&mode<=39;
  if(mode==50){ // земля и вода — одна неподвижная сетка
    // Узлы всегда в одних и тех же точках мира (шаг 4 и 40), поэтому холмы и берега не плывут.
    float cell=p.w>.5?40.:uMix>.5?1.5:4.; vec2 g=p.xz+floor((uMix>.5?uFocus:eye.xz)/cell+.5)*cell;
    world=vec3(g.x,max(groundH(g),uWater)-p.w*.4,g.y); rest=world; color=c0; gl_Position=project(world); return;
  }
  if(mode!=40&&mode!=41&&mode!=45&&!bill)v.xz=rot(i1.x)*v.xz;
  // движение вдоль земли считается до поиска высоты
  if(mode==42){a.x+=T*str; a.z+=min(1.6,ext*5.)*sin(T*.2+s*6.);}
  if(mode==43){vec2 m=vec2(cos(i1.x),-sin(i1.x))*T*str; a.xz+=m;}
  if(mode==52||mode==38)a.x+=T*str;
  if(place==3)a.z+=6.*sin(a.x*.05)+3.*sin(a.x*.13);
  if(place!=6&&mode!=40&&mode!=41&&mode!=45&&mode!=47&&mode!=37){ // place 6 — точное место в бесконечном городе
    vec2 w=wrapXZ(a.xz);
    if(place==3){w.x=a.x+uL*floor((eye.x-a.x)/uL+.5); w.y=i0.z+6.*sin(w.x*.05)+3.*sin(w.x*.13);
      w.y+=160.*floor((eye.z-w.y)/160.+.5);}
    if(place==5)w.y+=rowCurve(w.x); // ряды
    a.xz=w; vec2 e=abs(a.xz-eye.xz)/uL; v*=1.-smoothstep(.42,.5,place==3?e.x:max(e.x,e.y));
  }
  if(place!=6&&mode!=1&&mode!=45&&!bill)v*=smoothstep(.8,3.2,length(a.xz-eye.xz)-.2*scale-(mode==0&&scale>3.?.25*scale+2.:0.)); // ничто не лезет в камеру
  if(mode==1&&scale>2.5)v*=smoothstep(.45*scale+3.,.45*scale+8.,length(a.xz-eye.xz)); // дерево не въезжает в камеру
  if(uTo>0.)v*=1.-smoothstep(uTo*.75,uTo,length(a.xz-eye.xz));
  if(uFrom>0.)v*=smoothstep(uFrom*.75,uFrom,length(a.xz-eye.xz)); // простые дальние цветы рядом не нужны
  vec3 wi=raWind(a.xz,T,uWind.xy,uWind.z,uWind.w); gust=wi.z;
  if(place==1||place==5||(uMix>.5&&place==6)){float g=mode==1||mode==51||bill?groundH(a.xz):meshH(a.xz); if(mode==42||mode==53)g=max(g,uWater-.25); else v*=step(uWater+.08,g); a.y+=g;}
  if(place==3||place==4)a.y+=uWater;
  if(place==4)v*=smoothstep(-.5,-1.6,groundH(a.xz)-uWater); // киты и лодки не заходят на острова
  if(uMix>.5&&uBase.x>=0.){ // вещь живёт только в своей смеси миров
    vec2 q=a.xz/MAP+.5; v*=smoothstep(uRim,uRim+.25,dot(textureLod(uMapA,q,0.),uBase)*dot(textureLod(uMapB,q,0.),uTopW));
  }
  vec2 away=a.xz-uHero.xy; float near_=exp(-dot(away,away)*uHero.z)*uHero.w; // касание или герой рядом
  float ff=sin(a.x*.6+a.z*.7+T*1.65+s*6.28), gg=sin(a.z*1.9-a.x*.48+T*2.7+s*10.);
  // ---- 17 движений атласа ----
  if(mode==51){ // подсолнухи поворачивают головы за солнцем, ночью опускают
    vec2 sd=normalize(mix(uSunAt.xz,vec2(-1.,.2),uNight)); v=p.xyz*scale; v.xz=vec2(v.x*sd.y+v.z*sd.x,-v.x*sd.x+v.z*sd.y);
    v=raBend(v,wi,h,str*scale*1.4,.8+s); v.xz+=h*h*scale*.04*vec2(ff,gg); v.xz+=normalize(away+.001)*near_*h*h*scale*.4; v.y*=1.-near_*.25;
  }
  if(mode==1){
    float D=length(a-eye); v.xz*=1.+D*.018*(1.-h); v=raBend(v,wi,h,str*scale*2.2,.55+s*.8);
    v.xz+=h*h*scale*(.10*vec2(ff,gg)); v.xz+=normalize(away+.001)*near_*h*h*scale*1.1; v.y*=1.-near_*.65;
  }
  if(mode==2){v.z+=scale*(h*(.13+gust*.28)*sin(T*3.5-p.x*3.8+s*6.28)+h*h*wi.y*.65);v.y+=scale*h*.07*sin(T*2.8-p.x*2.5);}
  if(mode==3)v.y+=wave(v.xz+a.xz);
  if(mode==4){v.xy=rot(.12*sin(T*1.9+s*6.28)+wi.x*.22)*v.xy; v.yz=rot(.10*sin(T*1.5+s*5.))*v.yz;}
  if(mode==5||mode==6){
    if(mode==6)v.z+=scale*(h*(.12+gust*.18)*sin(T*2.8+p.y*2.1+p.x*2.5)+h*h*.15);
    v.yz=rot(.08*sin(T*1.7+s*9.))*v.yz; v.xy=rot(.045*sin(T*1.3+s*7.))*v.xy; a.x+=2.3*sin(T*.19+s*6.)*cos(i1.x); a.z-=2.3*sin(T*.19+s*6.)*sin(i1.x); a.y+=wave(a.xz);
  }
  if(mode==7){life=fract(T*str+s); a.y+=life*ext; a.x+=life*(1.5+wi.x*4.); a.z+=life*.7; v*=sin(life*3.14159);}
  if(mode==8){v.y+=abs(v.x)*sin(T*8.+s*6.28)*.8; a.x+=sin(T*.24+s*6.28)*3.; a.z+=cos(T*.24+s*6.28)*2.; a.y+=.4*sin(T*.6+s*9.);}
  if(mode==9){f=T*.8+s*6.283; a.x+=cos(f)*str; a.y+=sin(f)*str; v*=.75+.25*sin(T*4.+s*22.);}
  if(mode==10){v.y+=h*sin(T*2.2+p.x*2.5)*.09*scale; v.z+=h*wi.y*.35*scale;}
  if(mode==11){life=fract(s+T*str); a.y-=life*ext; a.x+=life*.35; v*=sin(life*3.14159);}
  if(mode==12){life=fract(s+T*.43); a.x+=2.3*sin(T*.19+ext*6.)-life*2.5; a.z+=sin(s*32.)*life*.8; a.y+=wave(a.xz); v*=sin(life*3.14159);}
  if(mode==13){v.y+=scale*h*(.12+gust*.22)*sin(T*3.+s*8.); v.x+=scale*h*.13*sin(T*2.1+s*6.); a.y+=.13*sin(T*1.4+s*20.); a.x+=.35*sin(T*.7+s*6.);}
  if(mode==14){a.x+=4.*sin(T*.055+s*4.); a.z+=1.8*sin(T*.04+s*6.); v.xz*=1.+.08*sin(T*.17+s*5.);}
  if(mode==15){life=fract(T*str+s); a.y-=life*ext; a.x+=life*(1.+wi.x*3.); a.z+=.3*sin(life*12.+s*5.); v.xy=rot(life*10.+s*6.)*v.xy; v*=sin(life*3.14159);}
  if(mode==16){v=p.xyz*scale; v.xy=rot(T*.58*str+.12*sin(T*.7)+gust*.15+s*6.)*v.xy; v.xz=rot(i1.x)*v.xz;}
  if(mode==17){v.xz+=scale*h*.08*vec2(sin(T*7.+p.y*8.+s*9.),cos(T*6.+p.y*7.)); v.y*=1.+h*.12*sin(T*8.+s*5.);}
  // ---- ещё 5 оттуда же: морская волна, полотнище, костёр, паутина, качка ----
  if(mode==18)v.y+=seaWave(v.xz+a.xz);
  if(mode==19)v.z+=scale*h*(.20*ff+.07*gg+wi.y*.4);
  if(mode==20){v.x+=scale*h*.17*sin(T*5.+p.y*3.+s*9.); v.z+=scale*h*.12*cos(T*4.+p.y*2.+s*5.);}
  if(mode==21)v.z+=scale*h*.11*sin(T*2.4+p.x*3.+s*6.);
  if(mode==22){v.xy=rot(.045*sin(T*1.4+s*6.))*v.xy; v.yz=rot(.025*cos(T*1.8+s*6.))*v.yz; a.y+=.055*sin(T*1.65+s*6.);}
  // ---- 7 видов частиц атласа ----
  if(bill){
    life=fract(T*str+s); float q=life; int k=mode-30;
    if(k==0){a.y+=q*3.*ext; a.x+=sin(q*3.+s*9.)*.7+q*.8; a.z+=q*.6;}
    if(k==1){a.y+=q*5.*ext; a.x+=q*1.4; a.z+=sin(q*4.+s*9.)*.5; v*=1.+q*1.6;}
    if(k==2){a.y-=q*7.*ext; a.x+=q*1.2; a.z+=sin(q*6.+s*8.)*.2;}
    if(k==3){a.x+=q*12.-6.; a.y+=sin(q*6.+s*12.)*.25; a.z+=q*2.;}
    if(k==4){a.y+=q*2.5*ext; a.x+=sin(q*6.+s*15.)*.5; a.z+=cos(q*6.+s*15.)*.5;}
    if(k==5){a.y+=q*1.5*ext; a.x+=q*3.; a.z+=q*1.5; v*=1.+q;}
    if(k==6){a.y-=q*7.*ext; a.x+=q*1.1; v.x*=.07;}
    if(k==9){life=.5; gust=str;} // искра, место которой задаёт игра
    if(k==4&&uMix<.5)v*=uNight; // светлячки только ночью
    if(k==7){ // салют: ракета, вспышка, падающие искры
      float g=ext, pe=T*.17+raHash(vec2(g,5.)), n=floor(pe), q2=fract(pe), b=max(0.,q2-.22)/.78;
      vec3 c=vec3(uFocus.x+50.*(raHash(vec2(g,n))-.5),20.+16.*raHash(vec2(n,g+2.)),uFocus.y+50.*(raHash(vec2(n+4.,g))-.5));
      a=q2<.22?vec3(c.x,c.y*q2/.22,c.z)-vec3(0,s*1.6,0):c+i0.xyz*str*(1.-exp(-b*5.))-vec3(0,b*b*9.,0);
      life=q2<.22?.5:mix(.5,1.,b); v*=smoothstep(uMix*.6,1.,uNight)*(q2<.22?.5:1.-b*.6);
    }
    bool lie=false;
    if(k==8){ // брызги: те же фаза и путь, что у кита. Выпрыгнул — фонтан, нырнул — корона капель и круг пены
      float e=i1.x, r1=raHash(vec2(e*91.,s*37.)), r2=raHash(vec2(e*53.,7.+s)), r3=raHash(vec2(e*17.,s+3.)), w=1.1*6./(4.+scale*2.);
      bool dive=r1>.38; float dry=asin(clamp(.35/max(ext,.5),0.,.9)); float ph=mod(T*w+s*40.-(dive?3.14159-dry-.42:dry-.5),6.28318);
      float big=sqrt(scale), age=ph/w-r2*.22*big, len=(1.+.55*r3)*big; lie=dive&&r3>.86; if(lie)len*=2.2;
      float q3=age/len; a.x-=str*ph/w; a.x+=scale*.35; life=age<0.||q3>1.?0.:.5+.5*q3;
      float up_=(dive?5.2:4.2)*big*(.25+.85*r2*r2), out_=(dive?1.7:r2>.6?.25:1.25)*big*(.35+r1); vec2 di=vec2(cos(e),sin(e));
      a.xz+=di*(scale*(dive?.3:.12)+out_*age*(1.-.25*q3)); a.y+=lie?.05:max(0.,up_*age-4.9*age*age);
      v=p.xyz*(lie?scale*(.5+1.6*q3):scale*(dive?1.5:1.)*(.05+.32*r3*r3*r3)*(1.+1.2*q3)*(.75+.35/big)); gust=lie?2.:0.; v*=step(.01,life)*smoothstep(-.5,-1.6,groundH(a.xz)-uWater);
    }
    v=lie?vec3(v.x,0.,v.y):rt*v.x+(k==6?vec3(0,1,0):up)*v.y;
  }
  // ---- расширенные: массы ----
  if(mode==40||mode==41){ // стая птиц, косяк рыб, рой
    bool sea=mode==41; float g=floor(ext), high=fract(ext)*100., R=str, sq=sea?.5:.34;
    vec3 A=flockAt(i0.xyz,s,g,R,T,high,sq), B=flockAt(i0.xyz,s,g,R,T+.08,high,sq);
    vec2 d=A.xz-uHero.xy; float q=exp(-dot(d,d)*.02)*uHero.w; A.xz+=normalize(d+.001)*q*7.; A.y+=q*(sea?1.:4.)*(s-.2);
    if(sea)v.x+=scale*h*.22*sin(t*(9.-min(5.,scale))+s*20.+p.z*5.); else if(look==27)v.y+=abs(v.x)*(.35+sin(T*(9.+s*4.)+s*40.))*1.2; // бабочки машут чаще
    else v.y+=abs(v.x)*sin(T*(7.+s*3.)+s*40.)*.9;
    if(place==1)A.y=max(A.y,groundH(A.xz)+1.); v=(look==30?rt*v.x+up*v.y:face(v,B-A))*smoothstep(1.5,6.,length(A-eye)); a=A; gust=.5+.5*sin(T*.9+i0.x*3.+s*2.);
  }
  if(mode==42){ // стадо, войско, толпа: шаг, ноги, наклон корпуса
    float q=T*(2.+abs(str)*1.1)+s*40.; v.x+=scale*h*.34*sin(q+sign(p.z)*1.57+sign(p.x)*.9); a.y+=abs(sin(q*.5))*ext*scale;
    v.xy=rot(.07*ext*sin(q))*v.xy; if(str<0.)v.x=-v.x; a.z+=sign(away.y+.01)*near_*3.;
  }
  if(mode==53){float q=T*(5.+scale)+s*40.; v=p.xyz*scale; v.x+=scale*h*.34*str*sin(q+sign(p.z)*1.57+sign(p.x)*.9); v.xz=rot(i1.x)*v.xz; a.y+=abs(sin(q*.5))*.07*str*scale;} // идёт туда, куда ведёт игра
  if(mode==52){ // дельфины и киты выпрыгивают дугой
    float q=T*1.1*(6./(4.+scale*2.))+s*40.; v.y+=scale*h*.3*sin(q*3.); v.xy=rot(.75*cos(q))*v.xy; a.y+=ext*scale*(sin(q)-.35);
  }
  if(mode==43)a.y+=ext*sin(T*1.2+s*20.); // поток машин, кораблей, муравьёв
  if(mode==44){ // медузы: купол сжимается, щупальца отстают
    float q=T*1.6+s*30.; v.xz*=1.+.22*sin(q-h*2.5); v.y+=scale*h*.2*sin(q-h*3.); v.xz+=scale*h*h*.35*vec2(sin(q*.5-h*4.),cos(q*.4-h*3.));
    a.y+=.9*sin(q*.25)+.15*sin(q); a.x+=2.*sin(T*.1+s*9.);
  }
  if(mode==45){ // пояс камней вокруг центра, каждый кувыркается сам
    f=i0.x+T*str; v.xy=rot(T*(s-.5)*1.4+s*9.)*v.xy; v.yz=rot(T*(.5-s)*.9+s*7.)*v.yz;
    a=vec3(eye.x+cos(f)*i0.z,i0.y+sin(f*2.+s*6.)*1.5+sin(f)*i0.z*ext,eye.z+sin(f)*i0.z);
  }
  if(mode==46){ // ламинария: волна бежит снизу вверх
    v.xz+=scale*h*str*.16*vec2(sin(T*1.1-h*5.+s*6.+a.x*.3),cos(T*.9-h*4.+s*9.+a.z*.3)); v.xz+=wi.xy*h*h*scale*.5;
    v.xz+=normalize(away+.001)*near_*h*scale*.25;
  }
  if(mode==47){ // клин: корабли, журавли, дроны
    float g=ext, q=T*.11+g*2.1; vec3 c=vec3(eye.x+60.*sin(q),i0.y,eye.z+60.*cos(q)); vec3 dir=vec3(cos(q),.04*sin(q*5.),-sin(q));
    vec3 o=vec3(i0.x+.5*sin(T*.7+s*20.),.5*sin(T*.9+s*30.),i0.z); v.xy=rot(.16*sin(T*.5+s*9.))*v.xy;
    if(str>0.)v.y+=abs(v.x)*sin(T*5.*str+s*6.)*.6; v=face(v,dir); a=c+face(o,dir);
  }
  if(mode==48){ // вихрь: листья, снег, мусор, магия
    life=fract(T*str+s); f=T*(4.-life*2.4)+s*40.; float r=(.4+life*life*ext*.45)*(.7+.6*fract(s*7.));
    a+=vec3(cos(f)*r+1.2*sin(T*.5+life*3.),life*ext,sin(f)*r); v.xy=rot(T*3.+s*30.)*v.xy; v*=sin(life*3.14159);
  }
  if(mode==49){ // бабочки
    v.y+=abs(v.x)*(.3+sin(T*11.+s*40.))*1.1; f=T*.7+s*50.; a+=vec3(1.4*sin(f)+.4*sin(f*3.1),.5+.35*sin(f*2.3)+.2*sin(f*5.),1.4*cos(f*.8));
    a.xz+=normalize(away+.001)*near_*2.; a.y+=near_*1.5;
  }
  // Цвет пятнами по миру: трава и цветы растут полянами, а не вперемешку.
  float n=raNoise(a.xz*uPatch)+.22*(s-.5), m=smoothstep(.36,.46,n), k2=smoothstep(.56,.66,n);
  if(mode==40||mode==41||mode==37){n=mode==37?raHash(vec2(ext,floor(T*.17+raHash(vec2(ext,5.))))):mod(floor(ext),3.)/3.; color=look==29||look==30?c0:n<.3?c0:n<.6?c1:c2;} // вся стая одного цвета
  else color=uPatch>0.?mix(mix(c0,c1,m),c2,k2):(s<.34?c0:s<.67?c1:c2);
  world=v+a;
  if(uShadow>.5){ // тень: та же форма, положенная на землю в сторону от солнца
    float high=max(0.,world.y-max(meshH(world.xz),uWater)); world.xz-=uSun.xz/max(uSun.y,.3)*high; world.y=max(meshH(world.xz),uWater)+.05;
  }
  gl_Position=project(world); if(uShadow>.5)gl_Position.z-=.0006*gl_Position.w;
}`;

const FRAGMENT = COMMON + `
in vec3 world, rest, color; in float gust, life; flat in float seed; in vec2 uv; out vec4 o;
uniform sampler2D glyphs; uniform vec3 c0, c1, c2; uniform float uPatch, uGlow, uGround, uShadow; uniform vec4 uRing; uniform vec3 uRingCol, uPal[16];
vec3 hue(float h){return clamp(abs(fract(h+vec3(0,.667,.333))*6.-3.)-1.,0.,1.);}
// Буквенная штриховка атласа. Размер ступенями, поэтому рисунок не плывёт при движении камеры.
float inkAt(vec2 q,float cell){vec2 g=q/cell; float id=floor(raHash(floor(g))*12.); return texture(glyphs,vec2((id+fract(g.x))/12.,fract(g.y))).r;}
float ink(vec2 q,float D){float l=log2(max(D,4.)*.011), b=floor(l); return mix(inkAt(q,exp2(b)),inkAt(q,exp2(b+1.)),smoothstep(.3,.9,l-b));}
void main(){
  vec3 V=normalize(eye-world); float D=length(eye-world);
  if(uShadow>.5){o=vec4(uTop*.12,(uNight>.5?.34:.46)*exp(-D*uFog*1.4)); return;}
  if(look==30){o=vec4(color,pow(max(0.,1.-length(uv)*2.),2.2)*(.2+.5*gust)*uGlow*exp(-D*uFog)); if(o.a<.004)discard; return;} // ореол
  if(look==31){o=vec4(color,pow(1.-clamp(uv.x,0.,1.),2.)*pow(abs(dot(normalize(cross(dFdx(world),dFdy(world))),V)),1.5)*uGlow*exp(-D*uFog)); return;} // луч фары
  if(look==26){ // полярное сияние: огромное знамя, светится снизу вверх столбами
    float k=clamp(-rest.y/.5,0.,1.), st=.35+.65*raNoise(vec2(rest.x*9.+t*.12+seed*9.,t*.1));
    float a=st*smoothstep(0.,.75,k)*smoothstep(1.,.88,k)*smoothstep(0.,.15,rest.x)*smoothstep(4.,3.4,rest.x)*uGlow;
    o=vec4(mix(c1,c0,k),a*uNight); return;
  }
  if(look==22||look==23){
    float a=look==23?pow(max(0.,1.-abs(uv.x)*2.),2.)*.4:pow(max(0.,1.-length(uv)*2.),2.);
    if(look==22&&uGlow<.5){vec2 k=uv*4.4+seed*19.-t*vec2(.05,.03); k+=.17*vec2(sin(k.y*2.7+t*.31),cos(k.x*3.1-t*.27)); a*=1.6*smoothstep(.16,.72,fb(k));} // клубы из «Зимнего экспресса»
    if(uPatch<-1.5){float l=length(uv)*2.; a=gust>1.5?smoothstep(1.,.7,l)*smoothstep(.15,.75,l)*smoothstep(.38,.62,fb(world.xz*2.2+seed*9.)):smoothstep(1.,.25,l)*.8;} // капли чёткие, пена кольцом
    if(uMix>.5&&uPatch>90.)a*=gust; // яркость искры задаёт игра
    a*=sin(life*3.14159)*uGlow*exp(-D*uFog*.6); if(a<.004)discard; o=vec4(uGlow<.5||uPatch<-1.5?color*uTint*min(1.,uLight):color,a); return;
  }
  bool land=look==18||look==28||look==5||look==12||look==13||look==19||look==21; float gh=0.;
  vec3 N=normalize(cross(dFdx(world),dFdy(world))); if(dot(N,V)<0.)N=-N;
  if(look==32){ // земля, на которой встречаются миры
    vec2 p=world.xz, uw=p/MAP+.5; vec4 A=texture(uMapA,uw), B=texture(uMapB,uw); float h=groundH(p), fog=exp(-D*uFog), ring=0.; vec3 c=vec3(0), n=vec3(0,1,0); float glow_=0.;
    for(int b=0;b<4;b++)for(int k=0;k<4;k++)c+=A[b]*B[k]*uPal[k*4+b];
    if(h<uWater){
      float lava=smoothstep(.35,.65,A.w*B.w/(A.w*B.w+dot(A.xyz,vec3(B.x))+A.z*B.w+.001)), spring=A.z*B.w, depth=uWater-h; n=waterNormal(p,t,vec2(.06,.09));
      vec3 w=mix(vec3(.1,.62,.66),vec3(.03,.24,.44),1.-exp(-depth*.7)); w=mix(w,vec3(.3,.86,.82),smoothstep(.2,.7,spring)); w+=vec3(.6,.95,.95)*lightNet(p+n.xz*2.,t,vec2(.02))*exp(-depth*.35)*.55;
      vec3 R=reflect(-V,n); R.y=abs(R.y)+.02; R=normalize(R); w=mix(w*uTint*uLight,skyAt(R,0.),.08+.5*pow(1.-max(dot(V,n),0.),4.)); w+=uSunCol*pow(max(dot(R,uSun),0.),120.)*.9; w=mix(w,vec3(.95),lsShoreFoam(depth*.6+.11*sin(t*1.7+p.y*.6),p,t,vec2(.02),.17)*.85);
      float e=smoothstep(.12,.56,lsCaustic(p+(texture(uWaves,p*.05).rg-.5)*5.,t,vec2(.02,-.10),.14)); vec3 l=mix(vec3(.62,.07,.01),vec3(1.,.4,.04),smoothstep(.0,.7,e+.5*raNoise(p*.35-t*.15)))+vec3(1.,.7,.2)*pow(e,3.)*.9; l=mix(l,vec3(1.,.75,.3),exp(-depth*3.)*.6);
      c=mix(w,l,lava); glow_=lava;
    }else{
      n=normalize(vec3(h-groundH(p+vec2(.6,0)),.6,h-groundH(p+vec2(0,.6)))); float f=fb(p*.9), sand=B.y*A.y, snow=B.z*(A.z+A.x), hot=B.w*(A.x+A.y*.7);
      c*=.78+.4*f; c*=1.+sand*.13*sin(p.x*2.6+p.y*1.1+f*7.); c+=snow*.16*step(.93,raNoise(p*7.))+B.y*A.w*(.5+.5*sin(vec3(0,2,4)+p.x*.6+p.y*.4+t*.8))*.35; // блеск снега, радуга стекла
      float cr=texture(uCausticAtlas,p*.11).r; c=mix(c,vec3(.85,.96,1.),B.z*A.x*smoothstep(.45,.8,cr)*.7); c+=vec3(1.,.34,.05)*hot*smoothstep(.5,.85,cr)*(.75+.25*sin(t*2.+p.x)); // трещины льда, жар в камне
      c*=uTint*uLight*(.5+.6*max(dot(n,uSun),0.)); c+=vec3(1.,.36,.08)*exp(-max(0.,h-uWater)*3.)*A.w*B.w*1.4; c*=mix(.72,1.,smoothstep(0.,.35,h-uWater));
    }
    float l=length(p-uRing.xy), an=atan(p.y-uRing.y,p.x-uRing.x); ring=uRing.w*(smoothstep(.35,.0,abs(l-uRing.z))*step(.35,fract(an*3.8197+t*.4))+.16*smoothstep(uRing.z,uRing.z*.2,l)); c=mix(c,uRingCol*1.25,clamp(ring,0.,1.));
    c=mix(uHaze,c,mix(fog,1.,glow_*.4)); o=vec4(pow(max(c,0.),vec3(.91)),1.); return;
  }
  if(uGround>.5){ // берег — точная линия высоты, одинаковая в каждом кадре
    gh=groundH(world.xz); if(land==(gh<uWater))discard;
    N=land?normalize(vec3(gh-groundH(world.xz+vec2(.5,0)),.5,gh-groundH(world.xz+vec2(0,.5)))):vec3(0,1,0);
  }
  vec2 q=abs(N.y)>.6?rest.xz:abs(N.x)>abs(N.z)?rest.zy:rest.xy; vec3 col=color; float g=lsGlint(q,t,vec2(.05,.04),.4);
  float c=lsCaustic(q,t,vec2(.06,.095),.3), shade=.5+.5*max(dot(N,uSun),0.), glow=0., draw=.0, wet=0.;
  if(look==0||look==1||look==6||look==7)col*=.86+.28*raNoise(rest.xy*9.+rest.zx*7.); // зерно материала закреплено на предмете (из «Зимнего экспресса»)
  float cloud=.74+.26*smoothstep(.3,.7,raNoise(world.xz*.045-vec2(t*.09,t*.035))); // тени облаков
  float back=pow(max(dot(-V,uSun),0.),5.); // свет насквозь: лепестки горят против солнца и луны
  if(look==1){
    col*=.5+.62*clamp(rest.y,0.,1.)+.45*gust; col*=.82+.36*raNoise(world.xz*.9+vec2(t*.15,-t*.11)); // переливы листвы
    col+=uSunCol*(.10*g+(col*.9+.05)*back*clamp(rest.y,0.,1.)); shade=.82;
  }
  if(look==27){float e=length(rest.xz*vec2(1.,1.2)); col*=1.25-.95*smoothstep(.27,.36,e)-.8*smoothstep(.035,.015,abs(rest.x)); col+=uSunCol*col*back; shade=.9;}
  if(look==28){ // поле цветов одного цвета: рядом листва и земля, вдали сплошной цвет
    float k=uPatch<0.?smoothstep(.10,.24,.5-abs(fract((world.z-rowCurve(world.x))/2.4)-.5)):1.; float n=fb(world.xz*.7), far=.15+.85*smoothstep(7.,22.,D);
    vec3 w=raWind(world.xz,t*uSpeed,uWind.xy,uWind.z,uWind.w); col=mix(c0*(.7+.5*n),mix(c2*(.45+.4*n),c1*(.72+.36*n+.3*w.z),far),k);
    col+=uSunCol*c1*back*far*k*.8; shade=.6+.4*shade; draw=.1;
  }
  if(look==2){ // вода: волны, дно, блики, пена у берега, круги
    vec2 fl=uRiver>.5?vec2(.5,.1):vec2(.06,.09), p=world.xz; N=waterNormal(p,t,fl); N=normalize(vec3(N.xz*(1.-.55*smoothstep(25.,120.,D)),N.y).xzy);
    float depth=uGround>.5?max(0.,uWater-groundH(p)):1.25, fres=.03+.97*pow(1.-max(dot(V,N),0.),4.); vec2 bend=N.xz*min(depth,2.)*1.4; // дно дрожит сквозь волны
    col=mix(c0,c1,1.-exp(-depth*.65))*(.86+.3*raNoise(p*.05+t*.02)); col+=c2*lightNet(p+bend,t,fl*.3)*exp(-depth*.55-D*.02)*.75;
    vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; R=normalize(R); col=mix(col*uTint*uLight,skyAt(R,0.),.1+.72*fres);
    float lane=max(dot(R,uSun),0.); col+=uSunCol*(pow(lane,260.)*1.5+pow(lane,30.)*.16); // дорожка солнца или луны
    float edge=uGround>.5?depth*.8+.11*sin(t*1.7+p.y*.6):max(0.,abs(uPatch)-(uPatch>-2.?length(rest.xz):abs(rest.x))), foam=lsShoreFoam(edge,p+(texture(uWaves,p*.07).rg-.5)*4.,t,fl*.3,.17), rip=0.; // полоса пены у берега стоит
    vec2 cell=floor(p/11.); float lucky=step(.8,raHash(cell+31.)); vec2 ce=(cell+.3+.4*vec2(raHash(cell),raHash(cell-5.)))*11.; // редкие круги от рыб
    rip=lucky*lsRipple(p,ce,mod(t+raHash(cell)*17.,17.),.45,.35)+uHero.w*lsRipple(p,uHero.xy,mod(t,1.6),1.6,.7);
    col+=c2*max(0.,rip)*uLight; col=mix(col,vec3(.8,.93,.88)*uLight*uTint,foam*.8); shade=1.; cloud=1.; wet=1.;
  }
  if(look==29){ // рыбы: узор породы (uPatch) и способ сияния (uGlow)
    int k=int(uPatch+.5), L=int(uGlow+.5); float z=rest.z, y=rest.y, belly=smoothstep(-.07,.05,y); col=mix(c1,c0,belly); shade=.62+.38*max(N.y,0.);
    if(k==1){float b=min(min(abs(z-.1),abs(z+.06)),abs(z+.22)); col=mix(c0,c1,smoothstep(.034,.026,b)); col*=1.-.85*smoothstep(.05,.04,b)*smoothstep(.028,.034,b);}
    if(k==2)col=mix(c0,c1,smoothstep(.03,.018,abs(y-.01-.03*sin(z*9.))));
    if(k==3){vec2 s=vec2(z*26.+mod(floor(y*22.),2.)*.5,y*22.); col=mix(c0,c1,.15+.75*smoothstep(.2,.55,length(fract(s)-vec2(.5,.2)))); col=mix(col,c2,smoothstep(-.2,-.3,z));}
    if(k==4){vec2 s=vec2(z,y)*17.; col=mix(c0,c1,smoothstep(.36,.26,length(fract(s)-.5+.25*(vec2(raHash(floor(s)),raHash(floor(s)+9.))-.5))));}
    if(k==5)col=mix(c0,c1,smoothstep(-.1,.25,sin(z*46.+y*5.)));
    if(k==6)col=mix(c1,c0,smoothstep(-.17,-.13,z))*(1.-.7*smoothstep(.035,.02,abs(length(vec2(z+.02,y-.01)*vec2(1.,1.8))-.12)));
    if(k==7)col=c0*(.8+.35*belly);
    if(k==8){col=mix(c1,c0,smoothstep(-.1,.0,y)); col*=1.-.3*step(y,-.05)*smoothstep(.2,.6,sin(rest.z*70.))*step(0.,rest.x);} // кит: светлое брюхо в складках
    if(k<7){float e=length(vec2(z-.185,y-.028)); col=mix(col,vec3(.95),smoothstep(.034,.028,e)); col*=smoothstep(.014,.021,e);}
    vec3 H=reflect(-uSun,N); col+=(.12+.5*step(uPatch,.5))*uSunCol*pow(max(dot(H,V),0.),9.)*(.6+.4*sin(t*3.+seed*40.)); float q1=0.; vec3 lamp=c2;
    if(L==1)q1=smoothstep(.045,.012,abs(y-.015))*(.75+.25*sin(t*2.+seed*9.));                                        // неоновая полоса
    if(L==2){vec2 s=vec2(z*18.,y*18.); q1=smoothstep(.34,.1,length(fract(s)-.5))*(.35+.65*smoothstep(-.2,.8,sin(t*3.-z*14.+seed*9.)));} // бегущие огоньки
    if(L==3){lamp=hue(gust*.6+t*.07+z*.3); q1=.82;}                                                                    // радуга бежит по косяку
    if(L==4)q1=max(smoothstep(.02,.008,abs(y)),smoothstep(.3,.85,sin(z*58.))*smoothstep(.1,.02,abs(y))*step(-.24,z)*step(z,.12)); // скелет
    if(L==5)q1=pow(.5+.5*sin(t*2.6-z*5.+gust*5.),3.)*.95;                                                              // сердцебиение стаи
    if(L==6)q1=step(.55,raNoise(vec2(z*9.-t*14.,seed*50.+floor(t*9.))))*smoothstep(.09,.0,abs(y-.04*sin(z*25.+t*30.)))*1.2; // молнии
    if(L==7)q1=step(.16,y)*step(.2,z)*(.8+.2*sin(t*4.+seed*30.));                                                      // фонарь удильщика
    if(L==8){lamp=mix(c2,c1,.5+.5*sin(t*1.7+z*8.+seed*6.)); q1=.35+.5*raNoise(vec2(z*14.-t*1.5,y*14.+seed*9.));}        // кальмар меняет цвет
    q1=clamp(q1,0.,1.); col=mix(col,lamp*1.25,q1); glow=q1;
  }
  if(look==3){float e=smoothstep(.12,.56,lsCaustic(q+(texture(uWaves,q*.05).rg-.5)*5.,t,vec2(.02,-.10),.14)); col=mix(c0,c1,e)+c2*pow(e,3.)*.85; glow=e;}
  if(look==4){col+=c2*pow(c,1.8)*(.6+.4*sin(t*1.2+seed*9.)); col+=c1*.5*pow(1.-abs(dot(V,N)),3.); glow=.35;}
  if(look==5){float w=sin(q.x*7.+q.y*2.+fb(q*.3)*4.-t*1.1); col*=.88+.14*w*exp(-D*.03); col+=.12*g*uSunCol; draw=.2;}
  if(look==6){col*=.82+.25*sin(rest.x*8.+rest.y*3.+t*2.)*.5+.25*gust; col+=g*.075;}
  if(look==7){float sp=pow(max(dot(reflect(-uSun,N),V),0.),18.); col+=uSunCol*(sp*.95+g*.11)+c*.06;}
  if(look==8){float e=smoothstep(.08,.72,fb(vec2(q.x*3.,q.y*2.-t*2.4))+c*.43); col=mix(c0,c1,e); glow=1.;}
  if(look==9){float r=length(rest.xy), sw=lsEmission(q,t,vec2(.09,-.12),.43); col=c0+c1*(.6*lsQuantize(sw,7.)+.24+.14*sin(t*2.4-r*9.)); glow=.9;}
  if(look==10){col*=.4+.9*(.55+.45*sin(t*1.8+rest.y*.6+seed*12.)); glow=.8;}
  if(look==11){col*=.35+.5*clamp(rest.y,0.,1.); col+=c2*pow(c,1.6)*(.8+.5*sin(t*1.5+seed*9.))+c2*.5*clamp(rest.y,0.,1.)*gust; glow=.5;}
  if(look==12){col*=.9+.1*fb(q*2.); shade=.45+.55*shade; col+=vec3(.5,.6,.7)*g*.5*uLight*uGround; draw=.14*uGround;}
  if(look==13){col*=.8+.3*raNoise(q*3.); col+=c2*lsBottomLight(q,t,vec2(.04,.09),.4,.7,1.)+g*.14; draw=.3;}
  if(look==14){float e=fb(vec2(q.x*5.,q.y*1.4+t*2.4)); col=mix(c0,c1,smoothstep(.3,.78,e+c*.21)); shade=1.;}
  if(look==15){col+=g*.6; glow=.3;}
  if(look==16){col*=.72+.5*fb(q*1.4); draw=.34;}
  if(look==17){col*=.8+.2*sin(t*5.+seed*28.); glow=1.;}
  if(look==18){ // луг под травой: те же поляны, что у травы
    float n=raNoise(world.xz*uPatch); col=mix(mix(c0,c1,smoothstep(.36,.46,n)),c2,smoothstep(.56,.66,n));
    vec3 w=raWind(world.xz,t*uSpeed,uWind.xy,uWind.z,uWind.w); col*=.5+.2*fb(world.xz*.8)+.35*w.z; draw=.12;
    col=mix(vec3(.33,.27,.18)*uLight,col,smoothstep(uWater,uWater+.5,world.y));
  }
  if(look==19){float n=fb(world.xz*.2); col=mix(c0,c1,n); col+=c2*lightNet(world.xz,t,vec2(.03,.05))*.85; draw=.15;}
  if(look==20){ // дома: окна живут своей жизнью
    vec2 w=vec2(abs(N.x)>.5?world.z:world.x,rest.y)*vec2(1.1,.9), id=floor(w), b=abs(fract(w)-.5); float r=raHash(id+seed*91.);
    float on=step(.55,fract(r*7.+floor(t*.12+r*9.)*.37)), in_=step(b.x,.3)*step(b.y,.28)*step(abs(N.y),.5);
    vec3 lamp=mix(vec3(1.,.72,.36),vec3(.5,.8,1.),step(.8,r)); col=mix(col*shade,lamp*(.75+.25*r),in_*on*.95); glow=in_*on; draw=.0;
  }
  if(look==21){ // мокрая улица: разметка, отражения, круги от дождя
    float unit=uPatch>10.?uPatch/24.:1.; vec2 r=abs(mod(world.xz+12.*unit,24.*unit)-12.*unit)/unit; float road=min(r.x,r.y), walk=smoothstep(3.6,3.9,road); col=mix(c0,c1,walk);
    float dash=step(road,.07)*step(.5,fract((r.x<r.y?world.z:world.x)*.4)); col+=dash*.35; vec2 cell=floor(world.xz*.8);
    float rip=0.; for(int i=0;i<2;i++){float k=float(i); vec2 ce=(cell+.25+.5*vec2(raHash(cell+k),raHash(cell-k-5.)))*1.25;
      rip+=lsRipple(world.xz*4.,ce*4.,mod(t*2.2+k*3.+raHash(cell)*6.,6.),.35,.5);}
    float wet=(1.-walk)*(.5+.5*fb(world.xz*.5)); vec3 R=reflect(-V,vec3(0,1,0)); float n=raNoise(vec2(world.x*1.5+rip*2.,world.z*.12))*raNoise(vec2(world.x*.12,world.z*1.5+rip*2.));
    col+=wet*(mix(vec3(1.,.5,.25),vec3(.2,.7,1.),raNoise(world.xz*.06))*smoothstep(.16,.6,n)*.8+c2*max(0.,rip)*exp(-D*.05))+sky(R)*.08; shade=1.;
  }
  if(look==24){glow=1.;}
  if(look==25){shade=.84+.16*smoothstep(-.6,.7,N.y); cloud=1.; col=mix(col,uHaze,.25);}
  if(draw>0.)col*=1.+draw*(ink(q,D)-.35)*exp(-D*.012);
  if(wet<.5)col*=mix(uTint*shade*cloud*uLight,vec3(1),glow); col=mix(uHaze,col,exp(-D*uFog*(1.-.45*glow))); o=vec4(pow(max(col,0.),vec3(.91)),1.);
}`;

const SKY_VERTEX = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,.9999,1.);}`;
const SKY_FRAGMENT = COMMON + `
out vec4 o; void main(){
  vec2 uv=(2.*gl_FragCoord.xy-res)/res.y; vec3 d=normalize(fw+(uv.x*rt+uv.y*up)/lens), col=horizon(d,sky(d));
  o=vec4(pow(max(col,0.),vec3(.91)),1.);}`;

export function groundHeight(scene, x, z) {
  const h = scene.hill * (0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 1.3) + 0.3 * Math.cos(z * 0.17 - x * 0.05)
    + 0.2 * Math.sin(x * 0.23 + z * 0.19));
  if (!scene.river) return h;
  const q = z - 6 * Math.sin(x * 0.05) - 3 * Math.sin(x * 0.13) + 80, d = Math.abs(q - 160 * Math.floor(q / 160) - 80);
  const k = Math.max(0, Math.min(1, (d - 3) / 12)), s = k * k * (3 - 2 * k);
  return -1.7 * (1 - s) + (h + 1.2) * s;
}

// create(canvas).load(scene); каждый кадр: draw({ time, eye, target, hero, focus }). scene описан в sceny.mjs
export function create(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 недоступен');
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = (vertex, fragment) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vertex)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const cache = {};
    return { p, at: name => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(p, name))) };
  };
  const mass = program(VERTEX, FRAGMENT), sky = program(SKY_VERTEX, SKY_FRAGMENT);
  const texture = (unit, upload) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); upload();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  const atlas = causticAtlas();
  texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, atlas.size, atlas.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, atlas.data));
  const waves = waveAtlas();
  texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, waves.size, waves.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, waves.data));
  const letters = document.createElement('canvas'), pen = letters.getContext('2d');
  letters.width = 384; letters.height = 32; pen.fillStyle = '#fff'; pen.font = '26px monospace';
  pen.textAlign = 'center'; pen.textBaseline = 'middle';
  [...'~-.#:/v,;*+='].forEach((sign, i) => pen.fillText(sign, 16 + 32 * i, 16));
  texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letters));
  const empty = gl.createVertexArray();
  let scene = null, groups = [], buffers = [];

  function upload(group) {
    const vao = gl.createVertexArray(), owned = []; gl.bindVertexArray(vao);
    const put = data => {
      const b = gl.createBuffer(); buffers.push(b); owned.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    };
    put(group.mesh); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    put(group.items);
    for (const i of [1, 2]) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    return { ...group, vao, owned, vertices: group.mesh.length / 4, count: group.items.length / 8, mesh: null, items: null };
  }
  function load(next) {
    for (const g of groups) gl.deleteVertexArray(g.vao);
    for (const b of buffers) gl.deleteBuffer(b);
    for (const c of blocks.keys()) drop(c);
    buffers = []; scene = next; groups = next.groups.map(upload); gl.bindVertexArray(null);
    if (next.town && !town) town = program(next.town.vertex, next.town.fragment);
  }
  // Город меняет только то, что помечено chunk: парки, фонари, лодки рядом с камерой.
  function refresh(next) {
    const old = groups.filter(g => g.chunk), gone = new Set(old.flatMap(g => g.owned));
    for (const g of old) gl.deleteVertexArray(g.vao);
    for (const b of gone) gl.deleteBuffer(b);
    buffers = buffers.filter(b => !gone.has(b)); groups = [...groups.filter(g => !g.chunk), ...next.groups.filter(g => g.chunk).map(upload)]; gl.bindVertexArray(null);
  }
  let town = null; const blocks = new Map(); // куски зданий: загружаются один раз, позади камеры удаляются
  function drop(c) { const b = blocks.get(c); gl.deleteVertexArray(b.vao); gl.deleteBuffer(b.buffer); blocks.delete(c); }
  function block(c) {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, c.data, gl.STATIC_DRAW); c.data = null;
    [[3, gl.FLOAT, 0], [2, gl.FLOAT, 12], [4, gl.UNSIGNED_BYTE, 20], [4, gl.UNSIGNED_BYTE, 24], [4, gl.UNSIGNED_BYTE, 28], [4, gl.UNSIGNED_BYTE, 32]].forEach(([n, type, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, type !== gl.FLOAT, 40, at); });
    const b = { vao, buffer }; blocks.set(c, b); return b;
  }
  function drawTown(view, shadow) { // рисуются только куски перед камерой
    const list = [...scene.town.list(view.eye[0], view.eye[2], !blocks.size)], basis = camera(town, view), w = scene.town.width, side = canvas.width / canvas.height / basis.lens; let n = 0;
    for (const c of blocks.keys()) if (c.gone) drop(c);
    gl.uniform1f(town.at('uShadow'), shadow ? 1 : 0); gl.uniform1f(town.at('uFar'), scene.town.far);
    for (const c of list) {
      const b = blocks.get(c) || block(c), x = (c.x + 0.5) * w - view.eye[0], z = (c.z + 0.5) * w - view.eye[2], y = c.top / 2 - view.eye[1], r = w * 0.71, hi = c.top / 2;
      const ahead = x * basis.f[0] + z * basis.f[2] + y * basis.f[1] + r * Math.hypot(basis.f[0], basis.f[2]) + hi * Math.abs(basis.f[1]);
      const gap = Math.hypot(Math.max(0, Math.abs(x) - w / 2), Math.max(0, Math.abs(z) - w / 2));
      if (!c.count || ahead < 0 || gap > scene.town.far || (shadow ? !c.simple || gap > w : c.simple && c.covered) || Math.abs(x * basis.r[0] + z * basis.r[2]) > ahead * side + r) continue;
      gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, c.count); n += c.count / 3;
    }
    return n;
  }
  function camera(o, { time, eye, target, hero, focus }) {
    const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const f = norm(target.map((x, i) => x - eye[i])), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), s = scene;
    gl.useProgram(o.p);
    const key = norm(s.sun), one = { uNight: s.night ?? 1, uMoonOn: s.moonOn || 0, uDisc: s.disc ?? 1, t: time, lens: canvas.width < canvas.height ? 1.15 : 1.6, uWater: s.water ?? -99, uHill: s.hill,
      uRiver: s.river ? 1 : 0, uFog: s.fog, uLight: s.light, uStars: s.stars || 0, uRidge: s.ridge ?? 1, uMix: s.map ? 1 : 0 };
    for (const k in one) gl.uniform1f(o.at(k), one[k]);
    const three = { eye, fw: f, rt: r, up: u, uHaze: s.haze, uTop: s.top, uSun: key, uSunCol: s.sunColor, uTint: s.tint || [1, 1, 1],
      uMoon: norm(s.moon || [0, 0.3, 1]), uSunAt: norm(s.sunAt || s.sun) };
    for (const k in three) gl.uniform3fv(o.at(k), three[k]);
    gl.uniform2fv(o.at('uFocus'), focus || [eye[0], eye[2]]); // вокруг чего кружат стаи
    gl.uniform2f(o.at('res'), canvas.width, canvas.height);
    gl.uniform4fv(o.at('uHero'), hero || [0, 0, 1, 0]); gl.uniform4fv(o.at('uWind'), s.wind || [1, 0.38, 0.23, 0.65]);
    gl.uniform1i(o.at('uCausticAtlas'), 0); gl.uniform1i(o.at('glyphs'), 1); gl.uniform1i(o.at('uWaves'), 2); gl.uniform1i(o.at('uMapA'), 3); gl.uniform1i(o.at('uMapB'), 4);
    if (s.map && o === mass) { gl.uniform4fv(o.at('uRing'), s.ring); gl.uniform3fv(o.at('uRingCol'), s.ringColor); gl.uniform3fv(o.at('uPal'), s.palette); }
    return { f, r, u, lens: one.lens };
  }
  // quality 0.3…1: на слабом телефоне рисуется меньше экземпляров, движения те же
  function draw(view, quality = 1) {
    if (view.sky) scene = Object.assign(scene, view.sky); // время суток из sutki.mjs
    gl.viewport(0, 0, canvas.width, canvas.height); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    camera(sky, view); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); const basis = camera(mass, view); let triangles = 0, calls = 1;
    for (const pass of ['solid', 'shadow', 'soft']) {
      const soft = pass === 'soft', shadow = pass === 'shadow';
      if (shadow) { // одна точка земли темнеет один раз, даже если теней несколько
        gl.enable(gl.BLEND); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      if (soft) gl.disable(gl.STENCIL_TEST);
      if (scene.town && !soft && !(shadow && (scene.night ?? 1) > 0.9)) { triangles += drawTown(view, shadow); calls++; gl.useProgram(mass.p); }
      gl.uniform1f(mass.at('uShadow'), shadow ? 1 : 0);
      for (const g of groups) {
        if (shadow ? !g.shadow : [LOOK.soft, LOOK.streak, LOOK.aurora, LOOK.halo, LOOK.beam].includes(g.look) !== soft) continue;
        if (soft) gl.blendFunc(gl.SRC_ALPHA, g.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(mass.at('mode'), g.motion); gl.uniform1i(mass.at('look'), g.look);
        gl.uniform1i(mass.at('place'), g.place); gl.uniform1f(mass.at('uL'), g.area);
        gl.uniform1f(mass.at('uPatch'), g.patch); gl.uniform1f(mass.at('uGlow'), g.glow);
        gl.uniform1f(mass.at('uSpeed'), g.speed); gl.uniform1f(mass.at('uFrom'), g.from || 0); gl.uniform1f(mass.at('uTo'), g.to || 0);
        gl.uniform1f(mass.at('uGround'), g.motion === MOTION.ground ? 1 : 0);
        if (scene.map) { gl.uniform4fv(mass.at('uBase'), g.base || [-1, 0, 0, 0]); gl.uniform4fv(mass.at('uTopW'), g.top || [0, 0, 0, 0]); gl.uniform1f(mass.at('uRim'), g.rim ?? 0.35); }
        g.colors.forEach((c, i) => gl.uniform3fv(mass.at('c' + i), c));
        const count = g.count > 200 ? Math.ceil(g.count * quality) : g.count;
        gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, g.vertices, count);
        triangles += g.vertices / 3 * count; calls++;
      }
    }
    gl.depthMask(true);
    return { triangles, calls, ...basis };
  }
  // Для игры: новые места экземпляров группы с именем id и карта миров (size×size, 4 байта на точку).
  function move(id, items, colors) {
    const g = groups.find(v => v.id === id); gl.bindBuffer(gl.ARRAY_BUFFER, g.owned[1]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(items), gl.DYNAMIC_DRAW); g.count = items.length / 8; if (colors) g.colors = colors;
  }
  const maps = [];
  function map(a, b, size) {
    [a, b].forEach((data, i) => {
      gl.activeTexture(gl.TEXTURE3 + i); if (!maps[i]) { maps[i] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, maps[i]); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); }
      gl.bindTexture(gl.TEXTURE_2D, maps[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    });
  }
  return { gl, load, refresh, draw, move, map };
}
