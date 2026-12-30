// hero.js — «Герой из эскиза»: лист эскизов (спереди / сбоку / три четверти) → живой 3D-герой.
// Читает контуры прямо в браузере, собирает броню из пластин, шипы, когти и рваный плащ, ставит скелет
// и оживляет процедурной анимацией. Линии эскиза ложатся на модель как чернильный рисунок.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { readSheet, analyzeFigure, findEyes } from './sketch.js';
import { buildHero, makeBones, BONES, rng } from './herobuild.js';
import { Cloak } from './cloak.js';
import { Animator, STATES } from './anim.js';

const V3 = THREE.Vector3, $ = id => document.getElementById(id);
const PHONE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const MAXP = PHONE ? 1.6 : 2;
const clock = new THREE.Clock();
const U = { uTime: { value: 0 } };
const S = { sound: true, state: 'idle' };

// ═══════════ 1. Видеокарта: потеря → новый холст и рендерер (без чёрного экрана) ═══════════
const stage = $('stage');
let renderer, canvas, rt = null, lostTimer = 0, lostCount = 0;
const Q = { pr: Math.min(devicePixelRatio || 1, MAXP), post: false, slowT: 0, fastT: 0, cap: 9, lock: false };
function makeRenderer() {
  canvas = document.createElement('canvas'); stage.prepend(canvas);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !PHONE, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Q.pr); renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.addEventListener('webglcontextlost', onLost, false);
  rt?.dispose(); rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, samples: PHONE ? 0 : 4 });
  sizeTarget();
}
function onLost(e) {
  e.preventDefault();
  if (lostTimer) return;
  lostCount++;
  lostTimer = setTimeout(() => { lostTimer = 0; canvas.removeEventListener('webglcontextlost', onLost); try { renderer.dispose(); } catch (_) { /* контекст уже потерян */ } canvas.remove(); makeRenderer(); }, 300);
}
function sizeTarget() { const w = Math.max(4, Math.floor(innerWidth * Q.pr * .8)), h = Math.max(4, Math.floor(innerHeight * Q.pr * .8)); rt.setSize(w, h); post.material.uniforms.uRes.value.set(w, h); }

// пост-обработка одним проходом: хроматика к краям, сдвиг строк (глитч), мягкое свечение, виньетка, зерно
const post = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uRes: { value: new THREE.Vector2(4, 4) }, uTime: U.uTime, uGlitch: { value: 0 }, uAb: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform sampler2D tSrc; uniform vec2 uRes; uniform float uTime, uGlitch, uAb; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv = vUv; float row = floor(uv.y*uRes.y/6.0);
      float g = step(1.0-uGlitch*0.22, h(vec2(row, floor(uTime*18.0))));          // редкие сдвинутые строки
      uv.x += g*(h(vec2(row,uTime))-0.5)*0.05*uGlitch;
      vec2 c = uv-0.5; float r2 = dot(c,c); vec2 off = c*r2*(0.014+0.03*uAb+0.02*uGlitch);
      vec3 col = vec3(texture2D(tSrc,uv+off).r, texture2D(tSrc,uv).g, texture2D(tSrc,uv-off).b);
      vec3 gl = vec3(0.); vec2 px = 1.0/uRes;
      for(int i=0;i<4;i++){ float a=float(i)*1.5708+0.4+uTime*0.3; gl += max(texture2D(tSrc,uv+vec2(cos(a),sin(a))*px*7.0).rgb-0.72,0.); }   // 4 выборки вместо 6: свечение то же, кадр легче
      col += gl*0.33;
      col *= 1.0 - 0.6*smoothstep(0.1,0.65,r2*1.8);
      col += (h(vUv*uRes+fract(uTime*7.13)*93.1)-0.5)*0.05;
      gl_FragColor = vec4(col,1.);
    }`,
  depthTest: false, depthWrite: false
}));
post.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
post.frustumCulled = false;
const postScene = new THREE.Scene(); postScene.add(post);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ═══════════ 2. Сцена: туман, руины на горизонте, тушь на земле, пепел ═══════════
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a2228, .085);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .05, 120);
const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.uTime },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }',
  fragmentShader: `uniform float uTime; varying vec3 vD;
    float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
    float n1(float x){ float i=floor(x), f=fract(x); return mix(h1(i),h1(i+1.),f*f*(3.-2.*f)); }
    float ruins(float a, float k, float seed, float hm){
      float t=a*k, c=floor(t), fr=fract(t)-0.5, r=h1(c+seed);
      float hh = 0.02+0.025*n1(a*3.+seed)+0.012*n1(a*13.+seed);
      if(r>0.45){ float th=(0.04+0.1*h1(c+seed+7.))*hm, w=0.07+0.07*h1(c+seed+3.);
        float sp = th*(0.5+0.9*h1(c+seed+5.));
        float spire = (th + sp*clamp(1.0-abs(fr)/(w*0.85),0.,1.))*step(abs(fr),w*0.85);
        hh = max(hh, step(0.72,h1(c+seed+11.))>0.5 ? th*step(abs(fr),w) : max(spire,(th+sp+0.012*hm)*step(abs(fr),0.007))); }
      return hh; }
    void main(){
      vec3 d = normalize(vD); float e = d.y, a = atan(d.z,d.x);
      vec3 col = mix(vec3(0.1,0.12,0.13), vec3(0.025,0.03,0.036), smoothstep(0.02,0.6,e));
      col += vec3(0.32,0.2,0.12)*exp(-abs(e-0.015)*16.0)*0.55;
      float far = ruins(a,24.0,3.0,0.75), near = ruins(a+1.3,13.0,17.0,1.0);
      col = mix(col, vec3(0.07,0.085,0.095), smoothstep(far+0.003,far-0.003,e)*0.8);
      col = mix(col, vec3(0.035,0.04,0.046), smoothstep(near+0.003,near-0.003,e));
      float win = step(0.993, h1(floor(a*400.)+floor(e*500.)*13.))*step(e,near-0.006)*step(0.012,e);
      col += vec3(1.0,0.55,0.25)*win*(0.5+0.5*sin(uTime*(0.6+h1(floor(a*400.))*1.5)+a*30.));
      col = mix(col, vec3(0.08,0.095,0.1), smoothstep(0.0,-0.2,e));
      gl_FragColor = vec4(col,1.);
    }`
}));
sky.frustumCulled = false; sky.renderOrder = -10; sky.__tag = 'sky'; scene.add(sky);

// земля: размытая тушь, пятна и трещины; при ходьбе уезжает под героем
const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 80), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uOff: { value: 0 } },
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uTime, uOff; varying vec2 vP;
    float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){
      vec2 p = vP + vec2(0.0, -uOff); float r = length(vP);
      float st = n(p*2.2)*0.55 + n(p*7.0)*0.3 + n(p*19.0)*0.15;
      vec3 col = mix(vec3(0.07,0.075,0.075), vec3(0.17,0.16,0.145), st);
      float cr = smoothstep(0.035,0.0,abs(n(p*3.1)-0.5))*0.6;                          // трещины тушью
      col = mix(col, vec3(0.02,0.022,0.025), cr*(0.5+0.5*n(p*1.3)));
      col *= 0.45+0.55*smoothstep(0.15,1.3,length(vP*vec2(1.0,1.6)));                 // мягкая тень под героем
      gl_FragColor = vec4(col, (1.0-smoothstep(3.5,8.5,r))*0.95);
    }`
}));
ground.rotation.x = -Math.PI / 2; ground.renderOrder = -5; ground.__tag = 'ground'; scene.add(ground);

