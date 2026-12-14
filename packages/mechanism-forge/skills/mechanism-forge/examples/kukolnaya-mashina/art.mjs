// «Кукольная машина» art: every static part of the machine is PAINTED (colour + height) and becomes
// ONE relief sprite stack. World units, y up. Layout traced from the reference video stills.
import { TAU, rgb, gearOutline } from '../../kit/mechanism-kit.mjs';
export const COL = { cop: [150, 78, 40], copD: [96, 48, 26], brs: [168, 128, 60], brsD: [110, 82, 38], irn: [66, 50, 40], irnD: [36, 28, 22], rst: [104, 60, 36], red: [150, 26, 18], por: [222, 206, 182], crm: [214, 200, 164], gls: [36, 58, 46] };
const C = COL;
// ---- reusable painted props ----
export function gaugeFace(P, x, y, r, z, red) {
  P.disc(x, y, r * 1.18, C.brsD, z - .15, z - .05); P.ring(x, y, r * 1.02, r * .14, C.brs, z + .08);
  P.fill(k => k.arc(x, y, r * .9, 0, TAU), rgb(C.crm, .95), z);
  const c = P.c; c.strokeStyle = 'rgba(40,28,18,.9)';
  for (let i = 0; i <= 20; i++) { const a = Math.PI * 1.25 - i / 20 * Math.PI * 1.5, r0 = r * (i % 5 ? .72 : .62); c.lineWidth = r * (i % 5 ? .025 : .05); c.beginPath(); c.moveTo(x + r * .8 * Math.cos(a), y + r * .8 * Math.sin(a)); c.lineTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); c.stroke(); }
  if (red) { c.lineWidth = r * .09; c.strokeStyle = 'rgba(160,20,12,.9)'; c.beginPath(); c.arc(x, y, r * .7, -Math.PI * .25, Math.PI * .05); c.stroke(); }
  const g = c.createRadialGradient(x - r * .3, y + r * .3, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,240,.25)'); g.addColorStop(1, 'rgba(70,40,10,.55)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * .9, 0, TAU); c.fill();
}
export function valveWheel(P, x, y, r, z, col = C.red, spokes = 5) {
  for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU + .3; P.tube(k => { k.moveTo(x, y); k.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); }, r * .07, col, z - r * .05, false); }
  P.ring(x, y, r, r * .11, col, z); P.disc(x, y, r * .22, C.brs, z - .02, z + r * .15);
}
function jar(P, x, y, w, h, liquid, glow) {
  const c = P.c, x0 = x - w / 2, y0 = y - h / 2;
  P.fill(k => k.rect(x0, y0, w, h), rgb(C.irnD, .5), .04);
  const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, rgb(liquid, glow)); g.addColorStop(.6, rgb(liquid, .55)); g.addColorStop(1, rgb(C.gls, .35)); c.fillStyle = g; c.fillRect(x0 + .05, y0, w - .1, h * .82);
  for (const s of [-1, 1]) P.cyl(x + s * (w / 2 - .02) - .04, y0, .08, h, C.brs, .5, .62);
  P.cyl(x0 - .12, y0 + h - .06, w + .24, .3, C.brs, .5, .78, true); P.disc(x, y0 + h + .26, w * .32, C.brsD, .55, .78); P.cyl(x - .06, y0 + h + .3, .12, .45, C.cop, .5, .7);
  P.cyl(x0 - .12, y0 - .24, w + .24, .3, C.brs, .5, .75, true);
  P.rivets([[x0 - .02, y0 + h + .1], [x0 + w + .02, y0 + h + .1], [x0 - .02, y0 - .1], [x0 + w + .02, y0 - .1]], .045, .8);
}
function pipe(P, pts, r, col, z, flanges = []) {
  P.tube(k => { k.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i]; if (b === undefined) continue; if (pts[i].length === 4) k.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]); else k.lineTo(a, b); } }, r, col, z);
  for (const [fx, fy, fa] of flanges) P.band(fx, fy, r, fa, C.brs, z);
}
// ---- the machine body: one relief, everything static ----
export function paintBody(P) {
  const c = P.c, R = P.rnd;
  // A. dark backing plates (deep): gives the machine its silhouette in the fog
  P.fill(k => { k.moveTo(-3.1, 2.4); k.lineTo(2.6, 2.4); k.lineTo(2.6, 9.6); k.lineTo(1.4, 10.3); k.lineTo(1.4, 11.6); k.lineTo(-2.9, 11.8); k.lineTo(-3.1, 9); k.closePath(); }, rgb(C.irnD, .8), .1);
  // riveted iron panels over the backing (seams + rivet rows read as a built machine, not a board)
  for (const [x, y, w, h] of [[-3.0, 2.5, 2.7, 3.0], [-.25, 2.5, 2.75, 3.0], [-3.0, 5.55, 2.7, 3.2], [-.25, 5.55, 2.75, 3.9], [-2.8, 8.8, 4.1, 2.9]]) {
    P.plate(x, y, w, h, [58, 44, 36], .14, .05);
    P.rivets([...Array.from({ length: Math.round(w / .3) }, (_, i) => [x + .12 + i * .3, y + h - .1]), ...Array.from({ length: Math.round(w / .3) }, (_, i) => [x + .12 + i * .3, y + .1])], .03, .17, [120, 96, 70]);
  }
  P.grime(-3.1, 2.4, 5.7, 9.3, 50);
  // B. base drum + firebox + winged cherub
  P.cyl(-3.15, .55, 5.6, 2.0, [98, 62, 38], .25, .55);
  for (let i = 0; i < 11; i++) { const x = -3 + i * .52; c.fillStyle = 'rgba(20,10,5,.45)'; c.fillRect(x, .6, .03, 1.9); }
  P.cyl(-3.32, 2.42, 5.94, .26, C.brs, .5, .64, false); P.cyl(-3.3, .42, 5.9, .24, C.brsD, .45, .6, false);
  P.rivets(Array.from({ length: 22 }, (_, i) => [-3.15 + i * .265, 2.55]), .04, .68); P.rivets(Array.from({ length: 22 }, (_, i) => [-3.15 + i * .265, .54]), .04, .64);
  P.grime(-3.1, .6, 5.5, 1.9, 60);
  P.plate(-1.12, 1.38, 1.94, 1.04, C.brs, .62, .08); P.fill(k => k.rect(-.95, 1.52, 1.6, .74), '#140a05', .02);
  for (let i = 0; i < 7; i++) P.cyl(-.88 + i * .245, 1.52, .07, .74, C.irn, .3, .52);
  P.cyl(-1.0, 2.24, 1.7, .1, C.brs, .55, .68, false); P.rivets([[-1.04, 1.45], [.74, 1.45], [-1.04, 2.34], [.74, 2.34]], .05, .74);
  // cherub: fanned feathers + face boss
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = s * (.25 + i * .2), L = .62 - i * .06;
    c.save(); P.h.save(); for (const k of [c, P.h]) { k.translate(-.15 + s * .12, 1.0); k.rotate(s > 0 ? -a : Math.PI - a); }
    P.fill(k => k.ellipse(L / 2, 0, L / 2, .07, 0, 0, TAU), rgb(C.brs, .7 + i * .06), .56 + i * .015); c.restore(); P.h.restore(); }
  P.disc(-.15, 1.02, .2, [196, 168, 118], .58, .82); c.fillStyle = 'rgba(30,15,5,.8)'; for (const x of [-.22, -.08]) { c.beginPath(); c.arc(x, 1.06, .025, 0, TAU); c.fill(); }
  P.fill(k => k.rect(-2.62, 1.38, .74, .7), '#0e0805', .02); P.plate(-2.72, 2.08, .94, .12, C.brs, .55, .03); // doll chute
  // C. crankshaft cabinet with a deep window
  P.plate(-2.45, 2.6, 4.05, 1.98, C.irn, .36, .08); P.grime(-2.45, 2.6, 4.05, 1.98, 30);
  { const g = c.createLinearGradient(0, 2.8, 0, 4.3); g.addColorStop(0, '#3a1a08'); g.addColorStop(.5, '#120a06'); g.addColorStop(1, '#070504'); P.fill(k => k.rect(-2.08, 2.8, 3.36, 1.5), g, .03); }
  for (const [x, y, w, h] of [[-2.15, 2.72, 3.5, .1], [-2.15, 4.28, 3.5, .1], [-2.15, 2.72, .1, 1.66], [1.25, 2.72, .1, 1.66]]) P.cyl(x, y, w, h, C.brs, .42, .56, w < .2);
  P.rivets([[-2.32, 2.72], [1.48, 2.72], [-2.32, 4.45], [1.48, 4.45], [-.4, 4.45]], .05, .5);
  // D. hand bay + grille
  P.plate(-2.25, 4.58, 3.8, 1.8, [92, 62, 44], .32, .07); P.grime(-2.25, 4.58, 3.8, 1.8, 30);
  P.fill(k => k.rect(-1.15, 4.68, 2.3, 1.42), '#0d0806', .04); P.fill(k => k.rect(-2.05, 4.75, .72, 1.2), '#0a0605', .04);
  for (let i = 0; i < 5; i++) P.cyl(-2.0 + i * .15, 4.75, .06, 1.2, C.irn, .3, .42);
  P.cyl(-1.25, 6.05, 2.5, .1, C.brs, .42, .52, false);
  // E. tube bay (three vacuum tubes) + small gauge + small red valve
  P.plate(-1.95, 6.38, 3.5, 1.62, [80, 58, 40], .34, .07); P.rivets([[-1.85, 6.48], [1.45, 6.48], [-1.85, 7.9], [1.45, 7.9]], .045, .45);
  for (const x of [-.5, .05, .6]) {
    P.fill(k => k.rect(x - .24, 6.55, .48, 1.32), '#0b0705', .05);
    P.cyl(x - .17, 6.82, .34, .92, [150, 80, 30], .25, .5); c.fillStyle = 'rgba(255,230,190,.25)'; c.fillRect(x - .1, 6.9, .04, .75);
    P.cyl(x - .22, 6.6, .44, .24, C.brs, .48, .62, true); P.cyl(x - .2, 7.72, .4, .14, C.brs, .48, .6, true);
  }
  gaugeFace(P, -1.32, 7.08, .3, .6); valveWheel(P, 1.12, 6.9, .26, .62);
  // F. head surround: dark disc, copper pipe ring, pipes over the top
  P.disc(-1.3, 10.7, 1.45, C.irnD, .1, .2);
  P.tube(k => k.arc(-1.3, 10.65, 1.52, -.55, Math.PI + .7), .1, C.cop, .72);
  pipe(P, [[-2.75, 11.4], [-2.85, 12.4], [-2.4, 12.85, -1.5, 12.85], [-.6, 12.85], [-.1, 12.8, -.05, 12.2], [-.05, 11.7]], .1, C.cop, .78, [[-2.85, 12.2, 0], [-1, 12.85, Math.PI / 2]]);
  pipe(P, [[-.05, 11.7], [.0, 10.6], [.25, 10.2, .55, 10.2]], .09, C.cop, .76);
  pipe(P, [[-.6, 12.85], [-.6, 13.2]], .1, C.cop, .7);
  pipe(P, [[.55, 12.3], [1.25, 12.35, 1.3, 11.6], [1.35, 11.0]], .08, C.red, .8, [[.9, 12.33, Math.PI / 2]]);
  pipe(P, [[-2.6, 11.3], [-3.2, 11.2, -3.25, 10.4], [-3.25, 9.55]], .085, C.red, .74);
  // G. left column: long pipes, two jars, drawer of eyes, small valves
  pipe(P, [[-4.18, 1.4], [-4.18, 10.2], [-4.18, 10.8, -3.7, 10.85], [-2.85, 10.85]], .1, C.cop, .7, [[-4.18, 3.2, 0], [-4.18, 6.6, 0], [-4.18, 9.6, 0]]);
  pipe(P, [[-4.18, 9.75], [-4.55, 9.75, -4.6, 9.5]], .07, C.copD, .66);
  pipe(P, [[-2.68, 6.4], [-2.68, 7.2]], .07, C.brs, .62); pipe(P, [[-2.68, 9.5], [-2.68, 10.1], [-2.65, 10.6, -2.2, 10.7]], .07, C.cop, .62);
  jar(P, -3.42, 8.45, 1.1, 1.75, [255, 150, 40], 1.1); jar(P, -3.42, 5.6, 1.0, 1.22, [140, 160, 70], .7);
  P.plate(-4.02, 3.92, 1.28, .5, C.brs, .55, .06); P.fill(k => k.rect(-3.92, 4.42, 1.08, .22), '#0c0806', .3);
  for (let i = 0; i < 4; i++) { const x = -3.78 + i * .27; P.disc(x, 4.55, .11, C.por, .45, .62); c.fillStyle = i % 2 ? '#8a5a10' : '#40606a'; c.beginPath(); c.arc(x + .02, 4.57, .05, 0, TAU); c.fill(); c.fillStyle = '#080404'; c.beginPath(); c.arc(x + .02, 4.57, .022, 0, TAU); c.fill(); }
  P.disc(-3.38, 4.12, .06, C.brsD, .6, .7);
  valveWheel(P, -4.05, 6.75, .22, .78); valveWheel(P, -3.05, 2.75, .24, .74);
  pipe(P, [[-3.05, 2.75], [-3.05, 3.9]], .07, C.cop, .6); pipe(P, [[-2.6, 1.0], [-3.6, 1.0], [-3.9, 1.0, -3.9, 1.6], [-3.9, 3.9]], .08, C.copD, .62);
  // H. right: flywheel axle + bearing, cage, side pipes, glowing lamp
  P.disc(2.8, 8.6, 1.3, C.irnD, .08, .14);
  P.cyl(2.8, 8.44, 1.95, .32, C.irn, .55, .82, false); P.plate(4.15, 8.1, .5, 1.0, C.brs, .86, .06); P.rivets([[4.24, 8.2], [4.56, 8.2], [4.24, 9.0], [4.56, 9.0]], .04, .92);
  P.cyl(4.33, 7.6, .14, .55, C.irn, .5, .7);
  P.fill(k => k.rect(2.45, 4.5, 2.0, 3.2), '#0a0807', .03);
  P.cyl(2.48, 4.55, 1.94, 3.1, [38, 46, 40], .03, .06);
  P.cyl(2.3, 7.55, 2.3, .38, C.brs, .55, .82, false); P.cyl(2.3, 4.2, 2.3, .38, C.brs, .55, .8, false);
  P.rivets(Array.from({ length: 8 }, (_, i) => [2.42 + i * .3, 7.75]), .04, .86); P.rivets(Array.from({ length: 8 }, (_, i) => [2.42 + i * .3, 4.4]), .04, .84);
  for (let i = 0; i < 6; i++) { const x = 2.5 + i * .37; P.cyl(x, 4.55, .07, 3.05, C.brs, .78, .98); }
  c.fillStyle = 'rgba(200,240,220,.07)'; c.fillRect(2.5, 4.6, .5, 3.0);
  pipe(P, [[4.72, 1.2], [4.72, 7.3], [4.72, 7.9, 4.3, 7.95]], .1, C.cop, .74, [[4.72, 3, 0], [4.72, 5.5, 0]]);
  pipe(P, [[2.62, 4.2], [2.62, 3.0], [2.62, 2.5, 2.2, 2.45]], .08, C.copD, .66); pipe(P, [[1.55, 6.0], [2.0, 6.0, 2.2, 5.6], [2.3, 4.6]], .07, C.red, .7);
  jar(P, 1.95, 1.55, .5, .62, [255, 150, 50], 1.3); valveWheel(P, 3.15, 2.4, .22, .7);
  pipe(P, [[1.6, 2.6], [1.6, 4.2], [1.55, 4.6, 1.2, 4.62]], .07, C.cop, .6);
  // I. upper right: smokestack, big pressure gauge, flange behind the red valve, small gauges
  P.cyl(1.92, 11.2, .4, 2.05, C.cop, .4, .78); for (const y of [11.9, 12.6]) P.cyl(1.86, y, .52, .12, C.brs, .55, .82, false); P.cyl(1.8, 13.15, .64, .16, C.brs, .5, .78, false);
  gaugeFace(P, 2.1, 10.72, .58, .9, true); pipe(P, [[2.1, 10.1], [2.1, 9.95], [1.6, 9.9, 1.3, 9.9]], .07, C.brs, .7);
  P.disc(.85, 9.85, .3, C.brs, .5, .7);
  gaugeFace(P, .12, 9.35, .3, .72); gaugeFace(P, -2.55, 10.22, .27, .74); gaugeFace(P, -2.98, 9.72, .2, .74);
  // J. gear backplates + small dark bosses where the gear axles sit
  P.disc(-2.12, 8.97, .55, C.irnD, .16, .22); P.disc(-2.36, 7.64, .4, C.irnD, .16, .22);
  // K. hand-on-the-edge (static porcelain fingers gripping the bay)
  for (let i = 0; i < 4; i++) P.tube(k => { k.moveTo(-1.62 + i * .08, 4.85); k.quadraticCurveTo(-1.6 + i * .09, 4.64, -1.5 + i * .09, 4.6); }, .045, C.por, .55, false);
  P.disc(-1.48, 4.88, .13, C.por, .45, .58); c.fillStyle = 'rgba(120,20,15,.8)'; c.fillRect(-1.6, 4.95, .14, .03);
  // K2. pipe clutter that ties the side columns into the body (the reference is dense with these)
  pipe(P, [[-4.18, 7.3], [-3.0, 7.3], [-2.6, 7.3, -2.5, 6.9], [-2.5, 6.4]], .075, C.cop, .66, [[-3.6, 7.3, Math.PI / 2]]);
  pipe(P, [[-4.18, 4.9], [-3.1, 4.9], [-2.55, 4.9]], .06, C.brs, .6);
  pipe(P, [[-2.9, 3.1], [-2.6, 3.1], [-2.45, 3.1]], .07, C.copD, .58);
  pipe(P, [[1.55, 9.2], [1.55, 9.6], [1.6, 10.05, 2.05, 10.1]], .06, C.brs, .66);
  pipe(P, [[3.9, 8.9], [3.9, 10.4], [3.9, 11.0, 3.4, 11.05], [2.45, 11.05]], .08, C.cop, .7, [[3.9, 9.9, 0]]);
  pipe(P, [[4.25, 9.1], [4.25, 12.6], [4.25, 13.1, 3.7, 13.1], [2.5, 13.1]], .07, C.copD, .66);
  gaugeFace(P, 3.4, 11.75, .3, .78); gaugeFace(P, -2.1, 11.95, .24, .74);
  pipe(P, [[-3.42, 9.62], [-3.42, 10.3], [-3.42, 10.6, -3.1, 10.62]], .06, C.brs, .6);
  for (const [x, y] of [[-2.68, 6.75], [1.55, 9.4], [3.9, 9.4], [-4.18, 8.2]]) P.disc(x, y, .09, C.brs, .55, .78);
  // L. overall wear: rust streaks + verdigris on everything
  P.grime(-4.5, .5, 9.4, 12.8, 90);
}
export function paintGear(P, teeth, module, col, spokes) {
  const g = gearOutline(teeth, module), c = P.c, h = P.h;
  P.fill(k => { g.pts.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); }, rgb(col, .9), .7);
  P.fill(k => k.arc(0, 0, g.rf * .82, 0, TAU), rgb(col, .7), .45);
  P.ring(0, 0, g.rf * .86, module * .55, col, .82);
  if (spokes) { for (const k of [c, h]) { k.save(); k.globalCompositeOperation = 'destination-out'; }
    for (let s = 0; s < spokes; s++) { const a0 = s * TAU / spokes + .3, a1 = (s + 1) * TAU / spokes - .3; for (const k of [c, h]) { k.beginPath(); k.arc(0, 0, g.rf * .74, a0, a1); k.arc(0, 0, g.rp * .34, a1 - .1, a0 + .1, true); k.closePath(); k.fill(); } }
    for (const k of [c, h]) k.restore(); }
  P.disc(0, 0, g.rp * .3, col, .6, 1); P.disc(0, 0, g.rp * .1, C.irnD, .9, 1);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .7; P.disc(g.rp * .2 * Math.cos(a), g.rp * .2 * Math.sin(a), module * .35, C.brsD, .85, .98); }
  P.grime(-g.ra, -g.ra, g.ra * 2, g.ra * 2, 14);
}
export function paintFlywheel(P, R) {
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; P.tube(k => { k.moveTo(.2 * Math.cos(a), .2 * Math.sin(a)); k.quadraticCurveTo(R * .5 * Math.cos(a + .25), R * .5 * Math.sin(a + .25), R * .9 * Math.cos(a + .12), R * .9 * Math.sin(a + .12)); }, .075, C.irn, .55, false); }
  P.ring(0, 0, R * .93, .13, C.irn, .75); P.ring(0, 0, R * .98, .05, C.cop, .9); P.ring(0, 0, R * .84, .05, C.irnD, .7);
  P.rivets(Array.from({ length: 12 }, (_, i) => [R * .93 * Math.cos(i * TAU / 12), R * .93 * Math.sin(i * TAU / 12)]), .035, .92);
  P.disc(0, 0, .32, C.brs, .6, .95); P.disc(0, 0, .1, C.irnD, .9, 1);
}
export function paintPulley(P, r) { P.disc(0, 0, r, C.irn, .5, .7); P.ring(0, 0, r * .85, r * .12, C.brs, .85); P.disc(0, 0, r * .35, C.brs, .7, 1); P.fill(k => k.rect(-r * .06, r * .3, r * .12, r * .5), rgb(C.irnD), .9); }
export function paintEccentric(P, r) { P.disc(0, 0, r, C.brsD, .4, .7); P.ring(0, 0, r * .9, r * .1, C.brs, .8); P.disc(0, 0, r * .25, C.irn, .7, .95); }
export function paintBeam(P, w) {
  P.cyl(-w / 2, -.35, w, .7, [40, 34, 30], .3, .7, false); P.cyl(-w / 2, -.5, w, .18, [30, 26, 22], .2, .4, false);
  for (let x = -w / 2 + .3; x < w / 2; x += .55) { P.disc(x, .05, .06, [70, 60, 50], .7, .8); P.fill(k => { k.moveTo(x - .08, -.5); k.lineTo(x + .08, -.5); k.lineTo(x + .01, -.95 - P.rnd() * .5); k.closePath(); }, '#1a1512', .25); }
}
export function paintChain(P, len) {
  for (let i = 0; i < len / .22; i++) { const y = len / 2 - .12 - i * .22; if (i % 2) P.fill(k => k.rect(-.03, y - .11, .06, .22), '#2a2a26', .5); else P.ring(0, y, .07, .025, [60, 58, 52], .6); }
  P.tube(k => { k.moveTo(0, -len / 2 + .2); k.lineTo(0, -len / 2 + .05); k.arc(-.14, -len / 2 + .05, .14, 0, Math.PI * 1.15, true); }, .04, [80, 70, 60], .6);
}
// doll face (front view) — cracked porcelain, dark sockets, blood tears, open mouth
export function paintFace(c, w, rnd) {
  let g = c.createRadialGradient(w * .42, w * .38, w * .04, w * .5, w * .52, w * .56); g.addColorStop(0, '#f2e6d2'); g.addColorStop(.6, '#cfb99c'); g.addColorStop(1, '#7c624a'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  for (const [x, y] of [[.33, .66], [.69, .66]]) { g = c.createRadialGradient(w * x, w * y, 2, w * x, w * y, w * .13); g.addColorStop(0, 'rgba(200,80,80,.45)'); g.addColorStop(1, 'rgba(200,80,80,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }
  for (const [x, r] of [[.34, .15], [.67, .13]]) { g = c.createRadialGradient(w * x, w * .48, w * .02, w * x, w * .48, w * r); g.addColorStop(0, '#120806'); g.addColorStop(.55, '#3a1c12'); g.addColorStop(1, 'rgba(90,50,40,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(w * x, w * .48, w * r, w * r * .85, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#2a0806'; c.beginPath(); c.ellipse(w * .5, w * .8, w * .1, w * .065, 0, 0, TAU); c.fill(); c.strokeStyle = '#8e1c18'; c.lineWidth = w * .018; c.stroke();
  c.fillStyle = '#e2d4bc'; for (let i = 0; i < 4; i++) c.fillRect(w * (.44 + i * .03), w * .745, w * .022, w * .03);
  c.strokeStyle = 'rgba(35,18,10,.9)'; c.lineWidth = w * .008; for (let k = 0; k < 9; k++) { let x = w * (.15 + rnd() * .7), y = w * (.08 + rnd() * .35); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rnd() - .5) * w * .1; y += rnd() * w * .07; c.lineTo(x, y); } c.stroke(); }
  c.strokeStyle = 'rgba(120,8,8,.9)'; for (const [x, l] of [[.3, .42], [.36, .3], [.71, .36]]) { c.lineWidth = w * .016; c.beginPath(); c.moveTo(w * x, w * .56); c.bezierCurveTo(w * (x + .02), w * .7, w * (x - .02), w * .8, w * (x + .01), w * (.56 + l)); c.stroke(); }
  c.strokeStyle = 'rgba(120,8,8,.8)'; c.lineWidth = w * .012; c.beginPath(); c.moveTo(w * .47, w * .86); c.lineTo(w * .46, w * .98); c.stroke();
  c.fillStyle = '#5e4a34'; c.beginPath(); c.moveTo(w * .02, w * .3); c.quadraticCurveTo(w * .2, w * -.02, w * .58, w * .08); c.quadraticCurveTo(w * .4, w * .16, w * .3, w * .3); c.quadraticCurveTo(w * .18, w * .2, w * .02, w * .3); c.fill(); // torn rag cap
  c.strokeStyle = 'rgba(30,20,12,.7)'; c.lineWidth = w * .006; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(w * (.06 + k * .09), w * (.26 - k * .03)); c.lineTo(w * (.12 + k * .09), w * (.12 - k * .01)); c.stroke(); }
}
