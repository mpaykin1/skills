// 3D-кисть · brush3d.js — рисование и лепка 3D-моделей кистями в браузере (WebGL2, three.js).
// Кисти-кривые (Curve to Mesh), китбэш вдоль мазка, лепка, штампы, симметрия, части модели,
// склейка manifold-3d, облегчение meshoptimizer, выгрузка .glb. Модуль — своя область видимости.
import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast, CONTAINED, INTERSECTED, NOT_INTERSECTED } from 'three-mesh-bvh';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, sweep, circle, ibeam, channel, geodesic, buildDetails, combine } from './geom.js';

THREE.Mesh.prototype.raycast = acceleratedRaycast;
const V3 = THREE.Vector3, $ = id => document.getElementById(id);
const PHONE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const GY = -1.25;                                   // высота пола
const MAXP = PHONE ? 1.6 : 2;                      // предел плотности пикселей
const clock = new THREE.Clock();
const U = { uTime: { value: 0 } };                 // общее время для всех шейдеров

// ═══════════ 1. Видеокарта: создание, потеря и пересоздание (без чёрного экрана) ═══════════
const stage = $('stage');
let renderer, canvas, rt = null, lostTimer = 0, lostCount = 0;
const Q = { pr: Math.min(devicePixelRatio || 1, MAXP), post: false, glow: 1, slowT: 0, fastT: 0, cap: 9 };
function makeRenderer() {
  canvas = document.createElement('canvas');
  stage.prepend(canvas);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Q.pr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.addEventListener('webglcontextlost', onLost, false);
  const ext = renderer.extensions;
  const half = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  rt?.dispose();
  rt = new THREE.WebGLRenderTarget(4, 4, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: PHONE ? 2 : 4 });
  sizeTarget();
}
function onLost(e) {
  e.preventDefault();                                // правило: не ждём restored, сами делаем новый холст
  if (lostTimer) return;
  lostCount++;
  lostTimer = setTimeout(() => {
    lostTimer = 0;
    canvas.removeEventListener('webglcontextlost', onLost);
    renderer.dispose();
    canvas.remove();
    makeRenderer();
    toast('i-frame', 'Картинка восстановлена');
  }, 300);
}
function sizeTarget() {
  const w = Math.max(4, Math.floor(innerWidth * Q.pr * .8)), h = Math.max(4, Math.floor(innerHeight * Q.pr * .8));   // цель пост-обработки — 80% экрана: глазу незаметно, видеокарте легче
  rt.setSize(w, h);
  post.material.uniforms.uRes.value.set(w, h);
}

// финальный проход: хроматика к краям, мягкое свечение, виньетка, зерно, ACES
const post = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uRes: { value: new THREE.Vector2(4, 4) }, uTime: U.uTime, uGlow: { value: 1 }, uPulse: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform sampler2D tSrc; uniform vec2 uRes; uniform float uTime, uGlow, uPulse; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv-0.5; float r2 = dot(c,c);
      vec2 off = c*r2*(0.012+0.01*uPulse);
      vec3 col = vec3(texture2D(tSrc,vUv+off).r, texture2D(tSrc,vUv).g, texture2D(tSrc,vUv-off).b);
      vec3 g = vec3(0.); vec2 px = 1.0/uRes;
      for(int i=0;i<6;i++){ float a=float(i)*1.0472+0.39+fract(uTime*0.37)*0.6; vec2 d=vec2(cos(a),sin(a))*px*9.0;
        g += max(texture2D(tSrc,vUv+d).rgb-0.9,0.); }
      col += g*(0.16*uGlow + 0.1*uPulse);
      col = aces(col*1.05);
      col *= 1.0 - 0.55*smoothstep(0.08,0.62,r2*1.9);
      col = pow(col, vec3(1.0/2.2));
      col += (h(vUv*uRes+fract(uTime*7.13)*93.1)-0.5)*0.035;
      gl_FragColor = vec4(col,1.);
    }`,
  depthTest: false, depthWrite: false
}));
post.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
post.frustumCulled = false;
const postScene = new THREE.Scene(); postScene.add(post);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ═══════════ 2. Сцена: туманный горизонт с руинами, пол, пыль, свет ═══════════
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 200);

const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }',
  fragmentShader: `uniform float uTime; varying vec3 vD;
    float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
    float n1(float x){ float i=floor(x), f=fract(x); return mix(h1(i),h1(i+1.),f*f*(3.-2.*f)); }
    float h3(vec3 p){ p=fract(p*0.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float ruins(float a, float k, float seed, float hm){
      float t=a*k, c=floor(t), fr=fract(t)-0.5, r=h1(c+seed);
      float hills = 0.018+0.024*n1(a*3.+seed)+0.012*n1(a*13.+seed), hh = 0.;
      if(r>0.42){
        float th=(0.035+0.09*h1(c+seed+7.))*hm, w=0.07+0.07*h1(c+seed+3.);
        float body = th*step(abs(fr), w);
        float sp = th*(0.5+0.9*h1(c+seed+5.));
        float spire = (th + sp*clamp(1.0-abs(fr)/(w*0.85),0.,1.)) * step(abs(fr), w*0.85);
        float pin = (th+sp+0.012*hm)*step(abs(fr),0.007);
        float broken = step(0.72,h1(c+seed+11.));                  // обломанные шпили
        hh = broken>0.5 ? body + 0.015*hm*step(fr,0.)*step(-w*0.4,fr) : max(spire,pin);
        hh = max(hh, th*0.42*step(abs(abs(fr)-w*1.55), w*0.32));    // контрфорсы
      }
      return max(hills, hh);
    }
    void main(){
      vec3 d = normalize(vD); float e = d.y, a = atan(d.z,d.x);
      vec3 top = vec3(0.008,0.014,0.02), mid = vec3(0.05,0.068,0.075), glow = vec3(0.3,0.17,0.09);
      vec3 col = mix(mid, top, smoothstep(0.03,0.55,e));
      col += glow*exp(-abs(e-0.012)*18.0)*0.8;
      float fog = vn(vec3(d.x*3.0+uTime*0.015, e*9.0, d.z*3.0)) * vn(vec3(d.x*7.0-uTime*0.01, e*17.0, d.z*7.0+uTime*0.008));
      col += vec3(0.12,0.15,0.16)*fog*smoothstep(0.18,0.0,abs(e-0.05));
      float far = ruins(a,26.0,3.0,0.7), near = ruins(a+1.3,14.0,17.0,1.0);
      col = mix(col, mix(col, vec3(0.045,0.058,0.066), 0.8), smoothstep(far+0.002,far-0.002,e));
      col = mix(col, vec3(0.014,0.017,0.02), smoothstep(near+0.002,near-0.002,e));
      float win = step(0.994, h1(floor(a*420.)+floor(e*520.)*13.)) * step(e, near-0.006) * step(0.012,e);
      col += vec3(1.0,0.55,0.22)*win*(0.5+0.5*sin(uTime*(0.7+h1(floor(a*420.)))*1.7+a*40.));   // редкие огни в руинах, каждый в своём темпе
      col = mix(col, vec3(0.035,0.045,0.05), smoothstep(0.0,-0.25,e));
      gl_FragColor = vec4(col,1.);
    }`
}));
sky.frustumCulled = false; sky.renderOrder = -10;
scene.add(sky);

const ground = new THREE.Mesh(new THREE.CircleGeometry(7, 72), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: U.uTime },
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uTime; varying vec2 vP;
    float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){
      float r = length(vP);
      float st = n(vP*3.0)*0.6+n(vP*11.0)*0.4;
      vec3 col = mix(vec3(0.05,0.055,0.055), vec3(0.11,0.1,0.09), st);
      vec2 g = abs(fract(vP*2.0)-0.5); float line = smoothstep(0.03,0.0,min(g.x,g.y));
      col += vec3(0.25,0.75,0.9)*line*0.06*(0.7+0.3*sin(uTime*0.8-r*2.0));
      col *= 0.55+0.45*smoothstep(0.2,1.6,r);                    // мягкая тень под моделью
      float a = 1.0-smoothstep(3.0,7.0,r);
      gl_FragColor = vec4(col, a*0.92);
    }`
}));
ground.rotation.x = -Math.PI / 2; ground.position.y = GY; ground.renderOrder = -5;
scene.add(ground);

// пыль и пепел — движение целиком в шейдере, процессор не трогает
const NDUST = PHONE ? 260 : 520;
{
  const r = rng(7), p = new Float32Array(NDUST * 3), s = new Float32Array(NDUST);
  for (let i = 0; i < NDUST; i++) { p[i * 3] = (r() - .5) * 12; p[i * 3 + 1] = r() * 6; p[i * 3 + 2] = (r() - .5) * 12; s[i] = r(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPR: { value: Q.pr } },
    vertexShader: `attribute float aSeed; uniform float uTime, uPR; varying float vA;
      void main(){ vec3 p = position; float sp = 0.05+aSeed*0.12;
        p.y = mod(p.y - uTime*sp*(aSeed>0.7?-1.:1.), 6.0) - 1.3;
        p.x += sin(uTime*0.21+aSeed*40.)*0.45; p.z += cos(uTime*0.17+aSeed*23.)*0.45;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = (2.0+aSeed*3.5)*uPR*(6.0/-mv.z);
        vA = (0.25+0.75*sin(uTime*(0.5+aSeed)+aSeed*9.)*0.5+0.5)*smoothstep(14.,4.,-mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(vec3(1.0,0.72,0.45)*0.5, vA*smoothstep(0.5,0.0,d)); }`
  }));
  dust.frustumCulled = false; scene.add(dust);
}

// свет: 3 лампы (лимит «Телефон без тормозов» — 4)
const hemi = new THREE.HemisphereLight(0x9ab8c8, 0x2a1b12, 1.15);
const key = new THREE.DirectionalLight(0xffd3a3, 2.6); key.position.set(-3, 5, 4);
const rim = new THREE.PointLight(0x5fe1ff, 9, 14, 1.6); rim.position.set(2.6, 1.8, -3.2);
scene.add(hemi, key, rim);