// туманные полосы между героем и руинами — шум в шейдере, медленно плывут
const fogMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, uniforms: { uTime: U.uTime, uSeed: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uTime, uSeed; varying vec2 vU;
    float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 p = vU*vec2(5.0,1.5)+vec2(uTime*0.02+uSeed,uSeed);
      float f = n(p)*0.6+n(p*2.3+vec2(uTime*0.035,0.))*0.4;
      float m = smoothstep(0.0,0.35,vU.y)*smoothstep(1.0,0.5,vU.y)*smoothstep(0.0,0.2,vU.x)*smoothstep(1.0,0.8,vU.x);
      gl_FragColor = vec4(vec3(0.42,0.47,0.5), f*m*0.32); }`
});
for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), fogMat.clone()); m.material.uniforms.uSeed.value = i * 7.3; m.material.uniforms.uTime = U.uTime; m.position.set(0, .6 + i * .5, -3.5 - i * 2.2); m.renderOrder = -4; m.__tag = 'fog'; scene.add(m); }

// пепел: движение целиком в шейдере
const NDUST = PHONE ? 320 : 600;
{ const r = rng(3), p = new Float32Array(NDUST * 3), s = new Float32Array(NDUST);
  for (let i = 0; i < NDUST; i++) { p[i * 3] = (r() - .5) * 14; p[i * 3 + 1] = r() * 6; p[i * 3 + 2] = (r() - .5) * 14; s[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPR: { value: Q.pr }, uOff: ground.material.uniforms.uOff },
    vertexShader: `attribute float aSeed; uniform float uTime, uPR, uOff; varying float vA;
      void main(){ vec3 p = position; float sp = 0.06+aSeed*0.14;
        p.y = mod(p.y - uTime*sp, 6.0) - 0.3; p.z = mod(p.z + uOff + 7.0, 14.0) - 7.0;
        p.x += sin(uTime*0.23+aSeed*40.)*0.5; p.z += cos(uTime*0.19+aSeed*23.)*0.5;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = (2.0+aSeed*3.0)*uPR*(5.0/-mv.z);
        vA = (0.3+0.7*(0.5+0.5*sin(uTime*(0.5+aSeed)+aSeed*9.)))*smoothstep(14.,3.,-mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(vec3(1.0,0.7,0.42)*0.45, vA*smoothstep(0.5,0.0,d)); }`
  }));
  dust.frustumCulled = false; dust.__tag = 'dust'; scene.add(dust); }

// ═══════════ 3. Чернильный материал героя: ступени света, штриховка в тени, линии эскиза на модели ═══════════
const KEY = new V3(-.55, .75, .45).normalize();
const HU = {
  uTime: U.uTime, tSheet: { value: null }, uFM: { value: new THREE.Vector4() }, uSM: { value: new THREE.Vector4() }, uHasSide: { value: 1 }, uPaper: { value: .9 },
  uL: { value: KEY }, uCam: { value: new V3() }, uInflate: { value: 1 }, uFlash: { value: 0 }, uRoar: { value: 0 },
  cArmor: { value: new THREE.Color(.83, .79, .71) }, cCloth: { value: new THREE.Color(.55, .5, .45) }, cClaw: { value: new THREE.Color(.93, .9, .83) },
  cShade: { value: new THREE.Color(.2, .25, .32) }, cInk: { value: new THREE.Color(.035, .03, .04) }, cRim: { value: new THREE.Color(.35, .75, .9) }
};
const INKFN = `uniform sampler2D tSheet; uniform vec4 uFM, uSM; uniform float uHasSide, uPaper;
  float inkAt(vec2 uv){ if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0) return 0.0;
    float l = dot(texture2D(tSheet,uv).rgb, vec3(0.299,0.587,0.114)); return smoothstep(uPaper*0.86, uPaper*0.42, l); }
  float sketchInk(vec3 rp, vec3 rn){
    vec2 uf = vec2(rp.x*uFM.x+uFM.y, 1.0-(rp.y*uFM.z+uFM.w));
    vec2 us = vec2(rp.z*uSM.x+uSM.y, 1.0-(rp.y*uSM.z+uSM.w));
    float wF = smoothstep(0.12,0.6,abs(rn.z))*(rn.z>0.0?1.0:0.5), wS = smoothstep(0.25,0.75,abs(rn.x))*uHasSide;
    return max(inkAt(uf)*wF, inkAt(us)*wS); }`;
const SHADE = `uniform vec3 uL, uCam, cArmor, cCloth, cClaw, cShade, cInk, cRim; uniform float uTime, uFlash, uRoar;
  vec3 inkShade(vec3 N, vec3 P, float kind, float ink, float edge){
    vec3 V = normalize(uCam-P); float l = dot(N, uL);
    float b1 = smoothstep(-0.08,0.04,l), b2 = smoothstep(0.42,0.52,l);
    vec3 base = kind<0.5 ? cArmor : kind<1.5 ? cCloth : cClaw;
    vec3 col = mix(base*cShade, base*0.62, b1); col = mix(col, base, b2);
    float hat = step(0.6, fract((gl_FragCoord.x-gl_FragCoord.y)*0.14))*(1.0-b1);            // штриховка тушью в тени
    col *= 1.0-0.3*hat;
    float rim = pow(1.0-clamp(dot(N,V),0.0,1.0), 3.0);
    col += cRim*rim*(0.45+0.35*sin(uTime*1.3+P.y*3.0)*0.5+uFlash*1.2) + vec3(0.9,0.25,0.1)*rim*uRoar*0.8;
    col = mix(col, cInk, clamp(ink*0.95+edge,0.0,1.0));
    return col; }`;
function heroMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), fog: true,
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      #include <fog_pars_vertex>
      attribute float aKind; uniform float uInflate; varying vec3 vRP, vRN, vWN, vWP; varying float vKind;
      void main(){
        vRP = position; vRN = normal; vKind = aKind;
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        transformed.z = mix(0.0, transformed.z, uInflate);
        #include <skinning_vertex>
        vec4 wp = modelMatrix*vec4(transformed,1.0); vWP = wp.xyz; vWN = normalize(mat3(modelMatrix)*objectNormal);
        vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      ${INKFN}
      ${SHADE}
      varying vec3 vRP, vRN, vWN, vWP; varying float vKind;
      void main(){ vec3 N = normalize(vWN); if(!gl_FrontFacing) N = -N;
        float ink = sketchInk(vRP, normalize(vRN));
        gl_FragColor = vec4(inkShade(N, vWP, vKind, ink, 0.0), 1.0);
        #include <fog_fragment>
      }`
  });
}
const heroMat = heroMaterial(); Object.assign(heroMat.uniforms, HU);
// контур: та же модель, чуть раздутая по нормали, рисуется изнанкой чёрным — линия силуэта как у туши
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x07060a, side: THREE.BackSide, fog: true });
outlineMat.onBeforeCompile = sh => {
  sh.uniforms.uInflate = HU.uInflate; sh.uniforms.uOW = { value: .0075 };
  sh.vertexShader = 'uniform float uInflate, uOW;\n' + sh.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z = mix(0.0, transformed.z, uInflate);')
    .replace('#include <project_vertex>', 'transformed += normalize(objectNormal)*uOW;\n#include <project_vertex>');
};
// плащ: без скелета, нормаль из производных, края полос — тушью
const cloakMat = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), fog: true, side: THREE.DoubleSide,
  vertexShader: `#include <common>
    #include <fog_pars_vertex>
    attribute vec3 aRest; varying vec3 vRP, vWP; varying vec2 vUv; uniform float uInflate;
    void main(){ vRP = aRest; vUv = uv; vec3 p = position; p.z = mix(0.0, p.z, uInflate);
      vec4 wp = modelMatrix*vec4(p,1.0); vWP = wp.xyz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `#include <common>
    #include <fog_pars_fragment>
    ${INKFN}
    ${SHADE}
    varying vec3 vRP, vWP; varying vec2 vUv;
    void main(){ vec3 N = normalize(cross(dFdx(vWP), dFdy(vWP))); if(dot(N, uCam-vWP) < 0.0) N = -N;
      float e = smoothstep(0.07,0.0,vUv.x)+smoothstep(0.93,1.0,vUv.x);
      float folds = smoothstep(0.03,0.0,abs(fract(vUv.x*2.0+vUv.y*0.4)-0.5)-0.46)*0.4;
      vec3 rn = normalize(vec3(vRP.x, 0.0, vRP.z+0.0001));
      float ink = sketchInk(vRP, rn);
      vec3 c = inkShade(N, vWP, 1.0, ink*0.8, e*0.85+folds) * mix(1.0, 0.5, vUv.y*vUv.y);   // к рваному низу ткань темнеет
      gl_FragColor = vec4(c, 1.0);
      #include <fog_fragment>
    }`
});
Object.assign(cloakMat.uniforms, HU);

// ═══════════ 4. Герой: чтение эскиза → сборка → скелет ═══════════
const heroRoot = new THREE.Group(); scene.add(heroRoot);
let H = null, mesh = null, outline = null, cloak = null, cloakMesh = null, anim = null, eyes = null, D = null, sheetInfo = null;
const eyeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uRoar: HU.uRoar, uPR: { value: Q.pr } },
  vertexShader: 'uniform float uPR; varying float vS; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = 26.0*uPR/-mv.z*3.0; }',
  fragmentShader: `uniform float uTime, uRoar; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); a = a*a;
    float fl = 0.75+0.25*sin(uTime*3.1)*sin(uTime*1.7+1.0)+uRoar*0.8; gl_FragColor = vec4(vec3(1.0,0.38,0.12)*fl*1.6, a); }` });

function sheetToGray(img, H0 = 440) {
  const sc = H0 / img.height, w = Math.max(8, Math.round(img.width * sc)), h = H0;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;      // один проход при загрузке листа
  return { g, w, h };
}
function sheetTexture(img) {
  const sc = Math.min(1, 2048 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));   // тяжёлую работу — по кадрам, без долгой остановки картинки
async function makeHero(img) {
  const { g, w, h } = sheetToGray(img); await nextFrame();
  const sheet = readSheet(g, w, h); await nextFrame();
  const d = analyzeFigure(sheet); d.sheetW = w; d.sheetH = h;
  if (!d.ok || !d.trunk || d.trunk.length < 20) return false;
  await nextFrame();
  const ey = findEyes(sheet, d); const built = buildHero(d, ey); await nextFrame();
  const tex = sheetTexture(img); renderer.initTexture?.(tex); await nextFrame();
  // убрать старого
  if (mesh) { heroRoot.remove(mesh, outline, cloakMesh, eyes); mesh.geometry.dispose(); cloakMesh.geometry.dispose(); eyes.geometry.dispose(); HU.tSheet.value?.dispose(); }
  D = d; H = built; sheetInfo = { views: sheet.views.length, warnings: d.warnings };
  const root = built.bones[0], skel = new THREE.Skeleton(built.bones);
  mesh = new THREE.SkinnedMesh(built.geo, heroMat); mesh.add(root); mesh.updateMatrixWorld(true); mesh.bind(skel);
  outline = new THREE.SkinnedMesh(built.geo, outlineMat); outline.bind(skel, mesh.bindMatrix);
  mesh.frustumCulled = outline.frustumCulled = false; mesh.__tag = 'hero'; outline.__tag = 'outline';
  // проекция эскиза: модель → доли листа (спереди и сбоку)
  const f = d.map.front; HU.uFM.value.set(1 / (f.s * w), (f.x0 + f.cx) / w, -1 / (f.s * h), (f.y0 + f.bot) / h);
  if (d.map.side) { const s = d.map.side; HU.uSM.value.set(s.dir / (s.s * w), (s.x0 + s.zc) / w, -1 / (s.s * h), (s.y0 + s.bot) / h); HU.uHasSide.value = 1; } else HU.uHasSide.value = 0;
  HU.uPaper.value = Math.min(1, (sheet.T / .62) / 255);
  HU.tSheet.value = tex;
  // плащ: длины полос по силуэту (спереди — до колен, по бокам и сзади — ниже)
  const knee = (built.legs.L.kneeY), top = built.skirtTop;
  cloak = new Cloak(built, { strips: PHONE ? 16 : 20, flare: .7, lenFront: (top - knee) * 1.05, lenSide: (top - knee) * 1.45, lenBack: (top - knee) * 1.75 }, rng(11));
  cloakMesh = new THREE.Mesh(cloak.geo, cloakMat); cloakMesh.frustumCulled = false; cloakMesh.__tag = 'cloak';
  // глаза — две светящиеся точки в прорези забрала, в системе кости головы
  const ep = new THREE.BufferGeometry().setFromPoints(built.eyePts.map(p => p.clone().sub(built.J.head)));
  eyes = new THREE.Points(ep, eyeMat); eyes.frustumCulled = false; built.bones[BONES.indexOf('head')].add(eyes);
  heroRoot.add(mesh, outline, cloakMesh);
  anim = new Animator(built.bones, built.J); anim.set(S.state);
  heroRoot.updateMatrixWorld(true); cloak.snap(hipsMatrix());
  intro.t = 0; intro.on = true;
  return true;
}
const _hm = new THREE.Matrix4(), _inv = new THREE.Matrix4();
function hipsMatrix() { const hb = H.bones[1]; hb.updateWorldMatrix(true, false); _inv.copy(heroRoot.matrixWorld).invert(); return _hm.multiplyMatrices(_inv, hb.matrixWorld); }
const _a = new V3(), _b = new V3(), _c = new V3();
const CAPS = [0, 1, 2, 3].map(() => [new V3(), new V3(), 0]), LEGB = [];          // капсулы ног: без новых объектов в кадре
function legCaps() {
  const r = D.leg.kneeHW * 1.55 + .03;
  if (LEGB.H !== H) { LEGB.length = 0; LEGB.H = H; for (const s of ['L', 'R']) LEGB.push(['thigh', 'shin', 'foot'].map(n => H.bones[BONES.indexOf(n + s)])); }
  for (let k = 0; k < 2; k++) { const [th, sh, ft] = LEGB[k], A = CAPS[k * 2], B = CAPS[k * 2 + 1];
    heroRoot.worldToLocal(th.getWorldPosition(A[0])); heroRoot.worldToLocal(sh.getWorldPosition(A[1])); B[0].copy(A[1]); heroRoot.worldToLocal(ft.getWorldPosition(B[1])); A[2] = r; B[2] = r * .85; }
  return CAPS;
}

// след когтей: лента из последних положений кончика когтя, светится и гаснет
const TR = 28, trailGeo = new THREE.BufferGeometry(), trailPos = new Float32Array(TR * 2 * 3), trailA = new Float32Array(TR * 2);
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3).setUsage(THREE.DynamicDrawUsage)); trailGeo.setAttribute('aA', new THREE.BufferAttribute(trailA, 1).setUsage(THREE.DynamicDrawUsage));
{ const I = []; for (let i = 0; i < TR - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(I); }
const trail = new THREE.Mesh(trailGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(1.0,0.45,0.15)*1.4+vec3(0.3,0.6,0.9)*vA*vA, vA*vA*0.85); }' }));
trail.frustumCulled = false; scene.add(trail);
const trailHist = Array.from({ length: TR }, () => [new V3(), new V3()]); let trailFade = 0, trailN = 0, trailHead = 0;
function updateTrail(out, dt) {
  trailFade = Math.max(0, trailFade - dt * 2.2); if (out.sw > .05) trailFade = Math.min(1, out.sw * 1.4);
  const S_ = out.strike || 'R', tip = H.handTips[S_]; if (!tip) return;
  const b = H.bones[BONES.indexOf(tip.bone)]; b.updateWorldMatrix(true, false);
  const bj = H.J[tip.bone]; _a.copy(tip.rest).sub(bj).applyMatrix4(b.matrixWorld);
  const hb = H.bones[BONES.indexOf('hand' + S_)]; _b.copy(H.J['hand' + S_]).sub(H.J['hand' + S_]).applyMatrix4(hb.matrixWorld);
  _c.copy(_a).lerp(_b, .35);
  trailHead = (trailHead + TR - 1) % TR; trailHist[trailHead][0].copy(_a); trailHist[trailHead][1].copy(_c); trailN = Math.min(TR, trailN + 1);   // кольцевой буфер
  for (let i = 0; i < TR; i++) { const h = trailHist[(trailHead + Math.min(i, trailN - 1)) % TR]; h[0].toArray(trailPos, i * 6); h[1].toArray(trailPos, i * 6 + 3); const a = (1 - i / TR) * trailFade; trailA[i * 2] = a; trailA[i * 2 + 1] = a * .2; }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.aA.needsUpdate = true;
}

// ═══════════ 5. Вступление: рисунок на листе → надувается в объём ═══════════
const intro = { t: 0, on: false };
const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
  uniforms: { tSheet: HU.tSheet, uA: { value: 0 }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uPaper: HU.uPaper },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tSheet; uniform float uA, uPaper; uniform vec4 uRect; varying vec2 vU;
    void main(){ vec2 uv = uRect.xy + vU*uRect.zw; float l = dot(texture2D(tSheet,uv).rgb, vec3(0.299,0.587,0.114));
      float ink = smoothstep(uPaper*0.86, uPaper*0.42, l); float edge = smoothstep(0.0,0.06,vU.x)*smoothstep(1.0,0.94,vU.x)*smoothstep(0.0,0.05,vU.y)*smoothstep(1.0,0.95,vU.y);
      vec3 col = mix(vec3(0.86,0.83,0.76), vec3(0.04,0.035,0.04), ink); gl_FragColor = vec4(col, uA*edge); }` }));
