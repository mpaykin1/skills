// anim.js — процедурная анимация без ключевых кадров: дыхание, ходьба, удар когтями, рёв.
// Позы — суммы синусоид; состояния смешиваются плавно; каждая кость догоняет цель со своей задержкой
// (голова отстаёт от груди, кисти — от рук): движение «течёт», а не дёргается. Всё от времени, не от кадров.
import * as THREE from 'three';
const S2 = { L: -1, R: 1 };
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const pulse = (x, a, b) => ease((x - a) / (b - a));
export const STATES = ['idle', 'walk', 'attack', 'roar'];
// скорость догоняния цели для каждой кости (чем меньше — тем больше «запаздывание»)
const LAG = n => n === 'hips' ? 16 : n === 'spine' ? 13 : n === 'chest' ? 10 : n === 'neck' ? 8 : n === 'head' ? 6 :
  /^upArm/.test(n) ? 11 : /^foreArm/.test(n) ? 9 : /^hand/.test(n) ? 7 : /^(f\d|thumb)/.test(n) ? 8 : /^(thigh|shin|foot)/.test(n) ? 22 : 12;

function idle(t, P, sg) {
  const br = Math.sin(t * 1.25), sl = Math.sin(t * .37);
  P.chest[0] += .05 + .035 * br; P.chest[1] += .04 * sl; P.spine[0] += .04 + .012 * br; P.spine[2] += .02 * Math.sin(t * .6);
  P.neck[0] += -.03 + .02 * Math.sin(t * .5); P.head[1] += .32 * Math.sin(t * .23) + .1 * Math.sin(t * .71); P.head[0] += -.04 + .05 * Math.sin(t * .41 + 1);
  P.hipsY -= .012 * (br + 1) * .5; P.hips[2] += .018 * Math.sin(t * .6 + .5);
  for (const S of ['L', 'R']) { const s = S2[S], ph = s * .8;
    P['upArm' + S][2] += s * (.05 + .03 * Math.sin(t * .9 + ph)); P['upArm' + S][0] += .05 * Math.sin(t * .8 + ph);
    P['foreArm' + S][0] += -.16 - .06 * Math.sin(t * .9 + ph + .6); P['hand' + S][1] += .15 * Math.sin(t * .5 + ph);
    const tw = Math.max(0, Math.sin(t * 2.7 + s * 2) * Math.sin(t * .63 + s)) * .5;    // когти иногда подрагивают
    for (let f = 0; f < 4; f++) { P['f' + f + 'a' + S][2] += -s * (.18 + tw * (.5 + f * .1)); P['f' + f + 'b' + S][2] += -s * (.1 + tw * .4); }
    P['thigh' + S][2] += s * .03; P['shin' + S][0] += .05 + .02 * br;
  }
}
function walk(t, P, sg, out) {
  const p = t * 4.4;
  P.spine[0] += .16; P.chest[0] += .12 + .03 * Math.sin(p * 2); P.chest[1] += -.14 * Math.sin(p); P.hips[1] += .12 * Math.sin(p); P.hips[2] += .035 * Math.cos(p);
  P.hipsY -= .045 * Math.abs(Math.cos(p)) + .02; P.head[0] += -.18 - .04 * Math.sin(p * 2); P.head[1] += .1 * Math.sin(p) + .2 * Math.sin(t * .31);
  for (const S of ['L', 'R']) { const s = S2[S], q = p + (S === 'L' ? 0 : Math.PI);
    P['thigh' + S][0] += -.42 * Math.sin(q) - .06; P['shin' + S][0] += .8 * Math.pow(Math.max(0, Math.sin(q + 1.3)), 1.6) + .1;
    P['foot' + S][0] += .3 * Math.sin(q + .6) - .05;
    P['upArm' + S][0] += .38 * Math.sin(q) + .05; P['upArm' + S][2] += s * .1; P['foreArm' + S][0] += -.4 - .25 * Math.max(0, Math.sin(q));
    for (let f = 0; f < 4; f++) P['f' + f + 'a' + S][2] += -s * .3;
  }
  out.step = Math.sin(p);
}
function attack(t, P, sg, out) {
  const T = 1.9, c = t % T, half = c < T / 2, S = half ? 'R' : 'L', O = half ? 'L' : 'R', s = S2[S], q = (c % (T / 2)) / (T / 2);
  const an = pulse(q, 0, .36), st = pulse(q, .36, .5), back = pulse(q, .55, 1);
  const raise = an * (1 - st), sw = st * (1 - back);
  P.hipsY -= .07; P.spine[0] += .12 + .2 * sw; P.chest[0] += .05 - .18 * raise + .28 * sw; P.chest[1] += s * (-.45 * raise + .55 * sw);
  P.head[0] += -.12 + .1 * raise; P.head[1] += s * (.2 * raise - .25 * sw);
  for (const L of ['L', 'R']) { const k = S2[L]; P['thigh' + L][2] += k * .14; P['thigh' + L][0] += -.25; P['shin' + L][0] += .45; P['foot' + L][0] += -.18; }
  P['upArm' + S][0] += -2.3 * raise + (-.5) * sw; P['upArm' + S][2] += s * (.55 * raise - .45 * sw);
  P['foreArm' + S][0] += -.9 * raise - .15 * sw; P['hand' + S][0] += .4 * raise - .3 * sw;
  for (let f = 0; f < 4; f++) { P['f' + f + 'a' + S][2] += s * (.35 * raise) - s * .7 * sw; P['f' + f + 'b' + S][2] += -s * .8 * sw; }
  P['upArm' + O][0] += -.35; P['upArm' + O][2] += S2[O] * .25; P['foreArm' + O][0] += -.7;
  out.strike = S; out.sw = sw; out.hit = st > .5 && st < 1 ? 1 - Math.abs(st - .75) * 4 : 0;
}
function roar(t, P, sg, out) {
  const T = 3.4, c = (t % T) / T, up = pulse(c, 0, .22) * (1 - pulse(c, .62, .9)), tr = up * Math.sin(t * 38) * .015;
  P.spine[0] += -.1 * up + .14; P.chest[0] += -.38 * up + .1 + tr; P.neck[0] += -.25 * up; P.head[0] += -.5 * up + .05 + tr * 2; P.hipsY -= .03 * up;
  for (const S of ['L', 'R']) { const s = S2[S];
    P['upArm' + S][2] += s * 1.05 * up; P['upArm' + S][0] += -.35 * up; P['foreArm' + S][0] += -.55 * up; P['hand' + S][2] += s * .3 * up;
    for (let f = 0; f < 4; f++) { P['f' + f + 'a' + S][2] += s * (.25 + f * .1) * up; P['f' + f + 'a' + S][0] += (f - 1.5) * .18 * up; }
    P['thigh' + S][2] += s * .1; P['shin' + S][0] += .2;
  }
  out.roar = up;
}
const FN = { idle, walk, attack, roar };

