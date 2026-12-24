// ===== МИР СЦЕН: ночная ледяная дорога, туман, снег, фонари, герой с сердцем, твари, обломки =====
// Лампы: небо + луна + фонарь места + фары = 4. Выключенных ламп нет. Сцена рисуется 1 раз за кадр.
function createWorld(renderer, S, hooks) {
  const W = { S, t: 0, enemies: [], runs: 0 };
  const scene = new T.Scene(), FOG = new T.Color(0x151c26);
  scene.fog = new T.FogExp2(FOG, .03); scene.background = FOG.clone();
  const cam = new T.PerspectiveCamera(56, 1, .1, 260); cam.position.set(2, 5, 60); W.cam = cam; W.scene = scene;
  const FU = { uFP: { value: V(0, 3, 0) }, uFC: { value: V(0, 0, 0) } }; W.FU = FU;
  const hemi = new T.HemisphereLight(0x6d7d9c, 0x16120f, .7), moon = new T.DirectionalLight(0x9fb2d6, .55);
  moon.position.set(-30, 60, 20); scene.add(hemi, moon);
  const lamp = new T.PointLight(0xffa04a, 1.4, 36, 1.6); lamp.position.set(6, 6, 0); scene.add(lamp);
  const head = new T.PointLight(0xffe2b0, 2.2, 22, 1.8); scene.add(head);
  const own = []; // свои геометрии и материалы — освобождаются при пересборке
  const keep = (x) => (own.push(x), x); W.keep = keep;
  const BOX = keep(new T.BoxGeometry(1, 1, 1)), CYL = keep(new T.CylinderGeometry(1, 1, 1, 14)), SPH = keep(new T.SphereGeometry(1, 16, 12)), CONE = keep(new T.ConeGeometry(1, 1, 8));
  W.geo = { BOX, CYL, SPH, CONE };
  const matCache = new Map();
  W.mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, keep(new T.MeshStandardMaterial({ color: c, roughness: .82, metalness: .15, ...o }))); return matCache.get(k); };
  W.mesh = (geo, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); (parent || scene).add(o); return o; };
  W.box = (parent, c, x, y, z, sx, sy, sz, o) => W.mesh(BOX, typeof c === 'number' ? W.mat(c, o) : c, parent, x, y, z, sx, sy, sz);

  // ---------- земля: мокрый лёд-асфальт, снег на обочинах, лужи с отражением фонаря ----------
  const GU = { uT: { value: 0 }, uFP: FU.uFP, uFC: FU.uFC, uHP: { value: V() }, uRiver: { value: 0 }, uBridge: { value: 0 }, uTunnel: { value: 0 }, uEarth: { value: new T.Vector4(0, 0, 0, 0) }, uBulge: { value: new T.Vector4(0, 0, 1, 0) } };
  const groundMat = keep(new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]), fog: true,
    vertexShader: `uniform vec4 uBulge;varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vec2 d=w.xz-uBulge.xy;w.y+=uBulge.w*exp(-dot(d,d)/(uBulge.z*uBulge.z))*(.75+.25*sin(w.x*3.1+w.z*2.3));vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `precision highp float;uniform float uT,uRiver,uBridge,uTunnel;uniform vec3 uFP,uFC,uHP;uniform vec4 uEarth;varying vec3 vW;\n#include <fog_pars_fragment>\n${GN}