paper.renderOrder = -3; scene.add(paper);
function placePaper() {          // лист с видом спереди — ровно за фигурой, в том же масштабе
  const f = D.map.front, v = D.view, k = 1.1, W = D.sheetW, Hh = D.sheetH;
  paper.scale.set(v.w * f.s * k, v.h * f.s * k, 1);
  paper.position.set((v.w / 2 - f.cx) * f.s, (f.bot - v.h / 2) * f.s, -.03);
  const cu = (v.cx0 + v.w / 2) / W, cv = 1 - (v.cy0 + v.h / 2) / Hh, du = v.w * k / W, dv = v.h * k / Hh;
  paper.material.uniforms.uRect.value.set(cu - du / 2, cv - dv / 2, du, dv);
}

// ═══════════ 6. Камера: тяжёлая, с инерцией и запаздыванием ═══════════
const CAM = { yaw: .5, pitch: .08, dist: 4.4, y: 0, p: .08, d: 6.5, vy: 0, idle: 0, shake: 0, tgt: new V3(0, 1.1, 0), t: new V3(0, 1.1, 0) };
function updateCamera(dt, time) {
  const k = 1 - Math.exp(-dt * 4), kt = 1 - Math.exp(-dt * 2.5);
  if (!drag) { CAM.yaw += CAM.vy * dt; CAM.vy *= Math.exp(-dt * 2.2); }
  CAM.y += (CAM.yaw - CAM.y) * k; CAM.p += (CAM.pitch - CAM.p) * k; CAM.d += (CAM.dist - CAM.d) * kt;
  if (H) { const hb = H.bones[1]; hb.getWorldPosition(_a); CAM.tgt.set(0, D.HM * .52 + (_a.y - H.J.hips.y) * .6, 0); } CAM.t.lerp(CAM.tgt, kt);
  CAM.idle += dt; const drift = Math.min(1, Math.max(0, CAM.idle - 3) / 3);
  const yaw = CAM.y + Math.sin(time * .11) * .12 * drift, pitch = CAM.p + Math.sin(time * .17 + 1) * .025 * drift;
  CAM.shake *= Math.exp(-dt * 7);
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(CAM.d).add(CAM.t);
  camera.position.x += (Math.sin(time * 53) * .5 + Math.sin(time * 31)) * .012 * CAM.shake; camera.position.y += Math.sin(time * 47) * .012 * CAM.shake;
  camera.lookAt(CAM.t);
}
function fitCam() { const a = innerWidth / innerHeight, tv = Math.tan(19 * Math.PI / 180); CAM.dist = Math.max(1.45 / tv, .78 / (tv * a)); }   // герой во весь рост и в ширину плаща

