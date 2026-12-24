// ===== 13 МЕСТ АТАКИ. У каждого: build (место целое, щупальца не видно) и burst (ломается каждый раз по-своему) =====
if (typeof RECIPES !== 'undefined' && typeof P !== 'undefined') Object.assign(RECIPES, {
  snowBurst: { layers: [P.dust(40, [.4, .85], [2, 6], { color: ['#e8eef2', '#b9c4cc'], alpha: [.5, .75], life: [1.4, 2.6], gravity: .4 }), P.solid('rock', 22, [.12, .35], [2, 6], ['#eef3f6', '#cfd8de'], { up: [3, 7] })], shake: .35, sound: null },
  steamBurst: { layers: [P.smoke(30, [.4, .8], [2, 5], { aim: 'up', spread: .5, color: ['#d9e0e2', '#a9b2b6'], alpha: [.35, .55], life: [1.6, 3], gravity: -1.6 })], sound: null },
  steamJet: { stream: 1, layers: [P.smoke(18, [.14, .3], [2.4, 4], { aim: 'dir', spread: .25, color: ['#dfe6e8', '#b7c0c3'], life: [.9, 1.8], grow: 5, alpha: .32, gravity: -1 })], sound: null },
  waterJet: { stream: 1, layers: [P.drops(40, [2.5, 4.5], ['#cfe0e4', '#7f9aa3'], { aim: 'dir', spread: .18, size: [.03, .07], life: [.5, 1] }), P.splash(3, [.1, .2], ['#cfe0e4', '#8fb0ba'], { aim: 'dir', spread: .3 })], sound: null },
  earthBurst: { layers: [P.solid('rock', 30, [.08, .3], [2, 6], ['#3d2c1d', '#4f3a26', '#2c2016'], { up: [3, 7] }), P.dust(18, [.3, .6], [1, 3], { color: ['#4a3a2a', '#2e241a'], alpha: [.4, .6] }), P.drops(14, [3, 6], ['#3a2a1c', '#241a12'], { spread: .6 })], shake: .4, sound: null },
  sparkBurst: { layers: [P.sparks(26, [2, 6.5], { aim: 'dir', spread: .9, color: ['#ffd9a0', '#ff7a2a'], life: [.3, .9] }), P.glow([.3, .6], ['#bfe0ff', '#4f8fff'], .1, { n: 2, step: .08 })], sound: null },
});
const PI2 = Math.PI * 2;
const ICON = {
  ice: 'M3 15h18M5 15l2-5 3 2 2-6 3 4 2-3 2 8M8 19l2-2M14 19l2-2',
  asphalt: 'M6 21L10 3M18 21L14 3M12 4v2M12 9v2M8 16l2-3 2 2 2-4 2 3',
  window: 'M5 3h14v18H5zM12 3v18M5 12h14M15 6l-2 3 3-1',
  wall: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19M11 11l2 2-2 1',
  roof: 'M2 12l10-8 10 8M5 10v10h14V10M7 12v4M10 12v3M14 12v5M17 12v3',
  bridge: 'M2 10h20M2 14h20M4 10V7M8 10V7M12 10V7M16 10V7M20 10V7M2 7h20M5 14v7M19 14v7',
  manhole: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M7 9h10M6 12h12M7 15h10M10 3c0-2 4-2 4 0',
  snow: 'M2 20c3-8 7-10 10-10s7 4 10 10zM7 6l1 1M12 3v2M17 6l-1 1',
  wreck: 'M3 16l2-5h7l3 3h5l1 2v2H3zM7 18a1.5 1.5 0 1 0 0 .1M17 18a1.5 1.5 0 1 0 0 .1M11 11l1 3-2 2',
  grave: 'M7 20V9a5 5 0 0 1 10 0v11M4 20h16M10 12h4M10 15h4',
  wagon: 'M3 5h18v11H3zM6 8h3v3H6zM11 8h3v3h-3zM16 8h3v3h-3zM6 19a1.5 1.5 0 1 0 0 .1M18 19a1.5 1.5 0 1 0 0 .1M2 21h20',
  barrel: 'M7 4h10v16H7zM7 8.5h10M7 15.5h10M10 4v4.5M5 22l3-2M19 22l-3-2',
  tunnel: 'M3 20v-8a9 9 0 0 1 18 0v8M7 20v-7a5 5 0 0 1 10 0v7M12 3v2',
};
function houseMat(W) {
  if (W._house) return W._house;
  const m = W.keep(new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 }, uWin: { value: 1 } }]),
    vertexShader: `varying vec3 vW,vN;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `precision highp float;uniform vec3 uFP,uFC;uniform float uT,uWin;varying vec3 vW,vN;\n#include <fog_pars_fragment>\n${GN}
