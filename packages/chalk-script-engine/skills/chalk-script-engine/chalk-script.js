/* CHALK SCRIPT ENGINE v1.1 — меловой рукописный шрифт и рисунки штрих за штрихом.
   Нативный WebGL2, без Three.js. Оптимизация по META HYBRID × ATLAS × LITHIUM:
   - ATLAS: каждая буква разбирается в штрихи один раз (кэш-атлас глифов), вся сцена —
     один индексированный инстанс-буфер, загружается в видеокарту один раз, 1 отрисовка за кадр.
   - Фактура мела, рваный край, тёмные штрихи, щетинки, серая заливка и дрожание считает шейдер.
   - LITHIUM: невидимые и ещё не начатые штрихи схлопываются в вершинном шейдере,
     скрытая вкладка не рисуется, кадр без изменений не перерисовывается.
   - Смешивание MAX: швы на стыках штрихов не светлеют, порядок отрисовки не важен.
   API: const cs = ChalkScript.create(canvas); cs.text(...); cs.shape(...); cs.hatch(...); cs.build(); */
(function (root) {
  'use strict';

  // ---------- ГЛИФЫ: сетка высоты прописной буквы = 10 ----------
  // Штрихи через «|». В штрихе: точки «x,y» и дуги «@cx,cy,rx,ry,a0,a1» (градусы, a0→a1).
  var G = {
    'A': '0,0 3.5,10 7,0|1.3,3.6 5.7,3.6',
    'B': '0,0 0,10 3.6,10 @3.6,7.6,2.4,2.4,90,-90 0,5.2|0,5.2 4,5.2 @4,2.6,2.6,2.6,90,-90 0,0',
    'C': '@4,5,4,5,40,320',
    'D': '0,0 0,10 2.5,10 @2.5,5,3.8,5,90,-90 0,0',
    'E': '5.5,10 0,10 0,0 5.5,0|0,5.2 4.5,5.2',
    'F': '5.5,10 0,10 0,0|0,5.2 4.5,5.2',
    'G': '@4,5,4,5,45,340 8,4.6 5,4.6',
    'H': '0,0 0,10|6,0 6,10|0,5.2 6,5.2',
    'I': '0,0 0,10',
    'J': '5,10 5,3 @2.5,3,2.5,3,0,-180',
    'K': '0,0 0,10|5.5,10 0,4|1.6,5.4 6,0',
    'L': '0,10 0,0 5,0',
    'M': '0,0 0,10 4,3 8,10 8,0',
    'N': '0,0 0,10 6,0 6,10',
    'O': '@4,5,4,5,90,450',
    'P': '0,0 0,10 3.5,10 @3.5,7.4,2.6,2.6,90,-90 0,4.8',
    'Q': '@4,5,4,5,90,450|4.6,2 8,-0.8',
    'R': '0,0 0,10 3.5,10 @3.5,7.4,2.6,2.6,90,-90 0,4.8|3,4.8 6,0',
    'S': '@3.2,7.5,3,2.5,20,270 @3.2,2.5,3.2,2.5,90,-160',
    'T': '0,10 7,10|3.5,10 3.5,0',
    'U': '0,10 0,3.5 @3,3.5,3,3.5,180,360 6,10',
    'V': '0,10 3.5,0 7,10',
    'W': '0,10 2.2,0 4.5,7 6.8,0 9,10',
    'X': '0,10 6,0|6,10 0,0',
    'Y': '0,10 3.5,5 7,10|3.5,5 3.5,0',
    'Z': '0,10 6,10 0,0 6,0',
    '0': '@3,5,3,5,90,450',
    '1': '1,7.5 3.5,10 3.5,0|1.2,0 5.8,0',
    '2': '@3,7,3,3,160,-30 0,0 6.2,0',
    '3': '@3,7.6,2.8,2.4,150,-90 @3,2.6,3.2,2.6,90,-150',
    '4': '5,0 5,10 0,3 6.5,3',
    '5': '6,10 1,10 0.6,5.6 @3.1,3,3.1,3,125,-155',
    '6': '5,9.8 0.4,4.5 @3,3,3,3,150,510',
    '7': '0,10 6,10 2,0',
    '8': '@3,7.6,2.6,2.4,-90,270|@3,2.6,3,2.6,90,450',
    '9': '@3,7,3,3,-20,340 1.2,0',
    '.': '0.5,0 0.6,0.5',
    ',': '0.9,0.7 0,-1.6',
    '!': '0.5,10 0.5,3|0.5,0.5 0.5,0',
    '?': '@3,7.5,3,2.5,160,-60 3,3.2|3,0.5 3,0',
    '-': '0,4.5 4,4.5',
    ':': '0.5,6 0.5,5.4|0.5,0.6 0.5,0',
    '·': '0.5,5 0.6,5.5',
    '+': '0,4.5 5,4.5|2.5,2 2.5,7',
    '/': '0,-0.5 4.5,10.5',
    '"': '0.4,10 0.4,7.6|2,10 2,7.6',
    "'": '0.4,10 0.4,7.6',
    '(': '@4,5,3,6,120,240',
    ')': '@-1,5,3,6,60,-60',
    // кириллица
    'Б': '5.5,10 0,10 0,0 3.5,0 @3.5,3,3,3,-90,90 0,6',
    'Г': '0,0 0,10 5.5,10',
    'Д': '-0.3,-1.8 -0.3,0 7.3,0 7.3,-1.8|0.8,0 2.6,10 6,10 6,0',
    'Ж': '0,10 3.4,5.2 0,0|8,10 4.6,5.2 8,0|4,0 4,10|3.4,5.2 4.6,5.2',
    'З': '@2.8,7.6,2.7,2.4,150,-90 @2.8,2.6,3.1,2.6,90,-150',
    'И': '0,10 0,0 6,10 6,0',
    'Й': '0,10 0,0 6,10 6,0|@3,12,1.6,1.1,190,350',
    'Л': '0,0 0.6,0.2 1.4,3 2.8,10 6,10 6,0',
    'П': '0,0 0,10 6,10 6,0',
    'У': '0,10 3.5,4.2|7,10 2.2,-0.2',
    'Ф': '4,-0.5 4,10.5|@4,6,4,2.8,90,450',
    'Ц': '0,10 0,0 6,0 6,10|6,0 7,0 7,-1.8',
    'Ч': '0,10 0,7 @2.7,7,2.7,2.3,180,300 5.4,5|5.4,10 5.4,0',
    'Ш': '0,10 0,0 8,0 8,10|4,10 4,0',
    'Щ': '0,10 0,0 8,0 8,10|4,10 4,0|8,0 9,0 9,-1.8',
    'Ъ': '0,10 1.6,10 1.6,0 4.2,0 @4.2,2.8,2.6,2.8,-90,90 1.6,5.6',
    'Ы': '0,10 0,0 2.6,0 @2.6,2.8,2.6,2.8,-90,90 0,5.6|7,10 7,0',
    'Ь': '0,10 0,0 2.8,0 @2.8,2.8,2.8,2.8,-90,90 0,5.6',
    'Э': '@3,5,3.6,5,140,-140|1.5,5.2 6.6,5.2',
    'Ю': '0,0 0,10|0,5.2 2.4,5.2|@6.3,5,4.1,5,90,450',
    'Я': '6,0 6,10 2.5,10 @2.5,7.4,2.5,2.6,90,270 6,4.8|3.2,4.8 0,0',
    'Ё': '5.5,10 0,10 0,0 5.5,0|0,5.2 4.5,5.2|1.6,11.8 1.7,12.4|4,11.8 4.1,12.4'
  };
  var SAME = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X' };
  var SMALL = 0.54; // строчные = капитель (как «г» в эталоне)

  function parseStrokes(src) {
    var out = [];
    src.split('|').forEach(function (s) {
      var pts = [];
      s.trim().split(/\s+/).forEach(function (tok) {
        if (!tok) return;
        if (tok[0] === '@') {
          var a = tok.slice(1).split(',').map(Number);
          var cx = a[0], cy = a[1], rx = a[2], ry = a[3], a0 = a[4], a1 = a[5];
          var span = Math.abs(a1 - a0), n = Math.max(6, Math.ceil(span / 11));
          for (var i = 0; i <= n; i++) {
            var ang = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
            pts.push([cx + rx * Math.cos(ang), cy + ry * Math.sin(ang)]);
          }
        } else {
          var p = tok.split(',').map(Number);
          pts.push([p[0], p[1]]);
        }
      });
      // убрать слипшиеся точки
      var clean = [];
      pts.forEach(function (p) {
        var q = clean[clean.length - 1];
        if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) clean.push(p);
      });
      if (clean.length === 1) clean.push([clean[0][0] + 0.06, clean[0][1] + 0.06]);
      if (clean.length > 1) out.push(clean);
    });
    return out;
  }

  // Атлас глифов: разбор буквы один раз, дальше только из кэша
  var atlas = {};
  function glyph(ch) {
    if (atlas[ch]) return atlas[ch];
    var up = ch.toUpperCase(), small = (ch !== up);
    var key = SAME[up] || up, src = G[key];
    if (!src) { atlas[ch] = null; return null; }
    var strokes = parseStrokes(src), minX = 1e9, maxX = -1e9;
    strokes.forEach(function (s) { s.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); }); });
    var k = small ? SMALL : 1;
    strokes = strokes.map(function (s) { return s.map(function (p) { return [(p[0] - minX) * k, p[1] * k]; }); });
    atlas[ch] = { strokes: strokes, w: (maxX - minX) * k };
    return atlas[ch];
  }

  // ---------- ШЕЙДЕРЫ ----------
  var VS = '#version 300 es\n' +
    'layout(location=0) in vec2 aC;\n' +
    'layout(location=1) in vec4 aSeg;\n' +   // p0, p1
    'layout(location=2) in vec4 aLen;\n' +   // s0, длина штриха, tStart, tDur
    'layout(location=3) in vec4 aSty;\n' +   // полуширина, стиль, флаги, seed
    'layout(location=4) in vec4 aA;\n' +    // группа, тип анимации A, амплитуда, частота
    'layout(location=5) in vec4 aB;\n' +    // фаза A, k A, опора A (x,y)
    'layout(location=6) in vec4 aK;\n' +    // тип B, амплитуда, частота, фаза (движение всего объекта)
    'layout(location=7) in vec4 aE;\n' +    // k B, опора B (x,y), сдвиг фазы по x (волна по телу)
    'uniform vec2 uScale, uOff; uniform float uTime, uBoil, uPx, uAT; uniform float uGA[8];\n' +
    'out vec2 vUV; out vec4 vD; out vec4 vT; out float vSeed, vA;\n' +
    'vec2 boil(vec2 p){ float t=uTime*uBoil; return vec2(sin(p.x*0.61+t*1.7+sin(p.y*0.43+t)), cos(p.y*0.57+t*1.3+sin(p.x*0.37-t*0.8)))*0.07*uBoil; }\n' +
    'vec2 rot(vec2 p, vec2 c, float a){ float cs=cos(a), sn=sin(a); p-=c; return c+vec2(p.x*cs-p.y*sn, p.x*sn+p.y*cs); }\n' +
    'float fade=1.0;\n' +
    // ПРОЦЕДУРНАЯ АНИМАЦИЯ: гармоники, волна по сегментам, всё по времени (не по кадрам)
    'vec2 anim(vec2 p, float ty, float am, float fr, float ph, float k, vec2 c, float sd, vec2 m){\n' +
    ' if(ty<0.5) return p; float t=uAT*fr+ph;\n' +
    ' if(ty<1.5){ float h=clamp((p.y-c.y)/k,0.0,1.6); return rot(p,c,sin(t)*am*h*h); }\n' +                       // 1 качание (дерево, трава, хвост)
    ' if(ty<2.5){ p.y+=sin(t)*am; return rot(p,c,sin(t*0.71+1.3)*am*0.05); }\n' +                                  // 2 покачивание на волне / парение
    ' if(ty<3.5) return rot(p,c,t*am);\n' +                                                                         // 3 вращение (шестерня, колесо)
    ' if(ty<4.5) return rot(p,c,sin(t)*am*(p.x<c.x?-1.0:1.0));\n' +                                               // 4 взмах крыльев (зеркально)
    ' if(ty<5.5){ float d=abs(p.x-c.x)/k; p.y+=sin((p.x-c.x)*1.7/k-t)*am*min(d,1.0); return p; }\n' +             // 5 волна по телу (рыба, змей, флаг)
    ' if(ty<6.5){ float d=max(p.y-c.y,0.0); p.x+=sin(t*1.7+p.y*1.3/k)*am*d/k; p.y=c.y+d*(1.0+0.14*sin(t*2.3+p.x*0.9/k)); return p; }\n' + // 6 пламя
    ' if(ty<7.5){ float f=fract(t*0.5+sd*0.6180339); fade=sin(f*3.14159); p.y+=f*k*sign(am); p.x+=sin(t*1.3+sd*6.0)*abs(am); return p; }\n' + // 7 частица (дым вверх, дождь вниз)
    ' if(ty<8.5){ p.y+=abs(sin(t))*am; return rot(p,c,sin(t)*0.05); }\n' +                                         // 8 шаг
    ' if(ty<9.5) return c+(p-c)*(1.0+am*sin(t));\n' +                                                               // 9 пульс (свечение, сердце)
    ' if(ty<10.5) return p+vec2(cos(k),sin(k))*sin(t)*am;\n' +                                                       // 10 поршень
    ' if(ty<11.5) return rot(p,c,sin(t)*am);\n' +                                                                    // 11 маятник (рука, рычаг)
    ' if(ty<12.5) return p+vec2(cos(t+sd),sin(t*1.3+sd))*am;\n' +                                                   // 12 кружение
    ' if(ty<13.5){ float q=floor(t*4.0); return p+(vec2(fract(sin(q*12.9+sd)*437.5),fract(sin(q*78.2+sd)*917.3))-0.5)*am; }\n' + // 13 дрожь / разряд
    ' { float w=mod(m.x-c.x+t*am,k); fade=min(1.0,min(w,k-w)/(k*0.12)); p.x+=c.x+w-m.x; return p; }\n' +         // 14 плывёт с краю на край (отрезок целиком)
    '}\n' +
    'void main(){\n' +
    ' float ga=uGA[int(aA.x)];\n' +
    ' vec2 q0=aSeg.xy, q1=aSeg.zw; float sh=aE.w;\n' +
    ' vec2 m=(q0+q1)*0.5;\n' +
    ' q0=anim(q0,aA.y,aA.z,aA.w,aB.x+q0.x*sh,aB.y,aB.zw,aSty.w,m); float fa=fade; fade=1.0;\n' +
    ' q1=anim(q1,aA.y,aA.z,aA.w,aB.x+q1.x*sh,aB.y,aB.zw,aSty.w,m); fa=min(fa,fade); fade=1.0; m=(q0+q1)*0.5;\n' +
    ' q0=anim(q0,aK.x,aK.y,aK.z,aK.w,aE.x,aE.yz,0.0,m); fa=min(fa,fade); fade=1.0; q1=anim(q1,aK.x,aK.y,aK.z,aK.w,aE.x,aE.yz,0.0,m); fa=min(fa,fade);\n' +
    ' vec2 p0=q0+boil(q0), p1=q1+boil(q1);\n' +
    ' vec2 d=p1-p0; float L=max(length(d),1e-4); vec2 t=d/L; vec2 n=vec2(-t.y,t.x);\n' +
    ' float hw=aSty.x, st=aSty.y, fl=aSty.z;\n' +
    ' float isS=mod(fl,2.0), isE=floor(fl*0.5);\n' +
    ' float eS = st<0.5 ? hw*(isS>0.5?1.6:1.0) : hw*1.3+uPx*2.0;\n' +
    ' float eE = st<0.5 ? hw*(isE>0.5?1.6:1.0) : hw*1.3+uPx*2.0;\n' +
    ' float ac = st<0.5 ? hw*1.4 : hw*1.3+uPx*2.0;\n' +
    ' float u = mix(-eS, L+eE, aC.x);\n' +
    ' vec2 pos = p0 + t*u + n*aC.y*ac;\n' +
    ' if(ga<0.003 || uTime<aLen.z) pos=vec2(1e4);\n' +   // LITHIUM: не начатое и невидимое — не растеризуется
    ' gl_Position=vec4(pos*uScale+uOff,0.0,1.0);\n' +
    ' vUV=vec2(u, aC.y*ac/hw); vD=vec4(aLen.x, aLen.y, L, hw); vT=vec4(aLen.z, aLen.w, st, fl); vSeed=aSty.w; vA=ga*fa;\n' +
    '}';

  var FS = '#version 300 es\nprecision highp float;\n' +
    'in vec2 vUV; in vec4 vD; in vec4 vT; in float vSeed, vA;\n' +
    'uniform float uTime, uPx; out vec4 o;\n' +
    'float h1(float n){ return fract(sin(n*127.1)*43758.5453); }\n' +
    'float vn(float x){ float i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(h1(i),h1(i+1.0),f); }\n' +
    'float vn2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=h1(i.x+i.y*57.0), b=h1(i.x+1.0+i.y*57.0), c=h1(i.x+(i.y+1.0)*57.0), d=h1(i.x+1.0+(i.y+1.0)*57.0); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }\n' +
    'void main(){\n' +
    ' float u=vUV.x, v=vUV.y, L=vD.z, hw=vD.w, s0=vD.x, SL=vD.y;\n' +
    ' float st=vT.z, fl=vT.w, isS=mod(fl,2.0), isE=floor(fl*0.5);\n' +
    ' float s=s0+u; float sd=vSeed*31.7;\n' +
    ' float tp=vT.x+clamp(u/L,0.0,1.0)*vT.y;\n' +   // момент, когда «перо» проходит эту точку
    ' float age=uTime-tp; if(age<0.0) discard;\n' +
    ' float tip=smoothstep(0.0,0.05,age);\n' +
    ' float px=uPx/hw;\n' +   // пиксель в единицах полуширины
    ' float col=0.0;\n' +
    ' if(st<0.5){\n' +
    // ---- МЕЛ: толстые буквы ----
    '  float sn=s/hw;\n' +
    '  float rough=0.80+0.17*vn(sn*0.9+sd)+0.07*(vn(sn*4.3+sd*2.0)-0.5);\n' +
    '  float r=abs(v); bool cap=false;\n' +
    '  if(u<0.0){ if(isS>0.5) cap=true; else r=length(vec2(u/hw,v)); }\n' +
    '  if(u>L){ if(isE>0.5) cap=true; else r=length(vec2((u-L)/hw,v)); }\n' +
    '  float aa=max(fwidth(r),px)*0.8;\n' +
    '  float body=cap?0.0:1.0-smoothstep(rough-aa,rough+aa,r);\n' +
    // тёмные рваные штрихи внутри
    '  float lane=(v*0.5+0.5)*5.0; float li=floor(lane), lf=fract(lane);\n' +
    '  float dash=step(0.64,vn(sn*0.75+li*7.31+sd))*(1.0-smoothstep(0.10,0.20+px*2.0,abs(lf-0.5)));\n' +
    '  float dark=1.0-dash*0.9*step(abs(v),0.82);\n' +
    // контурные «волоски» снаружи, с разрывами
    '  float side=v>0.0?1.0:-1.0;\n' +
    '  float hoff=1.06+0.10*vn(sn*0.6+side*5.0+sd);\n' +
    '  float hwid=0.06+px*0.9;\n' +
    '  float hair=(1.0-smoothstep(hwid*0.5,hwid,abs(abs(v)-hoff)))*step(0.42,vn(sn*0.5+side*11.0+sd*3.0));\n' +
    '  if(cap||u<0.0||u>L) hair=0.0;\n' +
    // щетинки на концах штриха
    '  float br=0.0;\n' +
    '  if(cap){ float e=u<0.0?-u:u-L; float bl=(v*0.5+0.5)*6.0; float bi=floor(bl); float side2=u<0.0?0.0:9.0;\n' +
    '   float len=hw*(0.12+0.75*h1(bi*3.1+sd+side2))*step(0.3,h1(bi*7.7+sd*1.3+side2));\n' +
    '   br=(1.0-smoothstep(0.14,0.28,abs(fract(bl)-0.5)))*step(e,len)*step(abs(v),0.95)*(1.0-0.6*e/max(len,1e-3)); }\n' +
    // заливка: сначала серые пятна, затем до белого
    '  float pch=vn(sn*0.35+sd*5.0);\n' +
    '  float fillT=clamp((age-0.10)/0.55+(pch-0.5)*1.3,0.0,1.0);\n' +
    '  float bright=mix(0.40,1.0,smoothstep(0.0,1.0,fillT));\n' +
    '  float grain=0.94+0.06*vn2(vec2(sn*3.0,v*4.0+sd));\n' +
    '  col=bright*grain*max(max(body*dark,hair),br);\n' +
    ' } else {\n' +
    // ---- РУЧКА: тонкая подпись ----
    '  float taper=smoothstep(0.0,hw*5.0,s)*smoothstep(0.0,hw*5.0,SL-s);\n' +
    '  float w=(0.5+0.5*taper)*(0.8+0.35*vn(s/hw*0.15+sd));\n' +
    '  float r=abs(v);\n' +
    '  if(u<0.0) r=length(vec2(u/hw,v)); if(u>L) r=length(vec2((u-L)/hw,v));\n' +
    '  w=max(w,px*0.7);\n' +
    '  float a=1.0-smoothstep(w-px*0.8,w+px*0.8,r);\n' +
    '  float bright=0.78+0.22*vn(s/hw*0.12+sd);\n' +
    '  float gap=1.0-0.4*step(0.94,vn(s/hw*0.07+sd*2.0));\n' +
    '  col=a*bright*gap;\n' +
    ' }\n' +
    ' col*=tip*vA;\n' +
    ' if(col<0.004) discard;\n' +
    ' o=vec4(vec3(col),1.0);\n' +
    '}';

  function compile(gl, type, src) {
    var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  // ---------- ДВИЖОК ----------
  function create(canvas, opt) {
    opt = opt || {};
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    var U = {};
    ['uScale', 'uOff', 'uTime', 'uBoil', 'uPx', 'uGA', 'uAT'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 1, 1, 0, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    var instBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    var NF = 28, STRIDE = NF * 4;
    [[1, 4, 0], [2, 4, 16], [3, 4, 32], [4, 4, 48], [5, 4, 64], [6, 4, 80], [7, 4, 96]].forEach(function (a) {
      gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, STRIDE, a[2]); gl.vertexAttribDivisor(a[0], 1);
    });
    gl.bindVertexArray(null);

    var segs = [], count = 0, groups = [], seedN = 1, tags = {}, animated = false;
    var ANIM = { sway: 1, bob: 2, spin: 3, flap: 4, wave: 5, flame: 6, particle: 7, walk: 8, pulse: 9, piston: 10, swing: 11, orbit: 12, jitter: 13, drift: 14 };
    // анимация: { type, amp, freq, phase, k, pivot:[x,y], shift } в локальных единицах рисунка
    var DIST = { 2: 1, 5: 1, 7: 1, 8: 1, 10: 1, 12: 1, 13: 1, 14: 1 };   // у этих типов амплитуда — расстояние
    function animVec(a, tr) {
      if (!a) return [0, 0, 0, 0, 1, 0, 0, 0];
      var ty = typeof a.type === 'number' ? a.type : (ANIM[a.type] || 0), pv = tr(a.pivot || [0, 0]);
      if (ty) animated = true;
      var am = (a.amp || 0) * (DIST[ty] ? tr.s : 1), kk = (a.k == null ? 1 : a.k) * (ty === 10 ? 1 : tr.s);
      return [ty, am, a.freq || 1, a.phase || 0, kk, pv[0], pv[1], (a.shift || 0) / tr.s];
    }
    var groupAlpha = new Float32Array(8);
    var cam = { x: 0, y: 0, z: 1 };

    function rnd() { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; }

    // Добавить штрих (массив точек в мировых единицах)
    function addStroke(pts, o) {
      var lens = [0], total = 0;
      for (var i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(total); }
      var dur = Math.max(o.minDur || 0.05, total / o.speed);
      var seed = rnd() * 10, style = o.style === 'pen' ? 1 : 0, g = o.group || 0;
      for (var j = 0; j < pts.length - 1; j++) {
        var flags = (j === 0 ? 1 : 0) + (j === pts.length - 2 ? 2 : 0);
        var A = o.A || animVec(null), B = o.B || animVec(null);
        segs.push(pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1],
          lens[j], total, o.t + dur * lens[j] / total, dur * (lens[j + 1] - lens[j]) / total,
          o.hw, style, flags, seed,
          g, A[0], A[1], A[2], A[3], A[4], A[5], A[6],
          B[0], B[1], B[2], B[3], B[4], B[5], B[6], A[7]);
      }
      if (o.tag != null) {
        var tb = tags[o.tag] || (tags[o.tag] = { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 });
        pts.forEach(function (p) { tb.minX = Math.min(tb.minX, p[0]); tb.maxX = Math.max(tb.maxX, p[0]); tb.minY = Math.min(tb.minY, p[1]); tb.maxY = Math.max(tb.maxY, p[1]); });
      }
      var gb = groups[g] || (groups[g] = { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9, end: 0 });
      pts.forEach(function (p) {
        gb.minX = Math.min(gb.minX, p[0] - o.hw); gb.maxX = Math.max(gb.maxX, p[0] + o.hw);
        gb.minY = Math.min(gb.minY, p[1] - o.hw); gb.maxY = Math.max(gb.maxY, p[1] + o.hw);
      });
      gb.end = Math.max(gb.end, o.t + dur);
      return o.t + dur;
    }

    // Рука не чертит по линейке: дробим штрих и плавно колеблем поперёк
    function wobble(pts, amp, maxLen) {
      if (amp <= 0) return pts;
      var out = [pts[0]], s = 0, ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, f1 = 0.6 + rnd() * 0.5;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / maxLen));
        var nx = -dy / (L || 1), ny = dx / (L || 1);
        for (var j = 1; j <= n; j++) {
          var f = j / n, ss = s + L * f, last = (i === pts.length - 1 && j === n);
          var w = last ? 0 : amp * (Math.sin(ss / maxLen * f1 + ph1) * 0.7 + Math.sin(ss / maxLen * 2.3 + ph2) * 0.3);
          out.push([a[0] + dx * f + nx * w, a[1] + dy * f + ny * w]);
        }
        s += L;
      }
      return out;
    }

    function styleDefaults(o) {
      var pen = o.style === 'pen';
      return {
        style: pen ? 'pen' : 'chalk',
        size: o.size || 10,
        hw: o.hw || (o.size || 10) * (pen ? 0.035 : 0.095),
        speed: (o.speed || (pen ? 24 : 4.4)) * (o.size || 10),
        gap: o.gap != null ? o.gap : (pen ? 0.035 : 0.05),
        t: o.start || 0, group: o.group || 0
      };
    }

    // Текст: строка (переносы \n), x,y — центр/лево по align, size — высота прописной буквы
    function text(str, o) {
      o = o || {}; var d = styleDefaults(o), k = d.size / 10;
      var lines = String(str).split('\n'), t = d.t, lh = d.size * 1.55;
      var pen = d.style === 'pen';
      var space = d.size * (pen ? 0.34 : 0.45), track = pen ? d.size * 0.2 : d.hw * 1.6 + d.size * 0.06;
      var condense = pen ? 0.62 : 1;
      var ttr = function (p) { return p; }; ttr.s = 1;
      var TA = o.anim ? animVec(o.anim, ttr) : null, TB = o.anim2 ? animVec(o.anim2, ttr) : null;
      lines.forEach(function (line, li) {
        var items = [], w = 0;
        for (var c of line) {
          if (c === ' ') { items.push(null); w += space; continue; }
          var gl_ = glyph(c); if (!gl_) { items.push(null); w += space; continue; }
          items.push(gl_); w += gl_.w * k * condense + track;
        }
        w -= track;
        var x = (o.x || 0) - (o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2);
        var y = (o.y || 0) - li * lh;
        items.forEach(function (g) {
          if (!g) { x += space; return; }
          // у каждой буквы свой лёгкий наклон, рост и сдвиг — как у живого почерка
          var kx = k * condense * (pen ? 0.92 + rnd() * 0.16 : 0.97 + rnd() * 0.06), ky = k * (pen ? 0.95 + rnd() * 0.1 : 0.98 + rnd() * 0.04);
          var shear = (rnd() - 0.5) * (pen ? 0.12 : 0.05), dy0 = (rnd() - 0.5) * d.size * (pen ? 0.06 : 0.02);
          g.strokes.forEach(function (s) {
            var pts = s.map(function (p) { return [x + p[0] * kx + p[1] * ky * shear + (rnd() - 0.5) * d.hw * 0.25, y + dy0 + p[1] * ky + (rnd() - 0.5) * d.hw * 0.25]; });
            pts = pen ? wobble(pts, d.size * 0.012, d.size * 0.22) : wobble(pts, d.hw * 0.1, d.hw * 2.2);
            t = addStroke(pts, { t: t, speed: d.speed, hw: d.hw, style: d.style, group: d.group, A: TA, B: TB, tag: o.tag }) + d.gap;
          });
          x += g.w * kx + track;
        });
      });
      return t;
    }

    // Рисунок: строка штрихов в формате глифов или массив массивов точек.
    function shape(src, o) {
      o = o || {}; var d = styleDefaults(o), sc = o.scale || 1, t = d.t;
      var strokes = typeof src === 'string' ? parseStrokes(src) : src;
      var tr = function (p) { return [(o.x || 0) + p[0] * sc, (o.y || 0) + p[1] * sc]; }; tr.s = sc;
      var A = o.anim ? animVec(o.anim, tr) : o.A, B = o.anim2 ? animVec(o.anim2, tr) : o.B;
      strokes.forEach(function (s) {
        var pts = s.map(tr);
        if (o.wobble !== false) pts = d.style === 'pen' ? wobble(pts, d.hw * 0.5, d.hw * 9) : wobble(pts, d.hw * 0.1, d.hw * 2.2);
        t = addStroke(pts, { t: t, speed: d.speed, hw: d.hw, style: d.style, group: d.group, A: A, B: B, tag: o.tag }) + d.gap;
      });
      return t;
    }

    // Силуэт: зигзаг-штриховка мелом внутри многоугольника
    function hatch(poly, o) {
      o = o || {}; var sc = o.scale || 1, ang = (o.angle == null ? 62 : o.angle) * Math.PI / 180;
      var P = poly.map(function (p) { return [p[0] * sc + (o.x || 0), p[1] * sc + (o.y || 0)]; });
      var ca = Math.cos(-ang), sa = Math.sin(-ang);
      var R = P.map(function (p) { return [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca]; });
      var minY = Math.min.apply(null, R.map(function (p) { return p[1]; })), maxY = Math.max.apply(null, R.map(function (p) { return p[1]; }));
      var step = o.step || 1.2, zig = [], flip = false;
      for (var y = minY + step * 0.5; y < maxY; y += step) {
        var xs = [];
        for (var i = 0; i < R.length; i++) {
          var a = R[i], b = R[(i + 1) % R.length];
          if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
        if (xs.length < 2) continue;
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
        var seg = flip ? [[x1, y], [x0, y]] : [[x0, y], [x1, y]]; flip = !flip;
        zig.push(seg[0], seg[1]);
      }
      var ca2 = Math.cos(ang), sa2 = Math.sin(ang);
      var back = zig.map(function (p) { return [p[0] * ca2 - p[1] * sa2, p[0] * sa2 + p[1] * ca2]; });
      if (back.length < 2) return o.start || 0;
      var tr = function (p) { return [(o.x || 0) + p[0] * sc, (o.y || 0) + p[1] * sc]; }; tr.s = sc;
      return shape([back], Object.assign({}, o, { x: 0, y: 0, scale: 1, wobble: false, anim: null, anim2: null,
        A: o.anim ? animVec(o.anim, tr) : o.A, B: o.anim2 ? animVec(o.anim2, tr) : o.B }));
    }

    function build() {
      count = segs.length / NF;
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(segs), gl.STATIC_DRAW);   // одна загрузка на сцену
      return count;
    }
    function clear() { segs = []; count = 0; groups = []; seedN = 1; tags = {}; animated = false; }

    function resize() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }

    function render(time, boil, atime) {
      resize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!count) return 0;
      gl.useProgram(prog);
      gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      var z = cam.z; // пикселей на единицу
      gl.uniform2f(U.uScale, 2 * z / canvas.width, 2 * z / canvas.height);
      gl.uniform2f(U.uOff, -cam.x * 2 * z / canvas.width, -cam.y * 2 * z / canvas.height);
      gl.uniform1f(U.uTime, time); gl.uniform1f(U.uAT, atime == null ? time : atime); gl.uniform1f(U.uBoil, boil == null ? 1 : boil); gl.uniform1f(U.uPx, 1 / z);
      gl.uniform1fv(U.uGA, groupAlpha);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, count);   // ОДНА отрисовка на всю сцену
      gl.bindVertexArray(null);
      return 1;
    }

    // Камера, вписывающая группу в экран (fw, fh — доля ширины/высоты экрана)
    function fitTarget(g, fw, fh) {
      var b = groups[g]; if (!b) return { x: 0, y: 0, z: 1 };
      var dpr = Math.min(root.devicePixelRatio || 1, 2), cw = canvas.clientWidth * dpr, ch = canvas.clientHeight * dpr;
      var bw = b.maxX - b.minX, bh = b.maxY - b.minY;
      return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, z: Math.min(cw * fw / bw, ch * fh / bh) };
    }

    return {
      gl: gl, text: text, shape: shape, hatch: hatch, build: build, clear: clear, render: render,
      cam: cam, fitTarget: fitTarget, groupAlpha: groupAlpha,
      groupEnd: function (g) { return groups[g] ? groups[g].end : 0; },
      tagBounds: function (k) { return tags[k]; }, tagKeys: function () { return Object.keys(tags); },
      isAnimated: function () { return animated; }, ANIM: ANIM,
      count: function () { return count; },
      hasGlyph: function (c) { return !!glyph(c); }
    };
  }

  root.ChalkScript = { create: create, glyphs: G, parse: parseStrokes };
})(typeof window !== 'undefined' ? window : this);