// ═══════════ 7. Звук: низкие фоли-стуки, шорох, рык; без высоких звуков; включается касанием ═══════════
let AC = null, drone = null;
function audio() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) { AC = new C(); startDrone(); } } if (AC && AC.state !== 'running') AC.resume(); return AC; }
function noiseBuf(len) { const b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return b; }
function startDrone() {
  const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination);
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; f.connect(g);
  const o1 = AC.createOscillator(), o2 = AC.createOscillator(); o1.frequency.value = 55; o2.frequency.value = 82.4; o1.type = o2.type = 'triangle';
  const g2 = AC.createGain(); g2.gain.value = .5; o2.connect(g2).connect(f); o1.connect(f); o1.start(); o2.start();
  drone = { g, f }; g.gain.setTargetAtTime(S.sound ? .05 : 0, AC.currentTime, 2);
}
function sfx(kind, vol = 1) {
  if (!S.sound || !AC || AC.state !== 'running') return;
  const t = AC.currentTime, R = Math.random();
  const hit = (f0, f1, dur, g0, type = 'sine') => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(g0 * vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .05); };
  const rustle = (len, fc, g0, sweep = 0) => { const n = AC.createBufferSource(); n.buffer = noiseBuf(Math.round(AC.sampleRate * len)); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(fc, t); if (sweep) f.frequency.exponentialRampToValueAtTime(fc * sweep, t + len * .5); const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(g0 * vol, t + len * .25); g.gain.exponentialRampToValueAtTime(.0001, t + len); n.connect(f).connect(g).connect(AC.destination); n.start(t); };
  if (kind === 'step') { hit(70 + R * 18, 38, .22, .22); rustle(.12, 380 + R * 120, .05); }
  else if (kind === 'swipe') { rustle(.32, 220, .16, 2.6); hit(95 + R * 20, 45, .3, .12, 'triangle'); }
  else if (kind === 'clank') { hit(130 + R * 30, 60, .18, .1, 'triangle'); rustle(.08, 500, .05); }
  else if (kind === 'roar') { const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(41, t + 1.3); f.type = 'lowpass'; f.frequency.setValueAtTime(140, t); f.frequency.linearRampToValueAtTime(320, t + .4); f.frequency.linearRampToValueAtTime(120, t + 1.4); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * vol, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(f).connect(g).connect(AC.destination); o.start(t); o.stop(t + 1.6); rustle(1.3, 260, .08); }
}