// курсор кисти (и его зеркало) — светящееся кольцо по нормали поверхности
const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fe1ff, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
const cursor = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), ringMat); m.visible = false; m.renderOrder = 10; scene.add(m); return m; });
const symPlane = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uOn: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uTime, uOn; varying vec2 vU; void main(){ vec2 c = vU-0.5; float r = length(c);
    float band = 0.5+0.5*sin(c.y*40.0-uTime*1.5); gl_FragColor = vec4(vec3(1.0,0.7,0.36), uOn*(0.05+0.04*band)*smoothstep(0.5,0.15,r)); }`
}));
symPlane.rotation.y = Math.PI / 2; symPlane.position.y = GY + 2.3; scene.add(symPlane);

// ═══════════ 3. Материалы: ветхий металл, кость/плоть, глина — износ считается в шейдере ═══════════
const NOISE = `float h3(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }`;
function wearMat(kind, opts) {
  const m = new THREE.MeshStandardMaterial(opts);
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aLife; attribute float aKind; uniform float uTime; varying vec3 vWP; varying vec3 vWN; varying float vKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * aLife.x * (0.5 + 0.5*sin(uTime*2.4 - aLife.y*7.0));')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed,1.0); vec3 wn = objectNormal;
        #ifdef USE_BATCHING
          w = batchingMatrix * w; wn = mat3(batchingMatrix) * wn;
        #endif
          w = modelMatrix * w; vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * wn); vKind = aKind; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; varying float vKind; uniform float uTime;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nA = fbm(vWP*3.1), nB = vn(vWP*19.0), wearR = 0.0; vec3 WN = normalize(vWN);
        ${kind === 0 ? `
        float rust = smoothstep(0.5, 0.74, nA + 0.18*nB + 0.12*(1.0-abs(WN.y)));
        float streak = smoothstep(0.62,1.0, vn(vec3(vWP.x*14.0, vWP.y*1.4, vWP.z*14.0))) * (1.0-abs(WN.y));
        vec3 rustC = mix(vec3(0.33,0.12,0.05), vec3(0.6,0.28,0.1), nB);
        diffuseColor.rgb = mix(diffuseColor.rgb, rustC, rust*0.85);
        diffuseColor.rgb *= (1.0 - streak*0.4) * (0.82 + 0.32*nB);
        wearR = rust;` : kind === 1 ? `
        float vein = smoothstep(0.035, 0.0, abs(vn(vWP*6.0+vec3(0.,uTime*0.05,0.))-0.5));
        diffuseColor.rgb *= 0.78 + 0.42*nA;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.5,0.2,0.22), vein*0.7);
        wearR = 0.25 + 0.3*nB;` : `
        diffuseColor.rgb *= 0.86 + 0.24*nA + 0.08*nB;
        if (vKind < 0.5) {                       // склеенный металл остаётся ржавым
          float rust = smoothstep(0.5, 0.74, nA + 0.18*nB + 0.12*(1.0-abs(WN.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.33,0.12,0.05), vec3(0.6,0.28,0.1), nB), rust*0.85);
          wearR = rust - 0.6;
        } else if (vKind < 1.5) {
          float vein = smoothstep(0.035, 0.0, abs(vn(vWP*6.0)-0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.5,0.2,0.22), vein*0.6);
        }`}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + wearR*0.4, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (kind === 2 ? 'metalnessFactor = vKind < 0.5 ? 0.65 : metalnessFactor;' : 'metalnessFactor *= 1.0 - wearR*0.8;'));
  };
  m.customProgramCacheKey = () => 'wear' + kind;
  return m;
}
const MAT = [
  wearMat(0, { color: 0xffffff, metalness: .72, roughness: .46 }),
  wearMat(1, { color: 0xffffff, metalness: 0, roughness: .6 }),
  wearMat(2, { color: 0xffffff, metalness: .05, roughness: .72, vertexColors: true })
];
const LITE = new THREE.MeshLambertMaterial({ vertexColors: true });       // лёгкий первый кадр
const KIND_COLOR = [new THREE.Color(0x77716a), new THREE.Color(0xb5a184), new THREE.Color(0x8c8378)];
const PREVIEW = new THREE.MeshBasicMaterial({ color: 0x5fe1ff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false });

// ═══════════ 4. Пакеты деталей: все мазки одного материала — один вызов отрисовки ═══════════
class Batch {
  constructor(kind) {
    this.kind = kind; this.V = 40000; this.I = 120000; this.N = 256;
    this.m = new THREE.BatchedMesh(this.N, this.V, this.I, MAT[kind]);
    this.m.frustumCulled = false; this.m.perObjectFrustumCulled = false; this.m.sortObjects = false;
    scene.add(this.m); this.lib = new Map();
  }
  geo(g) {
    const nv = g.attributes.position.count, ni = g.index.count;
    if (this.m.unusedVertexCount < nv || this.m.unusedIndexCount < ni) {
      this.V = Math.max(this.V * 2, this.V + nv * 2); this.I = Math.max(this.I * 2, this.I + ni * 2);
      this.m.setGeometrySize(this.V, this.I);
    }
    return this.m.addGeometry(g);
  }
  libGeo(name, g) { let id = this.lib.get(name); if (id === undefined) { id = this.geo(g); this.lib.set(name, id); } return id; }
  inst(geoId, mat, color) {
    if (this.m.instanceCount >= this.N) { this.N *= 2; this.m.setInstanceCount(this.N); }
    const id = this.m.addInstance(geoId); this.m.setMatrixAt(id, mat); this.m.setColorAt(id, color); return id;
  }
}
const BATCH = [new Batch(0), new Batch(1)];
const DET = buildDetails();

// ═══════════ 5. Тело для лепки: сетка + BVH + соседи; правка только задетых вершин ═══════════
class Body {
  constructor(pos, idx, color, colors, kinds) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3).setUsage(THREE.DynamicDrawUsage));
    let col = colors; if (!col) { col = new Float32Array(pos.length); for (let i = 0; i < col.length; i += 3) { col[i] = color.r; col[i + 1] = color.g; col[i + 2] = color.b; } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(kinds || new Float32Array(pos.length / 3).fill(2), 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    this.g = g; this.pos = pos; this.nrm = g.attributes.normal.array;
    this.bvh = new MeshBVH(g, { maxLeafTris: 8 }); g.boundsTree = this.bvh;   // BVH переставляет индексы — соседей строим после
    this.idx = g.index.array; this.nv = pos.length / 3; this.nt = this.idx.length / 3;
    this.adjacency();
    this.mesh = new THREE.Mesh(g, Q.post ? MAT[2] : LITE); this.mesh.frustumCulled = false;
    this.sel = new Uint32Array(this.nv); this.w = new Float32Array(this.nv); this.mark = new Uint32Array(this.nv); this.tmark = new Uint32Array(this.nt);
    this.stamp = 1; this.tmp = new Float32Array(this.nv * 3); this.dirty = []; this.ring = new Uint32Array(this.nv);
  }
  adjacency() {
    const { nv, nt, idx } = this;
    const cnt = new Uint32Array(nv + 1);
    for (let i = 0; i < idx.length; i++) cnt[idx[i] + 1]++;
    for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
    const fill = cnt.slice(), list = new Uint32Array(idx.length);
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) list[fill[idx[t * 3 + k]]++] = t;
    this.vtOff = cnt; this.vt = list;
    // соседи по рёбрам (для сглаживания)
    const nb = new Uint32Array(nv + 1), tmp = [];
    for (let v = 0; v < nv; v++) {
      tmp.length = 0;
      for (let k = cnt[v]; k < cnt[v + 1]; k++) { const t = list[k]; for (let j = 0; j < 3; j++) { const u = idx[t * 3 + j]; if (u !== v && !tmp.includes(u)) tmp.push(u); } }
      nb[v + 1] = nb[v] + tmp.length;
      if (!this._nbl) this._nbl = [];
      for (const u of tmp) this._nbl.push(u);
    }
    this.nbOff = nb; this.nb = new Uint32Array(this._nbl); this._nbl = null;
  }
  gather(c, R) {        // все вершины в шаре (c, R) через shapecast BVH
    const { pos, idx, sel, w, mark } = this, R2 = R * R; let n = 0; const st = ++this.stamp;
    const sph = new THREE.Sphere(c, R);
    this.bvh.shapecast({
      intersectsBounds: box => sph.intersectsBox(box) ? INTERSECTED : NOT_INTERSECTED,
      intersectsRange: (off, count) => {
        for (let t = off; t < off + count; t++) for (let k = 0; k < 3; k++) {
          const v = idx[t * 3 + k]; if (mark[v] === st) continue; mark[v] = st;
          const dx = pos[v * 3] - c.x, dy = pos[v * 3 + 1] - c.y, dz = pos[v * 3 + 2] - c.z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < R2) { const q = 1 - d2 / R2; sel[n] = v; w[n] = q * q; n++; }
        }
        return false;
      }
    });
    return n;
  }
  dab(c, R, k, type) {
    const n = this.gather(c, R); if (!n) return;
    const { pos, nrm, sel, w, nbOff, nb, tmp } = this;
    let ax = 0, ay = 0, az = 0;
    for (let i = 0; i < n; i++) { const v = sel[i]; ax += nrm[v * 3] * w[i]; ay += nrm[v * 3 + 1] * w[i]; az += nrm[v * 3 + 2] * w[i]; }
    const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    if (type === 'smooth') {
      for (let i = 0; i < n; i++) {
        const v = sel[i]; let sx = 0, sy = 0, sz = 0, cnt = 0;
        for (let j = nbOff[v]; j < nbOff[v + 1]; j++) { const u = nb[j]; sx += pos[u * 3]; sy += pos[u * 3 + 1]; sz += pos[u * 3 + 2]; cnt++; }
        const f = Math.min(1, w[i] * k * .9);
        tmp[i * 3] = pos[v * 3] + (sx / cnt - pos[v * 3]) * f; tmp[i * 3 + 1] = pos[v * 3 + 1] + (sy / cnt - pos[v * 3 + 1]) * f; tmp[i * 3 + 2] = pos[v * 3 + 2] + (sz / cnt - pos[v * 3 + 2]) * f;
      }
      for (let i = 0; i < n; i++) { const v = sel[i]; pos[v * 3] = tmp[i * 3]; pos[v * 3 + 1] = tmp[i * 3 + 1]; pos[v * 3 + 2] = tmp[i * 3 + 2]; }
    } else {
      for (let i = 0; i < n; i++) {
        const v = sel[i], f = w[i] * k;
        if (type === 'draw' || type === 'press') {
          const s = (type === 'draw' ? 1 : -1) * f * R * .14;
          pos[v * 3] += ax * s; pos[v * 3 + 1] += ay * s; pos[v * 3 + 2] += az * s;
        } else if (type === 'inflate') {
          const s = f * R * .11; pos[v * 3] += nrm[v * 3] * s; pos[v * 3 + 1] += nrm[v * 3 + 1] * s; pos[v * 3 + 2] += nrm[v * 3 + 2] * s;
        } else if (type === 'crease') {      // складка: стягиваем к линии мазка и вдавливаем
          let dx = c.x - pos[v * 3], dy = c.y - pos[v * 3 + 1], dz = c.z - pos[v * 3 + 2];
          const dn = dx * ax + dy * ay + dz * az; dx -= ax * dn; dy -= ay * dn; dz -= az * dn;
          const pin = f * .22, dep = w[i] * w[i] * k * R * .1;
          pos[v * 3] += dx * pin - ax * dep; pos[v * 3 + 1] += dy * pin - ay * dep; pos[v * 3 + 2] += dz * pin - az * dep;
        }
      }
    }
    this.normals(n);
  }
  normals(n) {         // нормали только вокруг задетых вершин
    const { pos, nrm, idx, sel, vtOff, vt, tmark, mark, ring } = this;
    const st = ++this.stamp; let rn = 0;
    for (let i = 0; i < n; i++) { const v = sel[i]; for (let k = vtOff[v]; k < vtOff[v + 1]; k++) { const t = vt[k]; if (tmark[t] === st) continue; tmark[t] = st; for (let j = 0; j < 3; j++) { const u = idx[t * 3 + j]; if (mark[u] !== st) { mark[u] = st; ring[rn++] = u; } } } }
    for (let r = 0; r < rn; r++) {
      const u = ring[r]; let x = 0, y = 0, z = 0;
      for (let k = vtOff[u]; k < vtOff[u + 1]; k++) {
        const t = vt[k], a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
        const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
        const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
        x += e1y * e2z - e1z * e2y; y += e1z * e2x - e1x * e2z; z += e1x * e2y - e1y * e2x;
      }
      const l = Math.hypot(x, y, z) || 1; nrm[u * 3] = x / l; nrm[u * 3 + 1] = y / l; nrm[u * 3 + 2] = z / l;
      this.dirty.push(u);
    }
  }
  flush() {            // в видеокарту — только изменённые куски (вершины в порядке Мортона)
    if (!this.dirty.length) return;
    const d = this.dirty.sort((a, b) => a - b), P = this.g.attributes.position, N = this.g.attributes.normal;
    P.clearUpdateRanges(); N.clearUpdateRanges();
    let s = d[0], e = d[0];
    const push = () => { P.addUpdateRange(s * 3, (e - s + 1) * 3); N.addUpdateRange(s * 3, (e - s + 1) * 3); };
    for (let i = 1; i < d.length; i++) { if (d[i] - e > 48) { push(); s = d[i]; } e = d[i]; }
    push(); P.needsUpdate = true; N.needsUpdate = true; this.dirty.length = 0;
  }
  setPositions(arr) { this.pos.set(arr); this.g.computeVertexNormals(); this.g.attributes.position.needsUpdate = true; this.bvh.refit(); }
  dispose() { this.g.dispose(); }
}

// ═══════════ 6. Части модели и отмена ═══════════
const parts = []; let partSeq = 0; const undo = [], redo = [];
const NAMES = { body: 'Тело', pipe: 'Труба', cable: 'Кабель', beam: 'Балка', chan: 'Профиль', bone: 'Кость', tent: 'Щупальце', bolts: 'Болты', segs: 'Трубы-секции', plates: 'Пластины', ribs: 'Рёбра', armor: 'Броня', spine: 'Позвоночник', mix: 'Детали', spikes: 'Шипы', scales: 'Чешуя', ring: 'Кольцо болтов', teeth: 'Зубы', merged: 'Склеенная модель' };
const ICON = { body: 'i-body', merged: 'i-merge' };
function newPart(type) {
  const n = parts.filter(p => p.type === type).length + 1;
  const p = { id: ++partSeq, type, name: NAMES[type] + ' ' + n, items: [], proxies: [], body: null, visible: true, removed: false, solo: false };
  parts.push(p); return p;
}
function addItem(part, kind, geoId, geom, matrix, color, own) {
  const b = BATCH[kind], inst = b.inst(geoId, matrix, color);
  part.items.push({ b, inst, geoId, geom, matrix: matrix.clone(), color: color.clone(), own });
  return inst;
}
function applyVis(p) {
  const v = p.visible && !p.removed;
  for (const it of p.items) it.b.m.setVisibleAt(it.inst, v);
  if (p.body) p.body.mesh.visible = v;
}
function hardDelete(p) {
  for (const it of p.items) { it.b.m.deleteInstance(it.inst); if (it.own) { it.b.m.deleteGeometry(it.geoId); it.geom.dispose(); } }
  if (p.body) { scene.remove(p.body.mesh); p.body.dispose(); }
  p.items.length = 0; const i = parts.indexOf(p); if (i >= 0) parts.splice(i, 1);
}
function pushUndo(e) {
  undo.push(e);
  for (const r of redo) if (r.t === 'add') hardDelete(r.part);   // отменённое и перекрытое — освобождаем память
  redo.length = 0;
  while (undo.length > 30) { const o = undo.shift(); if (o.t === 'del') hardDelete(o.part); if (o.t === 'replace') o.old.forEach(hardDelete); }
  uiParts();
}
function doUndo(dir) {
  const from = dir < 0 ? undo : redo, to = dir < 0 ? redo : undo; const e = from.pop(); if (!e) return;
  const back = dir < 0;
  if (e.t === 'add') { e.part.removed = back; applyVis(e.part); }
  if (e.t === 'del') { e.part.removed = !back; applyVis(e.part); }
  if (e.t === 'sculpt') e.body.setPositions(back ? e.before : e.after);
  if (e.t === 'replace') { e.part.removed = back; applyVis(e.part); for (const o of e.old) { o.removed = !back; applyVis(o); } }
  to.push(e); uiParts(); sfx('soft');
}
const live = () => parts.filter(p => !p.removed);
const visibleParts = () => parts.filter(p => !p.removed && p.visible);
function bodyMeshes() { return visibleParts().filter(p => p.body).map(p => p.body.mesh); }
function proxyMeshes() { const a = []; for (const p of visibleParts()) a.push(...p.proxies); return a; }

function addBody(pos, idx, color, colors, at, kinds) {
  const p = newPart(colors ? 'merged' : 'body');
  if (at) for (let i = 0; i < pos.length; i += 3) { pos[i] += at.x; pos[i + 1] += at.y; pos[i + 2] += at.z; }
  const b = new Body(pos, idx, color || KIND_COLOR[2], colors, kinds);
  b.mesh.userData.body = b; p.body = b; scene.add(b.mesh); return p;
}
function sphereBody(at, R = 1) {
  const { pos, idx } = geodesic(PHONE ? 46 : 62, R);
  return addBody(pos, idx, KIND_COLOR[2], null, at);
}

// ═══════════ 7. Пикинг: тела (BVH), трубы-мазки (BVH-прокси), пол ═══════════
const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
const ndc = new THREE.Vector2(), _n = new V3(), _m3 = new THREE.Matrix3();
function pick(x, y, bodiesOnly) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = bodiesOnly ? bodyMeshes() : bodyMeshes().concat(proxyMeshes());
  let best = null;
  for (const o of objs) { const h = o.raycast ? ray.intersectObject(o, false)[0] : null; if (h && (!best || h.distance < best.distance)) best = h; }
  let res = null;
  if (best) {
    _n.copy(best.face.normal).applyMatrix3(_m3.getNormalMatrix(best.object.matrixWorld)).normalize();
    if (_n.dot(ray.ray.direction) > 0) _n.negate();
    res = { point: best.point.clone(), normal: _n.clone(), dist: best.distance, body: best.object.userData.body || null, surf: true };
  }
  if (!bodiesOnly) {
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.y < -1e-4) { const t = (GY - o.y) / d.y; const p = o.clone().addScaledVector(d, t); if (Math.hypot(p.x, p.z) < 6.5 && (!res || t < res.dist)) res = { point: p, normal: new V3(0, 1, 0), dist: t, body: null, surf: true, ground: true }; }
  }
  return res;
}
function rayOnPlane(x, y, planePoint) {     // мазок «в воздухе»: плоскость через последнюю точку, лицом к камере
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const n = camera.getWorldDirection(new V3()); const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, planePoint);
  return ray.ray.intersectPlane(pl, new V3());
}

// ═══════════ 8. Кисти ═══════════
const BR = {
  curve: ['pipe', 'cable', 'beam', 'chan', 'bone', 'tent'],
  kit: ['bolts', 'segs', 'plates', 'ribs', 'armor', 'spine', 'mix'],
  sculpt: ['draw', 'press', 'smooth', 'crease', 'inflate'],
  stamp: ['spikes', 'scales', 'ring', 'teeth']
};
const S = { mode: 'curve', brush: { curve: 'pipe', kit: 'bolts', sculpt: 'draw', stamp: 'spikes' }, size: .5, sym: false, sound: true, seed: 1 };
const sizeOf = () => .03 + S.size * S.size * .42;        // 0..1 → мировой размер

const mirror = v => new V3(-v.x, v.y, v.z);
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);

// --- кисти-кривые: путь → сглаживание → протяжка профиля ---
function smoothPath(pts) {
  let P = pts.map(s => s.p.clone()), N = pts.map(s => s.n.clone());
  for (let it = 0; it < 2 && P.length > 2; it++) {      // Чайкин ×2, концы на месте
    const p2 = [P[0]], n2 = [N[0]];
    for (let i = 0; i < P.length - 1; i++) {
      p2.push(P[i].clone().lerp(P[i + 1], .25), P[i].clone().lerp(P[i + 1], .75));
      n2.push(N[i].clone().lerp(N[i + 1], .25).normalize(), N[i].clone().lerp(N[i + 1], .75).normalize());
    }
    p2.push(P[P.length - 1]); n2.push(N[N.length - 1]); P = p2; N = n2;
  }
  return { P, N };
}
function resample(P, N, step) {
  const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = len[len.length - 1], cnt = Math.max(2, Math.min(PHONE ? 160 : 260, Math.ceil(L / step) + 1));
  const oP = [], oN = []; let j = 0;
  for (let k = 0; k < cnt; k++) {
    const d = L * k / (cnt - 1); while (j < len.length - 2 && len[j + 1] < d) j++;
    const t = (d - len[j]) / ((len[j + 1] - len[j]) || 1);
    oP.push(P[j].clone().lerp(P[j + 1], t)); oN.push(N[j].clone().lerp(N[j + 1], t).normalize());
  }
  return { P: oP, N: oN, L };
}
function droop(P, pinned, slack = 1.06) {             // кабель: верёвка с весом, закреплена на поверхностях
  const n = P.length, rest = []; for (let i = 0; i < n - 1; i++) rest.push(P[i].distanceTo(P[i + 1]) * slack);
  const prev = P.map(p => p.clone());
  for (let it = 0; it < 80; it++) {
    for (let i = 0; i < n; i++) if (!pinned[i]) { const v = P[i].clone().sub(prev[i]).multiplyScalar(.9); prev[i].copy(P[i]); P[i].add(v).y -= .004; }
    for (let k = 0; k < 6; k++) for (let i = 0; i < n - 1; i++) {
      const a = P[i], b = P[i + 1], d = b.clone().sub(a), l = d.length() || 1e-6, diff = (l - rest[i]) / l;
      const wa = pinned[i] ? 0 : (pinned[i + 1] ? 1 : .5), wb = pinned[i + 1] ? 0 : (pinned[i] ? 1 : .5);
      a.addScaledVector(d, diff * wa); b.addScaledVector(d, -diff * wb);
    }
    for (let i = 0; i < n; i++) if (P[i].y < GY + .03) P[i].y = GY + .03;
  }
}
function curveGeo(type, samples, r, seed) {
  const R = rng(seed);
  let { P, N } = smoothPath(samples);
  ({ P, N } = resample(P, N, r * (type === 'cable' ? .5 : .45)));
  if (type === 'cable') {
    const pin = P.map((_, i) => i === 0 || i === P.length - 1);
    const sm = samples.length; for (let i = 0; i < P.length; i++) { const s = samples[Math.round(i / (P.length - 1) * (sm - 1))]; if (s.surf && (i % 6 === 0)) pin[i] = true; }
    droop(P, pin);
    return sweep(P, N, circle(r * .42, PHONE ? 8 : 10, 3, .16), { twist: t => t * 40 * r });
  }
  if (type === 'pipe') return sweep(P, N, circle(r, PHONE ? 12 : 16), { scale: t => { const k = (t * 9 + .5) % 1; return 1 + .16 * (k < .08 ? 1 : 0) + .12 * Math.exp(-t * 60) + .12 * Math.exp(-(1 - t) * 60); }, capBulge: .15 * r });
  if (type === 'beam') return sweep(P, N, ibeam(r * 2, r * 2.4));
  if (type === 'chan') return sweep(P, N, channel(r * 2.4, r * 1.4));
  if (type === 'bone') { const lump = R() * 9; return sweep(P, N, circle(r * .75, PHONE ? 10 : 14), { scale: t => .75 + 1.1 * Math.exp(-Math.pow(t / .07, 2)) + 1.1 * Math.exp(-Math.pow((1 - t) / .07, 2)) + .06 * Math.sin(t * 23 + lump), capBulge: .6 * r }); }
  if (type === 'tent') return sweep(P, N, circle(r, PHONE ? 10 : 14), { scale: t => Math.max(.04, Math.pow(1 - t, .85) * 1.15), life: .14 * r, capBulge: .4 * r });
  return null;
}
function addCurvePart(type, samples, r, seed, mirrored) {
  const g = curveGeo(type, samples, r, seed); if (!g) return null;
  if (mirrored) { g.applyMatrix4(MIRROR); flipWinding(g); }
  const part = newPart(type);
  const kind = (type === 'bone' || type === 'tent') ? 1 : 0;
  const R = rng(seed + 5);
  const col = kind ? (type === 'bone' ? new THREE.Color(0xcdbf9f) : new THREE.Color(0x5a3040)) : new THREE.Color().setHSL(.07 + R() * .05, .12 + R() * .1, .32 + R() * .12);
  const b = BATCH[kind], gid = b.geo(g);
  addItem(part, kind, gid, g, new THREE.Matrix4(), col, true);
  const proxy = new THREE.Mesh(g); g.boundsTree = new MeshBVH(g); proxy.updateMatrixWorld(); part.proxies.push(proxy);
  // присоски щупальца и заклёпки профиля — детали того же мазка
  if (type === 'tent' || type === 'chan') {
    const pts = resample(smoothPath(samples).P, smoothPath(samples).N, r).P.map(p => mirrored ? mirror(p) : p);
    placeAlong(part, pts, type === 'tent' ? 'cup' : 'rivet', r, seed, { tent: type === 'tent', chan: type === 'chan', mirrored, samples });
  }
  return part;
}
function flipWinding(g) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.index.needsUpdate = true; g.computeVertexNormals(); }

// --- китбэш: детали вдоль мазка ---
const KIT = {
  bolts: { d: ['bolt'], step: 1.5, sc: .55, kind: 0 },
  segs: { d: ['pipe'], step: 1.0, sc: 1.0, kind: 0 },
  plates: { d: ['plate'], step: .95, sc: 1.0, kind: 0 },
  ribs: { d: ['rib'], step: .55, sc: 1.2, kind: 0 },
  armor: { d: ['armor'], step: .42, sc: 1.0, kind: 0, tilt: -.32, rows: 2 },
  spine: { d: ['vert'], step: .5, sc: .9, kind: 1 },
  mix: { d: ['bolt', 'plate', 'pipe', 'rivet'], step: 1.0, sc: .8, kind: 0 }
};
const _mat = new THREE.Matrix4(), _q = new THREE.Quaternion(), _bx = new V3(), _by = new V3(), _bz = new V3();
function frameMatrix(p, n, t, s, rotY = 0, tilt = 0, out = _mat) {
  _by.copy(n).normalize(); _bz.copy(t).addScaledVector(_by, -t.dot(_by));
  if (_bz.lengthSq() < 1e-8) _bz.set(0, 0, 1).addScaledVector(_by, -_by.z);
  _bz.normalize(); _bx.crossVectors(_by, _bz);
  out.makeBasis(_bx, _by, _bz);
  if (rotY) out.multiply(new THREE.Matrix4().makeRotationY(rotY));
  if (tilt) out.multiply(new THREE.Matrix4().makeRotationX(tilt));
  out.scale(new V3(s, s, s)); out.setPosition(p); return out;
}
const METAL_TINTS = [0x77716a, 0x6e5a42, 0x56605a, 0x857a6a, 0x4d4a48];
function placeAlong(part, pts, detail, r, seed, o = {}) {
  const R = rng(seed);
  const b = BATCH[o.tent ? 1 : 0];
  const gid = b.libGeo(detail, DET[detail]);
  const samp = o.samples;
  for (let i = 1; i < pts.length - 1; i += (o.tent ? 1 : 2)) {
    const p = pts[i], t = pts[i + 1].clone().sub(pts[i - 1]);
    const sidx = samp ? Math.round(i / (pts.length - 1) * (samp.length - 1)) : 0;
    let n = samp ? samp[sidx].n.clone() : new V3(0, 1, 0); if (o.mirrored) n.x = -n.x;
    const side = new V3().crossVectors(t, n).normalize();
    if (o.tent) {              // присоски — по нижней стороне, мельче к концу
      const f = 1 - i / pts.length; if (f < .12) continue;
      const q = p.clone().addScaledVector(n, -r * f * .85);
      frameMatrix(q, n.clone().negate(), t, r * .55 * f, R() * 6);
    } else {                   // заклёпки по обеим полкам профиля
      for (const sg of [-1, 1]) {
        frameMatrix(p.clone().addScaledVector(side, sg * r * 1.02).addScaledVector(n, r * .7), n, t, r * .32);
        addItem(part, 0, gid, DET[detail], _mat, new THREE.Color(0x6e665c), false);
      }
      continue;
    }
    addItem(part, 1, gid, DET[detail], _mat, new THREE.Color(0x7a4552).offsetHSL(0, 0, (R() - .5) * .08), false);
  }
}
function addKitPart(type, samples, s, seed, mirrored) {
  const cfg = KIT[type], R = rng(seed), part = newPart(type), b = BATCH[cfg.kind];
  const { P, N, L } = resample(smoothPath(samples).P, smoothPath(samples).N, s * cfg.step * .5);
  const step = s * cfg.step, cnt = Math.max(1, Math.floor(L / step) + 1);
  const tint = new THREE.Color(METAL_TINTS[Math.floor(R() * METAL_TINTS.length)]);
  for (let k = 0; k < cnt; k++) {
    const f = cnt === 1 ? 0 : k / (cnt - 1), i = Math.round(f * (P.length - 1));
    const p = P[i].clone(), n = N[i].clone(), t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]);
    if (t.lengthSq() < 1e-10) t.set(0, 0, 1);
    for (let row = 0; row < (cfg.rows || 1); row++) {
      const name = cfg.d[Math.floor(R() * cfg.d.length)], gid = b.libGeo(name, DET[name]);
      const side = new V3().crossVectors(t, n).normalize();
      const q = p.clone(); if (cfg.rows) q.addScaledVector(side, (row - .5) * s * .62 + (k % 2) * s * .2);
      const sc = s * cfg.sc * (.85 + R() * .3);
      const rotY = name === 'bolt' || name === 'rivet' ? R() * Math.PI : (name === 'plate' ? (R() - .5) * .3 : 0);
      frameMatrix(q, n, t, sc, rotY, cfg.tilt || 0);
      if (mirrored) _mat.premultiply(MIRROR);
      const col = cfg.kind ? new THREE.Color(0xc8b896).offsetHSL(0, 0, (R() - .5) * .1) : tint.clone().offsetHSL((R() - .5) * .02, 0, (R() - .5) * .08);
      const inst = addItem(part, cfg.kind, gid, DET[name], _mat, col, false);
      grow(b, inst, _mat.clone(), k * .025);
    }
  }
  return part;
}

// --- штампы: одним касанием кладут рельеф, каждая деталь «садится» на поверхность лучом ---
const STAMP = {
  spikes: { d: 'spike', kind: 1, col: 0xd8ccb0, layout: R => [[0, 0, 1.3]].concat(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2 + R() * .3; return [Math.cos(a) * .85, Math.sin(a) * .85, .55 + R() * .2]; })) },
  scales: { d: 'scale', kind: 1, col: 0x3f5548, tilt: -.45, layout: R => { const o = []; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) < 2.5) o.push([(x + (y % 2) * .5) * .55, y * .45, .55 + R() * .1]); return o; } },
  ring: { d: 'bolt', kind: 0, col: 0x77716a, center: 'plate', layout: () => [[0, 0, 1.4, 'plate']].concat(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [Math.cos(a) * .95, Math.sin(a) * .95, .35]; })) },
  teeth: { d: 'tooth', kind: 1, col: 0xe8dcc0, layout: R => Array.from({ length: 7 }, (_, i) => { const x = (i - 3) * .32; return [x, 0, .95 - Math.abs(i - 3) * .17 + R() * .1]; }) }
};
function placeStamp(type, hit, s, seed, mirrored, part) {
  const cfg = STAMP[type], R = rng(seed), b = BATCH[cfg.kind];
  const n = hit.normal.clone(), up = Math.abs(n.y) > .9 ? new V3(0, 0, 1) : new V3(0, 1, 0);
  const tx = new V3().crossVectors(up, n).normalize(), ty = new V3().crossVectors(n, tx).normalize();
  const c = hit.point.clone();
  const targets = bodyMeshes().concat(proxyMeshes());
  let k = 0;
  for (const [x, y, sc, alt] of cfg.layout(R)) {
    const name = alt || cfg.d, gid = b.libGeo(name, DET[name]);
    const from = c.clone().addScaledVector(tx, x * s).addScaledVector(ty, y * s).addScaledVector(n, s * 1.5);
    ray.set(from, n.clone().negate()); ray.far = s * 3;
    let p = null, pn = n;
    for (const o of targets) { const h = ray.intersectObject(o, false)[0]; if (h && (!p || h.distance < p.distance)) p = h; }
    ray.far = Infinity;
    let pos;
    if (p) { pos = p.point; pn = p.face.normal.clone(); if (pn.dot(n) < 0) pn.negate(); pn.lerp(n, .35).normalize(); }
    else if (hit.ground) pos = from.clone().addScaledVector(n, -s * 1.5);
    else continue;
    frameMatrix(pos.clone().addScaledVector(pn, -s * .04 * sc), pn, ty, s * sc, name === 'bolt' ? R() * Math.PI : (R() - .5) * .3, cfg.tilt || 0);
    if (mirrored) _mat.premultiply(MIRROR);
    const col = new THREE.Color(cfg.col).offsetHSL((R() - .5) * .03, 0, (R() - .5) * .08);
    const inst = addItem(part, cfg.kind, gid, DET[name], _mat, col, false);
    grow(b, inst, _mat.clone(), k++ * .03);
  }
}

// появление деталей: вырастают с отскоком (микро-отклик на каждое действие)
const growing = [];
function grow(b, inst, m, delay) { growing.push({ b, inst, m, t0: clock.elapsedTime + delay }); b.m.setMatrixAt(inst, new THREE.Matrix4().makeScale(0, 0, 0).copyPosition(m)); }
const _gm = new THREE.Matrix4(), _gp = new V3(), _gq = new THREE.Quaternion(), _gs = new V3();
function updateGrow(t) {
  for (let i = growing.length - 1; i >= 0; i--) {
    const g = growing[i], k = Math.min(1, Math.max(0, (t - g.t0) / .32));
    const e = k === 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   // ease-out-back
    g.m.decompose(_gp, _gq, _gs); _gm.compose(_gp, _gq, _gs.multiplyScalar(Math.max(.001, e)));
    g.b.m.setMatrixAt(g.inst, _gm);
    if (k >= 1) { g.b.m.setMatrixAt(g.inst, g.m); growing.splice(i, 1); }
  }
}

// ═══════════ 9. Звук: низкие «фоли»-стуки, без высоких звуков; запускается касанием (iPhone) ═══════════
let AC = null;
function audio() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC && AC.state !== 'running') AC.resume(); return AC; }
function sfx(kind) {
  if (!S.sound || !AC || AC.state !== 'running') return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
  const R = Math.random();
  const base = { knock: 70 + R * 25, whump: 48 + R * 10, soft: 90 + R * 20, squish: 60 + R * 15 }[kind] || 70;
  o.type = kind === 'squish' ? 'triangle' : 'sine';
  o.frequency.setValueAtTime(base * 1.8, t); o.frequency.exponentialRampToValueAtTime(base, t + .09);
  f.type = 'lowpass'; f.frequency.value = 420;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'whump' ? .32 : .2, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'whump' ? .35 : .18));
  o.connect(f).connect(g).connect(AC.destination); o.start(t); o.stop(t + .4);
  // шорох-щелчок винила поверх удара (короткий шум через низкий фильтр)
  const n = AC.createBufferSource(), buf = AC.createBuffer(1, 2048, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
  n.buffer = buf; const nf = AC.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 900; const ng = AC.createGain(); ng.gain.value = .06;
  n.connect(nf).connect(ng).connect(AC.destination); n.start(t);
}

// ═══════════ 10. Камера с инерцией ═══════════
const fitDist = r => r / Math.sin(Math.min(42, 2 * Math.atan(Math.tan(21 * Math.PI / 180) * innerWidth / innerHeight) * 180 / Math.PI) * Math.PI / 360) * 1.2;
const CAM = { yaw: .55, pitch: .2, dist: fitDist(1.25), tgt: new V3(0, -.1, 0), y: .55, p: .2, d: 6.5, t: new V3(0, -.1, 0), idle: 0 };
function updateCamera(dt, time) {
  const k = 1 - Math.exp(-dt * 9), kt = 1 - Math.exp(-dt * 6);
  CAM.y += (CAM.yaw - CAM.y) * k; CAM.p += (CAM.pitch - CAM.p) * k; CAM.d += (CAM.dist - CAM.d) * kt; CAM.t.lerp(CAM.tgt, kt);
  CAM.idle += dt;
  const drift = Math.min(1, Math.max(0, CAM.idle - 3) / 3);       // в покое камера чуть дышит
  const yaw = CAM.y + Math.sin(time * .13) * .05 * drift, pitch = CAM.p + Math.sin(time * .19 + 1) * .02 * drift;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(CAM.d).add(CAM.t);
  camera.lookAt(CAM.t);
}
function frameAll() {
  const box = new THREE.Box3();
  for (const p of visibleParts()) { if (p.body) box.expandByObject(p.body.mesh); for (const it of p.items) { if (!it.geom.boundingBox) it.geom.computeBoundingBox(); box.union(it.geom.boundingBox.clone().applyMatrix4(it.matrix)); } }
  if (box.isEmpty()) box.setFromCenterAndSize(new V3(), new V3(2, 2, 2));
  const sph = box.getBoundingSphere(new THREE.Sphere());
  CAM.tgt.copy(sph.center); CAM.dist = THREE.MathUtils.clamp(fitDist(sph.radius), 1.5, 40);
}

// ═══════════ 11. Ввод: палец, мышь, перо ═══════════
const ptrs = new Map(); let G = null;      // G — текущий жест
let pinch0 = null, hoverXY = null, firstAction = false;
stage.addEventListener('pointerdown', e => {
  audio(); hideHint(false); CAM.idle = 0;
  try { stage.setPointerCapture(e.pointerId); } catch (err) { /* палец уже отпущен или событие ненастоящее — захват не нужен */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) {                     // второй палец — камера; короткий мазок отменяем, длинный завершаем
    if (G && G.kind === 'stroke') { if (G.samples.length > 6) endStroke(); else cancelStroke(); }
    const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    G = { kind: 'pinch' }; return;
  }
  if (ptrs.size > 2) return;
  if (e.button === 2 || e.button === 1) { G = { kind: e.button === 2 ? 'orbit' : 'pan', x: e.clientX, y: e.clientY }; return; }
  const mode = S.mode;
  const hit = pick(e.clientX, e.clientY, mode === 'sculpt');
  if (mode === 'stamp') { G = { kind: 'tap', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, hit }; return; }
  if (!hit) { G = { kind: 'orbit', x: e.clientX, y: e.clientY }; return; }
  startStroke(hit, e.clientX, e.clientY);
});
stage.addEventListener('pointermove', e => {
  const pp = ptrs.get(e.pointerId);
  if (!pp) { if (e.pointerType === 'mouse') hoverXY = [e.clientX, e.clientY]; return; }
  let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (!evs || !evs.length) evs = [e];
  pp.x = e.clientX; pp.y = e.clientY; CAM.idle = 0;
  if (!G) return;
  if (G.kind === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    CAM.dist = THREE.MathUtils.clamp(CAM.dist * pinch0.d / Math.max(10, d), 1.2, 40);
    pan(cx - pinch0.cx, cy - pinch0.cy); pinch0 = { d, cx, cy }; return;
  }
  if (G.kind === 'orbit') { CAM.yaw -= (e.clientX - G.x) * .008; CAM.pitch = THREE.MathUtils.clamp(CAM.pitch + (e.clientY - G.y) * .006, -1.2, 1.4); G.x = e.clientX; G.y = e.clientY; return; }
  if (G.kind === 'pan') { pan(e.clientX - G.x, e.clientY - G.y); G.x = e.clientX; G.y = e.clientY; return; }
  if (G.kind === 'tap') { if (Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 10) G = { kind: 'orbit', x: e.clientX, y: e.clientY }; return; }
  if (G.kind === 'stroke') for (const ev of evs) strokeMove(ev.clientX, ev.clientY);
});
const up = e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (G?.kind === 'stroke') endStroke();
  else if (G?.kind === 'tap' && e.type === 'pointerup' && G.hit) doStamp(G.hit);
  if (ptrs.size === 0) G = null; else if (G?.kind === 'pinch' && ptrs.size === 1) G = null;
};
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('wheel', e => { e.preventDefault(); CAM.idle = 0; CAM.dist = THREE.MathUtils.clamp(CAM.dist * Math.exp(e.deltaY * .0012), 1.2, 40); }, { passive: false });
let lastTap = 0;
stage.addEventListener('pointerdown', e => { const t = performance.now(); if (t - lastTap < 280 && !pick(e.clientX, e.clientY)) frameAll(); lastTap = t; });
document.addEventListener('gesturestart', e => e.preventDefault());
function pan(dx, dy) {
  const r = new V3().setFromMatrixColumn(camera.matrixWorld, 0), u = new V3().setFromMatrixColumn(camera.matrixWorld, 1), k = CAM.dist * .0016;
  CAM.tgt.addScaledVector(r, -dx * k).addScaledVector(u, dy * k);
}

// --- мазок ---
let preview = null;
function startStroke(hit, x, y) {
  const mode = S.mode, s = sizeOf();
  G = { kind: 'stroke', mode, brush: S.brush[mode], samples: [], last: null, dabs: 0, seed: (S.seed = (S.seed * 1664525 + 1013904223) >>> 0) };
  if (mode === 'sculpt') {
    G.body = hit.body; if (!G.body) { G = { kind: 'orbit', x, y }; return; }
    G.before = G.body.pos.slice();
    sculptAt(hit.point, hit.normal); return;
  }
  addSample(hit, s);
}
function addSample(hit, s) {
  const r = G.mode === 'curve' ? s * .5 : s;
  const off = G.mode === 'curve' && G.brush !== 'cable' ? r * .55 : (G.mode === 'curve' ? r * .25 : 0);
  const p = hit.point.clone().addScaledVector(hit.normal, off);
  if (G.last && p.distanceTo(G.last) < r * .3) return;
  G.samples.push({ p, n: hit.normal.clone(), surf: !!hit.surf }); G.last = p;
  G.lastHit = hit; updatePreview();
}
function strokeMove(x, y) {
  const s = sizeOf();
  if (G.mode === 'sculpt') {
    const hit = pick(x, y, true); if (!hit || hit.body !== G.body) return;
    const R = s * 2.4;
    if (G.lastPt && hit.point.distanceTo(G.lastPt) < R * .22) return;
    sculptAt(hit.point, hit.normal); return;
  }
  let hit = pick(x, y, false);
  if (!hit && G.last) { const p = rayOnPlane(x, y, G.last); if (p) hit = { point: p, normal: G.samples[G.samples.length - 1].n, surf: false }; }
  if (hit) addSample(hit, s);
}
function sculptAt(p, n) {
  const s = sizeOf(), R = s * 2.4, b = G.body, k = G.brush === 'smooth' ? .8 : .55;
  b.dab(p, R, k, G.brush);
  if (S.sym) { const mp = mirror(p); if (Math.abs(p.x) > R * .4) b.dab(mp, R, k, G.brush); }
  b.bvh.refit(); G.lastPt = p.clone(); showCursor(p, n, R);
  if (G.dabs++ % 6 === 0) sfx('squish');
}
function cancelStroke() { if (G?.mode === 'sculpt' && G.before) G.body.setPositions(G.before); clearPreview(); G = null; }
function endStroke() {
  const g = G; clearPreview(); hideCursor();
  if (g.mode === 'sculpt') {
    if (g.before) { const after = g.body.pos.slice(); pushUndo({ t: 'sculpt', body: g.body, before: g.before, after }); }
    return;
  }
  const s = sizeOf(), r = g.mode === 'curve' ? s * .5 : s;
  let L = 0; for (let i = 1; i < g.samples.length; i++) L += g.samples[i].p.distanceTo(g.samples[i - 1].p);
  if (g.samples.length < 2 || L < r * 1.2) {
    if (g.mode === 'kit' && g.samples.length) g.samples.push({ ...g.samples[0], p: g.samples[0].p.clone().add(new V3(1e-3, 0, 0)) });
    else return;
  }
  const made = [];
  for (const mir of S.sym ? [false, true] : [false]) {
    const smp = mir ? g.samples.map(q => ({ p: mirror(q.p), n: mirror(q.n), surf: q.surf })) : g.samples;
    const part = g.mode === 'curve' ? addCurvePart(g.brush, mir ? g.samples : smp, r, g.seed, mir) : addKitPart(g.brush, smp, s, g.seed, false);
    if (part) made.push(part);
  }
  if (!made.length) return;
  pushUndo({ t: 'add', part: made[0] }); if (made[1]) { made[1].name += ' ⇋'; pushUndo({ t: 'add', part: made[1] }); }
  pulse(); sfx(g.mode === 'curve' ? 'whump' : 'knock'); firstDone();
}
function doStamp(hit) {
  const s = sizeOf() * 1.4, seed = (S.seed = (S.seed * 1664525 + 1013904223) >>> 0);
  const type = S.brush.stamp, made = [];
  for (const mir of S.sym ? [false, true] : [false]) {
    const part = newPart(type);
    const h = mir ? { point: mirror(hit.point), normal: mirror(hit.normal), ground: hit.ground } : hit;
    placeStamp(type, h, s, seed, false, part);
    if (part.items.length) made.push(part); else { parts.splice(parts.indexOf(part), 1); }
  }
  for (const p of made) pushUndo({ t: 'add', part: p });
  if (made.length) { pulse(); sfx('knock'); firstDone(); }
}

// живое превью мазка: светящаяся трубка, в видеокарту уходит только новый кусок
const PV_MAX = 600, PV_SEG = 6;
const pvGeo = new THREE.BufferGeometry();
pvGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PV_MAX * PV_SEG * 3), 3).setUsage(THREE.DynamicDrawUsage));
{ const ix = []; for (let i = 0; i < PV_MAX - 1; i++) for (let j = 0; j < PV_SEG; j++) { const a = i * PV_SEG + j, b = i * PV_SEG + (j + 1) % PV_SEG; ix.push(a, a + PV_SEG, b + PV_SEG, a, b + PV_SEG, b); } pvGeo.setIndex(ix); }
pvGeo.setDrawRange(0, 0);
const pvMesh = new THREE.Mesh(pvGeo, PREVIEW); pvMesh.frustumCulled = false; pvMesh.renderOrder = 5; scene.add(pvMesh);
let pvN = 0;
function updatePreview() {
  const sm = G.samples, s = sizeOf(), r = (G.mode === 'curve' ? s * .5 : s * .3) * .7, pa = pvGeo.attributes.position, arr = pa.array;
  const from = Math.max(0, pvN - 1);
  for (let i = from; i < Math.min(sm.length, PV_MAX); i++) {
    const p = sm[i].p, t = sm[Math.min(sm.length - 1, i + 1)].p.clone().sub(sm[Math.max(0, i - 1)].p).normalize();
    const n = sm[i].n.clone().addScaledVector(t, -sm[i].n.dot(t)).normalize(), b = new V3().crossVectors(t, n);
    for (let j = 0; j < PV_SEG; j++) { const a = j / PV_SEG * Math.PI * 2; const q = p.clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r); q.toArray(arr, (i * PV_SEG + j) * 3); }
  }
  const n = Math.min(sm.length, PV_MAX);
  pa.clearUpdateRanges(); pa.addUpdateRange(from * PV_SEG * 3, (n - from) * PV_SEG * 3); pa.needsUpdate = true;
  pvN = n; pvGeo.setDrawRange(0, Math.max(0, n - 1) * PV_SEG * 6);
  showCursor(sm[sm.length - 1].p, sm[sm.length - 1].n, G.mode === 'curve' ? s * .5 : s * .6);
}
function clearPreview() { pvN = 0; pvGeo.setDrawRange(0, 0); }
function showCursor(p, n, r) {
  for (const [i, m] of cursor.entries()) {
    if (i === 1 && !S.sym) { m.visible = false; continue; }
    const pp = i ? mirror(p) : p, nn = i ? mirror(n) : n;
    m.visible = true; m.position.copy(pp).addScaledVector(nn, .004); m.quaternion.setFromUnitVectors(new V3(0, 0, 1), nn); m.scale.setScalar(r);
  }
}
function hideCursor() { cursor.forEach(m => m.visible = false); }
let pulseT = 0; function pulse() { pulseT = 1; }

// ═══════════ 12. Склейка (manifold-3d), облегчение (meshoptimizer), выгрузка .glb ═══════════
let MF = null, MO = null;
// где лежат тяжёлые библиотеки склейки: CDN с точной версией; артефакт Claude кладёт их рядом и задаёт window.B3D_LIB
const CDN = 'https://cdn.jsdelivr.net/npm/';
const LIB = Object.assign({ manifold: CDN + 'manifold-3d@3.5.5/manifold.js', wasm: CDN + 'manifold-3d@3.5.5/manifold.wasm', meshopt: CDN + 'meshoptimizer@1.3.0/meshopt_simplifier.js' }, window.B3D_LIB || {});
const libUrl = k => new URL(LIB[k], import.meta.url).href;
const dlP = Promise.resolve(window.claude?.use?.('downloads')).catch(() => null);   // заранее: ответ может идти долго
async function loadManifold() {
  if (MF) return MF;
  const [{ default: Module }, bin] = await Promise.all([import(libUrl('manifold')), fetch(libUrl('wasm')).then(r => r.arrayBuffer())]);
  MF = await Module({ wasmBinary: bin }); MF.setup(); return MF;
}
async function loadMeshopt() {
  if (MO) return MO;
  const { MeshoptSimplifier } = await import(libUrl('meshopt')); await MeshoptSimplifier.ready; MO = MeshoptSimplifier; return MO;
}
function worldPieces() {                   // все видимые части → список {geo (мир), kind}
  const out = [];
  for (const p of visibleParts()) {
    if (p.body) { const g = new THREE.BufferGeometry(); g.setAttribute('position', p.body.g.attributes.position.clone()); g.setIndex(p.body.g.index.clone()); out.push({ g, kind: p.type === 'merged' ? -1 : 2, colors: p.type === 'merged' ? p.body.g.attributes.color : null }); }
    for (const it of p.items) { const g = new THREE.BufferGeometry(); g.setAttribute('position', it.geom.attributes.position.clone()); g.setIndex(it.geom.index.clone()); g.applyMatrix4(it.matrix); if (it.matrix.determinant() < 0) flipIdx(g); out.push({ g, kind: it.b.kind }); }
  }
  return out;
}
function flipIdx(g) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
async function manifoldUnion(pieces, progress) {
  const M = await loadManifold(); const mans = [], kindOf = new Map(); let failed = 0;
  for (let i = 0; i < pieces.length; i++) {
    const w = mergeVertices(pieces[i].g, 1e-5);
    const mesh = new M.Mesh({ numProp: 3, vertProperties: new Float32Array(w.attributes.position.array), triVerts: new Uint32Array(w.index.array) });
    mesh.merge();
    try { const man = new M.Manifold(mesh).asOriginal(); mans.push(man); kindOf.set(man.originalID(), pieces[i].kind); }
    catch (err) { failed++; console.warn('часть не замкнута, пропущена в склейке:', err.message); }
    if (i % 20 === 0) { progress?.(i / pieces.length * .6); await new Promise(r => setTimeout(r)); }
  }
  progress?.(.65); await new Promise(r => setTimeout(r));
  const res = M.Manifold.union(mans); mans.forEach(m => m.delete());
  return { res, kindOf, failed };
}
function kindFromRuns(mesh, kindOf, nt) {        // треугольник → материал исходной части
  const tk = new Int8Array(nt).fill(2);
  for (let r = 0; r < mesh.runOriginalID.length; r++) { const k = kindOf.get(mesh.runOriginalID[r]); const a = mesh.runIndex[r] / 3, b = mesh.runIndex[r + 1] / 3; for (let t = a; t < b; t++) tk[t] = k === undefined ? 2 : k; }
  return tk;
}
async function mergeVisible() {
  const vp = visibleParts(); if (vp.length < 2) { toast('i-merge', 'Нужно хотя бы две части'); return; }
  busy(true, 0);
  try {
    const { res, kindOf, failed } = await manifoldUnion(worldPieces(), f => busy(true, f));
    const mesh = res.getMesh(); res.delete();
    const nt = mesh.triVerts.length / 3, tk = kindFromRuns(mesh, kindOf, nt), nv = mesh.vertProperties.length / 3;
    const col = new Float32Array(nv * 3), kk = new Float32Array(nv).fill(2);
    for (let t = 0; t < nt; t++) { const k0 = Math.max(0, tk[t]), c = KIND_COLOR[k0]; for (let k = 0; k < 3; k++) { const v = mesh.triVerts[t * 3 + k]; col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; kk[v] = Math.min(kk[v], k0); } }
    const p = addBody(new Float32Array(mesh.vertProperties), new Uint32Array(mesh.triVerts), null, col, null, kk);
    for (const o of vp) { o.removed = true; applyVis(o); }
    pushUndo({ t: 'replace', part: p, old: vp });
    toast('i-merge', failed ? `Склеено, пропущено частей: ${failed}` : 'Одна цельная модель, её можно лепить');
    pulse(); sfx('whump');
  } catch (err) { console.warn(err); toast('i-merge', 'Склейка не загрузилась здесь'); }
  busy(false);
}
async function lighten() {
  const bodies = visibleParts().filter(p => p.body); if (!bodies.length) { toast('i-light', 'Нет тел для облегчения'); return; }
  busy(true, .2);
  try {
    const MS = await loadMeshopt(); let before = 0, after = 0;
    for (const p of bodies) {
      const b = p.body, ix = new Uint32Array(b.idx);
      const [ni] = MS.simplify(ix, b.pos, 3, Math.floor(ix.length / 2 / 3) * 3, .02, ['LockBorder']);
      const [remap, nu] = MS.compactMesh(ni);
      const np = new Float32Array(nu * 3), nc = new Float32Array(nu * 3), nk = new Float32Array(nu), oc = b.g.attributes.color.array, ok = b.g.attributes.aKind.array;
      for (let v = 0; v < remap.length; v++) { const t = remap[v]; if (t === 0xffffffff) continue; np.set(b.pos.subarray(v * 3, v * 3 + 3), t * 3); nc.set(oc.subarray(v * 3, v * 3 + 3), t * 3); nk[t] = ok[v]; }
      before += ix.length / 3; after += ni.length / 3;
      const q = addBody(np, ni, null, nc, null, nk); q.name = p.name;
      q.type = p.type; p.removed = true; applyVis(p);
      pushUndo({ t: 'replace', part: q, old: [p] });
    }
    toast('i-light', `Треугольников ${before} → ${after}`);
  } catch (err) { console.warn(err); toast('i-light', 'Облегчение не загрузилось здесь'); }
  busy(false);
}
async function exportGlb() {
  if (!visibleParts().length) { toast('i-down', 'Модель пустая'); return; }
  busy(true, 0);
  let geo, groups = [];
  try {                                        // 1) склеить в одну цельную модель с острыми гранями
    const { res, kindOf } = await manifoldUnion(worldPieces(), f => busy(true, f * .8));
    const withN = res.calculateNormals(0, 40); res.delete();
    const mesh = withN.getMesh(); withN.delete();
    const np = mesh.numProp, nv = mesh.vertProperties.length / np, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3);
    for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) { P[v * 3 + k] = mesh.vertProperties[v * np + k]; N[v * 3 + k] = mesh.vertProperties[v * np + 3 + k]; }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.triVerts), 1));
    for (let r = 0; r < mesh.runOriginalID.length; r++) { const k = kindOf.get(mesh.runOriginalID[r]); groups.push([mesh.runIndex[r], mesh.runIndex[r + 1] - mesh.runIndex[r], Math.max(0, k ?? 2)]); }
  } catch (err) {                              // 2) склейка недоступна — выгружаем части как есть
    console.warn(err); const pcs = worldPieces(); const all = pcs.map(q => { q.g.computeVertexNormals(); q.g.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(q.g.attributes.position.count * 2), 2)); return [q.g]; });
    geo = combine(all); geo.deleteAttribute('aLife'); let o = 0; for (const q of pcs) { groups.push([o, q.g.index.count, Math.max(0, q.kind)]); o += q.g.index.count; }
  }
  busy(true, .9);
  try {                                        // 3) облегчить без заметной потери формы
    const MS = await loadMeshopt(); const ix = geo.index.array;
    const pos = geo.attributes.position.array, out = [], ng = [];
    for (const [s, c, k] of groups) {          // облегчаем каждую часть отдельно — материалы и швы на месте
      const sl = ix.slice(s, s + c);
      const [ni] = c > 300 ? MS.simplify(sl, pos, 3, Math.floor(c * .6 / 3) * 3, .004, ['LockBorder']) : [sl];
      ng.push([out.length, ni.length, k]); for (let i = 0; i < ni.length; i++) out.push(ni[i]);
    }
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); groups = ng;
  } catch (err) { console.warn('без облегчения', err); }
  for (const [s, c, k] of groups) geo.addGroup(s, c, k);
  const mats = [0, 1, 2].map(k => new THREE.MeshStandardMaterial({ color: KIND_COLOR[k], metalness: k === 0 ? .7 : 0, roughness: k === 0 ? .5 : .7, name: ['Металл', 'Кость', 'Глина'][k] }));
  const out = new THREE.Mesh(geo, mats); out.name = '3D-кисть';
  new GLTFExporter().parse(out, async buf => {
    busy(false);
    const blob = new Blob([buf], { type: 'model/gltf-binary' }), name = 'model-3d-kist.glb';
    const dl = await Promise.race([dlP, new Promise(r => setTimeout(() => r(null), 1500))]);
    try {
      if (dl) await dl.save({ filename: name, data: blob });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
      toast('i-down', `Модель .glb, ${Math.round(buf.byteLength / 1024)} КБ`);
    } catch (err) { toast('i-down', 'Скачивание не разрешено'); }
  }, err => { busy(false); console.warn(err); toast('i-down', 'Не удалось собрать .glb'); }, { binary: true });
}

// ═══════════ 13. Интерфейс: только значки, всё остальное в меню ☰ ═══════════
const ICONS = { pipe: 'i-pipe', cable: 'i-cable', beam: 'i-beam', chan: 'i-chan', bone: 'i-bone', tent: 'i-tent', bolts: 'i-bolts', segs: 'i-segs', plates: 'i-plates', ribs: 'i-ribs', armor: 'i-armor', spine: 'i-spine', mix: 'i-mix', draw: 'i-draw', press: 'i-press', smooth: 'i-smooth', crease: 'i-crease', inflate: 'i-inflate', spikes: 'i-spikes', scales: 'i-scales', ring: 'i-ring', teeth: 'i-teeth' };
const LABEL = { draw: 'Вытянуть', press: 'Вдавить', smooth: 'Сгладить', crease: 'Складка', inflate: 'Раздуть', ring: 'Кольцо болтов' };
const svg = id => `<svg><use href="#${id}"/></svg>`;
function uiModes() {
  for (const b of document.querySelectorAll('#modes [data-mode]')) b.classList.toggle('on', b.dataset.mode === S.mode);
  $('symBtn').classList.toggle('on', S.sym); symPlane.material.uniforms.uOn.value = S.sym ? 1 : 0;
  const v = $('vars'); v.innerHTML = BR[S.mode].map(k => `<button class="btn${S.brush[S.mode] === k ? ' on' : ''}" data-b="${k}" aria-label="${LABEL[k] || NAMES[k] || k}">${svg(ICONS[k])}</button>`).join('');
}
$('modes').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) { S.mode = b.dataset.mode; uiModes(); sfx('soft'); } });
$('vars').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { S.brush[S.mode] = b.dataset.b; uiModes(); sfx('soft'); } });
$('symBtn').addEventListener('click', () => { S.sym = !S.sym; uiModes(); sfx('soft'); });
$('undo').addEventListener('click', () => doUndo(-1)); $('redo').addEventListener('click', () => doUndo(1));
$('menuBtn').addEventListener('click', () => { uiParts(); $('menu').classList.add('open'); });
$('menuClose').addEventListener('click', () => { $('menu').classList.remove('open'); uiParts(); });
function uiParts() {
  $('undo').classList.toggle('off', !undo.length); $('redo').classList.toggle('off', !redo.length);
  const host = $('parts'); if (!host) return;
  if (!$('menu').classList.contains('open')) { host.textContent = ''; return; }   // закрытое меню не держит строки
  const L = live();
  host.innerHTML = L.length ? '' : '<p>Пока пусто</p>';
  for (const p of L) {
    const row = document.createElement('div'); row.className = 'row';
    const nm = document.createElement('span'); nm.textContent = p.name;
    const mk = (icon, label, fn, on) => { const b = document.createElement('button'); b.className = 'btn' + (on ? ' on' : ''); b.setAttribute('aria-label', label); b.innerHTML = svg(icon); b.onclick = fn; return b; };
    row.append(nm,
      mk(p.visible ? 'i-eye' : 'i-eyeoff', 'Показать или спрятать', () => { p.visible = !p.visible; p.solo = false; applyVis(p); uiParts(); }),
      mk('i-solo', 'Оставить одну', () => { const was = p.solo; for (const q of live()) { q.solo = false; q.visible = was ? true : q === p; applyVis(q); } p.solo = !was; uiParts(); }, p.solo),
      mk('i-trash', 'Удалить', () => { p.removed = true; applyVis(p); pushUndo({ t: 'del', part: p }); }));
    host.append(row);
  }
}
$('aBody').addEventListener('click', () => { const n = live().filter(p => p.body).length; const p = sphereBody(new V3(n ? (n % 2 ? 1.6 : -1.6) * Math.ceil(n / 2) : 0, 0, 0), .8); pushUndo({ t: 'add', part: p }); $('menu').classList.remove('open'); frameAll(); });
$('aMerge').addEventListener('click', () => { $('menu').classList.remove('open'); mergeVisible(); });
$('aLight').addEventListener('click', () => { $('menu').classList.remove('open'); lighten(); });
$('aGlb').addEventListener('click', () => { $('menu').classList.remove('open'); exportGlb(); });
$('aFrame').addEventListener('click', () => { $('menu').classList.remove('open'); frameAll(); });
$('aClear').addEventListener('click', () => { const L = live(); for (const p of L) { p.removed = true; applyVis(p); } const b = sphereBody(null, 1); pushUndo({ t: 'replace', part: b, old: L }); $('menu').classList.remove('open'); frameAll(); });
$('aSound').addEventListener('click', e => { S.sound = !S.sound; const b = e.currentTarget; b.querySelector('use').setAttribute('href', S.sound ? '#i-sound' : '#i-mute'); b.querySelector('span').textContent = S.sound ? 'Звук включён' : 'Звук выключен'; });

// ползунок размера (вертикальный, без цифр)
const sz = $('size'), knob = sz.querySelector('i');
function uiSize() { const h = sz.clientHeight; knob.style.top = (h - 20 - S.size * (h - 40)) + 'px'; const d = 14 + S.size * 20; knob.style.width = knob.style.height = d + 'px'; knob.style.margin = `${-d / 2}px 0 0 ${-d / 2}px`; }
const sizeFrom = e => { const r = sz.getBoundingClientRect(); S.size = THREE.MathUtils.clamp(1 - (e.clientY - r.top - 20) / (r.height - 40), 0, 1); uiSize(); };
sz.addEventListener('pointerdown', e => { sz.setPointerCapture(e.pointerId); sizeFrom(e); e.stopPropagation(); });
sz.addEventListener('pointermove', e => { if (sz.hasPointerCapture(e.pointerId)) sizeFrom(e); });

addEventListener('keydown', e => {
  if (e.target.closest?.('#menu')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); doUndo(e.shiftKey ? 1 : -1); }
  else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doUndo(1); }
  else if (k === '[' || k === ']') { S.size = THREE.MathUtils.clamp(S.size + (k === ']' ? .08 : -.08), 0, 1); uiSize(); }
  else if (k === 'x') { S.sym = !S.sym; uiModes(); }
  else if ('1234'.includes(k) && k) { S.mode = ['curve', 'kit', 'sculpt', 'stamp'][+k - 1]; uiModes(); }
});

let toastT = 0;
function toast(icon, text) { const t = $('toast'); t.innerHTML = svg(icon); const s = document.createElement('span'); s.textContent = text; t.append(s); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function busy(on, f = 0) { $('busy').classList.toggle('show', on); $('busy').querySelector('b').textContent = on ? Math.round(f * 100) + '%' : ''; }

// подсказка-палец: исчезает после первого мазка или через 8 секунд и больше не возвращается
let hintShown = false;
function hideHint(forever) { $('hint').classList.remove('show'); if (forever) try { localStorage.setItem('b3d-hint', '1'); } catch (_) { /* хранилище закрыто — подсказка просто не запомнится */ } }
function firstDone() { if (!firstAction) { firstAction = true; hideHint(true); } }

// ═══════════ 14. Кадр: время, жизнь сцены, качество ═══════════
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Q.pr); renderer.setSize(innerWidth, innerHeight, false); sizeTarget(); uiSize();
}
addEventListener('resize', resize);
let drawnCount = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) AC?.suspend(); else { AC?.resume(); clock.getDelta(); } });   // свёрнутая вкладка: тишина и пауза
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  U.uTime.value = t;
  updateCamera(dt, t);
  updateGrow(t);
  for (const p of parts) if (p.body) p.body.flush();
  // свет живёт в своём темпе: ключ медленно дышит, контровой пульсирует, вспышка на действие гаснет
  pulseT = Math.max(0, pulseT - dt * 2.2);
  key.intensity = 2.5 + Math.sin(t * .37) * .15 + Math.sin(t * 2.9) * .03;
  rim.intensity = 7.5 + Math.sin(t * 1.1) * 1.8 + pulseT * 10;
  rim.position.x = 2.6 + Math.sin(t * .23) * .6;
  ringMat.opacity = .55 + Math.sin(t * 6) * .2;
  if (hoverXY && !G && S.mode !== 'stamp') {
    const h = pick(hoverXY[0], hoverXY[1], S.mode === 'sculpt');
    if (h) showCursor(h.point, h.normal, S.mode === 'sculpt' ? sizeOf() * 2.4 : (S.mode === 'curve' ? sizeOf() * .5 : sizeOf() * .6)); else hideCursor();
    hoverXY = null;
  }
  post.material.uniforms.uPulse.value = pulseT;
  if (Q.post) {
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    post.material.uniforms.tSrc.value = rt.texture;
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  } else renderer.render(scene, camera);
  // автокачество: медленно — меньше пикселей; быстро — возвращаем
  if (Q.lock) { /* замер ботом: качество закреплено */ } else if (dt > .026) { Q.slowT += dt; Q.fastT = 0; } else { Q.fastT += dt; Q.slowT = Math.max(0, Q.slowT - dt * .5); }
  if (Q.slowT > 2 && Q.pr > .75) { Q.cap = Q.pr; Q.pr = Math.max(.75, Q.pr - .25); Q.slowT = 0; resize(); }
  else if (Q.fastT > 20 && Q.pr + .25 < Q.cap && Q.pr < Math.min(devicePixelRatio || 1, MAXP)) { Q.pr += .25; Q.fastT = 0; resize(); }   // вверх только ниже уровня, где уже тормозило
  drawnCount++;
}

// ═══════════ 15. Старт: лёгкий первый кадр → тело → тяжёлые шейдеры ступенями ═══════════
makeRenderer(); resize(); uiModes(); uiSize(); uiParts();
updateCamera(1, 0); requestAnimationFrame(frame);
setTimeout(() => {
  const p = sphereBody(null, 1);
  for (const b of BATCH) { b.m.visible = true; }
  try { if (!localStorage.getItem('b3d-hint')) { $('hint').classList.add('show'); hintShown = true; setTimeout(() => hideHint(false), 8000); } } catch (_) { $('hint').classList.add('show'); setTimeout(() => hideHint(false), 8000); }
  // прогрев: все тяжёлые программы собираем заранее, потом включаем их и пост-обработку
  const warm = new THREE.Scene(); warm.add(hemi.clone(), key.clone(), rim.clone());
  const wb = new THREE.Mesh(p.body.g, MAT[2]); warm.add(wb);
  const wm = new THREE.BatchedMesh(2, 2000, 6000, MAT[0]); wm.addInstance(wm.addGeometry(DET.bolt)); wm.setColorAt(0, new THREE.Color(1, 1, 1)); warm.add(wm);
  const wo = new THREE.BatchedMesh(2, 2000, 6000, MAT[1]); wo.addInstance(wo.addGeometry(DET.cup)); wo.setColorAt(0, new THREE.Color(1, 1, 1)); warm.add(wo);
  const wc = cursor[0].clone(); wc.visible = true; warm.add(wc, new THREE.Mesh(pvGeo, PREVIEW));
  const go = () => { renderer.compile(postScene, postCam); for (const q of parts) if (q.body) q.body.mesh.material = MAT[2]; Q.post = true; wm.dispose(); wo.dispose(); };
  (renderer.compileAsync ? renderer.compileAsync(warm, camera) : Promise.resolve(renderer.compile(warm, camera))).then(go, go);
}, 30);


// служебный вход для ботов-проверщиков (не влияет на игру)
window.__b3d = { parts, S, CAM, Q, get renderer() { return renderer; }, setMode: (m, b) => { S.mode = m; if (b) S.brush[m] = b; uiModes(); }, merge: mergeVisible, exportGlb, lighten, frames: () => drawnCount, lost: () => lostCount, frameAll, undo: () => doUndo(-1), redo: () => doUndo(1), tris: () => renderer.info.render.triangles, calls: () => renderer.info.render.calls };
