// ===== Демо «Кузница текстур»: галерея, 6 зёрен рядом, комната в износе, вид ASCII =====
(function boot(keep) {
  'use strict';
  const TF = window.TextureForge, cv = document.getElementById('c'); let dead = false;
  if (!keep) TF.safe.boot();
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  const $ = id => document.getElementById(id), bar = $('bar') || { style: {} };
  if (!gl) { $('err').hidden = false; return; }
  // видеокарту отняли: сразу новый холст и всё заново (не ждём restored, страницу не перезагружаем), не позже 3 с
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (dead) return; dead = true; TF.safe.lost();
    setTimeout(() => { const n = cv.cloneNode(false); cv.replaceWith(n); boot({ mode: S.mode, zoom: S.zoom, base: S.base, wear: S.wear, ascii: S.ascii, boots: BOOTS + 1 }); }, 250); }, false);
  const BOOTS = (keep && keep.boots) || 0;
  const INFO = window.__TF_INFO || { items: [] };
  // ---------- шейдеры ----------
  const VS = `#version 300 es
in vec3 aP;in vec3 aN;uniform mat4 uVP;out vec3 vL,vN,vW;
void main(){vL=aP;vN=aN;vW=aP;gl_Position=uVP*vec4(aP,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vL,vN,vW;out vec4 o;
uniform vec3 uCam,uCamDir,uLight,uLightDir,uAmb,uAxis,uOrg;uniform vec2 uCone;uniform float uFov,uY0,uRad,uEcc,uExpo,uFogK,uLightK,uTilt,uGlint,uView;uniform int uMap,uVoid;
${TF.glsl()}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 if(uVoid==1){float g=.012+.02*smoothstep(1.,2.6,vW.y)*(.6+.4*sin(uTfTime*.3+vW.z));o=vec4(vec3(g*.7,g*.85,g),1.);return;}
 vec3 n=normalize(vN);float wl;vec2 p;vec3 lp=vL-uOrg;
 if(uMap==1){vec2 d=lp.xy-uAxis.xy;p=vec2(lp.z,atan(d.y,d.x)*uRad);wl=1.;}
 else if(uMap==2){vec2 d=lp.xz-uAxis.xz;p=vec2(atan(d.y,d.x)*uRad,lp.y);wl=1.;}
 else p=tfPlanar(lp,n,wl);
 TFs s;s.p=p*uView;s.lp=lp*uView;s.n=n;s.fw=length(fwidth(vL))*uView;s.wall=wl;s.y=(lp.y-uY0)*uView;
 vec3 L=vW-uLight;float ld=length(L);float spot=smoothstep(uCone.x,uCone.y,dot(L/ld,uLightDir));s.beam=spot*clamp(3./(1.+ld*ld*.3),0.,1.);
 float k=dot(normalize(vW-uCam),uCamDir);s.look=k;s.ecc=uEcc>=0.?uEcc:clamp((1.-k)/(1.-uFov),0.,1.);
 TFm m=tfSurface(s);
 vec3 N=tfBump(vW,n,m.h);tfAccum(m,s,normalize(N+vec3(0,uTilt,0)));vec3 V=normalize(uCam-vW),Ld=-L/ld,H=normalize(Ld+V);
 float r=mix(m.r,.07,m.wet);vec3 al=m.c*(1.-.35*m.wet);float dif=max(dot(N,Ld),0.);
 float a2=pow(max(r,.06),4.),nh=max(dot(N,H),0.),dd=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dd*dd);
 vec3 F0=mix(vec3(.04),al,m.m);vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
 float att=spot*uLightK/(1.+ld*ld*.5);vec3 lc=vec3(1.,.93,.82);
 vec3 col=(al*(1.-m.m)*dif+min(F*D*.25,vec3(8.))*dif)*att*lc;
 col+=uAmb*al*(.55+.45*N.y)+al*.012;col+=m.e;col+=tfGlint(vW,N,V,Ld,s.fw,uGlint)*att*lc*2.;
 float cd=length(uCam-vW);col=mix(col,vec3(.006,.007,.009),1.-exp(-cd*uFogK));
 col=aces(col*uExpo);vec2 fc=gl_FragCoord.xy;float gr=fract(sin(dot(floor(fc),vec2(12.9898,78.233)))*43758.5453)-.5;
 col+=gr*.016*(.35+col);col=pow(col,vec3(1./2.2));o=vec4(col,m.a);}`;
  // улица: вся сцена считается на каждом пикселе (небо, туман, силуэты, мокрая дорога, огни) — ни одной модели
  const SFS = `#version 300 es
precision highp float;precision highp int;out vec4 o;
uniform vec4 uRect;uniform vec3 uRo,uF,uR,uU;uniform float uFovT,uExpo,uWet,uGl;
${TF.glsl({ layers: [] })}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 q=(gl_FragCoord.xy-uRect.xy)/uRect.zw*2.-1.;q.x*=uRect.z/uRect.w;vec3 rd=normalize(uF+(q.x*uR+q.y*uU)*uFovT),ro=uRo;
 tfUse();tfAtmosUse();
 float tg=rd.y<-1e-4?-ro.y/rd.y:1e5;vec3 w1,w2;float t1=tfSkyline(ro,rd,48.,1.,w1),t2=tfSkyline(ro,rd,92.,2.,w2);
 float th=1e5;int hk=0;vec3 win=vec3(0);if(tg<th){th=tg;hk=1;}if(t1>0.&&t1<th){th=t1;hk=2;win=w1;}else if(t2>0.&&t2<th){th=t2;hk=2;win=w2;}
 // столбы фонарей
 for(int i=0;i<8;i++){vec4 L=uTfL[i];if(L.w<=0.||uTfLc[i].w>.5)continue;vec2 oc=ro.xz-(L.xz+vec2(sign(L.x)*.6,0.));vec2 dd=rd.xz;float a=dot(dd,dd),b=dot(oc,dd),c=dot(oc,oc)-.0064,h=b*b-a*c;
  if(h>0.){float t=(-b-sqrt(h))/a;float y=ro.y+rd.y*t;if(t>0.&&t<th&&y<L.y+.25){th=t;hk=3;}}}
 vec3 P=ro+rd*min(th,700.);vec3 col;
 TFs s;s.p=P.xz;s.lp=P;s.n=vec3(0,1,0);s.fw=length(fwidth(P));s.wall=0.;s.y=0.;s.beam=0.;s.ecc=0.;s.look=1.;
 if(hk==1){float side=step(4.6,abs(P.x));TFm m;
  if(side<.5){tfC0=vec3(.075);tfC1=vec3(.11,.105,.1);tfC2=vec3(.05);tfP0=vec4(0.,.7,60.,60.);tfP1=vec4(0.,.3,0.,0.);m=tf_concrete(s);
   float ln=tfLn(abs(P.x),.06,s.fw)*step(.45,fract(P.z/6.))+tfLn(abs(abs(P.x)-4.3),.05,s.fw);m.c=mix(m.c,vec3(.55,.53,.45),ln*.85);}
  else{tfC0=vec3(.28,.27,.25);tfC1=vec3(.22);tfC2=vec3(.08);tfP0=vec4(.35,0.,.2,.006);tfP1=vec4(.1,.8,0.,0.);m=tf_tiles(s);}
  tfManhole(m,s);tfWet(m,s,uWet);vec3 N=tfBump(P,vec3(0,1,0),m.h);vec3 V=-rd;
  vec3 dif=uTfFogC*.25,gl=vec3(0);for(int i=0;i<8;i++){vec4 L=uTfL[i];if(L.w<=0.)continue;vec3 d=L.xyz-P;float dl=length(d);dif+=uTfLc[i].rgb*L.w*max(dot(N,d/dl),0.)*6./(1.+dl*dl*.08);
   gl+=uTfLc[i].rgb*L.w*tfGlint(P,N,V,d/dl,s.fw,uGl)*4./(1.+dl*dl*.05);}
  col=m.c*(1.-.4*m.wet)*dif+tfReflect(P,N,V,mix(m.r,.05,m.wet),m.wet)+m.e+gl;}
 else if(hk==2)col=tfFogC*.18+win*.9;else if(hk==3)col=vec3(.012);else col=tfSky(rd);
 vec4 sm=tfSteam(ro,rd,th);col=col*sm.a+sm.rgb;
 vec4 f=tfFog(ro,rd,th);col=col*f.a+f.rgb;vec4 bz=tfBlizzard(ro,rd,th);col=col*bz.a+bz.rgb;vec4 dr=tfDrift(ro,rd,th);col=col*(1.-dr.a)+dr.rgb;col+=tfEyesFog(ro,rd,th)*(.5+.5*bz.a);
 col+=tfHalo(ro,rd,th)*(.4+.6*bz.a);vec3 ry=tfRays(ro,rd,th);col+=ry*(.5+.5*bz.a);col+=tfMotes(rd,tfB2.z,ry);
 col+=tfFlakes(rd,tfWx.x*(1.-smoothstep(.55,.7,tfWx.y)*.5),0.)+tfFlakes(rd,tfB0.z>.5?.85:0.,1.);
 for(int i=0;i<8;i++){vec4 L=uTfL[i];if(L.w<=0.)continue;vec3 d=L.xyz-ro;float dl=length(d);if(dl>th+.6)continue;float an=acos(clamp(dot(rd,d/dl),-1.,1.));col+=uTfLc[i].rgb*L.w*2.5*smoothstep(.06/dl+.002,0.,an);}
 col=aces(col*uExpo);float gr=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)-.5;col+=gr*.016*(.35+col);o=vec4(pow(col,vec3(1./2.2)),1.);}`;
  // твари и оружие — отдельная программа: остальные плитки не платят за их код
  const FSB = FS.split(TF.glsl()).join(TF.glsl({ beast: true }));
  // дыры, фасады и ели — третья программа
  const FSH = FS.split(TF.glsl()).join(TF.glsl({ breach: true }));
  const AVS = `#version 300 es
in vec2 aQ;void main(){gl_Position=vec4(aQ,0.,1.);}`;
  const AFS = `#version 300 es
precision highp float;uniform sampler2D uScene,uGlyph;uniform vec2 uRes;uniform float uCell;out vec4 o;
void main(){vec2 fc=gl_FragCoord.xy,cell=floor(fc/uCell);vec3 c=textureLod(uScene,(cell+.5)*uCell/uRes,0.).rgb;
 float l=dot(c,vec3(.3,.59,.11));float gi=floor(clamp(pow(l,.55)*1.9,0.,.999)*12.);vec2 f=fract(fc/uCell);
 float g=texture(uGlyph,vec2((gi+f.x)/12.,1.-f.y)).r;vec3 cc=c/max(l,.03)*min(l*2.6+.18,1.);o=vec4(cc*g+c*.05,1.);}`;
  function sh(t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
  function prog(vs, fs, cb, bad) {
    const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    const ext = gl.getExtension('KHR_parallel_shader_compile');
    const done = () => { if (dead) return; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const m = gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p); if (bad) { console.info('texture-forge: слой выключен'); gl.deleteProgram(p); return bad(m); } console.error(m); (window.__TF_ERRS || []).push(m); $('err').hidden = false; return; } cb(p); };
    if (ext) { const wait = () => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR) ? done() : requestAnimationFrame(wait); wait(); } else setTimeout(done, 30);
  }
  // ---------- безопасный запуск: первый кадр лёгкий, тяжёлые слои по одному ----------
  const FSL = FS.split(TF.glsl()).join(TF.glsl({ layers: [], lite: true }));
  let UNL = null, LV = [];
  const mkU = p => { const u = {}; UNL.forEach(n => u[n] = gl.getUniformLocation(p, n)); return u; };
  const EXTRA = [['beast', () => FS.split(TF.glsl()).join(TF.glsl({ beast: true, layers: LV.concat('beast') })), p => { PB = p; UB = mkU(p); }]];
  if (typeof FSH !== 'undefined') EXTRA.push(['holes', () => FS.split(TF.glsl()).join(TF.glsl({ breach: true, layers: LV.concat('holes') })), p => { PH = p; UH = mkU(p); }]);
  let FR = 0; const settle = f => { const f0 = FR, t0 = Date.now(), w = () => dead ? 0 : (FR - f0 >= 20 && Date.now() - t0 > 900) ? f() : setTimeout(w, 150); w(); };
  function stepUp() { if (dead) return; const n = TF.LAYERS.find(k => k !== 'beast' && k !== 'holes' && !LV.includes(k) && !TF.safe.isBad(k));
    if (!n) return extra(0); const want = LV.concat(n); TF.safe.trying(n);
    prog(VS, FS.split(TF.glsl()).join(TF.glsl({ layers: want })), p => { const old = P; P = p; UA = mkU(p); U = UA; LV = want; gl.deleteProgram(old); settle(() => { TF.safe.ok(n); stepUp(); }); },
      () => { TF.safe.fail(n); stepUp(); }); }
  function extra(i) { if (dead || i >= EXTRA.length) return; const [n, fs, set] = EXTRA[i]; if (TF.safe.isBad(n)) return extra(i + 1); TF.safe.trying(n);
    prog(VS, fs(), p => { set(p); settle(() => { TF.safe.ok(n); extra(i + 1); }); }, () => { TF.safe.fail(n); extra(i + 1); }); }
  // ---------- геометрия (вершины сразу в метрах мира) ----------
  function mesh(v, ix) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return { vao, n: ix.length };
  }
  function G() { const v = [], ix = []; return {
    v, ix, quad(c, u, w, n) { const b = v.length / 6; for (const [a, d] of [[0, 0], [1, 0], [1, 1], [0, 1]]) v.push(c[0] + u[0] * a + w[0] * d, c[1] + u[1] * a + w[1] * d, c[2] + u[2] * a + w[2] * d, ...n); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; },
    box(a, b, skip = '') { const [x0, y0, z0] = a, [x1, y1, z1] = b;
      if (!skip.includes('t')) this.quad([x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [0, 1, 0]);
      if (!skip.includes('f')) this.quad([x0, y0, z1], [x1 - x0, 0, 0], [0, y1 - y0, 0], [0, 0, 1]);
      if (!skip.includes('k')) this.quad([x1, y0, z0], [x0 - x1, 0, 0], [0, y1 - y0, 0], [0, 0, -1]);
      if (!skip.includes('l')) this.quad([x0, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], [-1, 0, 0]);
      if (!skip.includes('r')) this.quad([x1, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], [1, 0, 0]); return this; },
    cylZ(cx, cy, r, z0, z1, sg = 28) { const b = v.length / 6; for (let i = 0; i <= sg; i++) { const a = i / sg * 6.2832, c = Math.cos(a), s = Math.sin(a); v.push(cx + c * r, cy + s * r, z0, c, s, 0, cx + c * r, cy + s * r, z1, c, s, 0); }
      for (let i = 0; i < sg; i++) { const k = b + i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } return this; },
    cylY(cx, cz, r, y0, y1, sg = 32) { const b = v.length / 6; for (let i = 0; i <= sg; i++) { const a = i / sg * 6.2832, c = Math.cos(a), s = Math.sin(a); v.push(cx + c * r, y0, cz + s * r, c, 0, s, cx + c * r, y1, cz + s * r, c, 0, s); }
      for (let i = 0; i < sg; i++) { const k = b + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      const t = v.length / 6; v.push(cx, y1, cz, 0, 1, 0); for (let i = 0; i <= sg; i++) { const a = i / sg * 6.2832; v.push(cx + Math.cos(a) * r, y1, cz + Math.sin(a) * r, 0, 1, 0); } for (let i = 0; i < sg; i++) ix.push(t, t + 2 + i, t + 1 + i); return this; },
    done() { return mesh(v, ix); } }; }
  const L = TF.LIVE, NM = TF.NAMES;
  // ---------- галерея: 10 материалов + 12 живых ----------
  const TILES = [...NM.map((n, i) => ({ r: i, live: 0, kind: 'mat' })),
    { r: 3, live: L.breath, wear: .25 }, { r: 1, live: L.bloodBack }, { r: 3, live: L.scratch, row: 0 }, { r: 2, live: L.veins, wear: .2 },
    { r: 3, live: L.paper }, { r: 2, live: L.faces, wear: .3 }, { r: 9, live: L.hands }, { r: 4, live: L.rustGrow },
    { r: 8, live: L.stepCrack }, { r: 1, live: L.uvBlood }, { r: 9, live: L.fogText, row: 2 }, { r: 6, live: L.eyes },
    { fam: 'wet', scene: 1 }, { fam: 'fog', scene: 1 }, { fam: 'halo', scene: 1 }, { fam: 'sky', scene: 1 }, { fam: 'acc', r: 1, live: 0 },
    { fam: 'sleet', r: 1, wear: .95, only: ['blood', 'grime'] }, { fam: 'frost', r: 9 }, { fam: 'drift', scene: 1 }, { fam: 'steam', scene: 1 }, { fam: 'aurora', scene: 1 },
    { fam: 'ice', scene: 1 }, { fam: 'blizzard', scene: 1 }, { fam: 'windows', scene: 1 }, { fam: 'shade', r: 3, wear: .15 }, { fam: 'gust', scene: 1 }, { fam: 'rays', scene: 1 },
    { fam: 'dust', r: 2, wear: .1 }, { fam: 'web', r: 1, wear: .25 },
    // город (вид сверху): 9 семейств + 5 расширенных
    ...['asphalt', 'roof', 'facade', 'chase', 'carwear', 'neon', 'water', 'lawn', 'season', 'shadetop', 'debris', 'sun', 'scorch', 'webcity'].map(f => ({ fam: f, r: 10, city: 1 })),
    // твари и оружие: 14 семейств + глаза в тумане
    ...['skin', 'veins', 'wounds', 'fur', 'furfrost', 'rot', 'fangs', 'eyes'].map(f => ({ fam: f, r: 15, beast: 1 })), { fam: 'eyesfog', scene: 1 },
    ...['gun', 'bolts', 'gunblood', 'heat', 'grip', 'glint'].map(f => ({ fam: f, r: 19, beast: 1 })),
    // дыры в стенах по 10 параметрам, окна без повторов, ели, разный износ
    ...['hshape', 'hsize', 'hlayers', 'hwires', 'hedges', 'hinside', 'hmarks', 'hsnow', 'hlive', 'hwall', 'hwin', 'hfir', 'hwear', 'fface', 'fkid', 'fpaint', 'fstreet'].map(f => ({ fam: f, r: 21, breach: 1 }))];
  // виды для «6 рядом»: у семейств погоды каждый вид свой
  const FOGS = [.006, .012, .02, .03, .016, .026], CLOUDS = [.25, .5, .75, .95, .4, .85];
  // погода 2 на материалах: рецепты и виды для «6 рядом»
  const SLV = [1, 2, 8, 6, 4, 3], DUV = [2, 4, 6, 8, 3, 1], WEBR = [1, 6, 2, 3, 0, 4], WEBT = [0, 1, 2, 3, 0, 2], WEBC = [0, 1, 0, 1, 3, 1];
  const BOX = [0, .8, .8, .8];
  function famMat(T, vi, t, o) { const v = vi >= 0 ? vi : 0, g = TF.gust(t, 7 + v, 1, .3); o.wx = [0, 0, g.ang, g.k]; o.ice = o.heat = o.sh = o.web = o.dust = null; o.gl = 0; o.box = BOX; o.shp = [0, .8, 0, 0];
    if (T.fam === 'sleet') { o.wx[0] = .9; o.wx[1] = (t * .05 + v * .17) % 1; o.gl = o.wx[1] > .6 ? .5 : 0; return SLV[v]; }
    if (T.fam === 'frost') { o.ice = [.5 - .5 * Math.cos(t * .22 + v * 1.3), v % 3, 0, 0]; const hk = Math.max(0, Math.min(1, Math.sin(t * .2 + v) * 1.6 + (v > 2 ? -.4 : .2)));
      o.heat = [.35 * Math.sin(t * .31 + v), .8 + .35 * Math.cos(t * .23 + v), .3, hk]; o.gl = .5; return 9; }
    if (T.fam === 'shade') { const ty = 1 + v % 5; o.sh = [ty, ty === 5 ? .9 : .75, ty === 4 ? .5 : .25, 1]; o.shp = [.1 * Math.sin(t * .05), .8, ty === 3 ? .15 : .06 * Math.sin(t * .07), (t * .11 + v * .3) % 1.6 - .3]; return 3; }
    if (T.fam === 'dust') { o.dust = [.85, v % 4, 0, 0]; return DUV[v]; }
    if (T.fam === 'web') { o.web = [1, WEBT[v], .55 + .12 * (v % 2), WEBC[v]]; return WEBR[v]; }
    if (T.city) return famCity(T.fam, v, t, o, vi);
    if (T.beast) return famBeast(T.fam, v, t, o, vi);
    if (T.breach) return famBreach(T.fam, v, t, o, vi);
    return T.r; }
  // город: у каждого семейства 6 видов (зерно меняет остальное)
  const MKB = new Float32Array(32);
  function marks(list) { MKB.fill(0); for (let i = 0; i < 8; i++) MKB[i * 4 + 3] = -1; list.slice(0, 8).forEach((m, i) => MKB.set(m, i * 4)); return MKB.slice(); }
  function famCity(f, v, t, o, vi) { o.view = 10; o.box = [0, 8, 8, 8];
    const P = k => p => { Object.keys(k).forEach(i => { const [a, j] = i.split('.'); p[a][+j] = k[i]; }); };
    if (f === 'asphalt') { o.pmod = P({ 'P0.0': v % 5, 'P0.3': [1, 2, 3, 0, 1, 2][v] }); o.view = 12; return 10; }
    if (f === 'roof') { o.pmod = P({ 'P0.0': v % 5 }); return 11; }
    if (f === 'facade') { o.view = 4; o.cy0 = [[.8, 0, 0, 0], [0, .9, 0, 0], [0, 0, .8, 0], [.6, .5, .4, 0], [.9, .4, 0, 0], [.5, 0, .7, 0]][v]; return [1, 3, 2, 1, 3, 2][v]; }
    if (f === 'chase') { o.view = 9; o.cy0 = [0, 0, 0, .55]; const k = v % 5, c = (t * .25) % 4;
      o.mark = marks([0, 1, 2, 3].map(j => [-3 + 2 * j + (k === 0 ? 0 : Math.sin(j)), 5 + 3 * j, j <= c ? k : 0, j <= c ? (c - j) * 4 : -1])); return 10; }
    if (f === 'carwear') { o.view = 3; o.box = [0, 2.4, .95, 2.05]; o.pmod = P({ 'P0.0': v % 4, 'P1.1': 1 }); o.cy2 = [0, 0, .15 + .12 * v, .1 + .14 * v];
      const n = Math.floor((t * .4) % 9); o.mark = marks(Array.from({ length: Math.min(n, 8) }, (_, j) => [Math.sin(j * 2.7 + v) * .7, 2.4 + Math.cos(j * 1.9 + v) * 1.6, j % 3 === 2 ? 6 : 5, (n - j) * 2])); return 14; }
    if (f === 'neon') { o.cy2 = [1, 0, 0, 0]; o.pmod = P({ 'P0.0': [0, 1, 3, 4, 0, 1][v] }); return 10; }
    if (f === 'water') { o.view = 14; o.box = [2, 11, 5, 1.6]; o.pmod = P({ 'P0.0': v % 4, 'P0.3': v % 2 ? 0 : 1, 'P0.1': v === 3 ? 1 : .4 }); return 12; }
    if (f === 'lawn') { o.pmod = P({ 'P0.0': v % 4, 'P0.1': .5 + .1 * v }); return 13; }
    if (f === 'season') { o.cy1 = [1 + v % 3, .85, 0, 0]; return [10, 11, 13, 10, 11, 13][v]; }
    if (f === 'shadetop') { const blocks = v % 2 === 0; o.view = blocks ? 40 : 14; o.sh = [blocks ? 7 : 6, .75, .2, 1]; o.shp = [0, 0, 0, (t * .03 + v * .17) % 1]; return [10, 13, 10, 11, 13, 10][v]; }
    if (f === 'debris') { o.cy1 = [v === 3 ? 1 : 0, v === 3 ? .7 : 0, .45 + .08 * v, 0]; o.wx[3] = Math.min(1, o.wx[3] + .2 * (v % 3)); return [10, 10, 13, 10, 11, 13][v]; }
    if (f === 'sun') { o.cy1 = [0, 0, 0, 1]; if (v % 2) { o.view = 3; o.box = [0, 2.4, .95, 2.05]; o.pmod = P({ 'P0.0': v % 4, 'P1.1': 1 }); return 14; } return [10, 10, 13, 11, 10, 13][v]; }
    if (f === 'scorch') { o.cy2 = [0, .45, 0, 0]; const c = (t * .2) % 3; o.mark = marks([[-2, 6, 4, c * 3], [3, 12, [1, 2, 3][v % 3], c * 3], [1, 4, 0, c * 3]]); return [10, 10, 13, 10, 11, 10][v]; }
    if (f === 'webcity') { o.view = 1; o.box = [0, .8, .8, .8]; o.web = [1, [4, 5, 0, 4, 2, 5][v], [.75, .7, .6, .8, .6, .7][v], 1]; return [1, 13, 6, 14, 2, 13][v]; }
    return 10; }
  // твари и оружие: 6 видов у каждого семейства (зерно меняет остальное)
  function famBeast(f, v, t, o, vi) { o.box = BOX; const P = k => p => { Object.keys(k).forEach(i => { const [a, j] = i.split('.'); p[a][+j] = k[i]; }); };
    const kind = (k, x) => P(Object.assign({ 'P0.0': k }, x || {}));
    if (f === 'skin') { o.view = .4; o.pmod = kind(v % 5); o.bs0 = [0, [.7, .9, .6, 1, .8, 1][v], 0, 0]; return 15; }
    if (f === 'veins') { o.view = [.1, .15, .25, .45, .8, .15][v]; if (v === 5) { o.pmod = kind(4); o.bs0 = [1, 0, 0, .6]; return 16; } o.pmod = kind([0, 3, 1, 0, 3][v]); o.bs0 = [1, .3, 0, 0]; return 15; }
    if (f === 'wounds') { o.view = .5; o.pmod = kind([0, 3, 4, 1, 0, 3][v]); o.bs1 = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 1, 1, 0], [.7, .9, .8, 0], [.5, 1, 1, 0], [1, 1, .6, 0]][v]; o.bs0 = [.5, .3, 0, 0]; return 15; }
    if (f === 'fur') { o.view = .4; o.pmod = kind(v % 5); if (v === 5) o.gun = [0, 0, .7, 0]; return 16; }
    if (f === 'furfrost') { o.view = .45; o.pmod = kind([0, 1, 3, 2, 1, 4][v]); o.bs0 = [0, 0, [.5, .8, 1, .6, .9, .7][v], v === 5 ? .5 : 0]; return 16; }
    if (f === 'rot') { o.view = .45; o.pmod = kind([0, 4, 1, 3, 2, 1][v]); o.bs0 = [0, .3, 0, [.6, .8, .9, 1, .7, .85][v]]; if (v === 4) { o.pmod = kind(1, { 'P1.1': 1, 'P1.2': 1 }); o.view = 1; return 17; } return [15, 16, 15, 16, 17, 16][v]; }
    if (f === 'fangs') { o.view = 1; o.pmod = kind([0, 1, 2, 3, 4, 1][v], { 'P1.1': 1, 'P1.2': v % 2 ? 1 : 0 }); o.bs1 = [0, 0, 0, v > 2 ? .8 : .3]; o.bs0 = [0, 0, 0, v === 5 ? .6 : 0]; return 17; }
    if (f === 'eyes') { o.view = .18; o.borg = [0, .8, 0]; o.pmod = kind(v); o.bs1 = [0, 0, 0, 1]; o.bs0 = [0, .4, 0, 0]; return 18; }
    if (f === 'gun') { o.view = .35; o.gl = .3; o.kind = v % 5; o.gun = [0, 0, 0, .25 + .1 * v]; return 19; }
    if (f === 'bolts') { o.kind = [0, 1, 2, 3, 4, 2][v]; o.pmod = P({ 'P0.1': .1 + .03 * (v % 3), 'P0.2': .06, 'P1.2': 1, 'P1.1': .4 + .1 * v }); o.view = .07; o.gun = [0, 0, 0, .5]; return 19; }
    if (f === 'gunblood') { o.view = .35; o.gun = [0, [.9, .6, 1, .7, .8, .5][v], [.5, .8, .3, .9, .4, 1][v], .4]; o.kind = [0, 1, 2, 0, 4, 2][v]; return [19, 20, 19, 20, 19, 20][v]; }
    if (f === 'heat') { o.view = .35; o.gl = .2; o.kind = [0, 2, 1, 0, 2, 3][v]; const ph = (t * .25 + v * .45) % 4; o.gun = [ph < 1 ? ph : Math.exp(-(ph - 1) * 1.3), 0, 0, .4]; return 19; }
    if (f === 'grip') { o.view = .16; o.kind = v % 5; o.gun = [0, v === 5 ? .5 : 0, v === 5 ? .4 : 0, 0]; return 20; }
    if (f === 'glint') { o.view = .35; o.gl = .9; o.kind = [0, 2, 3, 0, 2, 1][v]; o.gun = [0, 0, 0, .9]; return 19; }
    return 15; }
  // дыры: у каждого семейства 6 видов; зерно меняет всё остальное
  function famBreach(f, v, t, o, vi) { o.box = BOX; const H = (x, y, z) => { const h = TF.holes(7 + v * 13, x); o.ho0 = h.Ho0; o.ho1 = h.Ho1; o.ho2 = h.Ho2; if (y) Object.assign(o, y); return z; };
    const P = k => p => { Object.keys(k).forEach(i => { const [a, j] = i.split('.'); p[a][+j] = k[i]; }); }, base = [0, 1, 2, 3, 1, 0][v];
    if (f === 'hshape') return H({ shape: v, amount: 1, size: .6, groups: 0, clean: 0, inside: .3, marks: .6, life: .2, wires: .4, snow: .4 }, { view: 2.4, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hsize') return H({ amount: 1, size: [.5, .7, .9, 1.1, .6, .8][v], groups: 1, clean: [0, .3, .5, 0, .2, .4][v] }, { view: 6 + v, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hlayers') return H({ section: v % 4, amount: 1, size: .75, groups: 0, shape: [0, 5, 0, 1, 5, 2][v], clean: 0, wires: v === 1 ? .8 : 0 }, { view: 2.2, pmod: P({ 'P0.0': [0, 1, 2, 3, 1, 0][v] }) }, 21);
    if (f === 'hwires') return H({ amount: 1, size: .8, wires: 1, groups: 0, shape: [0, 1, 5, 0, 1, 5][v], section: [1, 1, 0, 2, 1, 3][v], clean: 0 }, { view: 2.2, pmod: P({ 'P0.0': [1, 1, 0, 2, 1, 3][v] }) }, 21);
    if (f === 'hedges') return H({ amount: 1, size: .8, age: 1, groups: 0, clean: 0, shape: [0, 1, 5, 0, 4, 1][v] }, { view: 2.6, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hinside') return H({ amount: 1, size: 1, inside: 1, groups: 0, clean: 0, shape: [0, 5, 1, 0, 5, 0][v], wires: 0 }, { view: 2.6, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hmarks') return H({ amount: 1, size: .7, marks: 1, groups: v % 2, clean: 0, shape: [0, 1, 4, 5, 0, 1][v] }, { view: 2.8, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hsnow') return H({ amount: 1, size: .8, snow: 1, groups: 0, clean: 0, shape: [5, 0, 1, 5, 0, 2][v], age: .5 }, { view: 2.6, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hlive') return H({ amount: 1, size: .85, life: 1, wires: .6, groups: 0, clean: 0, shape: [0, 1, 5, 0, 1, 5][v] }, { view: 2.6, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hwall') return H({ amount: .85, size: 1 }, { view: 9 + 2 * v, pmod: P({ 'P0.0': base }) }, 21);
    if (f === 'hwin') { H({ amount: v > 2 ? .5 : 0, size: .7, groups: .5, clean: .3 }); o.view = 9 + v; o.pmod = P({ 'P0.2': [.2, .5, .9, .6, .8, .35][v], 'P0.3': [0, .3, .5, .7, .9, .1][v], 'P1.3': v % 2 }); return 22; }
    if (f === 'hfir') { H({ amount: 0 }); const x = [.1, .35, .6, .85, .5, .2][v]; o.pmod = P({ 'P0.0': x }); o.view = (4 + 8 * x) / 1.5; o.borg = [0, 0, 0]; return 23; }
    if (f === 'hwear') { H({ amount: 0 }); o.view = 1.3; return [3, 2, 1, 3, 2, 1][v]; }
    // лица в сырости, детские рисунки, краска домов: 6 видов в каждом семействе, соседи никогда не совпадают
    if (f === 'fface') { H({ amount: 0 }); o.fc = [1, 0, 0, .5]; o.view = [4, 5, 6, 4.5, 5.5, 7][v]; o.pmod = P({ 'P0.0': base }); return 21; }
    if (f === 'fkid') { H({ amount: 0 }); o.fc = [0, 1, 0, [0, .3, .6, 1, .2, .8][v]]; o.view = [1.9, 2.2, 2.5, 2, 2.3, 2.7][v]; o.borg = [0, 0, 0]; o.pmod = P({ 'P0.0': base }); return 21; }
    if (f === 'fpaint') { H({ amount: 0 }); o.fc = [0, 0, 1 + [0, 3, 6, 9, 2, 10][v], .5]; o.view = 12; o.pmod = P({ 'P0.2': .3, 'P0.3': .2 }); return 22; }
    if (f === 'fstreet') { H({ amount: .5, size: .7, groups: .5, clean: .4 }); o.fc = [.7, .8, .5, .5]; o.view = 14 + 2 * v; o.pmod = P({ 'P0.2': .6 }); return 22; }
    return 21; }
  const ACCV = [[1, 0, 0], [9, 1, 0], [4, 2, .5], [6, 3, 0], [4, 0, -1], [2, 1, 0]]; // рецепт, вид налипания, скорость (-1 = ветер то сильнее, то слабее)
  const LAB = /[?&]lab=1/.test(location.search); // проверка слоёв износа по одному (для бота)
  if (LAB) { TILES.length = 0; ['chips', 'cracks', 'grime', 'crumble', 'blood', 'claws', 'mold', 'rust'].forEach((k, j) => TILES.push({ r: 2, live: 0, only: [k], lab: 1 })); TILES.push({ r: 1, live: L.veins }, { r: 1, live: L.uvBlood }, { r: 3, live: L.paper }); }
  TILES.forEach(t => { if (t.fam === 'hwear') Object.assign(t, { wear: 1, only: ['cracks', 'claws', 'blood'] }); if (t.fam === 'hwall' || t.fam === 'hwin' || t.fam === 'fstreet' || t.fam === 'fpaint') t.wear = .35; });
  TILES.forEach((t, i) => { t.i = i; t.info = INFO.items[i] || {}; });
  const tileMesh = G().quad([-.8, 0, 0], [1.6, 0, 0], [0, 1.6, 0], [0, 0, 1]).done();
  // ---------- комната ----------
  const W = 1.6, D = 9, Hh = 3;
  const R = [];
  function obj(m, o) { const it = Object.assign({ m, seed: 1, wear: 0, live: 0, row: 0, map: 0, axis: [0, 0, 0], rad: 1, y0: 0, org: [0, 0, 0], touch: [0, 0, 0, -1] }, o); R.push(it); return it; }
  const roomSeed = { v: 4242 };
  function buildRoom() {
    R.length = 0;
    obj(G().quad([-W, 0, 0], [2 * W, 0, 0], [0, 0, -D], [0, 1, 0]).done(), { r: 8, wear: .55, wearOnly: ['chips', 'grime', 'blood', 'mold'], live: L.stepCrack, k: 'floor', box: [0, -4.5, 1.6, 4.5], dust: [.45, 2, 0, 0] });
    obj(G().quad([-W, Hh, -D], [2 * W, 0, 0], [0, 0, D], [0, -1, 0]).done(), { r: 2, wear: .8, wearOnly: ['cracks', 'grime', 'mold', 'rust'] });
    for (let s = 0; s < 3; s++) {
      const z0 = -s * 3, z1 = z0 - 3;
      obj(G().quad([-W, 0, z0], [0, 0, -3], [0, Hh, 0], [1, 0, 0]).done(), { r: 3, wear: .5, wearOnly: ['grime', 'crumble', 'claws', 'mold'], live: L.paper | L.breath | L.faces, watch: [[-W, 1.5, z0 - 1.5], [-W, .2, z0], [-W, .2, z1], [-W, 2.8, z0], [-W, 2.8, z1]], k: 'L' + s });
      obj(G().quad([W, 0, z1], [0, 0, 3], [0, Hh, 0], [-1, 0, 0]).done(), { r: 1, wear: .6, wearOnly: ['grime', 'claws', 'blood', 'mold', 'cracks'], live: L.veins | L.scratch | L.bloodBack | L.uvBlood, row: s === 1 ? 1 : 3, txt: [z0 - 1.5, 1.25], watch: [[W, 1.5, z0 - 1.5], [W, .2, z0], [W, .2, z1], [W, 2.8, z0], [W, 2.8, z1]], k: 'R' + s });
    }
    obj(G().quad([W, 0, -D], [-2 * W, 0, 0], [0, Hh, 0], [0, 0, 1]).done(), { r: 2, wear: .7, wearOnly: ['grime', 'rust', 'cracks', 'blood'], live: L.uvBlood, k: 'end', box: [0, 1.5, 1.6, 1.5], web: [1, 0, .8, 1], sh: [4, .7, .6, 1], shp: [0, 1.35, 0, 0] });
    obj(G().quad([-W, 0, 0], [2 * W, 0, 0], [0, Hh, 0], [0, 0, -1]).done(), { r: 2, wear: .5, wearOnly: ['grime', 'cracks'], live: L.bloodBack | L.scratch, row: 0, txt: [0, 1.3], watch: [[0, 1.5, 0], [-W, .3, 0], [W, .3, 0], [-W, 2.7, 0], [W, 2.7, 0]], k: 'back' });
    obj(G().box([-.55, 0, -D], [.55, 2.15, -D + .07], 'k').done(), { r: 6, wear: .35, wearOnly: ['chips', 'grime', 'claws'], live: L.eyes, org: [0, 0, 0], watch: [[0, 1.1, -D]], k: 'door' });
    obj(G().box([.7, 0, -2.9], [1.25, Hh, -2.35]).done(), { r: 0, wear: .4, wearOnly: ['grime', 'mold', 'blood'] });
    obj(G().box([-1.0, 0, -7.9], [-.05, .2, -6.0], 'k').done(), { r: 7, wear: .8, wearOnly: ['blood', 'grime', 'mold'], y0: 0 });
    obj(G().box([-W + .02, 1.18, -2.3], [-W + .5, 1.24, -1.0]).done(), { r: 6, wear: .5, wearOnly: ['chips', 'grime'], y0: 1.18 });
    obj(G().cylY(1.05, -6.5, .3, 0, .92).done(), { r: 5, wear: .4, wearOnly: ['blood', 'grime'], map: 2, axis: [1.05, 0, -6.5], rad: .3 });
    obj(G().cylZ(1.38, 2.72, .075, -D, 0).done(), { r: 4, wear: .3, wearOnly: ['grime'], live: L.rustGrow, map: 1, axis: [1.38, 2.72, 0], rad: .075, pipe: [1.38, 2.72, .075], k: 'pipe1' });
    obj(G().cylZ(1.08, 2.8, .05, -D, 0).done(), { r: 4, wear: .3, wearOnly: ['grime'], live: L.rustGrow, map: 1, axis: [1.08, 2.8, 0], rad: .05, pipe: [1.08, 2.8, .05], k: 'pipe2' });
    obj(G().quad([-W + .012, .95, -3.6], [0, 0, -1.6], [0, 1.15, 0], [1, 0, 0]).done(), { voidQ: 1 });
    obj(G().quad([-W + .03, .95, -3.6], [0, 0, -1.6], [0, 1.15, 0], [1, 0, 0]).done(), { r: 9, live: L.hands | L.fogText, row: 2, org: [-W, .5, -4.4], glass: 1, watch: [[-W, 1.5, -4.4]], k: 'glass' });
    R.forEach((o, i) => { o.seed = roomSeed.v + i * 131; setParams(o); if (o.watch) o.w = watcher.add({ pos: o.watch[0], pts: o.watch, grow: o.k === 'glass' ? .05 : .09, decay: o.live & L.bloodBack ? .6 : .2, passR: 2.6 }); });
  }
  function setParams(o) { if (o.voidQ) return; o.P = TF.params(o.r, o.seed); o.Wr = TF.wear(o.wear || 0, o.seed, o.wearOnly); }
  const watcher = new TF.Watcher();
  // ---------- состояние ----------
  const S = { mode: 'gallery', ascii: false, wear: .45, base: 1 + Math.floor(Math.random() * 9000), zoom: -1, scroll: 0, vScroll: 0, expo: 1, expoT: 1, pending: null, t0: performance.now(), q: .8, fps: 60 };
  if (keep) { Object.assign(S, { mode: keep.mode, zoom: keep.zoom, base: keep.base, wear: keep.wear, ascii: keep.ascii }); }
  const cam = { p: [0, 1.62, -.8], yaw: 0, pitch: 0, ty: 0, tp: 0, vy: 0, man: 0, walk: -.8, dir: -1, lastStep: [0, -.8], ld: [0, 0, -1], idle: 99 };
  let P = null, PB = null, PH = null, UH = {}, A = null, SP = null, glyph = null, fbo = null, U = {}, UA = {}, UB = {}, AU = {}, SU = {};
  const quad = (() => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return vao; })();
  // текстура надписей
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, TF.textCanvas()); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  { const c = document.createElement('canvas'); c.width = 12 * 32; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, 32); g.fillStyle = '#fff'; g.font = 'bold 28px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [...' .,:;-=+*#%@'].forEach((ch, i) => g.fillText(ch, i * 32 + 16, 17)); glyph = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, glyph); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); }
  bar.style.width = '35%';
  prog(VS, FSL, p => { P = p; gl.bindAttribLocation(p, 0, 'aP');
    const UN = ['uVP', 'uCam', 'uCamDir', 'uLight', 'uLightDir', 'uAmb', 'uAxis', 'uOrg', 'uCone', 'uFov', 'uY0', 'uRad', 'uEcc', 'uExpo', 'uFogK', 'uLightK', 'uMap', 'uVoid', 'uTfTime', 'uTfSeed', 'uTfP0', 'uTfP1', 'uTfC0', 'uTfC1', 'uTfC2', 'uTfW0', 'uTfW1', 'uTfLive', 'uTfLv', 'uTfTouch', 'uTfSteps', 'uTfText', 'uTfRecipe', 'uTfTxt', 'uTfAcc', 'uTilt', 'uGlint', 'uTfWx', 'uTfIce', 'uTfBox', 'uTfHeat', 'uTfSh', 'uTfShP', 'uTfWeb', 'uTfDust', 'uView', 'uTfCy0', 'uTfCy1', 'uTfCy2', 'uTfMark', 'uTfBs0', 'uTfBs1', 'uTfGun', 'uTfHo0', 'uTfHo1', 'uTfHo2', 'uTfVar', 'uTfFc', 'uTfA0', 'uTfA1', 'uTfA2', 'uTfA3', 'uTfSkyC', 'uTfFogC', 'uTfMoonC'];
    UN.forEach(n => UA[n] = gl.getUniformLocation(p, n)); U = UA; UNL = UN;
    bar.style.width = '70%'; prog(AVS, SFS, sp => { SP = sp; for (const n of ['uRect', 'uRo', 'uF', 'uR', 'uU', 'uFovT', 'uExpo', 'uWet', 'uGl', 'uTfWx', 'uTfB0', 'uTfB1', 'uTfB2', 'uTfHit', 'uTfSteam', 'uTfTime', 'uTfSeed', 'uTfL', 'uTfLc', 'uTfA0', 'uTfA1', 'uTfA2', 'uTfA3', 'uTfSkyC', 'uTfFogC', 'uTfMoonC', 'uTfEyes', 'uTfBs1']) SU[n] = gl.getUniformLocation(sp, n); });
    bar.style.width = '85%'; prog(AVS, AFS, a => { A = a; for (const n of ['uScene', 'uGlyph', 'uRes', 'uCell']) AU[n] = gl.getUniformLocation(a, n); });
    buildRoom(); setTimeout(() => { const ld = $('load'); if (!ld) return; ld.style.opacity = 0; setTimeout(() => ld.remove(), 900); }, 150); requestAnimationFrame(frame); setTimeout(stepUp, 400); });
  // ---------- математика ----------
  function persp(fy, a, n, f) { const t = 1 / Math.tan(fy / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  function ortho(l, r, b, t) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -.1, 0, -(r + l) / (r - l), -(t + b) / (t - b), 0, 1]; }
  function mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function look(e, d) { const z = [-d[0], -d[1], -d[2]], x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  // ---------- размер ----------
  let Wpx = 0, Hpx = 0;
  function resize() { const dpr = Math.min(devicePixelRatio || 1, 2) * S.q; const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr)); if (w !== Wpx || h !== Hpx) { Wpx = w; Hpx = h; cv.width = w; cv.height = h; fbo = null; } }
  function ensureFbo() { if (fbo) return; const w = Math.max(2, Wpx >> 1), h = Math.max(2, Hpx >> 1); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null); fbo = { f, t, w, h }; }
  // ---------- отрисовка одного предмета ----------
  const steps0 = new Float32Array(32).fill(-1), Z4 = [0, 0, 0, 0], HO0 = [0, 1, 0, 0], HO2 = [-1, 0, -1, 0], MK0 = new Float32Array(32).fill(-1);
  function draw(o, t, lv, steps) {
    gl.uniform1i(U.uVoid, o.voidQ ? 1 : 0);
    if (!o.voidQ) { const p = o.P, w = o.Wr;
      gl.uniform1i(U.uTfRecipe, p.recipe); gl.uniform1f(U.uTfSeed, p.seed); gl.uniform4fv(U.uTfP0, p.P0); gl.uniform4fv(U.uTfP1, p.P1); gl.uniform3fv(U.uTfC0, p.C0); gl.uniform3fv(U.uTfC1, p.C1); gl.uniform3fv(U.uTfC2, p.C2);
      gl.uniform4fv(U.uTfW0, w.W0); gl.uniform4fv(U.uTfW1, w.W1); gl.uniform1i(U.uTfLive, o.live | 0); gl.uniform4fv(U.uTfLv, lv); gl.uniform4fv(U.uTfTouch, o.touch);
      gl.uniform1i(U.uMap, o.map | 0); gl.uniform3fv(U.uAxis, o.axis || [0, 0, 0]); gl.uniform1f(U.uRad, o.rad || 1); gl.uniform1f(U.uY0, o.y0 || 0); gl.uniform3fv(U.uOrg, o.org || [0, 0, 0]); gl.uniform2fv(U.uTfTxt, o.txt || [0, 0]); gl.uniform4fv(U.uTfSteps, steps || steps0); gl.uniform4fv(U.uTfAcc, o.acc || [0, 0, 0, 0]); gl.uniform1f(U.uTilt, o.acc ? (o.acc[1] === 0 || o.acc[1] === 3 ? .55 : .2) : 0);
      gl.uniform4fv(U.uTfWx, o.wx || Z4); gl.uniform4fv(U.uTfIce, o.ice || Z4); gl.uniform4fv(U.uTfHeat, o.heat || Z4); gl.uniform4fv(U.uTfSh, o.sh || Z4); gl.uniform4fv(U.uTfShP, o.shp || Z4);
      gl.uniform4fv(U.uTfWeb, o.web || Z4); gl.uniform4fv(U.uTfDust, o.dust || Z4); gl.uniform4fv(U.uTfBox, o.box || BOX); gl.uniform1f(U.uGlint, o.gl || 0);
      gl.uniform1f(U.uView, o.view || 1); gl.uniform4fv(U.uTfCy0, o.cy0 || Z4); gl.uniform4fv(U.uTfCy1, o.cy1 || Z4); gl.uniform4fv(U.uTfCy2, o.cy2 || Z4); gl.uniform4fv(U.uTfMark, o.mark || MK0);
      gl.uniform4fv(U.uTfBs0, o.bs0 || Z4); gl.uniform4fv(U.uTfBs1, o.bs1 || Z4); gl.uniform4fv(U.uTfGun, o.gun || Z4);
      gl.uniform4fv(U.uTfHo0, o.ho0 || HO0); gl.uniform4fv(U.uTfHo1, o.ho1 || Z4); gl.uniform4fv(U.uTfHo2, o.ho2 || HO2); gl.uniform1f(U.uTfVar, o.wearVar != null ? o.wearVar : 1); gl.uniform4fv(U.uTfFc, o.fc || Z4); }
    gl.bindVertexArray(o.m.vao); gl.drawElements(gl.TRIANGLES, o.m.n, gl.UNSIGNED_SHORT, 0);
  }
  // ---------- галерея ----------
  function layout() { const zoomed = S.zoom >= 0; const one = zoomed && TILES[S.zoom].live && !TILES[S.zoom].fam; const cols = zoomed ? (one ? 1 : (innerWidth > innerHeight ? 3 : 2)) : innerWidth > 1100 ? 6 : innerWidth > 700 ? 4 : 3;
    const n = zoomed ? (one ? 1 : 6) : TILES.length, cell = 1.72, gw = cols * cell, rows = Math.ceil(n / cols); return { cols, n, cell, gw, rows, gh: rows * cell }; }
  function gallery(t, dt) {
    const Ly = layout(), asp = Hpx / Wpx, hw = Ly.gw / 2 + .06, hh = hw * asp, top = hh;
    const maxS = Math.max(0, Ly.gh + .5 - 2 * hh); if (!drag.on) { S.scroll += S.vScroll * dt; S.vScroll *= Math.exp(-3.5 * dt); } if (S.scroll < 0) S.scroll = damp(S.scroll, 0, 10, dt); if (S.scroll > maxS) S.scroll = damp(S.scroll, maxS, 10, dt);
    const camY = -S.scroll; const VP = ortho(-hw, hw, camY - hh, camY + hh); gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniform3fv(U.uCamDir, [0, 0, -1]); gl.uniform3fv(U.uAmb, [.62, .6, .58]); gl.uniform1f(U.uFogK, 0); gl.uniform1f(U.uLightK, 1.5); gl.uniform2f(U.uCone, .86, .975); gl.uniform1f(U.uFov, .5);
    S.layout = { Ly, hw, hh, camY, top }; let curB = 0; const PR = () => [P, PB, PH][curB], UM = [UA, UB, UH];
    const frameU = () => { gl.uniform3fv(U.uCamDir, [0, 0, -1]); gl.uniform3fv(U.uAmb, [.62, .6, .58]); gl.uniform1f(U.uFogK, 0); gl.uniform1f(U.uLightK, 1.5); gl.uniform2f(U.uCone, .86, .975); gl.uniform1f(U.uFov, .5);
      gl.uniform1f(U.uTfTime, t); gl.uniform1f(U.uExpo, S.expo); gl.uniform1i(U.uTfText, 0); };
    for (let i = 0; i < Ly.n; i++) {
      const T = S.zoom >= 0 ? TILES[S.zoom] : TILES[i], c = i % Ly.cols, r = Math.floor(i / Ly.cols);
      const x = -Ly.gw / 2 + Ly.cell * (c + .5), y = top - .09 - Ly.cell * (r + 1) + .06; // низ плитки
      if (y + 1.6 < camY - hh || y > camY + hh) continue; // не видно -> не рисуем
      if (T.scene) { const px = tilePx(x, y, VP); drawScene(px, T.fam, S.base + T.i * 97 + (S.zoom >= 0 ? i * 1009 : 0), S.zoom >= 0 ? i : -1, t); gl.useProgram(PR()); continue; }
      const wantB = T.beast ? 1 : T.breach ? 2 : 0; if (wantB !== curB) { if (![P, PB, PH][wantB]) continue; curB = wantB; gl.useProgram(PR()); U = UM[curB]; frameU(); }
      let TR = T.r, acc = null; if (T.fam === 'acc') { const v = ACCV[S.zoom >= 0 ? i % 6 : 0]; TR = v[0]; acc = [.85, v[1], v[2] < 0 ? .5 + .5 * Math.sin(t * .45) : v[2], .6]; }
      const fx = {}; if (T.fam && !T.scene && T.fam !== 'acc') TR = famMat(T, S.zoom >= 0 ? i % 6 : -1, t, fx);
      const seed = S.base + T.i * 97 + (S.zoom >= 0 ? i * 1009 : 0);
      const o = T.o && T.o.seed === seed && T.o.wl === S.wear && T.o.zi === i && T.o.r === TR ? T.o : (T.o = Object.assign({}, { r: TR, seed, wl: S.wear, zi: i, live: T.live, row: T.row || 0, touch: [0, .8, 0, -1] }));
      o.acc = acc; Object.assign(o, { wx: null, ice: null, heat: null, sh: null, shp: null, web: null, dust: null, gl: 0, box: null, view: 1, cy0: null, cy1: null, cy2: null, mark: null, pmod: null, bs0: null, bs1: null, gun: null, borg: null, kind: null, ho0: null, ho1: null, ho2: null }, fx); if (!o.P) { o.P = TF.params(TR, seed, o.kind); if (o.pmod) o.pmod(o.P); o.Wr = TF.wear(T.lab ? 1 : (T.live || T.fam) ? (T.wear || 0) : S.wear, seed, T.only || (TR === 9 ? [] : null)); }
      // живая плитка: прогресс «не смотрят» ходит волной, фонарь гуляет по плитке
      const ph = .5 - .5 * Math.cos(t * .33 + i), lv = [ph, T.live & L.eyes ? (Math.sin(t * .2) > .6 ? 3 : 0) : 0, ph, T.row || (T.live & L.fogText ? 2 : 0)];
      if (T.live & L.rustGrow) o.touch = [Math.sin(i) * .3, .8, 0, Math.max(0, (t * .35 + i) % 4.5 - .5)];
      let st = null; if (T.live & L.stepCrack) { st = new Float32Array(32); const k = (t * 1.2) % 10;
        for (let j = 0; j < 8; j++) { const age = k - (7 - j) * .55; st.set(age < 0 ? [0, 0, 0, -1] : [-.65 + j * .18, .2 + j * .17 + .06 * Math.sin(j * 2.3), 0, age], j * 4); } }
      gl.uniform1f(U.uEcc, T.live & L.faces ? .5 + .5 * Math.sin(t * .6) : 1);
      // фонарь гуляет по плитке (координаты плитки: x -0.8..0.8, y 0..1.6)
      const mx = .45 * Math.sin(t * .37 + i * 1.7), my = .8 + .45 * Math.sin(t * .29 + i * 2.3), lp = [mx * .5, .8 + (my - .8) * .5, 1.5];
      gl.uniform3fv(U.uLight, lp); gl.uniform3fv(U.uLightDir, norm([mx - lp[0], my - lp[1], -lp[2]])); gl.uniform3fv(U.uCam, [0, .8, 12]);
      gl.uniformMatrix4fv(U.uVP, false, mul(VP, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]));
      o.txt = [0, 0];
      if (TR === 9 || TR === 23) { draw({ voidQ: 1, m: tileMesh }, t, lv); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      o.org = o.borg || [0, 0, 0]; o.m = tileMesh; draw(o, t, lv, st); gl.disable(gl.BLEND);
    }
    if (curB) { gl.useProgram(P); U = UA; }
  }
  // ---------- улица и плитки погоды ----------
  const LP = new Float32Array(32), LC = new Float32Array(32);
  function lights(z0, t) { LP.fill(0); LC.fill(0); let n = 0; const k0 = Math.floor(-z0 / 16) - 1;
    for (let k = k0; k < k0 + 6 && n < 5; k++) { const side = k % 2 ? 1 : -1, fl = 1 - .25 * Math.max(0, Math.sin(t * 7 + k * 3) * Math.sin(t * 2.3 + k)) * (k % 5 === 2 ? 1 : 0);
      LP.set([side * 5.2, 5.6, -k * 16 - 8, 1.1 * fl], n * 4); LC.set([1, .78, .48, 0], n * 4); n++; }
    const cz = z0 - 120 + ((t * 13) % 160); // встречная машина
    if (cz < z0 + 2) { LP.set([-2.8, .75, cz, 1.4], n * 4); LC.set([.95, .95, 1, 1], n++ * 4); LP.set([-1.4, .75, cz, 1.4], n * 4); LC.set([.95, .95, 1, 1], n++ * 4); }
    LP.set([2.1 + .2 * Math.sin(t * .3), .9, z0 - 26 + 4 * Math.sin(t * .17), .9], n * 4); LC.set([1, .08, .04, 2], n * 4); }
  function setAtmos(Uu, A) { gl.uniform4fv(Uu.uTfA0, A.A0); gl.uniform4fv(Uu.uTfA1, A.A1); gl.uniform4fv(Uu.uTfA2, A.A2); gl.uniform4fv(Uu.uTfA3, A.A3); gl.uniform3fv(Uu.uTfSkyC, A.sky); gl.uniform3fv(Uu.uTfFogC, A.fog); gl.uniform3fv(Uu.uTfMoonC, A.moon);
    if (Uu.uTfB0) { gl.uniform4fv(Uu.uTfWx, A.Wx); gl.uniform4fv(Uu.uTfB0, A.B0); gl.uniform4fv(Uu.uTfB1, A.B1); gl.uniform4fv(Uu.uTfB2, A.B2); } }
  function tilePx(x, y, VP) { const L = S.layout; const px = v => (v + L.hw) / (2 * L.hw) * Wpx, py = v => (v - (L.camY - L.hh)) / (2 * L.hh) * Hpx; return [px(x - .8), py(y), px(x + .8) - px(x - .8), py(y + 1.6) - py(y)]; }
  const PRE = { wet: [[.6, 1.5, 0], [0, -.2, -1]], fog: [[0, 1.7, 0], [.15, .03, -1]], halo: [[0, 1.6, 0], [5.2, 4, -16]], sky: [[0, 1.6, 0], [.2, .6, -1]],
    drift: [[0, 1.1, 0], [0, -.3, -1]], steam: [[0, 1.7, 2], [.05, .12, -1]], aurora: [[0, 1.6, 0], [.1, .5, -1]], ice: [[0, 1.5, 0], [0, -.6, -1]], blizzard: [[0, 1.6, 0], [.05, .02, -1]],
    windows: [[0, 1.6, 0], [.55, .06, -1]], eyesfog: [[0, 1.6, 0], [.05, -.02, -1]], gust: [[0, 1.5, 0], [.1, -.18, -1]], rays: [[0, 1.6, 0], [.3, .3, -1]] };
  const HIT = new Float32Array(16), STM = new Float32Array(16), wheel = { z: 1e9, n: 0, k: [] };
  function fam2(fam, v, ov) { const g = { gust: 0 };
    if (fam === 'drift') Object.assign(ov, { drift: 1 + v % 3, wet: 2, fog: .012 }), g.gust = 1;
    else if (fam === 'steam') Object.assign(ov, { steam: 1 + v % 3, wet: 1 }), g.gust = v % 4;
    else if (fam === 'aurora') Object.assign(ov, { aurora: [1, 2, 3, 0, 0, 1][v], moonK: [0, 0, 0, 1, 2, 1][v], cloud: .22 + .05 * v });
    else if (fam === 'ice') Object.assign(ov, { wet: 5, crack: v % 3 });
    else if (fam === 'blizzard') Object.assign(ov, { bliz: 1 + v % 3, drift: 1, wet: 2 }), g.gust = 2;
    else if (fam === 'windows') Object.assign(ov, { win: .25 + .1 * v, wet: v % 2 ? 0 : 1 });
    else if (fam === 'gust') Object.assign(ov, { wet: 1, drift: 2, steam: 1 }), g.gust = [1, 0, 2, 3, 1, 2][v];
    else if (fam === 'eyesfog') Object.assign(ov, { fog: [.02, .03, .045, .025, .035, .05][v], cloud: .8, wet: 1, halo: 1 }), g.gust = 1;
    else if (fam === 'rays') { const r = [1, 2, 3, 4, 1, 3][v]; Object.assign(ov, { rays: r, motes: .6, dawn: r === 4, fog: .02, cloud: .6 }); }
    return g; }
  function hitsSteam(fam, t, ro) { HIT.fill(0); for (let j = 0; j < 4; j++) HIT[j * 4 + 3] = -1; STM.fill(0);
    if (fam === 'ice') for (let j = 0; j < 4; j++) { const c = Math.floor((t * .5 + j * .25) / 1.5), age = ((t * .5 + j * .25) % 1.5) * 4; HIT.set([-.9 + 1.8 * ((c * 37 + j * 11) % 7) / 6, -2.6 - 1.4 * ((c * 13 + j * 5) % 5) / 4, .9, age], j * 4); }
    if (fam === 'street') { // колёса своей машины давят лёд впереди
      if (wheel.z - ro[2] > 2.2) { wheel.z = ro[2]; wheel.k.unshift([ro[0] - .75, ro[2] - 3.4, 0], [ro[0] + .75, ro[2] - 3.5, 0]); wheel.k.length = Math.min(wheel.k.length, 4); }
      wheel.k.forEach((h, j) => { h[2] += 1 / 60; HIT.set([h[0], h[1], .8, h[2]], j * 4); }); }
    const pos = fam === 'steam' ? [[-1.2, -7], [1.8, -12], [-2.5, -18], [.5, -25]] : fam === 'gust' ? [[1, -8], [-2, -14]] : [];
    if (fam === 'street') { const k0 = Math.floor(-ro[2] / 24); for (let k = k0; k < k0 + 4; k++) pos.push([k % 2 ? 1.3 : -1.6, -k * 24 - 10]); }
    pos.slice(0, 4).forEach((p, j) => STM.set([p[0], 0, p[1], 1], j * 4)); }
  // глаза тварей в тумане: пары огней стоят между домами, качаются, моргают, иногда исчезают
  const EYE = new Float32Array(16);
  function eyesFog(fam, t, ro, seed, vi) { EYE.fill(0); for (let j = 0; j < 4; j++) EYE[j * 4 + 3] = -1; if (fam !== 'street' && fam !== 'eyesfog') return;
    const h = k => { const x = Math.sin(k * 127.1 + seed * .013) * 43758.5453; return x - Math.floor(x); };
    if (fam === 'eyesfog') { const v = vi >= 0 ? vi : 0; for (let j = 0; j < 4; j++) { const on = Math.sin(t * .21 + j * 1.9 + v) > -.6; if (!on) continue;
        EYE.set([(-3 + 2 * j) * (1 + .3 * h(j + v)) + .3 * Math.sin(t * .3 + j), 1.2 + 1.1 * h(j * 3 + v) + .06 * Math.sin(t * .7 + j), -8 - 7 * j - 4 * h(j + 9), [0, 1, 2, 0, 3, 1][(v + j) % 6] + h(j * 7 + v) * .9], j * 4); } return; }
    const k0 = Math.floor(-ro[2] / 30) + 1; let n = 0;
    for (let k = k0; k < k0 + 6 && n < 4; k++) { if (h(k) > .55 || Math.sin(t * .13 + k) < -.3) continue;
      EYE.set([(h(k + .5) > .5 ? 1 : -1) * (5.6 + 2.5 * h(k + .7)) + .25 * Math.sin(t * .4 + k), .9 + 1.4 * h(k + .3) + .05 * Math.sin(t * .8 + k), -k * 30 - 12, Math.floor(h(k + .9) * 3) + h(k + .2) * .9], n++ * 4); } }
  function drawScene(rect, fam, seed, vi, t, camO) {
    if (!SP) return; gl.useProgram(SP); const ov = {};
    let gk = { gust: 0 }; if (fam === 'street') { Object.assign(ov, TF.weather(seed)); gk.gust = ov.gust; } else gk = fam2(fam, vi >= 0 ? vi % 6 : 0, ov);
    if (fam === 'wet') ov.wet = vi >= 0 ? vi % 5 : 1; if (fam === 'halo') ov.halo = vi >= 0 ? vi % 4 : 1; if (fam === 'fog') ov.fog = vi >= 0 ? FOGS[vi % 6] : .02; if (fam === 'sky') ov.cloud = vi >= 0 ? CLOUDS[vi % 6] : .6; if (fam === 'street') { ov.wet = [1, 0, 2][S.base % 3]; ov.halo = [0, 1, 2][S.base % 3]; }
    const A = TF.atmos(seed, ov); const g = TF.gust(t, seed, gk.gust, A.Wx[2]); A.Wx[2] = g.ang; A.Wx[3] = g.k; setAtmos(SU, A);
    const c = camO || PRE[fam]; const ro = c[0], f = norm(c[1]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    lights(camO ? ro[2] : 0, t); gl.uniform4fv(SU.uTfL, LP); gl.uniform4fv(SU.uTfLc, LC);
    hitsSteam(fam, t, ro); gl.uniform4fv(SU.uTfHit, HIT); gl.uniform4fv(SU.uTfSteam, STM); eyesFog(fam, t, ro, seed, vi); gl.uniform4fv(SU.uTfEyes, EYE); gl.uniform4fv(SU.uTfBs1, [0, 0, 0, 1]);
    gl.uniform1f(SU.uGl, A.A2[3] === 2 || A.A2[3] === 5 || A.B0[2] || A.B0[3] === 1 ? .6 : .15);
    gl.uniform3fv(SU.uRo, ro); gl.uniform3fv(SU.uF, f); gl.uniform3fv(SU.uR, r); gl.uniform3fv(SU.uU, u); gl.uniform1f(SU.uFovT, Math.tan(.6)); gl.uniform1f(SU.uExpo, S.expo * 1.05);
    gl.uniform1f(SU.uWet, fam === 'wet' || fam === 'ice' || fam === 'windows' || fam === 'gust' || camO ? .9 : .55); gl.uniform1f(SU.uTfTime, t); gl.uniform1f(SU.uTfSeed, seed % 100000);
    gl.uniform4fv(SU.uRect, rect); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(rect[0]), Math.floor(rect[1]), Math.ceil(rect[2]), Math.ceil(rect[3]));
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); }
  const st = { z: 0, yaw: 0, pitch: -.02, ty: 0, tp: -.02 };
  function street(t, dt, w, h) { cam.idle += dt; const auto = cam.idle > 5; st.z -= 2.4 * dt;
    if (auto) { st.ty = .28 * Math.sin(t * .09) + .12 * Math.sin(t * .23); st.tp = -.02 + .06 * Math.sin(t * .07); }
    st.yaw = damp(st.yaw, st.ty, 1.4, dt); st.pitch = damp(st.pitch, st.tp, 1.6, dt);
    const f = [-Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch)];
    drawScene([0, 0, w, h], 'street', S.base * 7 + 3, -1, t, [[.9 * Math.sin(t * .05), 1.6 + .03 * Math.sin(t * 1.9), st.z], f]); }
  // ---------- комната ----------
  function room(t, dt) {
    const asp = Wpx / Hpx, fy = 1.2, hv = fy / 2, hh = Math.atan(Math.tan(hv) * asp), half = Math.max(hv, hh);
    // авто-прогулка: идти по коридору, оглядываться, иногда обернуться назад
    cam.idle += dt; const auto = cam.idle > 5;
    if (auto) { cam.walk += cam.dir * .42 * dt; if (cam.walk < -7.6) cam.dir = 1; if (cam.walk > -.9) cam.dir = -1;
      const base = cam.dir < 0 ? 0 : Math.PI, back = Math.sin(t * .07) > .82 ? Math.PI : 0, glance = .95 * Math.sin(t * .23) * (.6 + .4 * Math.sin(t * .11));
      cam.ty = base + back + glance; cam.tp = -.05 + .12 * Math.sin(t * .17); }
    cam.yaw = damp(cam.yaw, cam.ty, 1.6, dt); cam.pitch = damp(cam.pitch, cam.tp, 2, dt);
    const bob = Math.sin(cam.walk * 7.5) * .02 * (auto ? 1 : 0);
    cam.p[2] = damp(cam.p[2], cam.walk, 3, dt); cam.p[0] = damp(cam.p[0], .25 * Math.sin(t * .13), 1, dt); cam.p[1] = 1.62 + bob;
    const dir = norm([-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch)]);
    for (let i = 0; i < 3; i++) cam.ld[i] = damp(cam.ld[i], dir[i], 5, dt); const ldn = norm(cam.ld);
    // шаги
    if (Math.hypot(cam.p[0] - cam.lastStep[0], cam.p[2] - cam.lastStep[1]) > .68) { const s = (watcher.steps[0][0] > cam.p[0]) ? -1 : 1; cam.lastStep = [cam.p[0], cam.p[2]]; watcher.step(cam.p[0] + s * .13, cam.p[2]); }
    watcher.update(dt, cam.p, dir, half);
    const VP = mul(persp(fy, asp, .05, 30), look(cam.p, dir)); gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniform3fv(U.uCam, cam.p); gl.uniform3fv(U.uCamDir, dir); gl.uniform1f(U.uFov, Math.cos(half));
    const lp = [cam.p[0] + .18 * Math.cos(cam.yaw), cam.p[1] - .22, cam.p[2] - .18 * Math.sin(cam.yaw)];
    gl.uniform3fv(U.uLight, lp); gl.uniform3fv(U.uLightDir, ldn); gl.uniform2f(U.uCone, .8, .955); gl.uniform1f(U.uLightK, 6.5 * (1 - .04 * Math.max(0, Math.sin(t * 3.1) * Math.sin(t * 1.7))));
    gl.uniform3fv(U.uAmb, [.075, .078, .09]); gl.uniform1f(U.uFogK, .09); gl.uniform1f(U.uEcc, -1);
    // касание трубы: само через 4 с, или тапом
    if (!S.touched && t > 4) { touchPipe(R.find(o => o.k === 'pipe1'), [1.38, 2.65, -3.2]); }
    for (const o of R) if (o.touch[3] >= 0) o.touch[3] += dt * (o.w && o.w.seen ? 1 : 2.5) * .35;
    { const e = R.find(o => o.k === 'end'); if (e) { e.shp[3] = (t * .06) % 1.8 - .4; e.wx = [0, 0, 0, .25 + .2 * Math.sin(t * .4)]; } }
        gl.enable(gl.DEPTH_TEST);
    for (const o of R) { if (o.glass || o.voidQ) continue; draw(o, t, o.w ? watcher.uTfLv(o.w, o.row) : [0, 0, 0, o.row], o.k === 'floor' ? watcher.stepArr : null); }
    const vq = R.find(o => o.voidQ); draw(vq, t, [0, 0, 0, 0]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const gq = R.find(o => o.glass); draw(gq, t, watcher.uTfLv(gq.w, gq.row)); gl.depthMask(true); gl.disable(gl.BLEND);
    S.roomVP = VP;
  }
  function touchPipe(o, p) { if (!o) return; o.touch = [p[0], p[1], p[2], 0]; S.touched = true; }
  // ---------- кадр ----------
  let last = performance.now(), fpsAcc = 0, fpsN = 0, qT = 0;
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); FR++; if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (now - S.t0) / 1000;
    fpsAcc += dt; fpsN++; if (fpsAcc > 1) { S.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; qT++;
      if (qT > 2) { if (S.fps < 42 && S.q > .5) { S.q = Math.max(.5, S.q - .1); qT = 0; } else if (S.fps > 58 && S.q < .9) { S.q = Math.min(.9, S.q + .05); qT = 0; } } }
    resize(); if (!P) return;
    // плавная смена: экран гаснет, числа меняются, свет возвращается
    S.expo = damp(S.expo, S.expoT, 7, dt); if (S.pending && S.expo < .06) { S.pending(); S.pending = null; S.expoT = 1; }
    const target = S.ascii && A ? (ensureFbo(), fbo) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : Wpx, target ? target.h : Hpx);
    gl.clearColor(.004, .004, .005, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P); gl.uniform1f(U.uTfTime, t); gl.uniform1f(U.uExpo, S.expo * (S.mode === 'room' ? 1.25 : 1)); gl.uniform1i(U.uTfText, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
    if (S.mode === 'gallery') { gl.disable(gl.DEPTH_TEST); gallery(t, dt); } else if (S.mode === 'room') room(t, dt); else { gl.disable(gl.DEPTH_TEST); street(t, dt, target ? target.w : Wpx, target ? target.h : Hpx); }
    if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, Wpx, Hpx); gl.disable(gl.DEPTH_TEST); gl.useProgram(A);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, target.t); gl.uniform1i(AU.uScene, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyph); gl.uniform1i(AU.uGlyph, 1);
      gl.uniform2f(AU.uRes, Wpx, Hpx); gl.uniform1f(AU.uCell, Math.max(5, Math.round(7 * Math.min(devicePixelRatio || 1, 2) * S.q))); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); }
    window.__TF_STATE = { fps: S.fps, q: S.q, mode: S.mode, ascii: S.ascii, zoom: S.zoom, ready: true, t, layers: LV.slice(), beast: !!PB, boots: BOOTS, bad: TF.safe.bad() };
  }
  // ---------- управление ----------
  const drag = { on: false, x: 0, y: 0, sx: 0, sy: 0, t: 0, moved: 0 };
  cv.addEventListener('pointerdown', e => { drag.on = true; drag.x = drag.sx = e.clientX; drag.y = drag.sy = e.clientY; drag.t = performance.now(); drag.moved = 0; S.vScroll = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag.on) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (S.mode === 'gallery' && S.layout) { const k = 2 * S.layout.hh / innerHeight; S.scroll -= dy * k; S.vScroll = -dy * k / .016 * .6; }
    else if (S.mode === 'room') { cam.idle = 0; cam.ty += dx * .006; cam.tp = Math.max(-1.1, Math.min(1.1, cam.tp - dy * .005)); } else { cam.idle = 0; st.ty += dx * .006; st.tp = Math.max(-.6, Math.min(.9, st.tp - dy * .005)); } });
  cv.addEventListener('pointerup', e => { drag.on = false; if (drag.moved < 10 && performance.now() - drag.t < 450) tap(e.clientX, e.clientY); });
  cv.addEventListener('pointercancel', () => { drag.on = false; });
  function tap(x, y) {
    if (S.mode === 'gallery' && S.layout) { const { Ly, hw, hh, camY, top } = S.layout; const wx = (x / innerWidth * 2 - 1) * hw, wy = camY + (1 - y / innerHeight * 2) * hh;
      const c = Math.floor((wx + Ly.gw / 2) / Ly.cell), r = Math.floor((top - .03 - wy) / Ly.cell), i = r * Ly.cols + c;
      if (c >= 0 && c < Ly.cols && r >= 0 && i < Ly.n) fade(() => { S.zoom = S.zoom >= 0 ? -1 : i; S.scroll = 0; setBack(); }); }
    else if (S.mode === 'room' && S.roomVP) { // луч из камеры -> ближайшая труба
      const ndx = x / innerWidth * 2 - 1, ndy = 1 - y / innerHeight * 2, asp = Wpx / Hpx, tf = Math.tan(.6);
      const f = norm([-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch)]), rgt = norm(cross(f, [0, 1, 0])), up = cross(rgt, f);
      const rd = norm([f[0] + rgt[0] * ndx * tf * asp + up[0] * ndy * tf, f[1] + rgt[1] * ndx * tf * asp + up[1] * ndy * tf, f[2] + rgt[2] * ndx * tf * asp + up[2] * ndy * tf]);
      let best = null, bt = 99; for (const o of R) { if (!o.pipe) continue; const [cx, cy, r] = o.pipe; const ox = cam.p[0] - cx, oy = cam.p[1] - cy; const a = rd[0] * rd[0] + rd[1] * rd[1], b = 2 * (ox * rd[0] + oy * rd[1]), c = ox * ox + oy * oy - (r + .06) ** 2, d = b * b - 4 * a * c;
        if (d > 0) { const tt = (-b - Math.sqrt(d)) / (2 * a); if (tt > 0 && tt < bt) { bt = tt; best = o; } } }
      if (best) { const hp = [cam.p[0] + rd[0] * bt, cam.p[1] + rd[1] * bt, cam.p[2] + rd[2] * bt]; touchPipe(best, hp); pulse(); } }
  }
  function fade(fn) { S.expoT = 0; S.pending = fn; }
  function pulse() { const b = $('bt-room'); b.classList.add('ping'); setTimeout(() => b.classList.remove('ping'), 500); }
  function setBack() { $('bt-back').hidden = !(S.mode === 'gallery' && S.zoom >= 0); }
  $('bt-room').onclick = () => fade(() => { S.mode = S.mode === 'gallery' ? 'room' : S.mode === 'room' ? 'street' : 'gallery'; S.zoom = -1; setBack(); $('bt-room').classList.toggle('on', S.mode !== 'gallery'); $('bt-room').dataset.m = S.mode; });
  $('bt-seed').onclick = () => fade(() => { S.base = 1 + Math.floor(Math.random() * 90000); TILES.forEach(t => t.o = null); roomSeed.v = S.base * 3 + 7; watcher.items.length = 0; buildRoom(); });
  $('bt-wear').onclick = () => fade(() => { S.wear = S.wear < .2 ? .45 : S.wear < .7 ? 1 : 0; $('bt-wear').dataset.l = S.wear; TILES.forEach(t => t.o = null); });
  $('bt-ascii').onclick = () => { S.ascii = !S.ascii; $('bt-ascii').classList.toggle('on', S.ascii); };
  $('bt-back').onclick = () => fade(() => { S.zoom = -1; S.scroll = 0; setBack(); });
  $('bt-menu').onclick = () => { $('menu').hidden = !$('menu').hidden; };
  $('menu').onclick = e => { const li = e.target.closest('[data-i]'); if (li) { $('menu').hidden = true; fade(() => { S.mode = 'gallery'; S.zoom = +li.dataset.i; S.scroll = 0; setBack(); $('bt-room').classList.remove('on'); }); } else if (e.target.id === 'menu' || e.target.closest('.x')) $('menu').hidden = true; };
  // меню: названия, что делает, сколько КБ
  $('list').innerHTML = TILES.map((t, i) => `<li data-i="${i}"><b>${t.info.name || ''}</b><span>${t.info.kb || ''} КБ</span><i>${t.info.desc || ''}</i></li>`).join('');
  $('total').textContent = INFO.total || '';
  addEventListener('resize', () => { fbo = null; });
  // при новой версии страницы вернуть режим, зёрна и износ
  const hot = window.claude && window.claude.hot;
  if (hot) { hot.snapshot(() => ({ mode: S.mode, base: S.base, wear: S.wear, ascii: S.ascii }));
    hot.ready(d => { if (d && d.base) { S.base = d.base; S.wear = d.wear ?? S.wear; S.ascii = !!d.ascii; S.mode = ['room', 'street'].includes(d.mode) ? d.mode : 'gallery'; $('bt-room').classList.toggle('on', S.mode !== 'gallery'); $('bt-ascii').classList.toggle('on', S.ascii); $('bt-wear').dataset.l = S.wear; TILES.forEach(t => t.o = null); } }); }
  window.__TF_GO = (mode, zoom, seed) => { S.mode = mode; S.zoom = zoom; S.scroll = 0; if (seed) { S.base = seed; TILES.forEach(t => t.o = null); } setBack(); }; // для бота
})(null);