// ═══════════ 8. Управление: палец вращает, взмах меняет движение; значки внизу ═══════════
let drag = null;
stage.addEventListener('pointerdown', e => { audio(); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, t0: e.timeStamp, id: e.pointerId, lx: e.clientX, lt: e.timeStamp }; stage.setPointerCapture(e.pointerId); CAM.idle = 0; hideHint(); });
stage.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  const now = e.timeStamp, dtm = Math.max(1, now - drag.lt); CAM.vy = -(e.clientX - drag.lx) / dtm * 4.5; drag.lx = e.clientX; drag.lt = now;
  CAM.yaw -= dx * .008; CAM.pitch = THREE.MathUtils.clamp(CAM.pitch + dy * .004, -.15, .6); });
const endDrag = e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x0, dtm = e.timeStamp - drag.t0;   // время касания — по меткам самих событий
  if (dtm < 320 && Math.abs(dx) > 70) { CAM.yaw += dx * .008; CAM.vy = 0; cycle(dx < 0 ? 1 : -1); }   // быстрый взмах — другое движение, камеру не крутим
  drag = null; };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('wheel', e => { CAM.dist = THREE.MathUtils.clamp(CAM.dist * (1 + e.deltaY * .001), 3, 10); e.preventDefault(); }, { passive: false });