void main(){vec3 N=normalize(vN);vec2 f=abs(N.x)>.5?vW.zy:(abs(N.z)>.5?vW.xy:vW.xz);
vec2 b=f*vec2(3.6,7.2);b.x+=step(1.,mod(floor(b.y),2.))*.5;vec2 bf=fract(b);float mortar=step(.07,bf.x)*step(.1,bf.y);
vec3 brick=mix(vec3(.15,.075,.055),vec3(.23,.12,.08),h(floor(b)))*mix(.45,1.,mortar);
float pl=smoothstep(.42,.62,fb(f*.45));vec3 plaster=vec3(.2,.2,.185)*(.6+.6*fb(f*3.));vec3 c=mix(brick,plaster,pl);
c*=1.-.5*smoothstep(.5,.82,fb(vec2(f.x*2.6,f.y*.35)))*smoothstep(5.,0.,f.y);c*=1.-.6*smoothstep(.02,0.,abs(fb(f*.8+4.)-.5))*.7;
if(abs(N.y)<.5&&uWin>.5){vec2 g=vec2(f.x/3.,(f.y-.2)/3.2);vec2 id=floor(g),q=fract(g);float win=step(.27,q.x)*step(q.x,.73)*step(.22,q.y)*step(q.y,.78)*step(0.,g.y);float lit=step(.82,h(id+7.));
 c=mix(c,lit>.5?vec3(.75,.44,.16)*(.55+.25*sin(uT*.7+id.x*3.)):vec3(.012,.015,.02),win);}
if(N.y>.5)c=mix(vec3(.4,.44,.5),vec3(.55,.6,.66),fb(f*2.));
vec3 L=normalize(vec3(-.4,1.,.3));vec3 col=c*(.32+.38*max(dot(N,L),0.))*vec3(.62,.7,.9);
vec3 Lp=uFP-vW;float dd=dot(Lp,Lp);col+=c*uFC*max(dot(N,Lp*inversesqrt(dd+.01)),0.)*6./(1.+dd*.05);
gl_FragColor=vec4(col,1.);\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` }));
  m.uniforms.uFP = W.FU.uFP; m.uniforms.uFC = W.FU.uFC; W._house = m; return m;
}
function house(W, x0, z0, depth, len, hgt) {
  const b = W.mesh(W.geo.BOX, houseMat(W), W.pg, x0 + depth / 2, hgt / 2, z0, depth, hgt, len);
  W.box(W.pg, 0x1a1a1c, x0 + depth / 2, hgt + .15, z0, depth + .6, .3, len + .6);
  return b;
}
const rnd = (R, a, b) => a + R() * (b - a);
const pick = (R, a) => a[R() * a.length | 0];

const PLACES = [
  { id: 'ice', name: 'Лёд на реке', text: 'Льдины встают дыбом и разлетаются, летят брызги.',
    build(W, R) {
      W.GU.uRiver.value = 1; const root = V(rnd(R, 9.5, 13), 0, rnd(R, -3, 3)), floes = [], n = 9 + (R() * 8 | 0);
      const hole = W.mesh(W.keep(new T.CircleGeometry(1, 20)), W.mat(0x07121a, { roughness: .08, metalness: .9 }), W.pg, root.x, .02, root.z, 1, 1, 1); hole.rotation.x = -Math.PI / 2; hole.scale.set(2.4 + R(), 2.1 + R() * 1.2, 1); hole.visible = false;
      for (let i = 0; i < n; i++) { const a = i / n * PI2 + R() * .4, r = rnd(R, .8, 3); floes.push(W.box(W.pg, pick(R, [0x46535f, 0x52606c, 0x3e4a55]), root.x + Math.cos(a) * r, .05, root.z + Math.sin(a) * r, rnd(R, 1, 2.4), .22, rnd(R, .9, 2.2))); floes[i].rotation.y = R() * 3; floes[i].userData.a = a; }
      return { root, dir: V(rnd(R, -.35, -.1), 1, rnd(R, -.2, .2)), trig: 13, floes, hole, lamp: V(6, 6.2, root.z) };
    },
    burst(W, P, R) {
      P.hole.visible = true;
      for (const f of P.floes) { const a = f.userData.a, out = V(Math.cos(a), 0, Math.sin(a)); W.body(f, out.clone().multiplyScalar(rnd(R, 1.5, 6)).setY(rnd(R, 3, 9)), V(rnd(R, -9, 9), rnd(R, -2, 2), rnd(R, -9, 9)), { hh: .14, onLand: (o, vy) => { W.fx.play('splashSmall', o.position.clone().setY(.05), { scale: .8 + vy * .05 }); W.snd.play('water', o.position, .7); } }); }
      W.fx.play('waterBlast', P.root, { scale: 1.1 }); W.fx.play('iceCrack', P.root, { scale: 1.2 });
      W.burst(P.root, 22, { R, size: [.08, .28], speed: [3, 8], up: [2, 6], colors: [0xc9e2ea, 0x9fc3cf, 0xe6f3f7], shard: 1, shape: [1, .5, 1] });
      W.snd.play('water', P.root);
    } },
  { id: 'asphalt', name: 'Асфальт', text: 'Дорога вспучивается, куски летят вверх.',
    build(W, R) {
      const root = V(1.9 + rnd(R, -.9, .9), 0, rnd(R, -4, -1));
      const patch = W.mesh(W.keep(new T.PlaneGeometry(18, 18, 72, 72)), W.groundMat, W.pg, root.x, .012, root.z); patch.rotation.x = -Math.PI / 2;
      return { root, dir: V(0, 1, 0), trig: 11, bul: 0, bulT: -1, lamp: V(5.4, 6.1, root.z + 4) };
    },
    burst(W, P, R) {
      P.bulT = 0; P.h = rnd(R, 1, 1.6); P.r = rnd(R, 1.8, 2.8);
      W.burst(P.root.clone().setY(.4), 18 + (R() * 10 | 0), { R, size: [.35, 1.1], speed: [3, 9], up: [3, 7], colors: [0x1a1b1d, 0x232427, 0x141516, 0x2d2b28], shape: [1, .22, .8], r: 1.6 });
      W.fx.play('roadCollapse', P.root, { scale: 1 }); W.fx.play('stoneChips', P.root.clone().setY(.3), { normal: V(0, 1, 0), scale: 1.5 }); W.fx.play('dustWave', P.root, { scale: .9 });
      W.scar(P.root.clone().setY(.03), V(0, 1, 0), P.r * .75);
    },
    tick(dt, t, P) { if (P.bulT < 0) return; P.bulT += dt; const k = P.bulT; const hh = P.h * (k < .18 ? k / .18 : .3 + .7 * Math.exp(-(k - .18) * 3)); P.W.GU.uBulge.value.set(P.root.x, P.root.z, P.r, hh); } },
  { id: 'window', name: 'Окно дома', text: 'Вылетают стёкла и рама, сыплются кирпичи.',
    build(W, R) {
      house(W, 7.2, 0, 10, 26, 9.6); const ws = [], cells = [];
      for (const kz of [-2, -1, 0, 1]) for (const ky of [0, 1, 2]) cells.push([kz, ky]);
      for (let i = 0; i < 3; i++) { const c = cells.splice(R() * cells.length | 0, 1)[0], z = (c[0] + .5) * 3, y = .2 + (c[1] + .5) * 3.2, g = new T.Group(); g.position.set(7.17, y, z); W.pg.add(g);
        const fr = [W.box(g, 0x2a2018, 0, .93, 0, .12, .14, 1.5), W.box(g, 0x2a2018, 0, -.93, 0, .12, .14, 1.5), W.box(g, 0x2a2018, 0, 0, .73, .12, 1.9, .12), W.box(g, 0x2a2018, 0, 0, -.73, .12, 1.9, .12), W.box(g, 0x2a2018, 0, 0, 0, .1, 1.8, .07)];
        const lit = R() < .4, gl = W.box(g, lit ? W.keep(new T.MeshStandardMaterial({ color: 0x1a1008, emissive: 0xb86a24, emissiveIntensity: .8, transparent: true, opacity: .85 })) : W.mat(0x223038, { roughness: .1, metalness: .7, transparent: true, opacity: .8 }), .02, 0, 0, .03, 1.8, 1.4);
        const hole = W.box(g, 0x020202, .12, 0, 0, .02, 1.8, 1.4); hole.visible = false; ws.push({ g, fr, gl, hole }); }
      const win = ws[R() * 3 | 0]; return { root: win.g.position.clone(), dir: V(-1, rnd(R, -.05, .25), rnd(R, -.2, .2)), trig: 13, win, lamp: V(5.4, 6.1, win.g.position.z + 3), rain: 0 };
    },
    burst(W, P, R) {
      const w = P.win; w.gl.visible = false; w.hole.visible = true; const p = w.g.position;
      W.fx.play('glassBurst', p.clone().add(V(-.2, 0, 0)), { normal: V(-1, 0, 0), scale: 1.2 });
      W.burst(p.clone().add(V(-.3, 0, 0)), 30, { R, size: [.08, .3], speed: [4, 10], up: [1, 4], colors: [0x9fb8c0, 0xc8dde2, 0x7f9aa3], shard: 1, dir: V(-1, .1, 0), spread: .6, shape: [1, 1, .08] });
      for (const f of w.fr) { W.pg.attach(f); W.body(f, V(rnd(R, -9, -4), rnd(R, 1, 5), rnd(R, -3, 3)), V(rnd(R, -8, 8), rnd(R, -6, 6), rnd(R, -8, 8)), { hh: .08, onLand: (o) => W.snd.play('land', o.position, .4) }); }
      W.burst(p.clone().add(V(-.1, .9, 0)), 14, { R, size: [.18, .3], speed: [1, 4], up: [0, 2], colors: [0x5b3426, 0x6e4030, 0x4a2a1e], dir: V(-1, -.2, 0), shape: [1, .5, .5] });
      W.scar(p.clone().add(V(-.04, 0, 0)), V(-1, 0, 0), 1.5); P.rain = 1.6;
    },
    tick(dt, t, P) { if (P.rain > 0) { P.rain -= dt; if (Math.random() < dt * 12) P.W.burst(P.win.g.position.clone().add(V(-.15, .95 + Math.random() * .3, (Math.random() - .5) * 1.6)), 1, { size: [.16, .28], speed: [.4, 1.5], colors: [0x5b3426, 0x6e4030, 0x4a2a1e], dir: V(-1, -.3, 0), shape: [1, .5, .5] }); } } },
  { id: 'wall', name: 'Стена дома', text: 'Щупальце пробивает стену насквозь, падают плиты, всё в пыли.',
    build(W, R) { house(W, 7.2, 0, 10, 26, rnd(R, 6.5, 9.6)); const root = V(7.15, rnd(R, 1.2, 2.8), rnd(R, -3.5, 3.5)); return { root, dir: V(-1, rnd(R, -.1, .15), rnd(R, -.25, .25)), trig: 13, lamp: V(5.4, 6.1, root.z + 3), dust: 0 }; },
    burst(W, P, R) {
      const n = 5 + (R() * 5 | 0);
      for (let i = 0; i < n; i++) { const pl = W.box(W.pg, pick(R, [0x35302c, 0x3d3833, 0x2b2725, 0x4a2a1e]), 7.1, P.root.y + rnd(R, -1, 1.2), P.root.z + rnd(R, -1.3, 1.3), rnd(R, .15, .3), rnd(R, .6, 1.4), rnd(R, .6, 1.3)); pl.rotation.set(R(), R(), R());
        W.body(pl, V(rnd(R, -7, -2), rnd(R, 0, 4), rnd(R, -2.5, 2.5)), V(rnd(R, -6, 6), rnd(R, -3, 3), rnd(R, -6, 6)), { hh: .12, onLand: (o, vy) => { W.snd.play('land', o.position, .5); vy > 5 && W.fx.play('dustWave', o.position, { scale: .4 }); } }); }
      W.burst(P.root.clone().add(V(-.2, 0, 0)), 26, { R, size: [.1, .34], speed: [3, 8], up: [0, 3], colors: [0x5b3426, 0x6e4030, 0x3d3833, 0x2b2725], dir: V(-1, 0, 0), spread: .8, shape: [1, .5, .6] });
      W.fx.play('stoneChips', P.root, { normal: V(-1, 0, 0), scale: 2 }); W.fx.play('dustWave', P.root.clone().setY(0), { scale: 1.4 });
      W.scar(P.root.clone(), V(-1, 0, 0), rnd(R, 1.4, 2)); P.dust = 2.5;
    },
    tick(dt, t, P) { if (P.dust > 0) { const d0 = P.dust; P.dust -= dt; if (Math.floor(d0 * 2) !== Math.floor(P.dust * 2)) P.W.fx.play('dustWave', P.root.clone().add(V(-1.5, -P.root.y, (Math.random() - .5) * 3)), { scale: .7 }); } } },
  { id: 'roof', name: 'Крыша', text: 'Ломается край крыши, вниз летят снег, сосульки и обломки.',
    build(W, R) {
      const hgt = rnd(R, 6, 7.4); house(W, 7.8, 0, 9, 26, hgt); const edge = [], ices = [], z0 = rnd(R, -3, 3);
      for (let i = 0; i < 9; i++) { const z = -12 + i * 3; edge.push(W.box(W.pg, 0x1e1b19, 7.5, hgt + .1, z, 1.2, .3, 3)); const s = W.box(W.pg, 0xb9c4cd, 7.5, hgt + .38, z, 1.25, .26, 3); s.userData.snow = 1; edge.push(s); }
      for (let i = 0; i < 26; i++) { const z = -12 + R() * 24, L = rnd(R, .3, 1.1), c = W.mesh(W.geo.CONE, W.mat(0xc8e2ec, { roughness: .1, metalness: .3, transparent: true, opacity: .85 }), W.pg, 7.0 + R() * .15, hgt - .05 - L / 2, z, .06 + R() * .05, L, .06 + R() * .05); c.rotation.x = Math.PI; ices.push(c); }
      return { root: V(7.4, hgt, z0), dir: V(-.55, -.4, rnd(R, -.2, .2)), trig: 13, edge, ices, hgt, lamp: V(5.4, 6.1, z0 + 3) };
    },
    burst(W, P, R) {
      for (const e of P.edge) if (Math.abs(e.position.z - P.root.z) < 3.5) { e.scale.z *= .5 + R() * .4; W.body(e, V(rnd(R, -6, -1), rnd(R, 1, 5), rnd(R, -2, 2)), V(rnd(R, -5, 5), rnd(R, -2, 2), rnd(R, -5, 5)), { hh: .14, onLand: (o) => { W.snd.play('land', o.position, .5); o.userData.snow && W.fx.play('snowBurst', o.position, { scale: .4 }); } }); }
      for (const c of P.ices) if (Math.abs(c.position.z - P.root.z) < 5) W.body(c, V(rnd(R, -2, 0), rnd(R, -1, 1), 0), V(rnd(R, -6, 6), 0, rnd(R, -6, 6)), { hh: .05, onLand: (o) => { o.visible = false; W.burst(o.position.clone(), 6, { size: [.05, .14], speed: [1, 3], up: [1, 2], colors: [0xc8e2ec, 0x9fc3cf], shard: 1 }); W.snd.play('flick', o.position, .5); } });
      W.fx.play('snowBurst', P.root, { scale: 1.2 }); W.burst(P.root, 18, { R, size: [.15, .45], speed: [2, 6], up: [1, 4], colors: [0xc9d2da, 0xe3e9ee], dir: V(-1, 0, 0), shape: [1, .6, 1] });
      W.burst(P.root, 10, { R, size: [.12, .4], speed: [2, 6], up: [1, 3], colors: [0x1e1b19, 0x2b2725], dir: V(-1, 0, 0), shape: [1, .25, .9] });
    } },
  { id: 'bridge', name: 'Под мостом', text: 'Перила гнутся и отлетают, плиты моста подпрыгивают.',
    build(W, R) {
      W.GU.uBridge.value = 1; W.ravine.visible = true; const rz = rnd(R, -5, 5), plates = [], rails = [], stat = [];
      for (let i = 0; i < 13; i++) plates.push(W.box(W.pg, pick(R, [0x1c1c1e, 0x202022, 0x1a191a]), 0, -.18, -11.5 + i * 1.92, 9.2, .36, 1.88));
      W.box(W.pg, 0x3a2418, -3.2, -1.1, 0, .5, 1.4, 25); W.box(W.pg, 0x3a2418, 3.2, -1.1, 0, .5, 1.4, 25);
      for (const z of [-12.4, 12.4]) W.box(W.pg, 0x2b2725, 0, -7, z, 9.8, 14, 1.2);
      const M4 = W.M4, stParts = [];
      for (const sd of [-1, 1]) for (let i = 0; i < 18; i++) { const z = -12 + i * 1.41, x = sd * 4.55;
        if (sd > 0 && Math.abs(z - rz) < 4.5) { rails.push(W.box(W.pg, 0x2e2a27, x, .55, z, .12, 1.1, .12, { metalness: .6 })); if (i < 17) rails.push(W.box(W.pg, 0x3a3430, x, 1.05, z + .7, .09, .09, 1.41, { metalness: .6 })); }
        else { stParts.push([W.geo.BOX, M4(x, .55, z, .12, 1.1, .12)]); if (i < 17) stParts.push([W.geo.BOX, M4(x, 1.05, z + .7, .09, .09, 1.41)]); } }
      W.mesh(W.merge(stParts), W.mat(0x2e2a27, { metalness: .6 }), W.pg);
      return { root: V(5.3, -2.6, rz), dir: V(-.25, 1, 0), trig: 12, plates, rails, lamp: V(5.4, 6.1, rz + 3) };
    },
    burst(W, P, R) {
      for (const r of P.rails) { const d = Math.abs(r.position.z - P.root.z); if (d < 2.2 || R() < .35) W.body(r, V(rnd(R, 1, 5), rnd(R, 2, 7), rnd(R, -3, 3)), V(rnd(R, -6, 6), rnd(R, -4, 4), rnd(R, -9, -2)), { hh: .06, onLand: (o) => W.snd.play('clang', o.position, .4) }); else { r.rotation.z = -.35 - R() * .4; r.rotation.x = (R() - .5) * .5; } }
      for (const p of P.plates) { const d = Math.abs(p.position.z - P.root.z); if (d < 8) W.body(p, V(), null, { spring: { base: -.18, y: 0, vy: (8 - d) * rnd(R, .5, .9), rx: rnd(R, -.15, .15), rz: rnd(R, -.12, .12) } }); }
      W.fx.play('woodBurst', P.root.clone().setY(0), { scale: 1.3 }); W.fx.play('stoneChips', V(4.2, .1, P.root.z), { normal: V(-.3, 1, 0), scale: 1.4 });
      W.burst(V(4.3, .1, P.root.z), 16, { R, size: [.2, .7], speed: [3, 8], up: [3, 6], colors: [0x5f4529, 0x7a5a38, 0x2a2420], shape: [1, .12, .25] });
    } },
  { id: 'manhole', name: 'Люк', text: 'Крышка улетает вверх и с грохотом падает на дорогу, из дыры валит пар.',
    build(W, R) {
      const root = V(1.9 + rnd(R, -1, 1), 0, rnd(R, -4, -1)), cover = W.mesh(W.geo.CYL, W.mat(0x2a2522, { metalness: .7, roughness: .5 }), W.pg, root.x, .04, root.z, .55, .08, .55);
      W.mesh(W.geo.CYL, W.mat(0x161412, { metalness: .5 }), W.pg, root.x, .01, root.z, .66, .02, .66);
      return { root, dir: V(0, 1, 0), trig: 11, cover, steam: 0, lamp: V(5.4, 6.1, root.z + 4) };
    },
    burst(W, P, R) {
      W.body(P.cover, V(rnd(R, -2, 2), rnd(R, 10, 14), rnd(R, -2, 2)), V(rnd(R, 6, 14), rnd(R, -3, 3), rnd(R, 6, 12)), { hh: .05, bounce: .35, onLand: (o, vy) => { W.snd.play('clang', o.position, Math.min(1.3, vy / 7)); W.fx.play('stoneChips', o.position, { normal: V(0, 1, 0) }); W.fx.play('dustWave', o.position, { scale: .35 }); } });
      W.scar(P.root.clone().setY(.03), V(0, 1, 0), .9); W.fx.play('steamBurst', P.root, { scale: 1.2 });
      P.jet = W.fx.start('steamJet', P.root.clone().setY(.2), { dir: V(0, 1, 0) }); P.steam = rnd(R, 7, 10); W.snd.play('steam', P.root);
    },
    tick(dt, t, P) { if (P.steam > 0) { P.steam -= dt; if (Math.random() < dt * .8) P.W.snd.play('steam', P.root, .8); if (P.steam <= 0 && P.jet) P.jet.stop(); } } },
  { id: 'snow', name: 'Сугроб', text: 'Сугроб взрывается снегом и комьями.',
    build(W, R) {
      const root = V(rnd(R, 6.4, 8), 0, rnd(R, -3, 3)), g = W.keep(new T.SphereGeometry(1, 24, 10, 0, PI2, 0, Math.PI / 2)), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 1 + .18 * Math.sin(p.getX(i) * 4.3 + R()) * Math.cos(p.getZ(i) * 3.7) ; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals();
      const d = W.mesh(g, W.mat(0xaab6c0, { roughness: .95 }), W.pg, root.x + 1, 0, root.z, rnd(R, 3, 4.5), rnd(R, 1.4, 2.2), rnd(R, 3.5, 5.5));
      return { root: root.setY(.5), dir: V(-.45, 1, rnd(R, -.2, .2)), trig: 13, d, lamp: V(5.4, 6.1, root.z + 3) };
    },
    burst(W, P, R) {
      P.d.scale.y *= .35; P.d.scale.x *= .85; W.fx.play('snowBurst', P.root, { scale: 1.6 }); W.fx.play('dustWave', P.root.clone().setY(0), { scale: 1.2 });
      W.burst(P.root, 34, { R, size: [.2, .6], speed: [3, 9], up: [3, 7], colors: [0xc9d2da, 0xe3e9ee, 0xaab6c0], shape: [1, .7, .9], r: 1.5 });
      P.later = .45;
    },
    tick(dt, t, P) { if (P.later > 0) { P.later -= dt; if (P.later <= 0) P.W.fx.play('snowBurst', P.root.clone().add(V(-1, 1.5, 0)), { scale: .8 }); } } },
  { id: 'wreck', name: 'Разбитая машина', text: 'Капот и двери отлетают, корпус рвётся пополам, стёкла бьются.',
    build(W, R) {
      const rz = rnd(R, -3, 3), g = new T.Group(); g.position.set(rnd(R, 6.3, 7.5), 0, rz); g.rotation.set(0, rnd(R, -.5, .5), rnd(R, -.06, .06)); W.pg.add(g);
      const rust = [0x6b3a22, 0x5a2f1c, 0x4a3326], c1 = pick(R, rust), c2 = pick(R, rust);
      const front = new T.Group(), back = new T.Group(); g.add(front, back);
      W.box(front, c1, 0, .6, -1.05, 1.9, .55, 2.1); W.box(back, c2, 0, .6, 1.05, 1.9, .55, 2.1); W.box(back, c2, 0, 1.15, .5, 1.7, .55, 1.6);
      const glass = [W.box(back, 0x22313a, 0, 1.2, -.33, 1.5, .45, .05, { roughness: .1, metalness: .7, transparent: true, opacity: .8 }), W.box(back, 0x22313a, 0, 1.2, 1.33, 1.5, .4, .05, { roughness: .1, metalness: .7, transparent: true, opacity: .8 })];
      const hood = W.box(front, c2, 0, .9, -1.2, 1.8, .06, 1.6), doors = [W.box(back, c1, -.97, .75, .3, .06, .7, 1.1), W.box(back, c1, .97, .75, .3, .06, .7, 1.1)];
      for (const [x, z] of [[-.9, -1.4], [.9, 1.4]]) W.mesh(W.geo.CYL, W.mat(0x141312), front, x, .35, z, .36, .26, .36).rotation.z = Math.PI / 2;
      return { root: V(g.position.x, .7, rz), dir: V(-.15, 1, 0), trig: 13, g, front, back, hood, doors, glass, lamp: V(5.4, 6.1, rz + 3) };
    },
    burst(W, P, R) {
      const fwd = V(0, 0, -1).applyEuler(P.g.rotation);
      const free = (o, v, w) => { o.getWorldPosition(o.position); o.getWorldQuaternion(o.quaternion); W.pg.attach(o); o.position.copy(o.getWorldPosition(V())); W.body(o, v, w, { hh: .2, onLand: (q, vy) => W.snd.play('land', q.position, Math.min(1, vy / 9)) }); };
      for (const gl of P.glass) gl.visible = false;
      W.fx.play('glassBurst', P.root.clone().setY(1.2), { scale: 1 }); W.burst(P.root.clone().setY(1.2), 24, { R, size: [.06, .2], speed: [3, 8], up: [1, 4], colors: [0x9fb8c0, 0xc8dde2], shard: 1, shape: [1, 1, .08] });
      W.pg.attach(P.hood); W.body(P.hood, V(rnd(R, -3, 3), rnd(R, 9, 13), rnd(R, -3, 3)), V(rnd(R, 5, 10), rnd(R, -4, 4), rnd(R, -6, 6)), { hh: .05, onLand: (o) => W.snd.play('clang', o.position, .8) });
      for (const d of P.doors) { const sd = Math.sign(d.position.x); W.pg.attach(d); W.body(d, V(sd * rnd(R, 4, 8), rnd(R, 3, 7), rnd(R, -2, 2)), V(rnd(R, -6, 6), rnd(R, -6, 6), rnd(R, -6, 6)), { hh: .05, onLand: (o) => W.snd.play('land', o.position, .6) }); }
      W.pg.attach(P.front); W.pg.attach(P.back);
      W.body(P.front, fwd.clone().multiplyScalar(rnd(R, 3, 6)).setY(rnd(R, 3, 5)), V(rnd(R, -2, -.6), rnd(R, -1, 1), rnd(R, -1.5, 1.5)), { hh: .0, bounce: .2, onLand: (o) => W.snd.play('land', o.position) });
      W.body(P.back, fwd.clone().multiplyScalar(-rnd(R, 3, 6)).setY(rnd(R, 3, 5)), V(rnd(R, .6, 2), rnd(R, -1, 1), rnd(R, -1.5, 1.5)), { hh: .0, bounce: .2, onLand: (o) => W.snd.play('land', o.position) });
      W.fx.play('sparkBurst', P.root.clone().setY(.8), { dir: V(0, 1, 0) }); W.fx.play('armorChunks', P.root.clone().setY(.8), { normal: V(0, 1, 0), scale: 1.3 });
      W.snd.play('tear', P.root);
    } },
  { id: 'grave', name: 'Могила', text: 'Плита раскалывается, летят земля, кости и надгробия.',
    build(W, R) {
      const rz = rnd(R, -3, 3); W.GU.uEarth.value.set(5.8, 17, rz, 1);
      if (!W._stele) { const s1 = new T.Shape(); s1.moveTo(-.35, 0); s1.lineTo(-.35, .75); s1.absarc(0, .75, .35, Math.PI, 0, true); s1.lineTo(.35, 0); s1.lineTo(-.35, 0);
        const s2 = new T.Shape(); s2.moveTo(-.4, 0); s2.lineTo(-.4, .8); s2.lineTo(-.25, .98); s2.lineTo(.25, .98); s2.lineTo(.4, .8); s2.lineTo(.4, 0); s2.lineTo(-.4, 0);
        W._stele = [s1, s2].map((s) => W.keep(new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1, curveSegments: 10 }))); }
      const slab = W.box(W.pg, 0x56524c, 7.7, .13, rz, 1.1, .26, 2.3), stones = [];
      const n = 4 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const x = i ? rnd(R, 9.5, 14.5) : 7.7, z = i ? rz + rnd(R, -6, 6) : rz - 1.35, geo = R() < .25 ? W.geo.BOX : pick(R, W._stele), sc = rnd(R, .8, 1.3);
        const m = W.mesh(geo, W.mat(pick(R, [0x4a4743, 0x5c5852, 0x3c3a37])), W.pg, x, 0, z, sc, sc, sc); if (geo === W.geo.BOX) { m.scale.set(.6 * sc, 1.6 * sc, .25 * sc); m.position.y = .8 * sc; } m.rotation.set(rnd(R, -.15, .15), -Math.PI / 2 + rnd(R, -.3, .3), rnd(R, -.12, .12)); stones.push(m); }
      return { root: V(7.7, 0, rz), dir: V(-.3, 1, 0), trig: 13, slab, stones, lamp: V(5.4, 6.1, rz + 3) };
    },
    burst(W, P, R) {
      const s = P.slab; s.visible = false;
      for (const sd of [-1, 1]) { const h = W.box(W.pg, 0x56524c, s.position.x + sd * .28, .13, s.position.z + rnd(R, -.1, .1), .54, .26, 2.3); h.rotation.y = rnd(R, -.1, .1); W.body(h, V(sd * rnd(R, 2, 5), rnd(R, 4, 7), rnd(R, -2, 2)), V(rnd(R, -2, 2), rnd(R, -1, 1), sd * rnd(R, 3, 7)), { hh: .13, onLand: (o) => W.snd.play('land', o.position, .8) }); }
      for (const st of P.stones) { const d = st.position.distanceTo(P.root); if (d < 6.5) { const out = st.position.clone().sub(P.root).setY(0).normalize(); W.body(st, out.multiplyScalar(rnd(R, 2, 7) * (1.2 - d / 7)).setY(rnd(R, 2, 6)), V(rnd(R, -5, 5), rnd(R, -3, 3), rnd(R, -5, 5)), { hh: .1, onLand: (o) => W.snd.play('land', o.position, .6) }); } }
      W.fx.play('earthBurst', P.root, { scale: 1.3 }); W.burst(P.root, 22, { R, size: [.12, .35], speed: [3, 8], up: [3, 6], colors: [0x3d2c1d, 0x4f3a26, 0x2c2016], shape: [1, .7, .8] });
      W.burst(P.root.clone().setY(.4), 9, { R, size: [.35, .6], speed: [3, 7], up: [3, 6], colors: [0xcfc6b2, 0xb8ae98], shape: [1, .14, .14] });
      W.burst(P.root.clone().setY(.4), 2, { R, size: [.22, .28], speed: [3, 6], up: [4, 6], colors: [0xd8cfba], shape: [1, .9, 1.1] });
      W.scar(P.root.clone().setY(.03), V(0, 1, 0), 1.5);
    } },
  { id: 'wagon', name: 'Вагон поезда', text: 'Бок вагона рвётся изнутри, на дорогу сыплются ящики. Или щупальце лезет из окна.',
    build(W, R) {
      const rz = rnd(R, -3, 3), x = 10.6, col = pick(R, [0x24302a, 0x2e2a26, 0x3a241c]);
      for (const dx of [-.75, .75]) W.box(W.pg, 0x2a2826, x + dx, .08, 0, .1, .12, 80, { metalness: .7 });
      const sl = []; for (let i = 0; i < 50; i++) sl.push([W.geo.BOX, W.M4(x, .03, -40 + i * 1.6, 2.4, .08, .3)]); W.mesh(W.merge(sl), W.mat(0x2a2018), W.pg);
      W.box(W.pg, col, x + .4, 2.3, rz, 2.4, 3.2, 15.4); W.box(W.pg, 0x1b1a19, x, 4.05, rz, 3.3, .35, 15.6);
      for (const dz of [-5.5, 5.5]) W.box(W.pg, 0x141312, x, .55, rz + dz, 2.6, .8, 2.4, { metalness: .5 });
      const panels = [], wins = []; const winC = R() < .5;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const z = rz - 7.5 + 1.25 + i * 2.5, y = 1.3 + j * 1.6; panels.push(W.box(W.pg, col, 8.86, y, z, .1, 1.58, 2.48, { metalness: .4 })); }
      for (let i = 0; i < 5; i++) { const z = rz - 5 + i * 2.5, lit = R() < .45; wins.push(W.box(W.pg, lit ? W.keep(new T.MeshStandardMaterial({ color: 0x1a1008, emissive: 0xa85a20, emissiveIntensity: .9 })) : W.mat(0x101418, { roughness: .1, metalness: .8 }), 8.8, 3.0, z, .04, .7, 1.2)); }
      const viaWin = R() < .45, w = wins[R() * wins.length | 0];
      const root = viaWin ? w.position.clone().setX(8.75) : V(8.8, rnd(R, 1.6, 2.4), rz + rnd(R, -4, 4));
      return { root, dir: V(-1, viaWin ? .1 : 0, rnd(R, -.2, .2)), trig: 13, panels, viaWin, w, lamp: V(5.4, 6.1, rz + 3) };
    },
    burst(W, P, R) {
      if (P.viaWin) { P.w.visible = false; W.fx.play('glassBurst', P.root, { normal: V(-1, 0, 0), scale: 1 }); W.burst(P.root, 20, { R, size: [.06, .22], speed: [3, 8], up: [1, 3], colors: [0x9fb8c0, 0xc8dde2], shard: 1, dir: V(-1, 0, 0), shape: [1, 1, .08] }); W.scar(P.root, V(-1, 0, 0), .8); }
      else { for (const p of P.panels) { const d = p.position.distanceTo(P.root); if (d < 3) W.body(p, V(rnd(R, -9, -4), rnd(R, 1, 5), rnd(R, -3, 3)), V(rnd(R, -5, 5), rnd(R, -7, 7), rnd(R, -5, 5)), { hh: .1, onLand: (o) => W.snd.play('clang', o.position, .6) }); else if (d < 4.5) { p.rotation.y = rnd(R, -.3, .3); p.position.x -= .15; } }
        W.scar(P.root.clone().setX(8.83), V(-1, 0, 0), rnd(R, 1.4, 1.9)); W.fx.play('armorChunks', P.root, { normal: V(-1, 0, 0), scale: 1.4 }); }
      const n = P.viaWin ? 2 + (R() * 2 | 0) : 5 + (R() * 5 | 0);
      for (let i = 0; i < n; i++) { const s = rnd(R, .5, .85), c = W.box(W.pg, pick(R, [0x6a4a2a, 0x5a3e24, 0x7a5a38]), P.root.x - .5, P.root.y + rnd(R, -.4, .4), P.root.z + rnd(R, -.8, .8), s, s * rnd(R, .7, 1), s * rnd(R, .8, 1.3));
        W.body(c, V(rnd(R, -8, -3), rnd(R, 1, 4), rnd(R, -2.5, 2.5)), V(rnd(R, -6, 6), rnd(R, -6, 6), rnd(R, -6, 6)), { hh: s * .45, onLand: (o, vy) => { W.snd.play('land', o.position, Math.min(1, vy / 8)); if (vy > 6 && Math.random() < .5) { o.visible = false; W.fx.play('woodBurst', o.position, { scale: .8 }); } } }); }
    } },
  { id: 'barrel', name: 'Красная бочка', text: 'Бочку подбрасывает снизу: она взрывается в воздухе или щупальце бросает её в героя или во врагов.',
    build(W, R) {
      const rz = rnd(R, -3, 2), x = rnd(R, 4.6, 5.4), b = new T.Group(); b.position.set(x, .6, rz); W.pg.add(b);
      W.mesh(W.geo.CYL, W.mat(0x8a1a10, { metalness: .5, roughness: .55 }), b, 0, 0, 0, .45, 1.2, .45); for (const y of [-.35, .35]) W.mesh(W.geo.CYL, W.mat(0x3a0c08, { metalness: .6 }), b, 0, y, 0, .47, .06, .47);
      for (let i = 0; i < 2; i++) { const o = W.mesh(W.geo.CYL, W.mat(pick(R, [0x3a2a1c, 0x2e2a26])), W.pg, x + rnd(R, .8, 2), .6, rz + rnd(R, -1.5, 1.5), .45, 1.2, .45); if (R() < .5) { o.rotation.z = Math.PI / 2; o.position.y = .45; } }
      return { root: V(x, 0, rz), dir: V(0, 1, 0), trig: 11, item: b, lamp: V(5.4, 6.1, rz + 3) };
    },
    burst(W, P, R) {
      W.scar(P.root.clone().setY(.03), V(0, 1, 0), 1); W.fx.play('stoneChips', P.root, { normal: V(0, 1, 0), scale: 1.4 }); W.fx.play('dustWave', P.root, { scale: .5 });
      W.burst(P.root.clone().setY(.2), 10, { R, size: [.2, .5], speed: [2, 6], up: [3, 5], colors: [0x1a1b1d, 0x232427], shape: [1, .25, .8] });
      W.launch(P.item, V(rnd(R, -.8, .8), rnd(R, 8.5, 10.5), rnd(R, -.8, .8)));
    } },
  { id: 'tunnel', name: 'Стена тоннеля', text: 'Летят плитка и трубы, течёт вода, проводка искрит, свет мигает.',
    build(W, R) {
      W.GU.uTunnel.value = 1; W.snowU.uOn.value = 0; const RA = 7.6, rz = rnd(R, -3, 3);
      const g = W.keep(new T.PlaneGeometry(Math.PI, 70, 28, 10)), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) + Math.PI / 2, z = p.getY(i); p.setXYZ(i, RA * Math.cos(u), RA * .82 * Math.sin(u), z); } g.computeVertexNormals();
      const m = W.keep(new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uFl: { value: 1 }, uFP: { value: V() }, uFC: { value: V() } }]),
        vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
        fragmentShader: `precision highp float;uniform float uFl;uniform vec3 uFP,uFC;varying vec3 vW;\n#include <fog_pars_fragment>\n${GN}void main(){float a=atan(vW.y/.82,vW.x);vec2 f=vec2(a*7.6,vW.z);vec2 t=f/.32;vec2 q=fract(t),id=floor(t);float grout=step(.07,q.x)*step(.07,q.y);
vec3 c=mix(vec3(.2,.22,.2),vec3(.3,.32,.29),h(id))*mix(.35,1.,grout);float miss=step(.93,h(id*1.3+3.));c=mix(c,vec3(.08,.07,.06),miss);
c*=1.-.65*smoothstep(.45,.75,fb(vec2(f.x*.6,f.y*.15)))*(1.-smoothstep(1.,4.,vW.y));c*=1.-.5*smoothstep(.5,.8,fb(vec2(f.x*2.5,f.y*.1+3.)));
float strip=smoothstep(.25,0.,abs(vW.x))*step(fract(vW.z/8.),.35);vec3 em=vec3(1.,.9,.7)*strip*2.5*uFl;
float lamps=(.25+.75*uFl)*exp(-pow(vW.x,2.)*.04)*(.7+.3*cos(vW.z*.785));vec3 L=uFP-vW;float dd=dot(L,L);
vec3 col=c*(.08+lamps*.35)*vec3(.9,.85,.7)+c*uFC*2.2/(1.+dd*.08)+em;gl_FragColor=vec4(col,1.);\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` }));
      m.uniforms.uFP = W.FU.uFP; m.uniforms.uFC = W.FU.uFC;
      W.mesh(g, m, W.pg, 0, 0, 0);
      for (const z of [-35, 35]) { const ring = []; for (let i = 0; i < 18; i++) { const a = i / 17 * Math.PI; ring.push([W.geo.BOX, W.M4(RA * Math.cos(a), RA * .82 * Math.sin(a), z, 1.6, 1.6, 1.2, 0, 0, a)]); } W.mesh(W.merge(ring), W.mat(0x2b2926), W.pg); }
      const pipes = [], st = [];
      for (const [y, r, c] of [[2.2, .16, 0x3a2a20], [2.65, .11, 0x2e3a3a], [3.1, .035, 0x111111]]) for (let i = 0; i < 34; i++) { const z = -34 + i * 2 + 1, x = Math.sqrt(RA * RA - (y / .82) ** 2) - r - .08;
        if (Math.abs(z - rz) < 3.2) { const o = W.mesh(W.geo.CYL, W.mat(c, { metalness: .6, roughness: .5 }), W.pg, x, y, z, r, 1.98, r); o.rotation.x = Math.PI / 2; pipes.push(o); } else st.push([W.geo.CYL, W.M4(x, y, z, r, 1.98, r, Math.PI / 2)]); }
      W.mesh(W.merge(st), W.mat(0x2e2a26, { metalness: .6, roughness: .5 }), W.pg);
      const y = 1.6 + R() * .5, x = Math.sqrt(RA * RA - (y / .82) ** 2) - .05;
      return { root: V(x, y, rz), dir: V(-1, .1, rnd(R, -.2, .2)), trig: 13, pipes, tm: m, lamp: V(0, 5.6, rz + 4), fl: 0, spark: 0 };
    },
    burst(W, P, R) {
      for (const p of P.pipes) { const d = Math.abs(p.position.z - P.root.z); if (d < 2.4) W.body(p, V(rnd(R, -6, -2), rnd(R, 0, 4), rnd(R, -3, 3)), V(rnd(R, -6, 6), rnd(R, -6, 6), rnd(R, -6, 6)), { hh: .1, onLand: (o) => W.snd.play('clang', o.position, .5) }); }
      W.burst(P.root, 34, { R, size: [.18, .32], speed: [3, 9], up: [0, 3], colors: [0x6e6f68, 0x84857c, 0x5a5b55, 0x2a2826], dir: V(-1, 0, 0), spread: .7, shape: [1, 1, .14] });
      W.fx.play('stoneChips', P.root, { normal: V(-1, 0, 0), scale: 1.8 }); W.fx.play('sparkBurst', V(P.root.x - .2, 3.1, P.root.z + 1), { dir: V(-1, -.3, 0) });
      W.scar(P.root, V(-1, .05, 0), rnd(R, 1.3, 1.8));
      P.jet = W.fx.start('waterJet', V(P.root.x - .3, 2.2, P.root.z + 2.3), { dir: V(-.7, -.2, -.5) }); P.water = 10; P.fl = 6; W.snd.play('water', P.root);
    },
    tick(dt, t, P) {
      const W = P.W; if (P.fl > 0) { P.fl -= dt; P.tm.uniforms.uFl.value = Math.random() < .25 ? .05 : .4 + Math.random() * .7; P.spark -= dt; if (P.spark < 0) { P.spark = .35 + Math.random() * .7; const sp = V(P.root.x - .2, 3.1, P.root.z + (Math.random() - .5) * 2); W.fx.play('sparkBurst', sp, { dir: V(-1, -.4, 0) }); W.snd.play('spark', sp); W.flash(sp, 0x7fb0ff, 1.4); W.snd.play('flick', sp, .5); } }
      else P.tm.uniforms.uFl.value += (1 - P.tm.uniforms.uFl.value) * dt * 2;
      if (P.water > 0) { P.water -= dt; if (Math.random() < dt) W.snd.play('water', P.root, .6); if (P.water <= 0 && P.jet) P.jet.stop(); }
    } },
];
// у каждого места: ссылка на мир для tick и значок
for (const p of PLACES) { const b = p.build; p.build = (W, R) => { const P2 = b(W, R); P2.W = W; return P2; }; p.icon = ICON[p.id]; }
