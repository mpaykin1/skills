/* «Афтерлайт хоррор» — подключаемый слой атмосферы для игр на Three.js (r150+).
 * Приёмы взяты из эталонов владельца: Башни 1–3 и Затопленный город (см. references/PRIEMY.md).
 * Подключение:
 *   const AH = AfterlightHorror.apply(THREE, renderer, scene, camera, { mood:'pool', lamps:[...], windows:[...] });
 *   в цикле вместо renderer.render(scene, camera):   AH.render(dt);
 * Всё живёт в своей функции (не трогает глобальные t, P, g...), игра работает как прежде:
 * слой только добавляет объекты, дописывает в материалы и рисует кадр через пост-обработку.
 */
(function (root) {
  'use strict';

  // ---------- настроения: цвета и сила (из эталонов) ----------
  const MOODS = {
    tower:  { sky: [0x2b4559, 0x08131f], fog: 0x182b39, fogD: .028, hemi: [0xa0b4cc, 0x242731, .58], moon: [0x9dd0ff, 1.9], lamp: 0xffa961, exp: .95, grime: .9, wet: .7, moss: .5, caust: 0, mist: .25, rain: 1 },
    flood:  { sky: [0x26394a, 0x050d15], fog: 0x263745, fogD: .016, hemi: [0xb3c8d4, 0x4b4a40, .9], moon: [0xb6d6ed, 1.35], lamp: 0xffb37a, exp: 1.03, grime: 1, wet: 1, moss: .7, caust: .35, mist: .45, rain: 1 },
    abyss:  { sky: [0x0d3346, 0x03121c], fog: 0x082431, fogD: .045, hemi: [0x77a7ae, 0x30241e, .91], moon: [0x4ca5d7, 1.6], lamp: 0xffa668, exp: 1.08, grime: .8, wet: .6, moss: .8, caust: .6, mist: .6, rain: 0 },
    pool:   { sky: [0x2a4352, 0x07121b], fog: 0x15252f, fogD: .034, hemi: [0x9fb9c6, 0x262829, .62], moon: [0xa6d8f2, 1.7], lamp: 0xffb070, exp: 1.2, grime: 1, wet: .9, moss: .6, caust: .55, mist: .3, rain: .6 },
    greenhouse: { sky: [0x2f4a55, 0x0a1418], fog: 0x1e3134, fogD: .026, hemi: [0xa7c4bc, 0x2b2a22, .7], moon: [0xb9e2e8, 1.6], lamp: 0xffb878, exp: 1.0, grime: .8, wet: .8, moss: 1, caust: .2, mist: .55, rain: 1 }
  };

  const isPhone = () => (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) || (typeof innerWidth !== 'undefined' && Math.min(innerWidth, innerHeight) < 600);

  // общий GLSL-шум (без pow от минуса: безопасно для iPhone)
  const NOISE = `
float ahH(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float ahN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ahH(i),ahH(i+vec3(1,0,0)),f.x),mix(ahH(i+vec3(0,1,0)),ahH(i+vec3(1,1,0)),f.x),f.y),mix(mix(ahH(i+vec3(0,0,1)),ahH(i+vec3(1,0,1)),f.x),mix(ahH(i+vec3(0,1,1)),ahH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ahH2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float ahN2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(ahH2(i),ahH2(i+vec2(1,0)),f.x),mix(ahH2(i+vec2(0,1)),ahH2(i+1.),f.x),f.y);}
`;

  // =====================================================================================
  // 1. ТЕКСТУРЫ КОДОМ НА ВИДЕОКАРТЕ (М2): печём 1 раз, rgb = цвет-множитель (среднее ≈ .5), a = высота
  // =====================================================================================
  const BAKE = {
    // N(kx,ky,o): бесшовный шум с целыми частотами kx,ky (o — сдвиг зерна)
    stone: `vec2 q=uv*4.;vec2 i=floor(q),f=fract(q);float d1=9.,d2=9.;float id=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;vec2 w=mod(c,4.);vec2 o=g+.12+.76*vec2(hh(w+seed),hh(w+seed+7.))-f;float d=length(o*vec2(1.,1.25));if(d<d1){d2=d1;d1=d;id=hh(w+seed+19.);}else if(d<d2)d2=d;}
      float edge=d2-d1;float mortar=1.-smoothstep(.03,.09,edge+(N(24.,24.,1.)-.5)*.05);
      float chip=smoothstep(.62,.8,N(9.,9.,id*7.))*(1.-mortar);
      vec3 st=mix(vec3(.47,.44,.38),vec3(.62,.57,.5),id)*(.85+.3*N(14.,14.,2.));st=mix(st,vec3(.36,.37,.35),chip*.5);
      col=mix(st,vec3(.3,.32,.3),mortar);h=(1.-mortar)*(.75+.25*N(30.,30.,3.))-chip*.25;`,
    plaster: `float n=N(3.,3.,1.)*.6+N(9.,9.,2.)*.3+N(27.,27.,3.)*.1;float flake=smoothstep(.52,.56,n);
      vec2 b=uv*vec2(4.,8.);b.x+=floor(b.y)*.5;vec2 bf=fract(b);float brick=smoothstep(.03,.08,min(min(bf.x,1.-bf.x),min(bf.y,1.-bf.y)));
      vec3 pl=mix(vec3(.66,.63,.56),vec3(.8,.77,.7),N(6.,6.,4.))*(.9+.2*N(40.,40.,5.));
      vec3 br=mix(vec3(.33,.31,.29),mix(vec3(.5,.37,.3),vec3(.62,.46,.36),hh(mod(floor(b),vec2(4.,8.)))),brick);
      float rim=smoothstep(.5,.56,n)-smoothstep(.56,.62,n);
      col=mix(pl,br,flake);col*=1.-.35*rim;h=mix(.85+.1*N(50.,50.,6.),.35*brick,flake)+rim*.1;`,
    tile: `vec2 q=uv*8.;vec2 i=floor(q),f=fract(q);float gr=smoothstep(.02,.06,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
      float t=hh(mod(i,8.)+seed);float miss=step(.93,t);float crack=1.-smoothstep(.0,.02,abs(N(13.,13.,t)*1.4-.7+(f.x-f.y)*.08));
      vec3 tc=mix(vec3(.62,.72,.72),vec3(.76,.82,.8),t)*(.94+.12*N(60.,60.,1.));
      float stain=smoothstep(.45,.8,N(6.,2.,3.));tc=mix(tc,tc*vec3(.75,.68,.55),stain*.6);
      vec3 under=vec3(.35,.33,.3)*(.8+.4*N(30.,30.,2.));
      col=mix(vec3(.38,.38,.35),tc,gr);col=mix(col,under,miss);col*=1.-crack*.5*gr;h=gr*(1.-miss)*.9+.05-crack*.2;`,
    rust: `float n=N(3.,3.,1.)*.55+N(7.,7.,2.)*.3+N(21.,21.,3.)*.15;float streak=N(18.,2.,4.);
      float r=smoothstep(.5,.68,n+streak*.25-.1);float pit=smoothstep(.72,.8,N(55.,55.,5.))*r;
      vec3 paint=mix(vec3(.42,.5,.5),vec3(.55,.6,.58),N(5.,5.,6.));vec3 ru=mix(vec3(.34,.2,.13),vec3(.6,.36,.2),N(30.,30.,7.));
      col=mix(paint,ru,r);col=mix(col,vec3(.25,.15,.1),pit);col*=1.-.25*smoothstep(.55,.9,streak)*(1.-r);h=1.-r*.3-pit*.4;`,
    wood: `vec2 q=uv*vec2(1.,6.);float board=floor(q.y);float g=N(40.,12.,board*7.)*.6+N(120.,36.,board)*.4;
      float seam=smoothstep(.0,.04,min(fract(q.y),1.-fract(q.y)));vec3 w=mix(vec3(.3,.2,.13),vec3(.55,.4,.28),g)*(.8+.4*hh(vec2(board,seed)));
      col=w*seam+vec3(.12,.09,.07)*(1.-seam);h=seam*(.6+.4*g);`
  };

  function bakeTexture(THREE, renderer, kind, { size = 512, seed = 1 } = {}) {
    const body = BAKE[kind] || BAKE.stone;
    const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false });
    rt.texture.colorSpace = THREE.NoColorSpace;
    // бесшовность: шум периодический (сетка шума повторяется на границе квадрата)
    const mat = new THREE.ShaderMaterial({
      uniforms: { seed: { value: seed * 13.37 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;varying vec2 vUv;uniform float seed;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float N(float kx,float ky,float o){vec2 k=vec2(kx,ky);vec2 p=vUv*k;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,k),b=mod(i+1.,k);float s=seed+o*1.618;
  return mix(mix(hh(a+s),hh(vec2(b.x,a.y)+s),f.x),mix(hh(vec2(a.x,b.y)+s),hh(b+s),f.x),f.y);}
void main(){vec2 uv=vUv;vec3 col=vec3(.5);float h=.5;${body}
  gl_FragColor=vec4(clamp(col,0.,1.),clamp(h,0.,1.));}`,
      depthTest: false, depthWrite: false
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false;
    const sc = new THREE.Scene(); sc.add(q);
    const cam = new THREE.Camera();
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(prev);
    mat.dispose(); q.geometry.dispose();
    return rt;
  }

  // =====================================================================================
  // 2. СЛОЙ ПОГОДЫ В МАТЕРИАЛАХ ИГРЫ (М4, М5, Н3, Н5, Н9): грязь, подтёки, мокрость, линия воды, мох,
  //    текстура и рельеф по мировым координатам (UV игры не нужны), каустики у воды, низкий туман.
  // =====================================================================================
  function patchMaterial(mat, U, opt = {}) {
    if (!mat || !(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial || mat.isMeshPhongMaterial)) return;
    mat.userData.ahU = U; // повторный apply: новые переменные, перекомпиляция
    if (mat.userData.ahPatched) { mat.needsUpdate = true; return; }
    mat.userData.ahPatched = true;
    const std = !!mat.isMeshStandardMaterial;
    const texKind = opt.tex || mat.userData.ahTex || null;
    const local = !!(opt.local || mat.userData.ahLocal);
    const prevCompile = mat.onBeforeCompile; const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    mat.onBeforeCompile = (sh, r) => {
      if (prevCompile) prevCompile.call(mat, sh, r);
      const U2 = mat.userData.ahU || U; const hasTex = !!(texKind && U2['ahT_' + texKind]);
      for (const k of Object.keys(U2)) if (k !== '__id') sh.uniforms[k] = U2[k];
      if (texKind && U2['ahT_' + texKind]) { sh.uniforms.ahTex = U2['ahT_' + texKind]; sh.uniforms.ahTexScale = { value: opt.scale || mat.userData.ahScale || 1.4 }; }
      sh.vertexShader = 'varying vec3 vAhW;varying vec3 vAhN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 ahWP=vec4(transformed,1.);
  ${local ? '' : '#ifdef USE_INSTANCING\n ahWP=instanceMatrix*ahWP;\n#endif\n ahWP=modelMatrix*ahWP;'}
  vAhW=ahWP.xyz; vAhN=normalize(mat3(modelMatrix)*objectNormal);`);
      let fs = sh.fragmentShader;
      const head = `varying vec3 vAhW;varying vec3 vAhN;uniform vec4 ahWaterBox;uniform float ahGrime,ahWet,ahMoss,ahFloorY,ahWaterY,ahCaust,ahMist,ahTime,ahOn;uniform vec3 ahMistCol;
${hasTex ? 'uniform sampler2D ahTex;uniform float ahTexScale;' : ''}
${NOISE}
float ahWetK=0.,ahHgt=0.,ahFw=0.;
`;
      fs = head + fs;
      // цвет: текстура трипланаром + погода
      fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
if(ahOn>.5){
 vec3 p=vAhW; vec3 an=abs(normalize(vAhN)); ahFw=length(fwidth(p));
 float vert=1.-an.y;
 ${hasTex ? `vec3 bw=pow(an,vec3(4.));bw/=(bw.x+bw.y+bw.z+1e-4);
 vec4 tx=texture2D(ahTex,p.zy/ahTexScale)*bw.x+texture2D(ahTex,p.xz/ahTexScale)*bw.y+texture2D(ahTex,p.xy/ahTexScale)*bw.z;
 diffuseColor.rgb*=mix(vec3(1.),tx.rgb*1.9,.6); ahHgt=tx.a;` : ''}
 float fine=1.-smoothstep(.02,.09,ahFw*24.);
 float macro=ahN(p*1.6)*.62+ahN(p*6.)*.27+ahN(p*24.)*.11*fine;
 float trail=ahN(p*vec3(8.2,.45,8.2))*ahN(p*vec3(2.,1.4,2.));
 diffuseColor.rgb*=mix(1.,.70+.44*macro+.18*smoothstep(.23,.61,macro),ahGrime);
 diffuseColor.rgb*=1.-.24*smoothstep(.30,.61,trail)*vert*ahGrime;
 float h=p.y-ahFloorY; float damp=1.-smoothstep(0.,.5,h);
 float wl=(1.-smoothstep(.005,.04,abs(p.y-ahWaterY)))*vert;
 float floorWet=step(.7,an.y)*smoothstep(.35,0.,h)*smoothstep(.35,.7,ahN(p*vec3(.9,1.,.9)+3.));
 ahWetK=clamp(ahWet*max(damp*vert*.8,floorWet),0.,1.);
 diffuseColor.rgb*=1.-ahWet*(.2*damp*vert+.14*wl)-.22*ahWetK;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.92,.76),ahMoss*.45*smoothstep(.32,.58,trail+.15*damp)*smoothstep(1.8,0.,h));
 float g=(ahN(p*103.)-.5)*.69+(ahN(p*257.+7.)-.5)*.31; diffuseColor.rgb*=1.+g*.22*(1.-smoothstep(.002,.009,ahFw));
}`);
      if (std) fs = fs.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if(ahOn>.5){ roughnessFactor=mix(roughnessFactor,roughnessFactor*.28+.04,ahWetK); ${hasTex ? 'roughnessFactor=clamp(roughnessFactor+(.5-ahHgt)*.25,.05,1.);' : ''} }`);
      if (hasTex) fs = fs.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(ahOn>.5){ float H=ahHgt*.012*(1.-smoothstep(.004,.02,ahFw))*(1.-.6*ahWetK);
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1)*faceDirection;
 vec3 gr=sign(det)*(dFdx(H)*r1+dFdy(H)*r2); if(abs(det)>1e-11) normal=normalize(abs(det)*normal-gr); }`);
      // каустики: свет от воды пляшет на стенах у воды (Н5)
      fs = fs.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(ahOn>.5&&ahCaust>0.){ vec3 p=vAhW; float vv=1.-abs(normalize(vAhN).y); vec2 wq=max(vec2(ahWaterBox.x,ahWaterBox.z)-p.xz,p.xz-vec2(ahWaterBox.y,ahWaterBox.w)); float inBox=1.-smoothstep(0.,1.8,max(wq.x,wq.y)); float band=inBox*vv*smoothstep(-1.4,-.1,p.y-ahWaterY)*(1.-smoothstep(.05,1.3,p.y-ahWaterY));
 vec2 q=p.xz*1.7+vec2(p.y*.6,-p.y*.4); float t=ahTime*.55;
 float c1=abs(sin(q.x*2.3+sin(q.y*1.9+t)+t*.8)+sin(q.y*2.7+sin(q.x*1.6-t*.9)-t*.6));
 float c2=abs(sin(q.x*3.9-sin(q.y*3.1-t*1.1))+sin(q.y*3.3+sin(q.x*2.8+t*1.2)));
 float c=pow(max(0.,1.-min(c1,c2)*.55),6.);
 totalEmissiveRadiance+=vec3(.3,.55,.6)*c*band*ahCaust*.3; }`);
      // низкий туман у пола/воды (Н9) поверх обычного тумана
      fs = fs.replace('#include <fog_fragment>', `#include <fog_fragment>
if(ahOn>.5&&ahMist>0.){ float d=length(vAhW-cameraPosition); float m=ahMist*exp(-max(vAhW.y-ahFloorY,0.)*1.7)*(1.-exp(-d*.09))*(.75+.25*ahN(vAhW*.35+vec3(ahTime*.05,0.,ahTime*.03)));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,ahMistCol,clamp(m,0.,.8)); }`);
      sh.fragmentShader = fs;
    };
    mat.customProgramCacheKey = () => prevKey() + '|ah1-' + ((mat.userData.ahU || U).__id || 0) + (texKind && (mat.userData.ahU || U)['ahT_' + texKind] ? texKind : '') + (local ? 'L' : '');
    mat.needsUpdate = true;
  }

  // =====================================================================================
  // 3. ОБЪЕКТЫ АТМОСФЕРЫ
  // =====================================================================================
  function makeSky(THREE, U, mood) {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { ahTime: U.ahTime, flash: U.ahFlash, low: { value: new THREE.Color(mood.sky[0]) }, high: { value: new THREE.Color(mood.sky[1]) }, moon: { value: new THREE.Vector3(-.33, .34, -1).normalize() } },
      vertexShader: 'varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 dir;uniform float ahTime,flash;uniform vec3 low,high,moon;${NOISE}
void main(){vec3 d=normalize(dir);float y=d.y;vec2 q=d.xz*5./(.44+max(.05,y))+vec2(ahTime*.012,0.);
float c=.53*ahN2(q)+.25*ahN2(q*2.4)+.15*ahN2(q*5.1)+.07*ahN2(q*10.);
vec3 base=mix(low,high,smoothstep(-.05,.75,y));base*=mix(.42,1.,smoothstep(.31,.65,c));
float mn=max(0.,dot(d,moon));base+=vec3(.38,.5,.61)*pow(mn,70.)*.6+vec3(.12,.17,.21)*pow(mn,6.)*.3*c;
base+=vec3(.5,.6,.75)*flash*(.35+.65*smoothstep(.3,.7,c));
gl_FragColor=vec4(base,1.);}`
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), m);
    s.name = 'AH небо'; s.frustumCulled = false; s.renderOrder = -1000;
    return s;
  }

  function makeRain(THREE, U, count, area) {
    const pos = new Float32Array(count * 6), seed = new Float32Array(count * 8);
    for (let i = 0; i < count; i++) {
      const s = [Math.random(), Math.random(), Math.random(), .18 + Math.random() * .46, 2.9 + Math.random() * 2.3];
      for (let e = 0; e < 2; e++) { seed.set([s[0], s[1], s[2], e], (i * 2 + e) * 4); }
      // скорость и длина — во втором атрибуте
    }
    const sp = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { const L = .18 + Math.random() * .46, v = 6 + Math.random() * 4; sp.set([L, v], i * 4); sp.set([L, v], i * 4 + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    g.setAttribute('aSp', new THREE.BufferAttribute(sp, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true,
      uniforms: Object.assign({ ahTime: U.ahTime, amin: { value: new THREE.Vector3(...(area ? area.min : [-1e5, -1e5, -1e5])) }, amax: { value: new THREE.Vector3(...(area ? area.max : [1e5, 1e5, 1e5])) }, rainK: U.ahRain }, THREE.UniformsLib.fog),
      vertexShader: `attribute vec4 aSeed;attribute vec2 aSp;uniform float ahTime,rainK;uniform vec3 amin,amax;varying float vA;
#include <fog_pars_vertex>
void main(){float S=16.,H=12.;vec3 c=cameraPosition;
vec2 xz=mod(aSeed.xy*S-c.xz,S)-S*.5+c.xz;float y=mod(aSeed.z*H-ahTime*aSp.y,H)+c.y-H*.4;
float wind=sin(ahTime*.22+aSeed.x*6.)*.09;vec3 p=vec3(xz.x+y*.13,y,xz.y);
if(aSeed.w>.5)p+=vec3(-.13*aSp.x+wind,-aSp.x,0.)*1.;
float inside=step(amin.x,p.x)*step(p.x,amax.x)*step(amin.y,p.y)*step(p.y,amax.y)*step(amin.z,p.z)*step(p.z,amax.z);
float keep=step(fract(aSeed.x*91.7),rainK);
vA=inside*keep;vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `varying float vA;
#include <fog_pars_fragment>
void main(){if(vA<.5)discard;gl_FragColor=vec4(.62,.72,.82,.28);
#include <fog_fragment>
gl_FragColor.a*=1.-fogFactor;}`
    });
    const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.name = 'AH дождь';
    return l;
  }

  function makeShaft(THREE, U, { from, to, radius = 1, top = .06, kind = 'cone', color = 0xffc58a, power = 1, fan = 0, blades = 5 }) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b);
    const seg = kind === 'window' ? 4 : 24;
    const g = new THREE.CylinderGeometry(top, radius, len, seg, 1, true);
    g.translate(0, -len / 2, 0); // вершина в 0, вниз по -Y
    if (kind === 'window') g.rotateY(Math.PI / 4);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { ahTime: U.ahTime, col: { value: new THREE.Color(color) }, power: { value: power }, len: { value: len }, fan: { value: fan }, blades: { value: blades }, ahLamp: U.ahLampK, scare: U.ahScare },
      vertexShader: `varying vec3 vL;varying vec3 vW;varying vec3 vN;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform float ahTime,power,len,fan,blades,ahLamp,scare;uniform vec3 col;varying vec3 vL;varying vec3 vW;varying vec3 vN;${NOISE}
void main(){float v=clamp(-vL.y/len,0.,1.);vec3 V=normalize(cameraPosition-vW);float edge=smoothstep(.02,.4,abs(dot(normalize(vN),V)));
float dust=.55+.45*ahN(vW*1.3+vec3(0.,-ahTime*.12,ahTime*.07))*ahN(vW*3.1+vec3(ahTime*.05,0.,0.));
float ang=atan(vL.x,vL.z);float streak=.45+.55*ahN(vec3(ang*7.,v*1.2-ahTime*.03,1.7))*ahN(vec3(ang*17.,v*.6,5.3));
float a=power*edge*pow(1.-v,1.3)*smoothstep(0.,.06,v)*dust*streak;
if(fan>0.){a*=.25+.75*smoothstep(-.15,.35,sin(ang*blades+ahTime*fan));}
float dc=length(cameraPosition-vW);a*=smoothstep(.5,3.2,dc);a*=mix(1.,ahLamp,.85)*(1.-.7*scare);
gl_FragColor=vec4(col*a*.3,1.);}`
    });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'AH луч'; mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
    mesh.renderOrder = 10;
    return mesh;
  }

  function makeDust(THREE, U, count, centers) {
    const p = new Float32Array(count * 3), s = new Float32Array(count);
    for (let i = 0; i < count; i++) { const c = centers[i % centers.length]; p.set([c[0] + (Math.random() - .5) * c[3] * 2, c[1] + (Math.random() - .5) * c[3] * 1.6, c[2] + (Math.random() - .5) * c[3] * 2], i * 3); s[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { ahTime: U.ahTime, lamps: U.ahLampPos, lampCol: U.ahLampCol, px: U.ahPx },
      vertexShader: `attribute float aS;uniform float ahTime,px;uniform vec4 lamps[4];varying float vB;
void main(){vec3 q=position;float t=ahTime*(.15+aS*.2);q+=vec3(sin(t+aS*40.)*.25,sin(t*.7+aS*17.)*.18,cos(t*.9+aS*29.)*.25);
float b=.08;for(int i=0;i<4;i++){float d=distance(q,lamps[i].xyz);b+=lamps[i].w*exp(-d*d*.35);}
vB=b*(.5+.5*sin(ahTime*1.7+aS*60.));vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.012+aS*.02)*px/-mv.z,1.,6.);}`,
      fragmentShader: `varying float vB;void main(){vec2 c=gl_PointCoord-.5;float a=exp(-dot(c,c)*14.);gl_FragColor=vec4(vec3(1.,.86,.66)*a*vB*.55,1.);}`
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.name = 'AH пыль'; return pts;
  }

  function glowTexture(THREE) {
    // ореол рисуется шейдером на маленькой цели не нужен — делаем Sprite с ShaderMaterial
    return null;
  }

  function makeGlow(THREE, U, pos, color, size) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { col: { value: new THREE.Color(color) }, k: U.ahLampK, scare: U.ahScare },
      vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 col;uniform float k,scare;varying vec2 v;void main(){float d=length(v);float a=(exp(-d*7.)*1.1+exp(-d*2.6)*.25)*(1.-smoothstep(.7,1.,d));gl_FragColor=vec4(col*a*k*(1.-.8*scare),1.);}'
    });
    const g = new THREE.PlaneGeometry(size, size);
    const me = new THREE.Mesh(g, m); me.position.set(...pos); me.name = 'AH ореол'; me.renderOrder = 11; return me;
  }

  function makePuddle(THREE, U, { x, y, z, r = 1.2, sx = 1, sz = 1, seed = 1, full = false }) {
    const g = new THREE.PlaneGeometry(r * 2 * sx, r * 2 * sz, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2,
      uniforms: Object.assign({ ahTime: U.ahTime, lamps: U.ahLampPos, lampCol: U.ahLampCol, moonDir: U.ahMoonDir, skyLow: U.ahSkyLow, skyHigh: U.ahSkyHigh, rainK: { get value() { return U.ahRain.value * U.ahDrip.value; } }, seed: { value: seed }, flash: U.ahFlash, full: { value: full ? 1 : 0 }, deep: { value: new THREE.Color(full ? 0x0a2a30 : 0x03070a) } }, THREE.UniformsLib.fog),
      vertexShader: `varying vec3 wp;varying vec2 vUv;
#include <fog_pars_vertex>
void main(){vUv=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform float ahTime,rainK,seed,flash;uniform vec3 deep;uniform vec4 lamps[4];uniform vec3 lampCol[4];uniform vec3 moonDir,skyLow,skyHigh;varying vec3 wp;varying vec2 vUv;${NOISE}
#include <fog_pars_fragment>
float ring(vec2 p){vec2 cell=p*2.7,i=floor(cell),f=fract(cell);float res=0.;for(int j=0;j<=1;j++)for(int k=0;k<=1;k++){vec2 off=vec2(float(j)*(f.x<.5?-1.:1.),float(k)*(f.y<.5?-1.:1.)),id=i+off;
 float s=ahH2(id+31.7);vec2 c=vec2(ahH2(id+7.),ahH2(id-12.));float per=1.3+s*1.8;float age=mod(ahTime+ahH2(id+17.)*per,per);float dist=length(f-off-c)/2.7;float dl=dist-(.32+.24*ahH2(id+51.))*age;
 float env=exp(-pow(dl/.02,2.)-age*3.2)*smoothstep(0.,.055,age)*(1.-smoothstep(.49,.78,age));res+=env*cos(dl*115.)*step(.37,s);}return res;}
uniform float full;
void main(){float edge=length(vUv)+(ahN2(vUv*2.3+seed)-.5)*.55+(ahN2(vUv*7.+seed)-.5)*.12;float a=full>.5?1.:1.-smoothstep(.62,.86,edge);if(a<.01)discard;
vec2 p=wp.xz;float e=.0006;float r0=ring(p)*rainK;vec2 gr=vec2(ring(p+vec2(e,0.))-r0,ring(p+vec2(0.,e))-r0)/e*.0011*rainK;
gr+=vec2(sin(p.x*7.+ahTime*1.3),cos(p.y*6.-ahTime*1.1))*.004;
vec3 N=normalize(vec3(-gr.x,1.,-gr.y));vec3 V=normalize(cameraPosition-wp);float nv=max(0.,dot(N,V));float fr=.02+.98*pow(1.-nv,5.);
vec3 R=reflect(-V,N);vec3 sky=mix(skyLow,skyHigh,smoothstep(0.,.7,R.y))*1.3+vec3(.6,.7,.8)*flash;
vec3 C=mix(deep*(1.+.5*sin(ahTime*.3+wp.x)),sky,fr*.85+.08);
for(int i=0;i<4;i++){vec3 ld=lamps[i].xyz-wp;float d2=dot(ld,ld);vec3 l=normalize(ld),h=normalize(l+V);
 vec2 al=normalize(l.xz+1e-4),cr=vec2(-al.y,al.x);vec3 T=h-N*dot(N,h);float lx=dot(T.xz,cr),ly=dot(T.xz,al);
 float br=smoothstep(.35,.88,ahN2(vec2(dot(p,cr)*8.7,dot(p,al)*25.3)+vec2(-ahTime*.13,ahTime*.08)))*.6+.4;
 C+=lampCol[i]*lamps[i].w*exp(-.5*pow(lx/.06,2.)-.5*pow(ly/.23,2.))/(1.+d2*.12)*br*pow(max(0.,dot(N,h)),5.)*1.4;}
{vec3 h=normalize(moonDir+V);vec2 al=normalize(moonDir.xz+1e-4),cr=vec2(-al.y,al.x);vec3 T=h-N*dot(N,h);float lx=dot(T.xz,cr),ly=dot(T.xz,al);
 C+=vec3(.6,.75,.86)*exp(-.5*pow(lx/.045,2.)-.5*pow(ly/.18,2.))*pow(max(0.,dot(N,h)),5.)*.5;}
gl_FragColor=vec4(C,full>.5?.94:a*.92);
#include <fog_fragment>
}`
    });
    const me = new THREE.Mesh(g, m); me.position.set(x, y + .004, z); me.name = 'AH лужа'; me.renderOrder = 2; return me;
  }

  function makeBolt(THREE) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd8e4ff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    l.frustumCulled = false; l.name = 'AH молния'; l.renderOrder = -999;
    l.userData.shape = (cam) => {
      const a = g.attributes.position; let n = 0;
      const ang = Math.random() * Math.PI * 2; let x = cam.position.x + Math.cos(ang) * 60, y = cam.position.y + 34, z = cam.position.z + Math.sin(ang) * 60;
      for (let i = 0; i < 13 && n < 38; i++) { const nx = x + (Math.random() - .5) * 4.4, ny = y - 2.4; a.setXYZ(n++, x, y, z); a.setXYZ(n++, nx, ny, z); if ((i === 4 || i === 7) && n < 38) { a.setXYZ(n++, nx, ny, z); a.setXYZ(n++, nx + 4.4, ny - 6.8, z); } x = nx; y = ny; }
      for (; n < 40; n++) a.setXYZ(n, x, y, z);
      a.needsUpdate = true;
    };
    return l;
  }

  // =====================================================================================
  // 4. ПЛИТЫ ВМЕСТО КВАДРАТИКОВ (М1): неровные восьмиугольные плиты с фаской, одной геометрией
  // =====================================================================================
  function flagstones(THREE, { W = 10, H = 10, seed = 337, row = [.66, 1.04], width = [.55, 1.25], gap = .022, relief = [.016, .057], color = [.82, .86, .87], y = 0 } = {}) {
    let s = seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; const R = (a, b) => a + (b - a) * rnd();
    const pos = [], col = [], idx = [];
    const plate = (cx, cz, w, h, rel) => {
      const x = w / 2, z = h / 2, S = Array.from({ length: 8 }, () => .055 + rnd() * .25);
      const M = [[-x + S[0] * w, -z], [x - S[1] * w, -z], [x, -z + S[2] * h], [x, z - S[3] * h], [x - S[4] * w, z], [-x + S[5] * w, z], [-x, z - S[6] * h], [-x, -z + S[7] * h]];
      const V = .75 + rnd() * .3, base = pos.length / 3, bev = .055 + rnd() * .13, tilt = [(rnd() - .5) * .012, (rnd() - .5) * .012];
      for (let L = 0; L < 3; L++) for (let k = 0; k < 8; k++) {
        const [px, pz] = M[k], sc = L === 2 ? 1 - bev : 1, hy = L === 0 ? -.08 : L === 1 ? 0 : rel + (rnd() - .5) * .006;
        const yy = y + hy + (L > 0 ? px * tilt[0] + pz * tilt[1] : 0), sh = L === 0 ? .58 : L === 1 ? .74 : 1;
        pos.push(cx + px * sc, yy, cz + pz * sc); col.push(...color.map(c => c * V * sh * (.92 + rnd() * .14)));
      }
      const top = pos.length / 3; pos.push(cx, y + rel - .004, cz); col.push(...color.map(c => c * V));
      for (let k = 0; k < 8; k++) {
        const q = (k + 1) % 8; idx.push(top, base + 16 + q, base + 16 + k);
        for (let j = 0; j < 2; j++) { const a = base + j * 8 + k, b = base + j * 8 + q; idx.push(a, b + 8, b, a, a + 8, b + 8); }
      }
    };
    let zz = 0;
    while (zz < H - .035) { let m = Math.min(H - zz, R(...row)); if (H - zz - m < row[0] * .5) m = H - zz; let xx = 0;
      while (xx < W - .035) { let w = Math.min(W - xx, R(...width)); if (W - xx - w < width[0] * .44) w = W - xx; const g1 = gap * (.7 + rnd() * .7), g2 = gap * (.7 + rnd() * .7);
        if (w > g1 + .06 && m > g2 + .06) plate(xx + w / 2 - W / 2, zz + m / 2 - H / 2, w - g1, m - g2, R(...relief)); xx += w; }
      zz += m; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // =====================================================================================
  // 5. СТЕКЛО (М7)
  // =====================================================================================
  function glass(THREE, kind = 'pressure', tint = 0x2b91a8) {
    if (kind === 'stained') {
      const cols = [0x36616c, 0x426a81, 0x6b928d, 0x4b758b, 0x9fb7b2, 0xc5a05e, 0xad7c52];
      return cols.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .17, roughness: .19, metalness: .08, transparent: true, opacity: .63, side: THREE.DoubleSide, depthWrite: false }));
    }
    return new THREE.ShaderMaterial({
      name: 'AH толстое стекло', transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tint: { value: new THREE.Color(tint) } },
      vertexShader: 'varying vec2 vUV;varying vec3 vWorld;varying vec3 nWorld;void main(){vUV=uv;vec4 q=modelMatrix*vec4(position,1.);vWorld=q.xyz;nWorld=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `uniform vec3 tint;varying vec2 vUV;varying vec3 vWorld;varying vec3 nWorld;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 q=(vUV-.5)*2.;float rr=length(q);float f=pow(1.-abs(dot(normalize(cameraPosition-vWorld),normalize(nWorld))),3.);float salt=smoothstep(.77,1.,rr)*(.32+.68*h(floor(vUV*290.)));
float scratch=pow(max(0.,sin(q.x*140.+q.y*32.+sin(q.y*8.)*1.3)),65.)*.07;float smudge=sin(q.x*20.+sin(q.y*9.))*sin(q.y*16.);float glint=exp(-pow((q.y-.55-q.x*.23)*3.7,2.))*.024;
float a=.032+f*.095+salt*.19+scratch+.017*smudge;vec3 c=tint*.24+vec3(.16,.48,.58)*salt+vec3(.15,.22,.23)*glint;gl_FragColor=vec4(c,clamp(a,.015,.43));}`
    });
  }

  // =====================================================================================
  // 6. ПОСТ-ОБРАБОТКА (Н8): сцена 1 раз в цель 80% экрана, мягкий ореол ярких мест, хроматика у краёв,
  //    виньетка, тонировка «холодные тени — тёплые огни», неподвижное зерно, глитч только при испуге.
  // =====================================================================================
  function makePost(THREE, renderer, U, scale, phone, sharpen = 0, contrast = 0) {
    const fsTri = new THREE.BufferGeometry(); fsTri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const half = THREE.HalfFloatType;
    const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, Object.assign({ type: half, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, o));
    let aa = 0; try { const g = renderer.getContext(); aa = Math.max(0, ...(g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA16F, g.SAMPLES) || [])) >= 4 ? 4 : 0; } catch {} // сглаживание и на телефоне, как в Башнях: без него тонкие прутья рябят
    let rtA = mk(4, 4, { depthBuffer: true, samples: aa }), b1 = mk(2, 2), b2 = mk(2, 2), b3 = mk(2, 2), b4 = mk(2, 2);
    const quad = (frag, uni) => { const m = new THREE.ShaderMaterial({ uniforms: uni, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag }); const me = new THREE.Mesh(fsTri, m); me.frustumCulled = false; const sc = new THREE.Scene(); sc.add(me); return { m, sc }; };
    const bright = quad(`uniform sampler2D src;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(src,vUv).rgb;float l=max(c.r,max(c.g,c.b));float k=smoothstep(th,th*2.2,l);gl_FragColor=vec4(c*k,1.);}`, { src: { value: null }, th: { value: .9 } });
    const blur = quad(`uniform sampler2D src;uniform vec2 dir;varying vec2 vUv;void main(){vec3 c=texture2D(src,vUv).rgb*.227;c+=(texture2D(src,vUv+dir*1.384).rgb+texture2D(src,vUv-dir*1.384).rgb)*.316;c+=(texture2D(src,vUv+dir*3.231).rgb+texture2D(src,vUv-dir*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}`, { src: { value: null }, dir: { value: new THREE.Vector2() } });
    const comp = quad(`uniform sampler2D src,bl1,bl2;uniform float bloom,ca,vig,grain,glitch,flash,scare,time,tone,aspect;uniform vec3 shp;uniform float con;uniform vec4 cover;varying vec2 vUv;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 uv=vUv;
 if(glitch>.001){float band=floor(uv.y*64.);float n=hh(vec2(band,floor(time*14.)));uv.x+=step(1.-glitch*.25,n)*(hh(vec2(band,time))-.5)*.06*glitch;}
 vec2 d=uv-.5;float r2=dot(d,d);float k=ca*(.25+r2)*r2*4.;
 vec3 c=vec3(texture2D(src,uv+d*k).r,texture2D(src,uv).g,texture2D(src,uv-d*k).b);
 if(shp.z>.001){vec3 a=(texture2D(src,uv+vec2(shp.x,0.)).rgb+texture2D(src,uv-vec2(shp.x,0.)).rgb+texture2D(src,uv+vec2(0.,shp.y)).rgb+texture2D(src,uv-vec2(0.,shp.y)).rgb)*.25;float lc=dot(c,vec3(.33)),la=dot(a,vec3(.33));c*=clamp(1.+shp.z*(lc-la)/(la+.02),.72,1.45);} // чёткость: мелкий рельеф не теряется на телефоне
 c+=(texture2D(bl1,uv).rgb*.6+texture2D(bl2,uv).rgb*.9)*bloom;
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(c,c*mix(vec3(.9,1.,1.09),vec3(1.07,1.,.9),smoothstep(.15,1.2,l)),tone);
 c+=vec3(.55,.65,.8)*flash*.18;
 c=mix(c,vec3(l)*vec3(.85,.95,1.05),scare*.45)*(1.-scare*.25);
 float v=length(d*vec2(aspect,1.));c*=mix(1.,smoothstep(1.05,.25,v),vig);
 c=mix(c,cover.rgb*(.85+.3*uv.y),cover.a); // завеса тумана на весь кадр: смена уровня без чёрного экрана
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(con>.001){vec3 s=max(gl_FragColor.rgb,vec3(1e-4));gl_FragColor.rgb=mix(.25*pow(s*4.,vec3(1.+con)),s,smoothstep(.45,.95,max(s.r,max(s.g,s.b))));} // контраст вокруг полутени: тёмное глубже, света не выгорают
 float g=hh(floor(gl_FragCoord.xy)+(scare>.05?floor(time*24.):0.))-.5;gl_FragColor.rgb+=g*grain*(1.+scare*2.);}`,
      { src: { value: null }, bl1: { value: null }, bl2: { value: null }, bloom: { value: .55 }, ca: U.ahCA, vig: { value: .55 }, grain: { value: .035 }, glitch: U.ahGlitch, flash: U.ahFlash, scare: U.ahScare, time: U.ahTime, tone: { value: .6 }, aspect: { value: 1 }, shp: { value: new THREE.Vector3(0, 0, sharpen) }, con: { value: contrast }, cover: { value: new THREE.Vector4(0, 0, 0, 0) } });
    comp.m.toneMapped = true;
    let W = 0, H = 0;
    function size() {
      const s = renderer.getDrawingBufferSize(new THREE.Vector2());
      const w = Math.max(2, Math.round(s.x * scale)), h = Math.max(2, Math.round(s.y * scale));
      if (w === W && h === H) return; W = w; H = h;
      rtA.setSize(w, h); b1.setSize(w >> 2, h >> 2); b2.setSize(w >> 2, h >> 2); b3.setSize(w >> 3, h >> 3); b4.setSize(w >> 3, h >> 3);
      comp.m.uniforms.aspect.value = w / h; comp.m.uniforms.shp.value.set(1 / w, 1 / h, sharpen);
    }
    function pass(q, target) { renderer.setRenderTarget(target); renderer.render(q.sc, cam); }
    function blurTo(src, tmp, dst) {
      blur.m.uniforms.src.value = src.texture; blur.m.uniforms.dir.value.set(1 / src.width, 0); pass(blur, tmp);
      blur.m.uniforms.src.value = tmp.texture; blur.m.uniforms.dir.value.set(0, 1 / tmp.height); pass(blur, dst);
    }
    return {
      comp,
      render(scene, camera) {
        size();
        const prevAuto = renderer.autoClear; renderer.autoClear = true;
        renderer.setRenderTarget(rtA); renderer.render(scene, camera); this.calls = renderer.info.render.calls; this.tris = renderer.info.render.triangles;
        bright.m.uniforms.src.value = rtA.texture; pass(bright, b1);
        blurTo(b1, b2, b1);
        bright.m.uniforms.src.value = b1.texture; bright.m.uniforms.th.value = .0001; pass(bright, b3); bright.m.uniforms.th.value = .9;
        blurTo(b3, b4, b3);
        comp.m.uniforms.src.value = rtA.texture; comp.m.uniforms.bl1.value = b1.texture; comp.m.uniforms.bl2.value = b3.texture;
        pass(comp, null);
        renderer.autoClear = prevAuto;
      },
      dispose() { for (const t of [rtA, b1, b2, b3, b4]) t.dispose(); }
    };
  }

  // =====================================================================================
  // 7. ВОЗВРАТ КАРТИНКИ (правило «никакого чёрного экрана»): из скилла game-repair-boost (gl-recover.js)
  // =====================================================================================
  function glRecover(canvas, make, { save, swap, lower } = {}) {
    let real = make(canvas), view = canvas, busy = false, tries = 0, count = 0, n = 0, errs = 0;
    const bound = new Map(), ctx = () => real.getContext();
    const renderer = new Proxy({}, { get(_, k) { const v = real[k]; if (typeof v !== 'function') return v; if (!bound.has(k)) bound.set(k, v.bind(real)); return bound.get(k); }, set(_, k, v) { real[k] = v; return true; } });
    function lost(e) { e?.preventDefault?.(); if (busy) return; busy = true; try { save?.(); } catch (x) { console.warn('save', x); } setTimeout(change, 150); }
    function change() {
      if (document.hidden) return setTimeout(change, 400);
      const c = document.createElement('canvas'); let r;
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      try { r = make(c); if (r.getContext().isContextLost()) throw 0; } catch { return setTimeout(change, Math.min(3000, 400 * ++tries)); }
      const old = real, was = view; canvas.before(c); c.addEventListener('webglcontextlost', lost);
      real = r; view = c; bound.clear(); tries = 0; errs = 0; n = 0; count++;
      try { old.dispose?.(); } catch { }
      canvas.style.opacity = 0; if (was !== canvas) was.remove();
      lower?.(count); swap?.(renderer, c); busy = false;
    }
    canvas.addEventListener('webglcontextlost', lost);
    return { renderer, get canvas() { return view; }, get count() { return count; }, get busy() { return busy; }, lost,
      frame(draw) { if (busy) return; try { draw(); errs = 0; } catch (e) { if (++errs === 1) console.error('draw', e); if (errs === 20 && count < 3) lost(); return; } if (++n % 30 === 0 && ctx().isContextLost()) lost(); } };
  }

  // =====================================================================================
  // 8. ГЛАВНОЕ: apply()
  // =====================================================================================
  let applyCount = 0;
  function apply(THREE, renderer, scene, camera, opts = {}) {
    seal(); try { scene.userData.ahLast?.off(); } catch (e) { console.warn('прежний слой не снялся', e); } // второй раз на ту же сцену: прежний слой снять, иначе свет гаснет, а лучи удваиваются
    const phone = opts.phone ?? isPhone();
    const mood = Object.assign({}, MOODS[opts.mood] || MOODS.pool, opts.colors || {});
    const F = Object.assign({ grade: true, light: true, sky: true, weather: true, textures: true, shafts: true, dust: true, rain: mood.rain > 0, lightning: mood.rain > 0, puddles: true, caustics: mood.caust > 0, mist: true, glow: true, post: true, breath: true }, opts.features || {});
    const floorY = opts.floorY ?? 0, waterY = opts.waterY ?? floorY + .2;
    const lamps = (opts.lamps || []).slice(0, 8), windows = opts.windows || [];
    const group = new THREE.Group(); group.name = 'Афтерлайт хоррор'; scene.add(group);

    const U = {
      __id: ++applyCount, ahTime: { value: 0 }, ahOn: { value: 1 }, ahGrime: { value: mood.grime }, ahWet: { value: mood.wet }, ahMoss: { value: mood.moss },
      ahFloorY: { value: floorY }, ahWaterBox: { value: new THREE.Vector4(...(opts.waterBox || [-1e4, 1e4, -1e4, 1e4])) }, ahWaterY: { value: waterY }, ahCaust: { value: mood.caust }, ahMist: { value: mood.mist }, ahMistCol: { value: new THREE.Color(mood.fog).multiplyScalar(1.15) }, ahDrip: { value: opts.rainArea ? .3 : 1 },
      ahFlash: { value: 0 }, ahScare: { value: 0 }, ahGlitch: { value: 0 }, ahCA: { value: .0035 }, ahRain: { value: mood.rain }, ahLampK: { value: 1 }, ahPx: { value: 300 },
      ahLampPos: { value: [0, 1, 2, 3].map(i => new THREE.Vector4(0, -999, 0, 0)) }, ahLampCol: { value: [0, 1, 2, 3].map(() => new THREE.Color(mood.lamp)) },
      ahMoonDir: { value: new THREE.Vector3(-.3, .6, -.75).normalize() }, ahSkyLow: { value: new THREE.Color(mood.sky[0]) }, ahSkyHigh: { value: new THREE.Color(mood.sky[1]) }
    };
    lamps.slice(0, 4).forEach((L, i) => { U.ahLampPos.value[i].set(L.position[0], L.position[1], L.position[2], L.power ?? 1); U.ahLampCol.value[i].set(L.color ?? mood.lamp); });

    const st = { added: [], lights: [], realLamps: [], lampBase: [], t: 0, scare: 0, scareT: 0, danger: 0, flashT: 99, nextStrike: 6 + Math.random() * 6, KB: 0, shafts: [], glows: [], puddles: [] };
    const add = (o) => { group.add(o); st.added.push(o); return o; };

    // --- 8.1 тон и туман (С9, Т1)
    const saved = { exp: renderer.toneMappingExposure, tm: renderer.toneMapping, fog: scene.fog, bg: scene.background, pr: renderer.getPixelRatio() };
    if (F.grade) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? mood.exp; renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.sharp ?? (phone ? 1.6 : 1.5)));
      if (!scene.fog || opts.overrideFog !== false) scene.fog = new THREE.FogExp2(mood.fog, opts.fogDensity ?? mood.fogD);
      scene.background = new THREE.Color(mood.sky[1]);
    }

    // --- 8.2 свет: холодная луна + небо + до 2 тёплых ламп; всего ≤4 ламп в сцене (ТЕЛЕФОН БЕЗ ТОРМОЗОВ)
    let existing = 0; const amb = [];
    scene.traverse(o => { if (!o.isLight) return; if (!o.isAmbientLight) existing++;
      // свет игры: общий белый становится холодным и слабее («без общей жёлтой заливки»), лампы игры не трогаем
      if (F.light && (o.isAmbientLight || o.isHemisphereLight)) amb.push({ o, c: o.color.clone(), i: o.intensity, c2: o.color.clone().lerp(new THREE.Color(mood.hemi[0]), .7), i2: o.intensity * .35 });
      else if (F.light && o.isDirectionalLight) amb.push({ o, c: o.color.clone(), i: o.intensity, c2: o.color.clone().lerp(new THREE.Color(mood.moon[0]), .8), i2: o.intensity * .4 }); });
    const setAmb = (on) => amb.forEach(a => { a.o.color.copy(on ? a.c2 : a.c); a.o.intensity = on ? a.i2 : a.i; });
    setAmb(true);
    let budget = Math.max(0, 4 - existing);
    let moon = null;
    if (F.light) {
      if (budget > 0 && !opts.keepLights) { const h = new THREE.HemisphereLight(mood.hemi[0], mood.hemi[1], mood.hemi[2]); add(h); budget--; }
      if (budget > 0) { moon = new THREE.DirectionalLight(mood.moon[0], mood.moon[1]); const md = opts.moonDir || [-2.2, 10.8, -12]; moon.position.set(...md); add(moon); add(moon.target); U.ahMoonDir.value.set(...md).normalize(); budget--; }
      for (const L of lamps) {
        if (budget <= 0 || L.real === false) break;
        const pl = new THREE.PointLight(L.color ?? mood.lamp, (L.power ?? 1) * 22, L.range ?? 9, 1.7); pl.position.set(...L.position); add(pl); st.realLamps.push(pl); st.lampBase.push(pl.intensity); budget--;
      }
    }
    // заморозка теней: тени не считаются каждый кадр (Т7), а 1 раз + по запросу
    if (renderer.shadowMap.enabled && (opts.shadows ?? (phone ? 'freeze' : 'keep')) === 'freeze') { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }

    // --- 8.3 материалы игры: погода, текстуры, каустики, низкий туман
    if (F.textures) { for (const k of ['stone', 'plaster', 'tile', 'rust', 'wood']) { const rt = bakeTexture(THREE, renderer, k, { size: phone ? 256 : 512, seed: (opts.seed || 7) + k.length }); U['ahT_' + k] = { value: rt.texture }; st['rt_' + k] = rt; } }
    const texRules = opts.textureRules || [];
    const pickTex = (mesh, mat) => { if (mat.userData.ad) return null; /* у деталей набора своя фактура */ if (mat.map || !F.textures) return mat.userData.ahTex || null; for (const r of texRules) if (r.test.test(mesh.name || '') || r.test.test(mat.name || '')) return r.tex; return opts.defaultTexture || null; };
    const patchAll = (root) => root.traverse(o => {
      if (!o.isMesh || o === undefined || st.added.includes(o) || o.isSkinnedMesh && !opts.weatherSkinned) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) if (F.weather) { const tex = pickTex(o, m); patchMaterial(m, U, { tex, local: !!o.userData.dynamic, scale: o.userData.ahScale }); }
    });
    patchAll(scene);

    // --- 8.4 небо, дождь, молния
    let sky = null, rain = null, bolt = null;
    if (F.sky && opts.sky !== false) { sky = add(makeSky(THREE, U, mood)); sky.onBeforeRender = () => { sky.position.copy(camera.position); sky.scale.setScalar(camera.far * .9); }; }
    if (F.rain) { rain = add(makeRain(THREE, U, phone ? 1500 : 2400, opts.rainArea)); }
    if (mood.rain > 0) { bolt = add(makeBolt(THREE)); bolt.visible = !!F.lightning; }

    // --- 8.5 лучи только из видимых источников (С6, Н2), ореолы (С4), пыль (Т6), лужи (М8–М10)
    if (F.shafts) {
      for (const L of lamps) if (L.cone !== false) st.shafts.push(add(makeShaft(THREE, U, { from: L.position, to: L.coneTo || [L.position[0], floorY, L.position[2]], radius: L.coneRadius ?? 1.4, top: .08, color: L.color ?? mood.lamp, power: L.power ?? 1 })));
      for (const Wn of windows) st.shafts.push(add(makeShaft(THREE, U, { from: Wn.from, to: Wn.to, radius: Wn.radius ?? 1.2, top: Wn.top ?? Wn.radius ?? 1, kind: Wn.round ? 'cone' : 'window', color: Wn.color ?? mood.moon[0], power: Wn.power ?? .8, fan: Wn.fan || 0, blades: Wn.blades || 5 })));
    }
    if (F.glow) for (const L of lamps) st.glows.push(add(makeGlow(THREE, U, L.position, L.color ?? mood.lamp, L.glowSize ?? .9)));
    if (F.dust || true) { const centers = lamps.map(L => [L.position[0], (L.position[1] + floorY) / 2, L.position[2], 1.6]).concat(windows.map(w => [(w.from[0] + w.to[0]) / 2, (w.from[1] + w.to[1]) / 2, (w.from[2] + w.to[2]) / 2, 1.6])); if (!centers.length) centers.push([camera.position.x, camera.position.y, camera.position.z, 4]); st.dust = add(makeDust(THREE, U, phone ? 500 : 800, centers)); st.dust.visible = !!F.dust; }
    if (F.puddles) for (const P of (opts.puddles || [])) st.puddles.push(add(makePuddle(THREE, U, Object.assign({ y: floorY }, P))));

    // вода игры: та же поверхность с бликами-дорожками и кругами (М8–М10), старый материал хранится
    const waters = (opts.water || []).map(w => { const old = w.material; const pm = makePuddle(THREE, U, { x: 0, y: 0, z: 0, r: 1, full: true, seed: 3 }).material; w.material = pm; w.userData.ahOld = old; return w; });
    // --- 8.6 пост-обработка
    const post = F.post ? makePost(THREE, renderer, U, opts.postScale ?? .8, phone, opts.sharpen ?? 0, opts.contrast ?? 0) : null;

    // --- 8.7 дыхание камеры (Н1): смещение только на время отрисовки, игра его не видит
    const camSaved = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, e = new THREE.Euler();

    function render(dt = 1 / 60) {
      dt = Math.min(.06, Math.max(0, dt)); st.t += dt; const t = st.t;
      U.ahTime.value = t;
      // испуг: плавно поднимается и гаснет (эмоциональный рычаг)
      const target = Math.max(st.danger, st.scareT > 0 ? 1 : 0); st.scareT -= dt;
      st.scare += (target - st.scare) * (1 - Math.exp(-dt * (target > st.scare ? 9 : 1.6)));
      U.ahScare.value = st.scare; U.ahGlitch.value = opts.glitch === false ? 0 : Math.max(0, st.scare - .25) * 1.3; U.ahCA.value = .0035 + st.scare * .012;
      // лампы дышат (С2), при испуге «спотыкаются»
      let k = .92 + .06 * Math.sin(t * 3.9) + .02 * Math.sin(t * 9.3);
      if (st.scare > .2) k *= (Math.sin(t * 31) * Math.sin(t * 17.3) > .3 ? .15 : 1);
      U.ahLampK.value = k; st.realLamps.forEach((l, i) => l.intensity = st.lampBase[i] * k);
      // молния (Т5)
      if (F.lightning && bolt) {
        st.nextStrike -= dt; if (st.nextStrike <= 0) { st.flashT = 0; st.nextStrike = 9 + Math.random() * 13; bolt.userData.shape(camera); opts.onThunder?.(.6 + Math.random() * 1.6); }
        st.flashT += dt; const m = st.flashT, v = Math.max(0, 1 - Math.abs(m - .05) * 9) + .47 * Math.max(0, 1 - Math.abs(m - .35) * 16);
        U.ahFlash.value = Math.min(1, v); bolt.material.opacity = Math.min(.88, v); if (moon) moon.intensity = mood.moon[1] * (1 + v * 2.2);
      }
      // дыхание камеры
      const br = F.breath ? (opts.breath ?? 1) * (1 + st.scare * 2) : 0;
      if (br) { camSaved.p.copy(camera.position); camSaved.q.copy(camera.quaternion);
        camera.position.y += br * (.012 * Math.sin(t * 1.1) + .004 * Math.sin(t * 2.7));
        e.set(br * (.0025 * Math.sin(t * .83) + .001 * Math.sin(t * 2.1)), br * .003 * Math.sin(t * .57), br * .0018 * Math.sin(t * .71)); camera.quaternion.multiply(new THREE.Quaternion().setFromEuler(e)); camera.updateMatrixWorld(); }
      U.ahPx.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y * (post ? (opts.postScale ?? .8) : 1) * .5 / Math.tan((camera.fov || 60) * Math.PI / 360);
      if (post) post.render(scene, camera); else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
      if (br) { camera.position.copy(camSaved.p); camera.quaternion.copy(camSaved.q); camera.updateMatrixWorld(); }
    }

    // Чёткость: начинаем с резкой картинки. Телефон не тянет — чуть мягче, не больше трёх раз; не помогло — чёткость возвращается.
    const tune = { t: 0, n: 0, sum: 0, was: 0, r: 0, left: opts.autoSharp === false ? 0 : 3 };
    function sharpness() {
      if (!tune.left) return; const now = performance.now(), d = now - tune.t; tune.t = now; if (d > 250 || document.hidden) { tune.n = tune.sum = 0; return; } tune.sum += d; if (++tune.n < 90) return;
      const a = tune.sum / tune.n, r = renderer.getPixelRatio(); tune.n = tune.sum = 0; if (tune.was && a > tune.was * .93) { renderer.setPixelRatio(tune.r); tune.left = 0; return; }
      tune.was = 0; if (a < 24 || r <= 1.05) return; tune.was = a; tune.r = r; tune.left--; renderer.setPixelRatio(Math.max(1, r - .25));
    }

    function setFeature(name, on) {
      F[name] = on;
      if (name === 'weather') U.ahOn.value = on ? 1 : 0;
      if (name === 'rain' && rain) rain.visible = on;
      if (name === 'shafts') st.shafts.forEach(s => s.visible = on);
      if (name === 'glow') st.glows.forEach(s => s.visible = on);
      if (name === 'puddles') st.puddles.forEach(s => s.visible = on);
      if (name === 'sky' && sky) sky.visible = on;
      if (name === 'dust' && st.dust) st.dust.visible = on;
      if (name === 'lightning' && bolt) { bolt.visible = on; if (!on) { U.ahFlash.value = 0; if (moon) moon.intensity = mood.moon[1]; } }
      if (name === 'caustics') U.ahCaust.value = on ? mood.caust : 0;
      if (name === 'mist') U.ahMist.value = on ? mood.mist : 0;
    }

    let enabled = true;
    function enable(on) {
      enabled = on; group.visible = on; U.ahOn.value = on ? 1 : 0; setAmb(on);
      waters.forEach(w => { const cur = w.material; w.material = w.userData.ahOld; w.userData.ahOld = cur; });
      if (on) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? mood.exp; scene.fog = st.fogOn; scene.background = st.bgOn; }
      else { st.fogOn = scene.fog; st.bgOn = scene.background; renderer.toneMapping = saved.tm; renderer.toneMappingExposure = saved.exp; scene.fog = saved.fog; scene.background = saved.bg; }
    }
    const api = {
      U, F, mood, group, setFeature, phone, enable, get enabled() { return enabled; },
      render(dt) { sharpness(); if (enabled) return render(dt); renderer.setRenderTarget(null); renderer.render(scene, camera); },
      patch: (root) => patchAll(root || scene),              // новые объекты игры: AH.patch(obj)
      scare: (s = 1.2) => { st.scareT = s; },                // испуг на s секунд
      danger: (x) => { st.danger = Math.max(0, Math.min(1, x)); }, // постоянная опасность 0..1 (близость монстра)
      strike: () => { st.nextStrike = 0; },
      refreshShadows: () => { renderer.shadowMap.needsUpdate = true; },
      glass: (kind, tint) => glass(THREE, kind, tint),
      flagstones: (o) => flagstones(THREE, o),
      off() { // вернуть как было
        if (scene.userData.ahLast !== api) return; scene.userData.ahLast = null; if (enabled) enable(false); group.removeFromParent(); U.ahOn.value = 0; waters.forEach(w => { const cur = w.material; if (cur !== w.userData.ahOld && w.userData.ahOld && w.userData.ahOld.isShaderMaterial) { cur.dispose?.(); } }); renderer.toneMappingExposure = saved.exp; renderer.toneMapping = saved.tm; scene.fog = saved.fog; scene.background = saved.bg; renderer.setPixelRatio(saved.pr); post?.dispose();
      },
      stats() { const i = renderer.info.render; let lights = 0; scene.traverseVisible(o => { if (o.isLight && !o.isAmbientLight) lights++; }); return { calls: enabled && post ? post.calls : i.calls, triangles: enabled && post ? post.tris : i.triangles, lights, scare: +st.scare.toFixed(2) }; }
    };
    Object.defineProperty(scene.userData, 'ahLast', { value: api, writable: true, configurable: true, enumerable: false });
    return api;
  }

  // =====================================================================================
  // ЛЕНТА «ЧЕРНОВИК». Видна всегда, пока в страницу не вложен настоящий паспорт ОТК (scripts/otk.mjs --stamp).
  // Поправил код после проверки — отпечаток не совпал — лента вернулась. Так владелец видит пропуск проверки с телефона.
  // =====================================================================================
  function sha256(text) { // свой счёт отпечатка: работает и там, где crypto.subtle закрыт
    const b = new TextEncoder().encode(text), n = b.length, L = ((n + 8 >> 6) + 1) * 16, M = new Uint32Array(L), K = [], H = []; const fr = x => (x - Math.floor(x)) * 4294967296 | 0; for (let p = 2; K.length < 64; p++) { let q = 2; while (q * q <= p && p % q) q++; if (q * q > p) { if (H.length < 8) H.push(fr(Math.sqrt(p))); K.push(fr(Math.cbrt(p))); } }
    for (let i = 0; i < n; i++) M[i >> 2] |= b[i] << 24 - i % 4 * 8; M[n >> 2] |= 128 << 24 - n % 4 * 8; M[L - 1] = n * 8; M[L - 2] = Math.floor(n / 536870912); const w = new Int32Array(64), r = (x, k) => x >>> k | x << 32 - k;
    for (let o = 0; o < L; o += 16) { for (let i = 0; i < 64; i++) w[i] = i < 16 ? M[o + i] : (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ w[i - 2] >>> 10) + w[i - 7] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ w[i - 15] >>> 3) + w[i - 16] | 0; let [a, c, d, e, f, g, h, k] = H; for (let i = 0; i < 64; i++) { const t = k + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + (f & g ^ ~f & h) + K[i] + w[i] | 0, u = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & c ^ a & d ^ c & d) | 0; k = h; h = g; g = f; f = e + t | 0; e = d; d = c; c = a; a = t + u | 0; } [a, c, d, e, f, g, h, k].forEach((v, i) => H[i] = H[i] + v | 0); }
    return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  function seal() {
    if (typeof document === 'undefined' || seal.done) return; seal.done = true;
    const run = () => {
      let P = null; try { P = JSON.parse(document.getElementById('otk-passport')?.textContent || 'null'); } catch {}
      const mine = [...document.scripts].filter(s => !s.src && !/json/.test(s.type)).map(s => sha256(s.textContent)), ok = !!P && P.verdict === 'ПРИНЯТО' && P.scripts?.length > 0 && P.scripts.every(h => mine.includes(h)); root.AfterlightHorror.passport = ok ? P : null; if (ok) return;
      const d = document.createElement('div'); d.id = 'otk-chernovik'; d.textContent = 'ЧЕРНОВИК'; d.style.cssText = 'position:fixed;left:-46px;top:26px;width:180px;padding:5px 0;transform:rotate(-45deg);background:#c2361f;color:#fff;font:700 15px/1.3 system-ui,sans-serif;letter-spacing:.06em;text-align:center;z-index:2147483647;pointer-events:none;box-shadow:0 2px 10px #0008'; document.body.appendChild(d);
    };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run();
  }

  root.AfterlightHorror = { apply, MOODS, bakeTexture, flagstones, glass, patchMaterial, glRecover, seal, sha256, passport: null, version: '2.1.0' };
})(typeof window !== 'undefined' ? window : globalThis);