function cycle(d) { const i = STATES.indexOf(S.state); setState(STATES[(i + d + STATES.length) % STATES.length]); }
function setState(s) { S.state = s; anim?.set(s); for (const b of document.querySelectorAll('#acts .btn')) b.classList.toggle('on', b.dataset.s === s); if (s === 'roar') sfx('roar'); }
for (const b of document.querySelectorAll('#acts .btn')) b.addEventListener('click', () => { audio(); setState(b.dataset.s); });
addEventListener('keydown', e => { const k = e.key; if ('1234'.includes(k) && k) setState(STATES[+k - 1]); else if (k === 'ArrowRight') cycle(1); else if (k === 'ArrowLeft') cycle(-1); });
// свой эскиз — одна кнопка
$('upBtn').addEventListener('click', () => { audio(); $('file').click(); });
$('file').addEventListener('change', e => { const f = e.target.files?.[0]; if (!f) return; const url = URL.createObjectURL(f); loadSheet(url, true).finally(() => URL.revokeObjectURL(url)); e.target.value = ''; });
function loadSheet(url, user) {
  return new Promise(res => { const img = new Image(); img.onload = async () => { const ok = await makeHero(img); if (ok) { placePaper(); uiInfo(); } flash(ok ? 'ok' : 'bad'); res(ok); }; img.onerror = () => { flash('bad'); res(false); }; img.src = url; });
}
function flash(kind) { const t = $('flash'); t.className = 'show ' + kind; clearTimeout(flash.t); flash.t = setTimeout(() => t.className = '', 1600); }
// меню ☰
$('menuBtn').addEventListener('click', () => $('menu').classList.add('open'));
$('menuX').addEventListener('click', () => $('menu').classList.remove('open'));
$('sndBtn').addEventListener('click', () => { S.sound = !S.sound; $('sndBtn').classList.toggle('off', !S.sound); if (drone) drone.g.gain.setTargetAtTime(S.sound ? .05 : 0, AC.currentTime, .3); });
$('glbBtn').addEventListener('click', exportGlb);
function uiInfo() { const w = sheetInfo.warnings; $('info').textContent = `Видов на листе: ${sheetInfo.views}. ` + (w.length ? 'По шаблону: ' + w.join(', ') + '.' : 'Всё прочитано с эскиза.'); }
const dlP = Promise.resolve(window.claude?.use?.('downloads')).catch(() => null);   // заранее: ответ может идти долго
async function exportGlb() {
  const m = new THREE.SkinnedMesh(H.geo, new THREE.MeshStandardMaterial({ color: 0xd4c9b5, roughness: .7, metalness: .2 }));
  const sk = new THREE.Skeleton(makeBones(H.J));
  m.add(sk.bones[0]); m.updateMatrixWorld(true); m.bind(sk); m.name = 'hero';
  const glb = await new GLTFExporter().parseAsync(m, { binary: true });
  const blob = new Blob([glb], { type: 'model/gltf-binary' }); window.__heroGlb = glb.byteLength;
  const dl = await Promise.race([dlP, new Promise(r => setTimeout(() => r(null), 1500))]);      // в артефакте Claude — через возможность downloads
  if (dl) { try { await dl.save({ filename: 'hero.glb', data: blob }); flash('ok'); } catch (_) { flash('bad'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'hero.glb'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// подсказка-палец: исчезает после первого касания или через 8 секунд
function hideHint() { $('hint').classList.remove('show'); }

// ═══════════ 9. Кадр ═══════════
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fitCam(); renderer.setPixelRatio(Q.pr); renderer.setSize(innerWidth, innerHeight, false); sizeTarget(); eyeMat.uniforms.uPR.value = Q.pr; }
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) AC?.suspend(); else { AC?.resume(); clock.getDelta(); } });
let frames = 0, lastStep = 0, lastHit = 0, glitch = 0;
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime; U.uTime.value = t;
  if (H) {
    // вступление: лист → объём
    if (intro.on) { intro.t += dt; const k = Math.min(1, Math.max(0, (intro.t - .55) / 1.3)); HU.uInflate.value = .02 + .98 * (k * k * (3 - 2 * k)); paper.material.uniforms.uA.value = Math.min(1, intro.t * 4) * (1 - Math.min(1, Math.max(0, (intro.t - 1.1) / 1.2))); if (intro.t > 2.6) { intro.on = false; paper.material.uniforms.uA.value = 0; HU.uInflate.value = 1; } }
    const out = anim.update(dt, t);
    ground.material.uniforms.uOff.value += dt * 1.15 * anim.w.walk;
    heroRoot.updateMatrixWorld(true);
    cloak.step(dt, t, hipsMatrix(), legCaps(), anim.w.walk * 1.5 + out.roar * 2.5 + out.sw * 3);
    updateTrail(out, dt);
    // звук и отклик: шаги, взмах, рык
    if (anim.w.walk > .5 && Math.sign(out.step) !== Math.sign(lastStep) && Math.abs(out.step) > .01) sfx('step', anim.w.walk);
    lastStep = out.step;
    if (out.hit > .3 && lastHit <= .3) { sfx('swipe'); CAM.shake = Math.max(CAM.shake, .9); glitch = Math.max(glitch, .55); HU.uFlash.value = .8; }
    lastHit = out.hit;
    HU.uRoar.value = out.roar; glitch = Math.max(glitch * Math.exp(-dt * 4), out.roar * .45); CAM.shake = Math.max(CAM.shake, out.roar * .5);
    HU.uFlash.value *= Math.exp(-dt * 5);
  }
  post.material.uniforms.uGlitch.value = glitch; post.material.uniforms.uAb.value = .3 + .2 * Math.sin(t * .4) + glitch;
  updateCamera(dt, t); HU.uCam.value.copy(camera.position);
  if (Q.post) { renderer.setRenderTarget(rt); renderer.render(scene, camera); post.material.uniforms.tSrc.value = rt.texture; renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  else renderer.render(scene, camera);
  if (!Q.lock) { if (dt > .026) { Q.slowT += dt; Q.fastT = 0; } else { Q.fastT += dt; Q.slowT = Math.max(0, Q.slowT - dt * .5); } }
  if (Q.slowT > 2 && Q.pr > .75) { Q.cap = Q.pr; Q.pr = Math.max(.75, Q.pr - .25); Q.slowT = 0; resize(); }
  else if (Q.fastT > 20 && Q.pr + .25 < Q.cap && Q.pr < Math.min(devicePixelRatio || 1, MAXP)) { Q.pr += .25; Q.fastT = 0; resize(); }
  frames++;
}

