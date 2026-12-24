// ===== ЩУПАЛЬЦЕ: 40 точек хребта считает процессор (40 чисел, не пиксели), трубку гнёт видеокарта =====
// Волна идёт по телу от корня к кончику с задержкой, кончик отстаёт и догоняет (overlapping motion).
const TN = 40;
const TENT_VS = `uniform vec3 uS[${TN}];uniform float uR,uT,uGrow;varying vec3 vN,vW;varying vec2 vUv;varying float vSide;
#include <fog_pars_vertex>
vec3 cr(vec3 a,vec3 b,vec3 c,vec3 d,float t){return .5*((2.*b)+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t*t+(-a+3.*b-3.*c+d)*t*t*t);}
vec3 crd(vec3 a,vec3 b,vec3 c,vec3 d,float t){return .5*((-a+c)+2.*(2.*a-5.*b+4.*c-d)*t+3.*(-a+3.*b-3.*c+d)*t*t);}
void main(){float v=position.y+.5;float s=v*${TN - 1}.;int i=int(min(floor(s),${TN - 2}.));float f=s-float(i);
vec3 a=uS[max(i-1,0)],b=uS[i],c=uS[i+1],d=uS[min(i+2,${TN - 1})];
vec3 P=cr(a,b,c,d,f);vec3 Tg=crd(a,b,c,d,f);Tg=Tg/max(length(Tg),1e-4);
vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(1.,0.,0.),smoothstep(.82,.97,abs(Tg.y))));
vec3 Bn=normalize(cross(Tg,up));vec3 Nn=cross(Bn,Tg);
float ang=atan(position.z,position.x);
float taper=mix(1.,.05,pow(v,.78))*smoothstep(0.,.02,1.-v+.02);
float wave=1.+.1*sin(v*30.-uT*6.5)+.05*sin(v*11.+uT*2.1);
float belly=-sin(ang);float cell=fract(v*54.);
float suck=smoothstep(.45,.85,belly)*(1.-abs(cell*2.-1.))*step(.05,v);
float r=uR*taper*wave*(1.+.13*suck);
vec3 dir=cos(ang)*Bn+sin(ang)*Nn;vec3 W=P+dir*r;
vN=dir;vW=W;vUv=vec2(ang,v);vSide=belly;
vec4 mvPosition=viewMatrix*vec4(W,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const TENT_FS = `precision highp float;uniform vec3 uSkin,uVein,uBelly,uFP,uFC;uniform float uT,uHurt;varying vec3 vN,vW;varying vec2 vUv;varying float vSide;
#include <fog_pars_fragment>
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 N=normalize(vN);vec3 Vd=normalize(cameraPosition-vW);
float belly=smoothstep(.15,.75,vSide);vec3 c=mix(uSkin,uBelly,belly*.85);
float d=length(vec2((fract(vUv.y*54.)-.5)*1.15,(vSide-.82)*2.6));float ring=smoothstep(.36,.3,d)-smoothstep(.22,.16,d);
c=mix(c,uBelly*1.7,ring*belly);c*=.8+.4*n(vUv*vec2(6.,90.));
float vein=pow(1.-abs(n(vec2(vUv.x*2.6,vUv.y*36.-uT*1.4))*2.-1.),9.);float pulse=.5+.5*sin(uT*3.2-vUv.y*14.);
vec3 e=uVein*vein*pulse*(1.-belly);
vec3 L=normalize(vec3(-.4,1.,.3));float dif=max(dot(N,L),0.)*.65+.22;
vec3 Lp=uFP-vW;float dd=dot(Lp,Lp);vec3 lp=Lp*inversesqrt(dd+.01);
vec3 col=c*dif*vec3(.5,.58,.78)+c*uFC*max(dot(N,lp),0.)*5./(1.+dd*.07);
float spec=pow(max(dot(N,normalize(L+Vd)),0.),46.)*.55+pow(max(dot(N,normalize(lp+Vd)),0.),34.)*min(length(uFC),3.)*1.4/(1.+dd*.05);
float fr=pow(1.-max(dot(N,Vd),0.),3.);
col+=spec*vec3(.75,.82,.92)+fr*vec3(.1,.14,.22)+e+uHurt*vec3(.7,.16,.05)*(fr+.25);
gl_FragColor=vec4(col,1.);
#include <fog_fragment>
#include <colorspace_fragment>
}`;
const SIDES = { enemy: { skin: [.075, .03, .035], belly: [.3, .16, .15], vein: [.9, .22, .05] }, ally: { skin: [.025, .06, .05], belly: [.17, .27, .22], vein: [.1, .75, .45] } };

function makeTentacle(scene, FU) {
  const geo = new T.CylinderGeometry(1, 1, 1, 14, 150, true);
  const pts = [], vel = [], tgt = [];
  for (let i = 0; i < TN; i++) { pts.push(V()); vel.push(V()); tgt.push(V()); }
  const U = { uS: { value: pts }, uR: { value: .62 }, uT: { value: 0 }, uHurt: { value: 0 }, uSkin: { value: V() }, uVein: { value: V() }, uBelly: { value: V() }, uFP: FU.uFP, uFC: FU.uFC };
  const mat = new T.ShaderMaterial({ uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]), vertexShader: TENT_VS, fragmentShader: TENT_FS, fog: true, side: T.DoubleSide });
  Object.assign(mat.uniforms, U); mat.uniforms.uS.value = pts; mat.uniforms.uFP = FU.uFP; mat.uniforms.uFC = FU.uFC;
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  const tent = {
    mesh, pts, vel, tgt, root: V(), K: 170,
    side(s) { const c = SIDES[s]; mat.uniforms.uSkin.value.fromArray(c.skin); mat.uniforms.uBelly.value.fromArray(c.belly); mat.uniforms.uVein.value.fromArray(c.vein); },
    reset(R, D) { tent.root.copy(R); for (let i = 0; i < TN; i++) { pts[i].copy(R).addScaledVector(D, -.6 - i * .01); vel[i].set(0, 0, 0); } },
    hurt(i, imp) { mat.uniforms.uHurt.value = 1; for (let k = Math.max(1, i - 4); k < Math.min(TN, i + 5); k++) vel[k].addScaledVector(imp, 1 - Math.abs(k - i) / 5); },
    step(dt, t, coilFrom, stiff) {
      mat.uniforms.uT.value = t; mat.uniforms.uHurt.value *= Math.exp(-dt * 5);
      const h = Math.min(dt, 1 / 30) / 2;
      for (let sub = 0; sub < 2; sub++) for (let i = 1; i < TN; i++) {
        const s = i / (TN - 1), k = tent.K * (stiff || 1) * (1 - .52 * s) * (i >= coilFrom ? 2.6 : 1), c = 2 * Math.sqrt(k) * .62;
        const p = pts[i], v = vel[i], g = tgt[i];
        v.x += ((g.x - p.x) * k - v.x * c) * h; v.y += ((g.y - p.y) * k - v.y * c) * h; v.z += ((g.z - p.z) * k - v.z * c) * h;
        p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
      }
      pts[0].copy(tent.root);
    },
  };
  return tent;
}

// ===== АТАКА: один сценарий = вылезти → дотянуться → обвить кольцами → поднять → смять → бросить =====
// side 'enemy': хватает героя (вырваться: выстрелы или нитро) или выкидывает тварей из дыры.
// side 'ally' : хватает тварь, сминает в комок и швыряет в других.
function createAttack(W, P, side, kind, R) {
  const tent = W.tent, N = TN, root = P.root.clone(), D = P.dir.clone().normalize();
  const b1 = V(), b2 = V(); b1.crossVectors(D, Math.abs(D.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(); b2.crossVectors(D, b1).normalize();
  const ph1 = R() * 6, ph2 = R() * 6, turns = 2.2 + R() * .9, KC = 2.1;
  const A = { kind, side, t: 0, ph: 'burst', hits: 0, need: 6, done: false, victim: null, thrown: null, tf: 0, sq: 1, w: 0, lift: 0, L: 0, blend: 0, swing: 0, item: null, nextSq: 0, coil: 1 };
  tent.side(side); tent.reset(root, D); tent.mesh.visible = true; tent.K = 170;
  const C = V(), F = V(), Uu = V(), Rt = V(), E = V(), q1 = V(), q2 = V(), q3 = V(), aim = V(), tmp = V(), tmp2 = V();
  let xs = 2.1, xe = -2.1, phi0 = 0, rx = 1.32, ry = 1.02, hx = 2.1;
  const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function frame(car) {
    const g = car.g, s = car.crushK || 0;
    F.set(0, 0, -1).applyQuaternion(g.quaternion); Uu.set(0, 1, 0).applyQuaternion(g.quaternion); Rt.crossVectors(F, Uu).normalize();
    C.copy(g.position).addScaledVector(Uu, .78 * (1 - .5 * s));
    hx = (car.lump ? .9 : 2.05) * (1 - .55 * s); tmp.copy(root).sub(C); const sgn = tmp.dot(F) > 0 ? 1 : -1; xs = hx * sgn; xe = -hx * sgn;
    phi0 = Math.atan2(tmp.dot(Uu), tmp.dot(Rt));
    rx = (car.lump ? .75 : 1.32) * (1 - .45 * s); ry = (car.lump ? .7 : 1.02) * (1 - .45 * s);
  }
  function helix(u, out) {
    const a = phi0 + u * turns * Math.PI * 2, x = xs + (xe - xs) * u;
    return out.copy(C).addScaledVector(F, x).addScaledVector(Rt, Math.cos(a) * rx * A.sq).addScaledVector(Uu, Math.sin(a) * ry * A.sq);
  }
  function reach(p, out) { // кубическая кривая от дыры к началу колец
    const d = root.distanceTo(E); q1.copy(root).addScaledVector(D, Math.min(6, d * .5 + 1.2));
    q2.copy(E).addScaledVector(Uu, 2.2 + d * .12); const u = 1 - p;
    return out.copy(root).multiplyScalar(u * u * u).addScaledVector(q1, 3 * u * u * p).addScaledVector(q2, 3 * u * p * p).addScaledVector(E, p * p * p);
  }
  function wrapPath(t) {
    helix(0, E); const tot = 1 + A.w * KC;
    for (let i = 0; i < N; i++) { const p = i / (N - 1) * tot; if (p <= 1) reach(p, tent.tgt[i]); else helix((p - 1) / KC, tent.tgt[i]); }
    for (let i = 1; i < N; i++) { const s = i / (N - 1), a = .08 * (1 - A.w * .8) * s; tent.tgt[i].addScaledVector(b1, Math.sin(t * 2.4 - s * 8 + ph1) * a).addScaledVector(b2, Math.cos(t * 2 - s * 7 + ph2) * a); }
  }
  function writhe(t, L, target, amp, out) { // свободное щупальце: изгиб к цели + бегущая волна
    if (target) { aim.copy(target).sub(root); const d = aim.length(); aim.multiplyScalar(Math.min(1, L / Math.max(d, .01))).add(root); } else aim.copy(root).addScaledVector(D, L);
    q1.copy(root).addScaledVector(D, L * .55);
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), u = 1 - s, a = amp * (.08 + 1.25 * Math.pow(s, 1.5));
      out[i].copy(root).multiplyScalar(u * u).addScaledVector(q1, 2 * u * s).addScaledVector(aim, s * s)
        .addScaledVector(b1, Math.sin(t * 2.3 - s * 7 + ph1) * a).addScaledVector(b2, Math.cos(t * 1.8 - s * 6.2 + ph2) * a * .8);
    }
  }
  const W2 = []; for (let i = 0; i < N; i++) W2.push(V());
  function mixInto(k) { for (let i = 0; i < N; i++) tent.tgt[i].lerp(W2[i], k); }
  function hold(car, p) { car.mode = 'held'; car.hold.p.copy(p); }
  function releaseTo(car, to, time, spin) { // бросок по дуге в точку to за time секунд
    const p = car.g.position, v = V((to.x - p.x) / time, 0, (to.z - p.z) / time); v.y = (to.y - p.y) / time + 4.9 * time;
    W.fly(car, v, V((R() - .5) * spin, (R() - .5) * spin, (R() - .5) * spin));
  }
  function victimEnemy() { let best = null, bd = 1e9; for (const e of W.enemies) if (e.mode === 'drive' && e.alive) { const d = e.g.position.distanceTo(root); if (d < bd) { bd = d; best = e; } } return best; }
  function otherEnemy(not) { let best = null, bd = 1e9; for (const e of W.enemies) if (e !== not && e.alive && (e.mode === 'drive' || e.mode === 'recover')) { const d = e.g.position.distanceTo(W.hero.g.position); if (d < bd) { bd = d; best = e; } } return best; }

  // выбор жертвы
  if (kind === 'grab') { A.victim = W.hero; W.hero.speedT = 0; }
  if (kind === 'crush') { A.victim = victimEnemy(); if (!A.victim) { A.kind = kind = 'eject'; side === 'ally' && (A.kind = kind = 'show'); } W.hero.speedT = 5; }
  if (kind === 'eject') { A.count = R() < .45 ? 2 : 1; A.k = 0; }
  if (P.item && (kind === 'air' || kind === 'throwHero' || kind === 'throwEnemy')) { A.item = P.item; }
  W.snd.play('grab', root, .9);

  A.free = (how) => { // вырваться
    if (A.ph !== 'wrap' && A.ph !== 'lift') return false;
    A.ph = 'free'; A.tf = A.t; W.snd.play('tear', root); W.snd.play('hurt', A.victim.g.position);
    const car = A.victim; const v = V(0, A.lift > .3 ? 2 : 1, 0); if (how === 'nitro') v.add(F.clone().multiplyScalar(9));
    if (A.lift > .3 || how === 'nitro') W.fly(car, v, V((R() - .5) * .6, 0, (R() - .5) * .6)); else car.mode = 'drive';
    W.hero.speedT = how === 'nitro' ? 22 : 12; W.glitch(.7);
    for (let i = TN - 12; i < TN; i++) tent.vel[i].add(tmp.copy(tent.pts[i]).sub(C).normalize().multiplyScalar(9));
    return true;
  };
  A.hit = (pt) => { // попадание в щупальце
    let bi = 1, bd = 1e9; for (let i = 1; i < N; i++) { const d = tent.pts[i].distanceToSquared(pt); if (d < bd) { bd = d; bi = i; } }
    tent.hurt(bi, tmp.copy(tent.pts[bi]).sub(W.cam.position).normalize().multiplyScalar(6));
    W.snd.play('hurt', tent.pts[bi]); A.hits++;
    if (A.victim === W.hero && A.hits >= A.need) A.free('shots');
    return tent.pts[bi];
  };
  A.coilPoint = () => tent.pts[Math.min(N - 1, (N * .7) | 0)];

  A.update = (dt) => {
    const t = (A.t += dt); let coilFrom = N, stiff = 1;
    const car = A.victim;
    switch (A.kind) {
      case 'grab': case 'crush': {
        if (!car) { A.ph = 'retract'; break; }
        if (A.ph === 'burst' && t > .42) A.ph = 'reach';
        if (A.ph === 'reach' && t > .95) { A.ph = 'wrap'; hold(car, car.g.position.clone().addScaledVector(F.set(0, 0, -1).applyQuaternion(car.g.quaternion), car === W.hero ? 1.2 : .8)); W.snd.play('grab', car.g.position); }
        if (A.ph === 'wrap' && t > 2.1) A.ph = 'lift';
        frame(car);
        if (A.ph === 'burst') { writhe(t, ease(t / .42) * Math.min(14, root.distanceTo(C)) * .85, C, 1, tent.tgt); }
        else if (A.ph === 'reach' || A.ph === 'wrap' || A.ph === 'lift' || A.ph === 'throw') {
          A.w = A.ph === 'reach' ? 0 : ease((t - .95) / 1.15) * (A.ph === 'throw' ? Math.max(0, 1 - (t - A.tr) / .45) : 1);
          if (A.ph === 'lift') {
            const lk = car === W.hero ? 5.3 : A.kind === 'crush' ? 4.7 : 3.1; A.lift = ease((t - 2.1) / 1.6);
            car.hold.p.y = A.lift * (car === W.hero ? 3.2 : 2.4) + Math.sin(t * 2.1) * .18 * A.lift;
            A.sq = 1 - .13 * A.lift + .035 * Math.sin(t * 5.3);
            if (t > A.nextSq) { A.nextSq = t + .75 + R() * .4; W.snd.play(car === W.hero ? 'squeeze' : 'crunch', car.g.position); if (car === W.hero) car.dent.value = Math.min(.16, car.dent.value + .018); }
            if (A.kind === 'crush' && t > 3.4) { car.crushK = ease((t - 3.4) / 1.1); A.sq = 1 - .25 * car.crushK; if (!car.lump && car.crushK > .45) { W.toLump(car); W.fx.play('armorChunks', car.g.position, { normal: V(0, 1, 0), scale: 1.2 }); W.snd.play('crunch', car.g.position); W.glitch(.4); } }
            if (t > lk) { A.ph = 'throw'; A.tr = t; W.snd.play('whoosh', car.g.position); }
          }
          if (A.ph === 'throw') {
            const k = (t - A.tr) / .55; // замах
            car.hold.p.y += dt * 2; car.hold.p.addScaledVector(tmp.copy(root).sub(car.g.position).setY(0).normalize(), -dt * 3);
            if (k > 1 && car.mode === 'held') {
              if (A.kind === 'crush') { const o = otherEnemy(car); const to = o ? o.g.position.clone().addScaledVector(F.set(0, 0, -1).applyQuaternion(o.g.quaternion), o.speed * .9).setY(.6) : root.clone().setY(0); releaseTo(car, to, .9, 7); car.target = o; }
              else { const side = Math.sign(W.hero.g.position.x - root.x) || -1; releaseTo(car, V(root.x + side * (9 + R() * 4), 0, car.g.position.z - 5 - R() * 6), 1.1, 3.5); }
              W.snd.play('whoosh', car.g.position); A.ph = 'unwrap'; A.tu = t;
            }
          }
          wrapPath(t); coilFrom = (N * (1 / (1 + A.w * KC))) | 0; stiff = 1.25;
          if (A.ph === 'reach') { writhe(t, root.distanceTo(C), C, .6, W2); mixInto(1 - ease((t - .42) / .4)); }
        }
        if (A.ph === 'unwrap' || A.ph === 'free') {
          const t0 = A.ph === 'free' ? A.tf : A.tu, k = (t - t0) / .6;
          if (A.ph === 'free') A.sq = 1 + 1.6 * ease(k);
          A.w = Math.max(0, (A.wAtStart ?? (A.wAtStart = A.w)) * (1 - ease(k)));
          frame(car); wrapPath(t); writhe(t, root.distanceTo(C) * .8, null, 1.1, W2); mixInto(ease(k));
          if (k > 1) { A.ph = 'retract'; A.tr2 = t; A.Lr = root.distanceTo(tent.pts[N - 1]) + 1; W.snd.play('retract', root); }
        }
        break;
      }
      case 'eject': {
        if (A.ph === 'burst') { A.victim = W.spawnEnemy(root.clone().addScaledVector(D, -1.5), true); A.k++; A.t0 = t; A.ph = 'carry'; W.snd.play('grab', root); }
        const c2 = A.victim, k = t - A.t0;
        if (A.ph === 'carry') {
          hold(c2, root.clone().addScaledVector(D, -1.5 + ease(k / .7) * 4.5).add(V(0, ease(k / .7) * 1.5, 0)).addScaledVector(b1, Math.sin(k * 3) * ease(k) * 1.5));
          frame(c2); A.w = 1; A.sq = 1; wrapPath(t); coilFrom = (N / (1 + KC)) | 0; stiff = 1.4;
          if (k > 1.15) { const hp = W.hero.g.position; releaseTo(c2, V(hp.x + (R() - .5) * 2, 0, hp.z - 14 - R() * 8), 1.05, 3); W.snd.play('whoosh', c2.g.position); A.ph = 'unwrap'; A.tu = t; A.wAtStart = 1; }
        }
        if (A.ph === 'unwrap') {
          const kk = (t - A.tu) / .5; A.w = 1 - ease(kk); frame(c2); wrapPath(t); writhe(t, 5, null, 1, W2); mixInto(ease(kk));
          if (kk > 1.2) { if (A.k < A.count) { A.ph = 'burst'; A.wAtStart = undefined; } else { A.ph = 'retract'; A.tr2 = t; A.Lr = 6; W.snd.play('retract', root); } }
        }
        break;
      }
      case 'air': case 'throwHero': case 'throwEnemy': case 'show': {
        const it = A.item;
        if (A.ph === 'burst') { if (it) W.launch(it, V((R() - .5) * 1.5, 8.5 + R() * 2, (R() - .5) * 1.5)); A.ph = 'writhe'; }
        const tp = it ? it.position : null;
        if (A.ph === 'writhe') {
          writhe(t, ease(t / .5) * (tp ? Math.min(7, root.distanceTo(tp)) : 6), tp, 1, tent.tgt);
          if (A.kind === 'air' && t > .8 && it) { W.explode(it.position.clone(), it); A.item = null; A.ph = 'linger'; A.tl = t; }
          if ((A.kind === 'throwHero' || A.kind === 'throwEnemy') && t > .72 && it) { A.ph = 'hold'; A.th = t; W.catchItem(it); W.snd.play('grab', it.position); }
          if (A.kind === 'show' && t > 2.4) { A.ph = 'retract'; A.tr2 = t; A.Lr = 6; }
        }
        if (A.ph === 'hold') { // держит бочку кончиком: замах назад и бросок
          const k = (t - A.th) / .8; aim.copy(root).addScaledVector(D, 4.5).addScaledVector(b1, -2.5 * ease(k)).add(V(0, 1.5 * ease(k), 0));
          writhe(t, 6.5, aim, .5, tent.tgt); it.position.lerp(tent.pts[N - 1], 1 - Math.exp(-dt * 18)); it.rotation.x += dt * 3;
          if (k > 1) {
            const tgtCar = A.kind === 'throwHero' ? W.hero : otherEnemy(null);
            const to = tgtCar ? tgtCar.g.position.clone().addScaledVector(F.set(0, 0, -1).applyQuaternion(tgtCar.g.quaternion), (tgtCar.speed || 0) * .7).setY(.8) : root.clone().add(V(-6, 0, -6));
            W.throwItem(it, to, .7, tgtCar); A.item = null; W.snd.play('whoosh', root); A.ph = 'linger'; A.tl = t;
          }
        }
        if (A.ph === 'linger') { writhe(t, 6 - ease((t - A.tl) / 1.2) * 2, null, 1.2, tent.tgt); if (t - A.tl > 1.2) { A.ph = 'retract'; A.tr2 = t; A.Lr = 4; W.snd.play('retract', root); } }
        break;
      }
    }
    if (A.ph === 'retract') {
      const k = (t - A.tr2) / 1.3; writhe(t, Math.max(.1, A.Lr * (1 - ease(k))), null, 1.3 * (1 - k * .6), tent.tgt);
      if (k > 1.05) { tent.mesh.visible = false; A.done = true; }
    }
    tent.step(dt, t, coilFrom, stiff);
  };
  return A;
}
