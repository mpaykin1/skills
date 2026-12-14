import { render, toPNG } from '../../kit/tools/preview.mjs';
import * as A from './art.mjs';
import { Canvas } from '../../kit/tools/canvas-lite.mjs';
import { writeFileSync } from 'node:fs';
const face = new Canvas(128, 128); { let s = 3; A.paintFace(face.getContext('2d'), 128, () => (s = (s * 16807) % 2147483647) / 2147483647); }
const gears = [[-.35, 8.25, 12, [168, 128, 60], 0], [-1.27, 7.92, 14, [150, 78, 40], 0], [-2.12, 8.97, 22, [150, 78, 40], 5], [-2.36, 7.64, 14, [168, 128, 60], 0]];
const L = [
  { x: 0, y: 6.9, z: 0, w: 10.4, h: 13.2, depth: 1.2, weather: {}, paint: P => { P.c.translate(0, -6.9); P.h.translate(0, -6.9); A.paintBody(P); } },
  { x: 0, y: 13.45, z: -.8, w: 11, h: 1.6, depth: .7, weather: {}, paint: P => A.paintBeam(P, 11) },
  ...gears.map(([x, y, n, col, sp]) => ({ x, y, z: .55, w: n * .075 + .4, h: n * .075 + .4, depth: .35, weather: {}, paint: P => A.paintGear(P, n, .075, col, sp) })),
  { x: 2.8, y: 8.6, z: .3, w: 3.1, h: 3.1, depth: .9, weather: {}, paint: P => A.paintFlywheel(P, 1.45) },
  { x: .85, y: 9.85, z: .7, w: 1.4, h: 1.4, depth: .3, paint: P => A.valveWheel(P, 0, 0, .58, .25) },
  { x: -1.3, y: 10.6, z: .8, w: 2.3, h: 2.4, depth: .8, flat: (c, cw, ch) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.ellipse(cw / 2, ch / 2, cw * .47, ch * .5, 0, 0, Math.PI * 2); c.clip(); c.drawImage(face, 0, 0, cw, ch); c.restore(); } },
  { x: -.15, y: 1.9, z: .05, w: 1.7, h: .8, depth: .1, add: true, flat: (c, cw, ch) => { c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createLinearGradient(0, ch, 0, 0); g.addColorStop(0, 'rgb(255,200,90)'); g.addColorStop(1, 'rgb(120,20,0)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch); } },
  { x: .35, y: 14.13, z: 1.9, w: .4, h: 2.65, depth: .2, weather: {}, paint: P => A.paintChain(P, 2.55) },
  { x: .35, y: 12.37, z: 1.9, w: 1.25, h: 1.25, depth: .55, weather: {}, paint: P => A.paintDollHead(P, .56) },
  { x: 4.05, y: 14.35, z: 1.7, w: .4, h: 2.6, depth: .2, weather: {}, paint: P => A.paintChain(P, 2.5) },
  { x: 4.05, y: 12.05, z: 1.7, w: 1.45, h: 2.2, depth: .7, weather: {}, paint: P => { for (const k of [P.c, P.h]) k.scale(1.3, 1.3); A.paintTorso(P); } },
  { x: -3.25, y: 11.2, z: 1.45, w: 1.3, h: 1, depth: .4, weather: { k: .6 }, paint: P => { for (const k of [P.c, P.h]) k.scale(1.45, 1.45); A.paintSpider(P); } },
  { x: -3.5, y: .5, z: 1.9, w: 3.6, h: 1.1, depth: .4, weather: {}, paint: P => A.paintDebris(P, 1) },
  { x: 3.6, y: .5, z: 1.8, w: 3.6, h: 1.1, depth: .4, weather: {}, paint: P => A.paintDebris(P, -1) },
  ...[[-4.55, 12.1, 2.6, 2.6, 0, 0], [3.7, 12.45, 2.2, 1.5, 1, 0], [4.85, 6.4, 2.2, 2.6, 1, .3], [-4.5, 1.35, 2.4, 2.0, 0, 1]].map(([x, y, w, h, ax, ay]) => ({ x, y, z: 1.3, w, h, depth: .05, flat: (c, cw, ch) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); let s = 5; A.paintWeb(c, cw, ch, () => (s = (s * 16807) % 2147483647) / 2147483647, ax, ay); c.restore(); } })),
  ...[[-2.75, 12.65, 1.0, 1.7, [128, 112, 86]], [-.55, 12.68, .7, 1.0, [136, 104, 82]], [4.6, 12.2, .8, 1.4, [110, 104, 86]]].map(([x, y, w, h, col]) => ({ x, y: y - h / 2, z: 1.25, w, h, depth: .05, flat: (c, cw, ch) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); let s = 9; A.paintRag(c, cw, ch, () => (s = (s * 16807) % 2147483647) / 2147483647, col); c.restore(); } })),
];
const cv = render(L, { x0: -5.4, y0: 0, x1: 5.4, y1: 14.2, ppu: 40, ...(process.env.DUMP ? { bg: [0, 0, 0] } : {}) });
if (process.env.DUMP) { const d = []; for (let i = 0; i < cv.width * cv.height; i++) for (let k = 0; k < 3; k++) d.push(+Math.pow(cv.data[i * 4 + k], 2.2).toFixed(4)); writeFileSync('preview.json', JSON.stringify({ w: cv.width, h: cv.height, d })); }
writeFileSync('preview.png', toPNG(cv));
console.log('ok', cv.width, cv.height);