// ═══════════ 10. Старт: лёгкий первый кадр → герой → пост-обработка ═══════════
makeRenderer(); resize(); updateCamera(1, 0); requestAnimationFrame(frame);
setTimeout(() => {
  loadSheet(window.HERO_SHEET || './rycar-eskiz.webp').then(ok => {
    try { if (!localStorage.getItem('hero-hint')) { $('hint').classList.add('show'); localStorage.setItem('hero-hint', '1'); setTimeout(hideHint, 8000); } } catch (_) { $('hint').classList.add('show'); setTimeout(hideHint, 8000); }
    const go = () => { renderer.compile(postScene, postCam); Q.post = true; };
    (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(go, go);
  });
}, 30);

// служебный вход для ботов-проверщиков
window.__hero = { scene, bench: (n = 400) => { const t0 = performance.now(); for (let i = 0; i < n; i++) { const o = anim.update(1 / 60, i / 60); heroRoot.updateMatrixWorld(true); cloak.step(1 / 60, i / 60, hipsMatrix(), legCaps(), 1); updateTrail(o, 1 / 60); } return (performance.now() - t0) / n; }, lockQ: pr => { Q.lock = true; Q.pr = pr; resize(); }, S, Q, CAM, setState, get D() { return D; }, get H() { return H; }, get anim() { return anim; }, get renderer() { return renderer; }, frames: () => frames, lost: () => lostCount, loadSheet, exportGlb, intro,
  tris: () => renderer.info.render.triangles, calls: () => renderer.info.render.calls, info: () => sheetInfo };