void main(){vec2 p=vW.xz;float ax=abs(p.x);
 if(uBridge>.5&&abs(p.y)<12.4)discard;
 float road=1.-smoothstep(3.95,4.35,ax+(fb(p*.6)-.5)*.5);
 float g=fb(p*1.7);vec3 c=mix(vec3(.05,.055,.06),vec3(.085,.085,.09),g);
 float crack=smoothstep(.03,.0,abs(fb(p*.35)-.5))*.6;c*=1.-crack*road;
 float lane=step(fract(p.y*.11),.45)*smoothstep(.13,.07,ax)*road;c=mix(c,vec3(.32,.27,.16),lane*.55);
 float snow=smoothstep(4.,5.6,ax+(fb(p*.9)-.5)*1.4)*(1.-uTunnel);
 vec3 sn=mix(vec3(.3,.34,.4),vec3(.52,.56,.62),fb(p*2.3+7.));c=mix(c,sn,snow);
 if(uRiver>.5&&p.x>6.2+(fb(p*.4)-.5)*2.){float l=fb(p*.8);vec3 ice=mix(vec3(.16,.22,.28),vec3(.3,.38,.45),l);float ic=smoothstep(.02,0.,abs(fb(p*1.3+3.)-.5));ice+=ic*vec3(.18,.22,.26);c=mix(ice,sn,smoothstep(.62,.8,fb(p*1.6)));snow=.3;}
 if(uEarth.w>.5){float m=smoothstep(0.,1.6,p.x-uEarth.x+(fb(p*.4)-.5)*3.)*smoothstep(0.,1.6,uEarth.y-p.x+(fb(p*.3+2.)-.5)*3.)*smoothstep(0.,2.,8.-abs(p.y-uEarth.z)+(fb(p*.35+5.)-.5)*5.);vec3 e=mix(vec3(.07,.05,.035),vec3(.12,.09,.06),fb(p*2.));c=mix(c,mix(e,sn,smoothstep(.55,.75,fb(p*1.1+2.))*.8),m);}
 if(uTunnel>.5)c=mix(c,vec3(.06,.06,.065),.5);
 float wet=road*(.35+.65*smoothstep(.48,.62,fb(p*.33+1.7)))*(1.-snow);
 vec3 Vd=normalize(cameraPosition-vW);vec3 Rf=reflect(-Vd,vec3(0.,1.,0.));
 vec3 L=uFP-vW;float dd=dot(L,L);vec3 l=L*inversesqrt(dd+.01);
 c+=c*uFC*max(l.y,.1)*7./(1.+dd*.05);
 float sp=pow(max(dot(Rf,l),0.),mix(14.,180.,wet))*wet;c+=uFC*sp*1.6/(1.+dd*.004);
 vec3 H=uHP-vW;float hd=dot(H,H);c+=vec3(1.,.85,.62)*(.9/(1.+hd*.06))*(.25+wet*.9)*smoothstep(-2.,1.,uHP.z-vW.z-0.);
 c+=pow(max(dot(Rf,normalize(vec3(-.4,.7,-.6))),0.),60.)*wet*vec3(.12,.15,.2);
 gl_FragColor=vec4(c,1.);\n#include <fog_fragment>\n#include <colorspace_fragment>\n}`,
  }));
  Object.assign(groundMat.uniforms, GU);
  const ground = W.mesh(keep(new T.PlaneGeometry(420, 420, 1, 1)), groundMat); ground.rotation.x = -Math.PI / 2; W.GU = GU;
  W.groundMat = groundMat;
  const ravine = W.mesh(keep(new T.PlaneGeometry(60, 26)), W.mat(0x07090c), null, 0, -13, 0); ravine.rotation.x = -Math.PI / 2; ravine.visible = false; W.ravine = ravine;

  // ---------- небо с живыми облаками и далёкими вспышками ----------
  const skyU = { uT: { value: 0 }, uFl: { value: 0 } };
  const sky = W.mesh(keep(new T.SphereGeometry(230, 24, 12)), keep(new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec3 d;uniform float uT,uFl;${GN}void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec2 u=q.xz/(y+.25);float c=smoothstep(.35,.85,fb(u*1.4+uT*.01)+.25*fb(u*4.-uT*.018)-.1);
vec3 b=mix(vec3(.075,.1,.14),vec3(.02,.03,.05),smoothstep(0.,.55,y));vec3 k=mix(b,vec3(.12,.14,.17)*(1.+uFl*2.5),c*smoothstep(0.,.25,y));float m=max(dot(q,normalize(vec3(-.55,.4,-.73))),0.);k+=vec3(.6,.64,.7)*(pow(m,700.)*.8+pow(m,20.)*.1*(.4+c));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}` })));
  sky.frustumCulled = false;

  // ---------- далёкие дома с окнами (1 отрисовка) ----------
  const NB = 44, houses = new T.InstancedMesh(BOX, keep(new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 } }]),
    vertexShader: `varying vec3 vW,vN;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `precision highp float;uniform float uT;varying vec3 vW,vN;\n#include <fog_pars_fragment>\n${GN}void main(){vec2 f=abs(vN.x)>.5?vW.zy:vW.xy;vec2 g=f/vec2(2.6,3.1);vec2 id=floor(g),q=fract(g);float win=step(.3,q.x)*step(q.x,.7)*step(.28,q.y)*step(q.y,.74);float on=step(.86,h(id+floor(vW.x*.05)*17.));float fl=.75+.25*sin(uT*(1.+h(id)*3.)+h(id)*40.);
vec3 c=vec3(.035,.04,.05)*(.7+.6*fb(f*.4))+(vN.y>.5?vec3(.18,.2,.24):vec3(0.));c=mix(c,vec3(.9,.55,.22)*fl*.55,win*on*step(.5,1.-vN.y));gl_FragColor=vec4(c,1.);\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` })), NB);
  { const R = RNG(9), m = new T.Matrix4(); for (let i = 0; i < NB; i++) { const sd = i % 2 ? 1 : -1, w = 8 + R() * 10, hgt = 8 + R() * 26; m.compose(V(sd * (30 + R() * 34), hgt / 2, -150 + i * 7.3 + R() * 3), new T.Quaternion(), V(w, hgt, 6 + R() * 8)); houses.setMatrixAt(i, m); } scene.add(houses); }

  // ---------- фонари вдоль дороги: столбы, лампы, ореолы ----------
  const NL = 9, poles = new T.InstancedMesh(BOX, W.mat(0x1b1a19, { metalness: .5 }), NL * 2), lampPos = [];
  { const m = new T.Matrix4(); for (let i = 0; i < NL; i++) { const sd = i % 2 ? 1 : -1, z = 60 - i * 22, x = sd * 5.4; lampPos.push(V(x - sd * 1.1, 6.1, z)); m.compose(V(x, 3.1, z), new T.Quaternion(), V(.16, 6.2, .16)); poles.setMatrixAt(i * 2, m); m.compose(V(x - sd * .6, 6.15, z), new T.Quaternion(), V(1.3, .1, .12)); poles.setMatrixAt(i * 2 + 1, m); } scene.add(poles); }
  const glowGeo = keep(new T.BufferGeometry()); glowGeo.setAttribute('position', new T.Float32BufferAttribute(lampPos.flatMap((p) => [p.x, p.y, p.z]), 3));
  glowGeo.setAttribute('aI', new T.Float32BufferAttribute(lampPos.map((_, i) => i), 1));
  const glowMat = keep(new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float aI;uniform float uT,uPx;varying float vF;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float b=fract(sin(aI*91.7)*43758.5);vF=(.8+.2*sin(uT*(2.+b*5.)+b*9.))*(b>.82?step(.2,fract(sin(floor(uT*9.)+aI)*437.5)):1.);gl_PointSize=uPx*900./-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `precision highp float;varying float vF;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);float a=exp(-r*r*40.)*.9+exp(-r*r*9.)*.25;gl_FragColor=vec4(vec3(1.,.62,.28)*a*vF,1.);}` }));
  const glows = new T.Points(glowGeo, glowMat); glows.frustumCulled = false; scene.add(glows);

  // ---------- снег на видеокарте: 1600 хлопьев крутятся вокруг камеры ----------
  { const n = 1600, a = new Float32Array(n * 3), R = RNG(3); for (let i = 0; i < n * 3; i++) a[i] = R() * 30; const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(a, 3));
    const m = keep(new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: V() }, uPx: { value: 1 }, uOn: { value: 1 } }, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT,uPx;uniform vec3 uC;varying float vA;void main(){vec3 p=position;p.y-=uT*(1.1+fract(p.x*7.3)*.9);p.x+=sin(uT*.6+p.z)*.8;p.z+=uT*.4;vec3 w=mod(p-uC+15.,30.)-15.+uC;vec4 mv=viewMatrix*vec4(w,1.);vA=smoothstep(30.,6.,-mv.z)*smoothstep(.2,1.5,-mv.z);gl_PointSize=uPx*(1.4+fract(p.z*3.1)*1.8)*14./-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `precision highp float;uniform float uOn;varying float vA;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.78,.82,.88),(1.-smoothstep(.2,.5,r))*vA*.8*uOn);}` }));
    const snow = new T.Points(g, m); snow.frustumCulled = false; scene.add(snow); W.snowU = m.uniforms; }

  // ---------- слоистый туман у земли ----------
  const fogU = { uT: { value: 0 } };
  for (const [y, a, s] of [[.5, .38, .03], [1.8, .22, .018], [3.6, .12, .012]]) {
    const m = keep(new T.ShaderMaterial({ uniforms: { uT: fogU.uT, uA: { value: a }, uS: { value: s } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `precision highp float;uniform float uT,uA,uS;varying vec3 vW;${GN}void main(){vec2 p=vW.xz*uS*3.;float f=fb(p+vec2(uT*.03,uT*.017))*fb(p*1.7-uT*.02);float d=length(cameraPosition.xz-vW.xz);gl_FragColor=vec4(vec3(.36,.42,.5),smoothstep(.12,.45,f)*uA*smoothstep(1.,7.,d)*smoothstep(140.,50.,d));}` }));
    const pl = W.mesh(keep(new T.PlaneGeometry(300, 300)), m, null, 0, y, 0); pl.rotation.x = -Math.PI / 2; pl.renderOrder = 2;
  }

  // ---------- машины: геометрия склеена по материалам (3 отрисовки на машину) ----------
  function merge(parts) {
    let n = 0; const gs = parts.map(([g, m]) => { const x = g.index ? g.toNonIndexed() : g.clone(); x.applyMatrix4(m); n += x.attributes.position.count; return x; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const g of gs) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); return keep(G);
  }
  const M4 = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
  W.merge = merge; W.M4 = M4;
  function dentMat(color, o, dent) { // вмятины: сдвиг вершин к центру по шуму позиции — рёбра не рвутся
    const m = keep(new T.MeshStandardMaterial({ color, roughness: .7, metalness: .45, ...o }));
    m.onBeforeCompile = (sh) => { sh.uniforms.uDent = dent; sh.vertexShader = 'uniform float uDent;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat dn=sin(position.x*5.3+position.z*3.1)*cos(position.y*7.7+position.z*4.3);transformed-=normalize(transformed+vec3(0.,0.,1e-4))*length(transformed)*uDent*(.55+.45*dn);transformed.y*=1.-uDent*.9;`); };
    m.customProgramCacheKey = () => 'dent'; return m;
  }
  function makeCar(kind, R) {
    const g = new T.Group(), dent = { value: 0 }, parts = { body: [], dark: [], glow: [] };
    const P = (k, geo, ...a) => parts[k].push([geo, M4(...a)]);
    let paint = 0x5d3423, glowC = 0xffd9a0;
    if (kind === 'hero') {
      P('body', BOX, 0, .68, 0, 1.92, .56, 4.3); P('body', BOX, 0, 1.22, -.35, 1.72, .62, 1.75); P('dark', BOX, 0, 1.12, 1.4, 1.84, .34, 1.4);
      P('dark', BOX, 0, .55, -2.2, 2, .28, .22); P('dark', BOX, 0, .55, 2.18, 2, .26, .2); P('dark', BOX, 0, 1.25, -1.25, 1.6, .45, .08, -.5);
      for (const [x, z] of [[-.96, -1.35], [.96, -1.35], [-.96, 1.35], [.96, 1.35]]) P('dark', CYL, x, .42, z, .42, .3, .42, 0, 0, Math.PI / 2);
      P('glow', BOX, -.62, .78, -2.17, .32, .16, .05); P('glow', BOX, .62, .78, -2.17, .32, .16, .05);
    } else if (kind === 'enemy') {
      paint = 0x1d1a1d; glowC = 0xff3a12; const wd = 1.95 + R() * .35, ln = 4.2 + R() * .8;
      P('body', BOX, 0, .72, 0, wd, .62, ln); P('body', BOX, 0, 1.25, .25, wd * .86, .5, ln * .45, .05);
      for (const [x, z] of [[-wd / 2, -ln * .32], [wd / 2, -ln * .32], [-wd / 2, ln * .32], [wd / 2, ln * .32]]) P('dark', CYL, x, .43, z, .44, .34, .44, 0, 0, Math.PI / 2);
      const ns = 4 + (R() * 5 | 0); for (let i = 0; i < ns; i++) P('dark', CONE, (R() - .5) * wd * .7, 1.55 + R() * .2, (R() - .5) * ln * .5, .1 + R() * .08, .5 + R() * .6, .1 + R() * .08, (R() - .5) * .8, 0, (R() - .5) * .8);
      const nt = 6 + (R() * 4 | 0); for (let i = 0; i < nt; i++) P('dark', CONE, -wd * .4 + i * wd * .8 / (nt - 1), .5, -ln / 2 - .05, .06, .28 + R() * .12, .06, Math.PI, 0, 0);
      P('glow', SPH, -.45, .95, -ln / 2 + .02, .13, .13, .09); P('glow', SPH, .45, .95, -ln / 2 + .02, .13, .13, .09); if (R() < .5) P('glow', SPH, 0, 1.05, -ln / 2 + .02, .09, .09, .07);
    }
    const mb = dentMat(paint, {}, dent), md = dentMat(0x161514, { metalness: .3 }, dent);
    const mg = keep(new T.MeshStandardMaterial({ color: 0x110d0a, emissive: glowC, emissiveIntensity: kind === 'hero' ? 2.2 : 3 }));
    const body = new T.Mesh(merge(parts.body), mb), dark = new T.Mesh(merge(parts.dark), md), gl = new T.Mesh(merge(parts.glow), mg); g.add(body, dark, gl);
    const car = { g, kind, dent, mode: 'drive', hold: { p: V(), q: new T.Quaternion() }, v: V(), w: V(), speed: 11, speedT: 11, alive: true, hp: 4, lane: 1.9, crushK: 0, glowM: mg, parts: [body, dark, gl], rec: 0 };
    if (kind === 'hero') {
      const heart = new T.Mesh(SPH, keep(new T.MeshStandardMaterial({ color: 0x2a0503, emissive: 0xc0200c, emissiveIntensity: 1.6, roughness: .4 })));
      heart.position.set(0, 1.42, 1.4); heart.scale.setScalar(.3); g.add(heart); car.heart = heart;
      const gun = new T.Group(); gun.position.set(0, 1.62, -.25); const gb = W.box(gun, 0x1c1b1a, 0, 0, 0, .46, .26, .6, { metalness: .6 }); gb.material = md;
      const brl = new T.Mesh(CYL, md); brl.scale.set(.07, 1.1, .07); brl.rotation.x = Math.PI / 2; brl.position.set(0, .04, -.6); gun.add(brl); g.add(gun); car.gun = gun;
      const beamM = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: { value: 0 } },
        vertexShader: `varying float vY;varying vec3 vP;void main(){vY=uv.y;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `precision highp float;varying float vY;void main(){gl_FragColor=vec4(vec3(1.,.82,.55)*pow(vY,2.2)*.12,1.);}` }));
      for (const x of [-.62, .62]) { const b = new T.Mesh(keep(new T.ConeGeometry(2.6, 16, 16, 1, true)), beamM); b.rotation.x = -Math.PI / 2; b.position.set(x, .8, -10.2); g.add(b); }
    }
    g.traverse((o) => { o.frustumCulled = o.isMesh; });
    scene.add(g); return car;
  }
  W.makeCar = makeCar;
  const lumpGeo = (() => { const g = keep(new T.IcosahedronGeometry(1, 2)), p = g.attributes.position, R = RNG(77); for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = .72 + .5 * Math.abs(Math.sin(v.x * 5.1) * Math.cos(v.y * 4.7 + v.z * 3.3)) + R() * .06; p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } g.computeVertexNormals(); return g; })();
  W.toLump = (car) => { car.lump = new T.Mesh(lumpGeo, car.parts[0].material); car.lump.scale.setScalar(1.05); car.g.add(car.lump); car.parts[1].visible = false; car.parts[0].visible = false; };

  // ---------- обломки: много мелких — инстансами, крупные куски — телами ----------
  function pool(geo, mat, max) { const im = new T.InstancedMesh(geo, mat, max); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.setColorAt(0, new T.Color()); scene.add(im); return { im, max, list: [] }; }
  const JAG = (() => { const g = keep(new T.BoxGeometry(1, 1, 1, 2, 2, 2)), p = g.attributes.position, R = RNG(5), map = new Map(); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); if (!map.has(k)) map.set(k, [(R() - .5) * .34, (R() - .5) * .34, (R() - .5) * .34]); const d = map.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]); } g.computeVertexNormals(); return g; })();
  const chunks = pool(JAG, keep(new T.MeshStandardMaterial({ roughness: .85, metalness: .1 })), 320);
  const shards = pool(keep(new T.IcosahedronGeometry(1, 0)), keep(new T.MeshStandardMaterial({ roughness: .12, metalness: .4, transparent: true, opacity: .82 })), 220);
  const cTmp = new T.Color(), mTmp = new T.Matrix4(), qTmp = new T.Quaternion(), eTmp = new T.Euler();
  W.chunk = (o) => { const P2 = o.shard ? shards : chunks; if (P2.list.length >= P2.max) P2.list.shift(); P2.list.push({ p: o.p.clone(), v: o.v.clone(), e: new T.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: o.w || V((Math.random() - .5) * 12, (Math.random() - .5) * 12, (Math.random() - .5) * 12), s: o.s.clone(), c: new T.Color(o.c), life: o.life || 6 + Math.random() * 3, age: 0, b: o.bounce ?? .3, g: o.grav ?? 9.8 }); };
  W.burst = (c, n, o) => { // n кусков вокруг точки: размеры, скорости и цвета каждый раз свои
    const R = o.R || Math.random, dir = o.dir || V(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const s = o.size[0] + R() * (o.size[1] - o.size[0]), sv = Array.isArray(o.shape) ? o.shape : [1, .35 + R() * .6, .6 + R() * .8];
      const d = V(R() - .5, R() - .5, R() - .5).multiplyScalar(2 * (o.spread ?? 1)).add(dir).normalize();
      const sp = o.speed[0] + R() * (o.speed[1] - o.speed[0]);
      W.chunk({ p: c.clone().add(V((R() - .5) * (o.r || .6), (R() - .5) * (o.r || .6) * .5, (R() - .5) * (o.r || .6))), v: d.multiplyScalar(sp).add(V(0, o.up ? o.up[0] + R() * (o.up[1] - o.up[0]) : 0, 0)), s: V(s * sv[0], s * sv[1], s * sv[2]), c: o.colors[R() * o.colors.length | 0], shard: o.shard, life: o.life, bounce: o.bounce, grav: o.grav });
    }
  };
  function stepPool(P2, dt) {
    let k = 0; const L = P2.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const c = L[i]; c.age += dt; if (c.age > c.life) { L.splice(i, 1); continue; }
      if (!c.rest) { c.v.y -= c.g * dt; c.p.addScaledVector(c.v, dt); c.e.x += c.w.x * dt; c.e.y += c.w.y * dt; c.e.z += c.w.z * dt;
        const gy = c.s.y * .4; if (c.p.y < gy) { c.p.y = gy; if (c.v.y < -1.5) { c.v.y *= -c.b; c.v.x *= .55; c.v.z *= .55; c.w.multiplyScalar(.5); } else { c.v.set(0, 0, 0); c.rest = 1; } } }
    }
    for (const c of L) { const f = Math.min(1, (c.life - c.age) / .7); qTmp.setFromEuler(c.e); mTmp.compose(c.p, qTmp, eTmpV.copy(c.s).multiplyScalar(f)); P2.im.setMatrixAt(k, mTmp); P2.im.setColorAt(k, c.c); k++; }
    P2.im.count = k; if (k) { P2.im.instanceMatrix.needsUpdate = true; P2.im.instanceColor.needsUpdate = true; }
  }
  const eTmpV = V();
  const bodies = [];
  W.body = (o, v, w, opt = {}) => { const b = { o, v: v.clone(), w: w ? w.clone() : V(), hh: opt.hh ?? .2, b: opt.bounce ?? .3, on: opt.onLand, life: opt.life ?? 99, age: 0, g: opt.grav ?? 9.8, spring: opt.spring }; bodies.push(b); return b; };
  W.unbody = (o) => { for (let i = bodies.length - 1; i >= 0; i--) if (bodies[i].o === o) bodies.splice(i, 1); };
  function stepBodies(dt) {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i], o = b.o; b.age += dt; if (b.age > b.life) { o.visible = false; bodies.splice(i, 1); continue; }
      if (b.spring) { const s = b.spring; s.y += s.vy * dt; s.vy += (-s.y * 60 - s.vy * 5) * dt; o.position.y = s.base + s.y; o.rotation.x = s.rx * s.y; o.rotation.z = s.rz * s.y; if (b.age > 4) bodies.splice(i, 1); continue; }
      if (b.rest) continue;
      b.v.y -= b.g * dt; o.position.addScaledVector(b.v, dt); o.rotation.x += b.w.x * dt; o.rotation.y += b.w.y * dt; o.rotation.z += b.w.z * dt;
      const gy = (b.floor ?? 0) + b.hh;
      if (o.position.y < gy && b.v.y < 0) { o.position.y = gy; if (b.v.y < -2) { const vy = b.v.y; b.v.y *= -b.b; b.v.x *= .6; b.v.z *= .6; b.w.multiplyScalar(.55); if (b.on) b.on(o, -vy); } else { b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.rest = 1; } }
    }
  }

  // ---------- шрамы на месте атаки: тёмная рваная дыра (шейдер, без текстур) ----------
  const scarMat = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uSeed: { value: 0 } },
    vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec2 vU;uniform float uSeed;${GN}void main(){float a=atan(vU.y,vU.x),r=length(vU);float e=.62+.3*fb(vec2(a*1.7+uSeed,uSeed));float m=1.-smoothstep(e-.12,e,r);float rim=smoothstep(e-.3,e-.05,r)*m;gl_FragColor=vec4(mix(vec3(.004,.003,.003),vec3(.09,.07,.06),rim),m*.97);}` }));
  W.scar = (p, nrm, r, parent) => { const m = new T.Mesh(keep(new T.PlaneGeometry(r * 2, r * 2)), scarMat.clone()); keep(m.material); m.material.uniforms.uSeed.value = Math.random() * 50; m.position.copy(p).addScaledVector(nrm, .03); m.lookAt(V().copy(p).add(nrm)); m.renderOrder = 1; (parent || W.pg).add(m); return m; };

  // ---------- эффекты из Кузницы эффектов (частицы на видеокарте) ----------
  let fx;
  if (typeof createFX === 'function' && !globalThis.__TENT_NOFX) { fx = createFX(T, scene, { renderer, recipes: RECIPES, ambient: 0x7f8aa0 }); fx.wind.set(.3, 0, .1); }
  else fx = { play() {}, start() { return { stop() {} }; }, update() {}, shake: (o) => o.set(0, 0, 0), light: { position: V(), color: new T.Color(), intensity: 0 }, dispose() {}, clear() {}, timeScale: 1 };
  W.fx = fx; W.snd = SND;
  let glitchV = 0, flashV = 0; const flashP = V(), flashC = new T.Color();
  W.glitch = (a) => { glitchV = Math.max(glitchV, a); };
  W.flash = (p, c, k) => { flashP.copy(p); flashC.set(c); flashV = Math.max(flashV, k); };

  // ---------- пост-обработка: хроматика по краям, зерно, глитч строк, виньетка (включается через 1 с) ----------
  let rt = null, post = null, postOn = false, scale = .8;
  const PU = { tD: { value: null }, uT: { value: 0 }, uCA: { value: .012 }, uGl: { value: 0 }, uGr: { value: .045 }, uRes: { value: new T.Vector2(1, 1) } };
  function makePost() {
    const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    rt = keep(new T.WebGLRenderTarget(4, 4, { type: half ? T.HalfFloatType : T.UnsignedByteType, depthBuffer: true }));
    PU.tD.value = rt.texture;
    const m = keep(new T.ShaderMaterial({ uniforms: PU, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `precision highp float;uniform sampler2D tD;uniform float uT,uCA,uGl,uGr;uniform vec2 uRes;varying vec2 vU;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 uv=vU;if(uGl>.01){float row=floor(uv.y*46.);float r=h(vec2(row,floor(uT*26.)));if(r<uGl*.4)uv.x+=(h(vec2(row,floor(uT*13.)))-.5)*.07*uGl;}
vec2 d=uv-.5;float k=dot(d,d)*(uCA+uGl*.05);vec3 c=vec3(texture2D(tD,uv+d*k).r,texture2D(tD,uv).g,texture2D(tD,uv-d*k).b);
c*=1.-.6*smoothstep(.3,.95,length(d*vec2(1.15,1.)));c+=(h(uv*uRes+fract(uT*7.3)*91.)-.5)*uGr*(1.-c*.5);gl_FragColor=vec4(max(c,0.),1.);\n#include <colorspace_fragment>\n}` }));
    post = new T.Mesh(keep(new T.PlaneGeometry(2, 2)), m); post.frustumCulled = false; W.postScene = new T.Scene(); W.postScene.add(post); W.postCam = new T.PerspectiveCamera(); resize();
  }
  function resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, W.lowQ ? 1.25 : 2);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix();
    if (rt) { rt.setSize(Math.max(4, w * pr * scale | 0), Math.max(4, h * pr * scale | 0)); PU.uRes.value.set(w * pr * scale, h * pr * scale); }
    glowMat.uniforms.uPx.value = pr * h / 900; W.snowU.uPx.value = pr * h / 900;
  }
  W.resize = resize; resize();

  // ---------- герой и твари ----------
  const hero = makeCar('hero', RNG(1)); hero.g.position.set(1.9, 0, 48); W.hero = hero;
  let eSeed = 100;
  W.spawnEnemy = (p, held) => {
    let e = W.enemies.find((x) => !x.alive && !x.g.visible);
    if (!e) { if (W.enemies.length >= 5) e = W.enemies.find((x) => !x.alive) || W.enemies[0]; }
    if (e) { scene.remove(e.g); W.enemies.splice(W.enemies.indexOf(e), 1); }
    e = makeCar('enemy', RNG(eSeed++)); e.g.position.copy(p); e.dz = -(8 + Math.random() * 12); e.lane = Math.random() < .5 ? -1.9 : 1.9; e.speed = 12;
    if (held) { e.mode = 'held'; e.hold.p.copy(p); }
    W.enemies.push(e); return e;
  };
  W.fly = (car, v, w) => { car.mode = 'fly'; car.v.copy(v); car.w.copy(w); };
  W.killEnemy = (e, p) => { if (!e.alive) return; e.alive = false; W.fly(e, V((Math.random() - .5) * 4, 7 + Math.random() * 3, (Math.random() - .5) * 4), V(Math.random() * 6 - 3, Math.random() * 4 - 2, Math.random() * 6 - 3));
    fx.play('explosion', p || e.g.position, { scale: 1 }); W.burst(e.g.position.clone().setY(1), 14, { size: [.15, .45], speed: [3, 8], up: [2, 5], colors: [0x1d1a1d, 0x2a2420, 0x3a1a12] }); SND.play('boom', e.g.position); W.flash(e.g.position.clone().setY(2), 0xff7a2a, 4); W.glitch(.5); e.deadAt = W.t; };

  // ---------- место атаки, щупальце, забеги ----------
  W.tent = makeTentacle(scene, FU);
  W.pg = new T.Group(); scene.add(W.pg);
  let run = null, attack = null, lastPlaces = [], station = null, veil = 0, veilDir = 0, pendingRun = false;
  const placeLamp = V(6, 6, 0);
  function clearPlace() {
    W.pg.traverse((o) => { if (o.isMesh && o.geometry && !Object.values(W.geo).includes(o.geometry) && o.geometry !== lumpGeo) { o.geometry.dispose?.(); } });
    scene.remove(W.pg); W.pg = new T.Group(); scene.add(W.pg); bodies.length = 0; chunks.list.length = 0; shards.list.length = 0; if (fx.clear) fx.clear();
    W.tent.mesh.visible = false; for (const k of ['uRiver', 'uBridge', 'uTunnel']) GU[k].value = 0; GU.uEarth.value.set(0, 0, 0, 0); GU.uBulge.value.set(0, 0, 1, 0); ravine.visible = false; W.snowU.uOn.value = 1;
    for (const e of W.enemies) if (e.lump || e.mode === 'held') { e.alive = false; e.g.visible = false; }
  }
  function startRun() {
    clearPlace(); W.runs++; S.seed = (S.seed || 1) + 1;
    const R = RNG(S.seed * 7919 + 13);
    let pi = S.place, quiet = false, st = false;
    if (S.random) {
      const r = R(); st = r < .25 && !(run && run.station); quiet = !st && r < .4;
      let k = 0; do { pi = R() * PLACES.length | 0; } while (lastPlaces.includes(pi) && ++k < 30);
      lastPlaces.push(pi); if (lastPlaces.length > 3) lastPlaces.shift(); S.place = pi;
    }
    const PL = PLACES[pi]; let P = null;
    if (!st) { P = PL.build(W, R); P.R = R; placeLamp.copy(P.lamp || V(P.root.x > 0 ? 5 : -5, 6.2, P.root.z)); }
    else { P = buildStation(R); placeLamp.set(6, 5, 0); }
    run = { pi, P, R, quiet, station: st, started: false };
    hero.g.position.set(1.9, 0, 48); hero.g.quaternion.identity(); hero.mode = 'drive'; hero.speed = 12; hero.speedT = 12; hero.dent.value = Math.max(0, hero.dent.value - .08);
    let k = 0; for (const e of W.enemies) { if (!e.alive || e.lump) continue; e.g.position.set(e.lane, 0, 48 + e.dz); e.mode = 'drive'; e.g.quaternion.identity(); k++; }
    for (; k < 3; k++) { const e = W.spawnEnemy(V(k % 2 ? -1.9 : 1.9, 0, 38 - k * 6)); e.dz = -(9 + k * 6); e.lane = k % 2 ? -1.9 : 1.9; }
    attack = null; hooks.onRun && hooks.onRun(pi, st);
  }
  function buildStation(R) { // станция зарядки: здесь щупальца не нападают
    const g = W.pg, z = (R() - .5) * 6;
    W.box(g, 0x2a2622, 6.8, 2.2, z, 1, 4.4, 1.2); W.box(g, 0x1c1a18, 5.4, 4.5, z, 5, .25, 5);
    W.box(g, keep(new T.MeshStandardMaterial({ color: 0x1a1206, emissive: 0xffa53a, emissiveIntensity: 2.4 })), 6.25, 2.6, z, .06, 1.6, .5);
    W.box(g, keep(new T.MeshStandardMaterial({ color: 0x0a1a12, emissive: 0x3fe09a, emissiveIntensity: 1.6 })), 4.8, 4.38, z, 3.6, .06, .2);
    return { root: V(6, 0, z), dir: V(0, 1, 0), station: 1, lamp: V(5.5, 4.2, z), trig: 0 };
  }
  W.inStation = () => run && run.station && Math.abs(hero.g.position.z - run.P.root.z) < 30;
  W.canAttack = () => !W.inStation() && !W.dialog;

  function trigger() {
    const P = run.P, PL = PLACES[run.pi], R = run.R;
    let kind;
    if (S.side === 'ally') kind = P.item ? (R() < .5 ? 'air' : 'throwEnemy') : 'crush';
    else kind = P.item ? ['air', 'throwHero', 'grab'][R() * 3 | 0] : (R() < .62 ? 'grab' : 'eject');
    if (S.forceKind) kind = S.forceKind;
    W.pg.updateMatrixWorld(true); PL.burst(W, P, R); SND.play(PL.id, P.root, 1.2); W.flash(P.root.clone().add(V(0, 1.5, 0)), 0xff9a50, 3.5); W.glitch(.55); fx.light.intensity = 0;
    shakeA = Math.max(shakeA, .6);
    attack = createAttack(W, P, S.side, kind, R); run.started = true; W.attack = attack;
  }

  // ---------- бросок предметов (бочка) ----------
  W.launch = (o, v) => { W.unbody(o); W.body(o, v, V(Math.random() * 6 - 3, Math.random() * 3, Math.random() * 6 - 3), { hh: .6, onLand: (ob, vy) => vy > 4 && W.explode(ob.position.clone(), ob) }); };
  W.catchItem = (o) => W.unbody(o);
  W.throwItem = (o, to, time, target) => { const p = o.position, v = V((to.x - p.x) / time, 0, (to.z - p.z) / time); v.y = (to.y - p.y) / time + 4.9 * time; const b = W.body(o, v, V(6, 2, 4), { hh: .6, onLand: (ob) => W.explode(ob.position.clone(), ob, target) }); b.target = target; };
  W.explode = (p, item, target) => {
    if (item) { item.visible = false; W.unbody(item); }
    fx.play('fuelTank', p, { scale: 1.1 }); W.burst(p, 18, { size: [.12, .4], speed: [4, 10], up: [2, 6], colors: [0x8e1a12, 0x6a120c, 0x2a2420], shape: [1, .1, .7] });
    SND.play('boom', p, 1.2); W.flash(p.clone().add(V(0, 1, 0)), 0xff7a2a, 5); W.glitch(.8); shakeA = Math.max(shakeA, .8);
    const hp = hero.g.position;
    if ((target === hero || hp.distanceTo(p) < 4.5) && hero.mode !== 'held') { W.fly(hero, V((hp.x - p.x) * .8, 5, (hp.z - p.z) * .8 - 2), V(1.2, .4, 1.8)); hero.dent.value = Math.min(.16, hero.dent.value + .04); }
    for (const e of W.enemies) if (e.alive && (e === target || e.g.position.distanceTo(p) < 4.5)) W.killEnemy(e, p);
  };

  // ---------- стрельба и нитро ----------
  let fireCD = 0, nitroCD = 0, boostT = 0; const tmp = V(), tmp2 = V(), gunW = V(), aimP = V();
  W.fire = () => {
    if (fireCD > 0 || hero.mode === 'fly') return; fireCD = .16;
    hero.gun.getWorldPosition(gunW); gunW.y += .05;
    let target = null, tp = null;
    const tv = W.tent.mesh.visible && attack && !attack.done;
    if (tv && (attack.victim === hero || S.side === 'enemy')) { tp = attack.coilPoint().clone(); target = 'tent'; }
    else { let bd = 55; for (const e of W.enemies) if (e.alive && e.mode !== 'held' && !e.lump) { const d = e.g.position.distanceTo(hero.g.position); if (d < bd) { bd = d; target = e; } } if (target) tp = target.g.position.clone().setY(1); }
    if (!tp) tp = hero.g.position.clone().add(V(0, 1.2, -30));
    aimP.copy(tp); const dir = tmp.copy(tp).sub(gunW).normalize();
    fx.play('muzzle', gunW, { dir: dir.clone(), scale: .9 }); fx.play('tracer', gunW, { to: tp.clone(), dir: dir.clone() }); SND.play('shot', gunW, .9);
    if (target === 'tent') { const q = attack.hit(tp); fx.play(S.side === 'ally' ? 'greenBlood' : 'redBlood', q, { normal: dir.clone().negate(), scale: .55 }); }
    else if (target) { fx.play('metalHole', tp, { normal: dir.clone().negate() }); target.hp--; if (target.hp <= 0) W.killEnemy(target, tp); }
    hooks.onShot && hooks.onShot();
  };
  W.nitro = () => {
    if (nitroCD > 0) return false; nitroCD = 5;
    const back = V(0, 0, 1).applyQuaternion(hero.g.quaternion), ex = hero.g.position.clone().addScaledVector(back, 2.3).setY(.6);
    fx.play('muzzle', ex, { dir: back, scale: 1.8 }); SND.play('nitro', ex); W.glitch(.35);
    if (attack && attack.victim === hero && attack.free('nitro')) return true;
    boostT = 1.3; return true;
  };

  // ---------- кадр ----------
  let shakeA = 0, camT = V(2, 6, 60), lookT = V(), look = V(1.9, 1, 30), heartT = 0, lastShotIdle = 0;
  const camOff = V(), qUp = new T.Quaternion(), eul = new T.Euler();
  W.frame = (dt) => {
    const t = (W.t += dt); fireCD -= dt; nitroCD -= dt; boostT -= dt;
    if (!run) startRun();
    // --- забег: веил (дымка) при переходе, без чёрного экрана
    if (veilDir) { veil = clamp(veil + veilDir * dt / .35, 0, 1); if (veil >= 1 && veilDir > 0) { startRun(); veilDir = -1; } if (veil <= 0 && veilDir < 0) veilDir = 0; }
    const hp = hero.g.position;
    if (!run.started && !run.quiet && !run.station && hp.z < run.P.trig && W.canAttack()) trigger();
    if (!veilDir && hp.z < -62 && (!attack || attack.done) && hero.mode === 'drive') veilDir = 1;
    if (S.pendingRun) { S.pendingRun = false; veilDir = 1; }

    // --- герой
    if (hero.mode === 'drive') {
      const target = boostT > 0 ? 22 : hero.speedT; hero.speed += (target - hero.speed) * (1 - Math.exp(-dt * (target < hero.speed ? 3.5 : 1.2)));
      if (attack && !attack.done && attack.victim !== hero) hero.speedT = Math.max(hero.speedT - dt * 3, 4); else if (!attack || attack.done) hero.speedT += (12 - hero.speedT) * dt * .5;
      hp.z -= hero.speed * dt; hp.x += (1.9 + Math.sin(t * .37) * .35 - hp.x) * (1 - Math.exp(-dt * 1.5)); hp.y += (0 - hp.y) * dt * 8;
      eul.set(Math.sin(t * 7.1) * .006 * hero.speed / 12, Math.sin(t * .37) * -.04, Math.sin(t * 5.3) * .008); qUp.setFromEuler(eul); hero.g.quaternion.slerp(qUp, 1 - Math.exp(-dt * 6));
    } else if (hero.mode === 'held') {
      hp.lerp(hero.hold.p, 1 - Math.exp(-dt * 9)); hero.speed *= Math.exp(-dt * 5);
      eul.set(Math.sin(t * 2.3) * .22, Math.sin(t * 1.3) * .3, Math.cos(t * 1.9) * .25); qUp.setFromEuler(eul); hero.g.quaternion.slerp(qUp, 1 - Math.exp(-dt * 3));
    }
    for (const c of [hero, ...W.enemies]) stepFly(c, dt);
    // --- твари
    for (const e of W.enemies) {
      const p = e.g.position;
      if (e.mode === 'drive' && e.alive) { const tz = hp.z + e.dz; e.speed = clamp((p.z - tz) * 1.2 + hero.speed, 0, 24); p.z -= e.speed * dt; p.x += (e.lane + Math.sin(t * .8 + e.dz) * .6 - p.x) * (1 - Math.exp(-dt * 1.4)); p.y += -p.y * dt * 8;
        eul.set(0, Math.sin(t * .8 + e.dz) * -.08, Math.sin(t * 6 + e.dz) * .01); qUp.setFromEuler(eul); e.g.quaternion.slerp(qUp, 1 - Math.exp(-dt * 4)); }
      else if (e.mode === 'held') { p.lerp(e.hold.p, 1 - Math.exp(-dt * 10)); eul.set(Math.sin(t * 2) * .3, t * .4, Math.cos(t * 1.6) * .3); qUp.setFromEuler(eul); e.g.quaternion.slerp(qUp, 1 - Math.exp(-dt * 3)); }
      if (e.lump) { e.lump.rotation.y += dt * 2; e.lump.scale.setScalar(1.05 - .25 * e.crushK); }
      e.glowM.emissiveIntensity = e.alive ? 2.2 + Math.sin(t * 5 + e.dz) * .9 : Math.max(0, e.glowM.emissiveIntensity - dt * 3);
      if (!e.alive && e.deadAt && t - e.deadAt > 3.5) e.g.visible = false;
      if (e.target && e.mode === 'fly' && e.target.alive && e.g.position.distanceTo(e.target.g.position) < 2.6) { W.killEnemy(e.target, e.target.g.position.clone()); SND.play('crunch', e.g.position); e.target = null; }
    }
    // --- атака
    if (attack && !attack.done) { attack.update(dt); if (attack.done) { hooks.onAttackEnd && hooks.onAttackEnd(); if (hero.mode === 'drive') hero.speedT = 12; } }
    if (run.P.tick) run.P.tick(dt, t, run.P);
    stepBodies(dt); stepPool(chunks, dt); stepPool(shards, dt);
    // --- сердце груза бьётся
    heartT += dt; if (heartT > 1.25) { heartT = 0; SND.play('heart', hp, .7); }
    const hb = (x) => Math.exp(-x * x * 60); const ph = heartT; hero.heart.scale.setScalar(.3 * (1 + .18 * hb(ph - .05) + .1 * hb(ph - .27)));
    // --- пушка смотрит на цель плавно
    const tgt = W.tent.mesh.visible && attack && !attack.done ? attack.coilPoint() : null;
    { const gw = hero.gun.getWorldPosition(tmp2); const to = tgt || aimP; const yaw = Math.atan2(-(to.x - gw.x), -(to.z - gw.z)) - eulY(hero.g.quaternion); hero.gun.rotation.y += (Math.atan2(Math.sin(yaw), Math.cos(yaw)) - hero.gun.rotation.y) * (1 - Math.exp(-dt * 6)); }
    // --- свет: фары, фонарь места и вспышки
    head.position.copy(hp).add(V(0, 1.6, -3).applyQuaternion(hero.g.quaternion)); GU.uHP.value.copy(hp).add(V(0, .5, -5).applyQuaternion(hero.g.quaternion));
    flashV *= Math.exp(-dt * 4.5); const fxl = fx.light.intensity || 0;
    lamp.position.copy(flashV > .3 ? flashP : fxl > .3 ? fx.light.position : placeLamp);
    lamp.intensity = 1.2 + Math.sin(t * 13) * .05 + flashV * 2.2 + fxl * .5;
    if (flashV > .3) lamp.color.copy(flashC); else lamp.color.lerp(fxl > .3 ? fx.light.color : new T.Color(0xffa04a), .1);
    FU.uFP.value.copy(lamp.position); FU.uFC.value.set(lamp.color.r, lamp.color.g, lamp.color.b).multiplyScalar(lamp.intensity * .35);
    // --- камера: тяжёлая, с запаздыванием и дыханием; во время атаки смотрит на щупальце
    const fwd = V(0, 0, -1);
    camOff.set(-.6 + Math.sin(t * .23) * .5, 3.7 + Math.sin(t * .31) * .25, 8.8);
    let lk = tmp.copy(hp).add(V(0, 1.1, -7));
    if (attack && !attack.done && W.tent.mesh.visible) { const mid = W.tent.pts[(TN * .55) | 0]; lk.lerp(mid, .38); camOff.x += (attack.victim === hero ? 2.6 : 1.6) * Math.sign(hp.x - attack.coilPoint().x || 1); camOff.y += 1 + (hero.mode === 'held' ? hp.y * .5 : 0); camOff.z += .6; }
    camT.copy(hp).add(camOff); if (hp.y < 0) camT.y = 4;
    if (GU.uTunnel.value > .5 && Math.abs(camT.z) < 36) { const ex = camT.x / 6.6, ey = camT.y / 5.2, r = Math.hypot(ex, ey); if (r > .92) { camT.x *= .92 / r; camT.y *= .92 / r; } camT.y = Math.max(1.2, camT.y); }
    cam.position.lerp(camT, 1 - Math.exp(-dt * 2.1)); look.lerp(lk, 1 - Math.exp(-dt * 2.8));
    const sh = fx.shake(tmp2, .35); shakeA *= Math.exp(-dt * 2.6); sh.add(V(Math.sin(t * 37) * shakeA * .25, Math.sin(t * 43 + 1) * shakeA * .2, 0));
    cam.position.add(sh); cam.lookAt(look); cam.position.sub(sh);
    cam.updateMatrixWorld(); SND.listen(cam);
    // --- юниформы жизни мира
    GU.uT.value = t; skyU.uT.value = t; skyU.uFl.value = Math.max(0, Math.sin(t * .13) > .995 ? 1 : skyU.uFl.value * Math.exp(-dt * 6)); glowMat.uniforms.uT.value = t; fogU.uT.value = t;
    houses.material.uniforms.uT.value = t; W.snowU.uT.value = t; W.snowU.uC.value.copy(cam.position);
    fx.update(dt * fx.timeScale, cam);
    // --- кадр рисуется один раз
    glitchV *= Math.exp(-dt * 3); PU.uGl.value = glitchV + (veil > 0 ? veil * .3 : 0); PU.uT.value = t; PU.uCA.value = .012 + shakeA * .03;
    scene.fog.density = .03 + veil * .12;
    if (postOn) { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(W.postScene, W.postCam); }
    else renderer.render(scene, cam);
    if (!postOn && t > 1.1) { makePost(); postOn = true; }
    hooks.onHud && hooks.onHud({ nitro: clamp(1 - nitroCD / 5, 0, 1), held: hero.mode === 'held', hits: attack && attack.victim === hero ? attack.hits / attack.need : 0, veil });
  };
  const eulY = (q) => { eul.setFromQuaternion(q, 'YXZ'); return eul.y; };
  function stepFly(c, dt) {
    if (c.mode === 'fly') {
      c.v.y -= 9.8 * dt; c.g.position.addScaledVector(c.v, dt); c.g.rotation.x += c.w.x * dt; c.g.rotation.y += c.w.y * dt; c.g.rotation.z += c.w.z * dt;
      if (c.g.position.y < 0 && c.v.y < 0) {
        c.g.position.y = 0; const vy = -c.v.y; SND.play('land', c.g.position, Math.min(1.2, vy / 8)); fx.play('dustWave', c.g.position, { scale: .5 }); shakeA = Math.max(shakeA, Math.min(.8, vy * .05));
        if (c.lump) { c.v.multiplyScalar(.4); c.v.y = vy * .25; if (vy < 3) { c.mode = 'rest'; } W.burst(c.g.position.clone().setY(.3), 6, { size: [.1, .3], speed: [2, 5], up: [1, 3], colors: [0x1d1a1d, 0x3a1a12] }); return; }
        if (vy > 4) { c.v.y = vy * .32; c.v.x *= .55; c.v.z *= .55; c.w.multiplyScalar(.5); } else { c.mode = c.alive ? 'recover' : 'rest'; c.rec = 0; c.v.set(0, 0, 0); }
      }
    } else if (c.mode === 'recover') {
      c.rec += dt; eul.set(0, 0, 0); qUp.setFromEuler(eul); c.g.quaternion.slerp(qUp, 1 - Math.exp(-dt * 4)); c.g.position.y += -c.g.position.y * dt * 6;
      if (c.rec > .9) { c.mode = 'drive'; if (c === hero) hero.speedT = 12; }
    }
  }
  W.setPlace = (i) => { S.place = i; S.random = false; S.pendingRun = true; };
  W.dispose = () => { try { fx.dispose(); } catch (e) {} for (const x of own) try { x.dispose(); } catch (e) {} for (const e of W.enemies) e.g.traverse((o) => o.geometry && o.geometry.dispose?.()); };
  W.lowQuality = () => { W.lowQ = true; scale = .65; if (fx) fx.quality = .6; resize(); };
  return W;
}
