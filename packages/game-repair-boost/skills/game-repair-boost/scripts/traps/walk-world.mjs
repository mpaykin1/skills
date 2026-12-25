// Маленький мир без графики для проверки самого proof.mjs. ILL = 1 — мир с болезнями.
export const world = ILL => ({ async start() {}, api: `(${function (ILL) {
  const H = { x: 0, y: 0, z: 0, h: 0, v: 0, hp: 100, roof: 0 }, K = {}, C = { look: 0, talk: 0, foes: 3, n: 0, hits: 1 };
  addEventListener('mousedown', e => { if (e.button === 2) C.on = 1; }); addEventListener('mouseup', () => { C.on = 0; C.look = 0; }); addEventListener('mousemove', e => { if (C.on) { if (ILL) H.h += e.movementX * .005; else C.look += e.movementX * .005; } });
  window.PROOF = { step(d) { if (K.up) { H.x += Math.sin(H.h) * 12 * d; H.z += Math.cos(H.h) * 12 * d; if (H.roof && Math.hypot(H.x, H.z) > 6) { if (ILL) { H.x = H.z = 0; } else { H.roof = 0; H.y = 0; } } } if (ILL && C.near) H.hp -= .2; },
    keys(k) { K.up = k.up; if (k.left) H.h += .05; if (k.right) H.h -= .05; }, state: () => ({ x: H.x, y: H.y, z: H.z, ground: !H.roof, inside: false }), highPlaces: () => ({ x: 0, z: 0, top: 9 }), reset(p, h) { Object.assign(H, { x: 0, z: 0, y: 9, h, roof: 1 }); },
    bridges: () => [0, 1, 2].map(i => ({ x: i * 100, z: 0, width: 13, solid: ILL ? .5 : 1, look: ILL ? 'a' : 'abc'[i], size: ILL ? '1' : '' + i })), copies: () => [{ type: 'box', total: 9, unique: ILL ? 1 : 9 }], nextStop: () => !ILL,
    approach(n) { C.d = 40; C.talk = 0; C.near = 0; H.hp = 100; C.foes = 3; return 1; }, drive() { C.d = Math.max(3, C.d - .5); C.near = C.d < 9; if (C.d < 7 && !ILL) { C.talk = 1; C.foes = 0; } return C.d; }, dialogue: () => !!C.talk, hp: () => H.hp, foesNear: () => C.foes, skip() { C.talk = 0; }, attacksOn: () => (C.talk ? 0 : 1),
    talks: () => ['встреча'], talkAt: (name, here) => (ILL ? !here : here), parkAt: d => !ILL || d < 10, passAt: v => !ILL || v < 15,
    settings: () => (ILL ? [{ name: 'Сложность', low: 1, mid: 1, high: 1 }] : [{ name: 'Сложность', low: .3, mid: 1, high: 2 }]), view: () => ({ view: H.h + C.look, hero: H.h, fire: false }), arrow: (d, a) => { const aim = Math.abs(a) < .1; return ILL ? { size: 48, x: 0, tx: 200, aim: false } : { size: 48 * (d < 95 ? 2 : 1) * (aim ? 1.5 : 1), x: 100, tx: 100, aim }; } };
}})(${ILL})` });