export class Animator {
  constructor(bones, J) {
    this.bones = Object.fromEntries(bones.map(b => [b.name, b])); this.J = J;
    this.w = { idle: 1, walk: 0, attack: 0, roar: 0 }; this.state = 'idle'; this.t = { idle: 0, walk: 0, attack: 0, roar: 0 };
    this.rest = Object.fromEntries(bones.map(b => [b.name, b.position.clone()]));
    this.hipsY = 0; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.out = {};
  }
  set(s) { if (s !== this.state) { this.state = s; this.t[s] = 0; } }
  update(dt, time) {
    const k = 1 - Math.exp(-dt * 3.2);
    for (const s of STATES) { this.w[s] += ((s === this.state ? 1 : 0) - this.w[s]) * k; this.t[s] += dt; }
    const P = { hipsY: 0 }; for (const n in this.bones) P[n] = [0, 0, 0];
    const out = this.out; out.step = 0; out.sw = 0; out.hit = 0; out.roar = 0;
    const acc = { step: 0, sw: 0, hit: 0, roar: 0 };
    for (const s of STATES) { const w = this.w[s]; if (w < .002) continue;
      const Q = { hipsY: 0 }; for (const n in this.bones) Q[n] = [0, 0, 0]; const o = {};
      FN[s](s === 'idle' ? time : this.t[s], Q, 0, o);
      for (const n in Q) { if (n === 'hipsY') P.hipsY += Q.hipsY * w; else for (let i = 0; i < 3; i++) P[n][i] += Q[n][i] * w; }
      if (o.step !== undefined) acc.step = o.step * w; if (o.sw) { acc.sw = o.sw * w; out.strike = o.strike; } if (o.hit) acc.hit = o.hit * w; if (o.roar) acc.roar = o.roar * w;
    }
    Object.assign(out, acc);
    for (const n in this.bones) {
      const b = this.bones[n], r = P[n]; this.e.set(r[0], r[1], r[2], 'YXZ'); this.q.setFromEuler(this.e);
      b.quaternion.slerp(this.q, 1 - Math.exp(-dt * LAG(n)));
    }
    this.hipsY += (P.hipsY - this.hipsY) * (1 - Math.exp(-dt * 12));
    this.bones.hips.position.y = this.rest.hips.y + this.hipsY;
    return out;
  }
}
