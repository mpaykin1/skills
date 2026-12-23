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
  let g = c.createRadialGradient(x + r * .2, y - r * .3, r * .1, x, y, r * .95); g.addColorStop(0, 'rgba(40,30,15,0)'); g.addColorStop(.6, 'rgba(60,40,20,.35)'); g.addColorStop(1, 'rgba(30,18,8,.8)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * .9, 0, TAU); c.fill(); // grime creeping in from the rim
  g = c.createRadialGradient(x - r * .3, y + r * .3, 0, x - r * .1, y + r * .1, r * .9); g.addColorStop(0, 'rgba(230,235,220,.32)'); g.addColorStop(1, 'rgba(160,170,150,.08)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * .9, 0, TAU); c.fill(); // cloudy glass
  const R = P.rnd; c.strokeStyle = 'rgba(250,250,235,.5)'; c.lineWidth = Math.max(.008, r * .02);
  for (let k = 0; k < 2 + (R() * 2 | 0); k++) { let a = R() * TAU, px = x + Math.cos(a) * r * .85, py = y + Math.sin(a) * r * .85; c.beginPath(); c.moveTo(px, py); for (let j = 0; j < 4; j++) { a += (R() - .5) * 1.2; px -= Math.cos(a) * r * .22; py -= Math.sin(a) * r * .22; c.lineTo(px, py); } c.stroke(); }
  for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(${40 + R() * 40 | 0},${20 + R() * 15 | 0},10,${.2 + R() * .3})`; c.beginPath(); c.arc(x + (R() - .5) * r * 1.3, y + (R() - .5) * r * 1.3, r * (.04 + R() * .1), 0, TAU); c.fill(); } // specks on the glass
}
// painted runs: blood / oil / rust water running down from a ledge (colour only, the bake makes them glossy)
export function drips(P, x0, x1, y, n, col, maxL = .7) {
  const c = P.c, R = P.rnd;
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), L = .06 + R() * R() * maxL, w = .012 + R() * .028, s = .5 + R() * .7;
    c.fillStyle = rgb(col, s * .6, .7); c.beginPath(); c.ellipse(x, y, w * 2.4, w * .9, 0, 0, TAU); c.fill();
    c.fillStyle = rgb(col, s, .55 + R() * .4); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + w * .45, y - L); c.lineTo(x - w * .45, y - L); c.closePath(); c.fill();
    c.beginPath(); c.arc(x, y - L, w * .8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,220,200,.25)'; c.beginPath(); c.arc(x - w * .25, y - L + w * .3, w * .25, 0, TAU); c.fill(); }
}
// weld seam / bolted joint: dark groove + bright lip + bolts (reads as a built, repaired machine)
export function seam(P, x0, y0, x1, y1, z, bolts = 0) {
  const c = P.c; c.lineCap = 'butt'; c.strokeStyle = 'rgba(15,8,4,.8)'; c.lineWidth = .035; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = 'rgba(200,150,100,.22)'; c.lineWidth = .012; c.beginPath(); c.moveTo(x0, y0 + .02); c.lineTo(x1, y1 + .02); c.stroke();
  if (bolts) P.rivets(Array.from({ length: bolts }, (_, i) => [x0 + (x1 - x0) * (i + .5) / bolts + .05, y0 + (y1 - y0) * (i + .5) / bolts + .05]), .035, z, [110, 80, 54]);
}
export function valveWheel(P, x, y, r, z, col = C.red, spokes = 5) {
  for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU + .3; P.tube(k => { k.moveTo(x, y); k.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); }, r * .07, col, z - r * .05, false); }
  P.ring(x, y, r, r * .11, col, z); P.disc(x, y, r * .22, C.brs, z - .02, z + r * .15);
}
function jar(P, x, y, w, h, liquid, glow) {
  const c = P.c, x0 = x - w / 2, y0 = y - h / 2;
  P.fill(k => k.rect(x0, y0, w, h), rgb(C.irnD, .5), .04);
  const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, rgb(liquid, glow)); g.addColorStop(.6, rgb(liquid, .55)); g.addColorStop(1, rgb(C.gls, .35)); c.fillStyle = g; c.fillRect(x0 + .05, y0, w - .1, h * .82);
  const mg = c.createLinearGradient(0, y0, 0, y0 + h * .82); mg.addColorStop(0, 'rgba(40,30,10,.75)'); mg.addColorStop(.45, 'rgba(60,50,20,.2)'); mg.addColorStop(1, 'rgba(90,80,40,.12)'); c.fillStyle = mg; c.fillRect(x0 + .05, y0, w - .1, h * .82); // murky silt
  for (let k = 0; k < 22; k++) { c.fillStyle = `rgba(${30 + P.rnd() * 50 | 0},${25 + P.rnd() * 30 | 0},10,${.2 + P.rnd() * .4})`; c.beginPath(); c.arc(x0 + .1 + P.rnd() * (w - .2), y0 + P.rnd() * h * .8, .01 + P.rnd() * .03, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,240,200,.18)'; c.fillRect(x0 + .1, y0 + h * .82 - .03, w - .2, .03); // meniscus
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
  // winged skull: fanned feathers + bone skull boss
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = s * (.25 + i * .2), L = .62 - i * .06;
    c.save(); P.h.save(); for (const k of [c, P.h]) { k.translate(-.15 + s * .12, 1.0); k.rotate(s > 0 ? -a : Math.PI - a); }
    P.fill(k => k.ellipse(L / 2, 0, L / 2, .07, 0, 0, TAU), rgb(C.brs, .7 + i * .06), .56 + i * .015); c.restore(); P.h.restore(); }
  skull(P, -.15, 1.03, .21, .6);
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
  // K3. seams & extra bolts on the big panels, soot above the firebox, runs from every ledge
  for (const [x, y, w, h] of [[-3.0, 2.5, 2.7, 3.0], [-.25, 2.5, 2.75, 3.0], [-3.0, 5.55, 2.7, 3.2], [-.25, 5.55, 2.75, 3.9], [-2.8, 8.8, 4.1, 2.9]]) seam(P, x + w * .5, y + .15, x + w * .5, y + h - .15, .18, 4);
  { const g = c.createRadialGradient(-.15, 2.5, .1, -.15, 2.9, 1.7); g.addColorStop(0, 'rgba(5,3,2,.75)'); g.addColorStop(1, 'rgba(5,3,2,0)'); c.fillStyle = g; c.fillRect(-2, 2.2, 3.7, 2.6); }
  const BL = [92, 6, 4], OIL = [26, 18, 10], RW = [110, 50, 20];
  drips(P, -1.1, 1.1, 4.68, 16, BL, .9); drips(P, -2.0, 1.2, 4.3, 12, BL, .55); drips(P, -2.0, 1.2, 2.8, 8, OIL, .5); drips(P, 2.5, 4.4, 4.55, 12, BL, 1.1);
  drips(P, -3.9, -2.95, 7.58, 6, OIL, .5); drips(P, -3.9, -2.95, 4.99, 5, [40, 60, 20], .4); drips(P, -2.4, -.3, 9.3, 9, BL, .7); drips(P, -3.2, 2.6, 2.42, 14, OIL, .45);
  drips(P, -1.1, .8, 1.38, 7, BL, .5); drips(P, 2.3, 4.6, 7.55, 8, RW, .6); drips(P, -2.4, 1.6, 6.38, 9, RW, .5); drips(P, 1.5, 2.7, 11.2, 5, OIL, .6);
  // L. overall wear: rust streaks + verdigris on everything
  P.grime(-4.5, .5, 9.4, 12.8, 90);
}
export function skull(P, x, y, r, z) {
  const c = P.c, B = [204, 188, 152];
  P.fill(k => k.ellipse(x, y - r * .55, r * .58, r * .42, 0, 0, TAU), rgb(B, .8), z + r * .45); P.disc(x, y + r * .12, r, B, z, z + r * .95);
  for (const s of [-1, 1]) P.fill(k => k.ellipse(x + s * r * .38, y - r * .02, r * .25, r * .22, s * .3, 0, TAU), '#140a06', z + r * .3);
  P.fill(k => { k.moveTo(x, y - r * .22); k.lineTo(x - r * .1, y - r * .45); k.lineTo(x + r * .1, y - r * .45); k.closePath(); }, '#1a0d08', z + r * .4);
  for (let i = -3; i <= 3; i++) { if (i === 2) continue; P.fill(k => k.rect(x + i * r * .13 - r * .055, y - r * .82, r * .11, r * .2), rgb([214, 196, 150], .9 - Math.abs(i) * .06), z + r * .5); }
  c.strokeStyle = 'rgba(30,15,8,.85)'; c.lineWidth = r * .04; c.beginPath(); c.moveTo(x + r * .1, y + r * .95); c.lineTo(x + r * .2, y + r * .6); c.lineTo(x + r * .05, y + r * .4); c.lineTo(x + r * .18, y + r * .2); c.stroke();
}
// hanging / fallen doll head (front), with a broken-off chunk and dark sockets
export function paintDollHead(P, r, rnd = P.rnd) {
  const c = P.c, por = [214, 198, 172];
  P.disc(0, 0, r, por, .2, .2 + r * .9); P.fill(k => k.ellipse(0, -r * .55, r * .6, r * .5, 0, 0, TAU), rgb(por, .9), .2 + r * .5);
  P.fill(k => { k.moveTo(r * .55, r * .7); k.lineTo(r * .95, r * .2); k.lineTo(r * .7, r * .05); k.lineTo(r * .45, r * .35); k.closePath(); }, '#120806', .05); // broken-off chunk
  for (const s of [-1, 1]) { const g = c.createRadialGradient(s * r * .36, 0, 0, s * r * .36, 0, r * .3); g.addColorStop(0, '#050202'); g.addColorStop(.6, '#2a120a'); g.addColorStop(1, 'rgba(80,40,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(s * r * .36, 0, r * .3, 0, TAU); c.fill(); }
  c.fillStyle = '#1a0604'; c.beginPath(); c.ellipse(0, -r * .52, r * .2, r * .1, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(40,20,10,.9)'; c.lineWidth = r * .025; for (let k = 0; k < 4; k++) { let x = (rnd() - .5) * r, y = r * (.3 + rnd() * .5); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (rnd() - .5) * r * .3; y -= rnd() * r * .25; c.lineTo(x, y); } c.stroke(); }
  c.strokeStyle = 'rgba(110,8,6,.85)'; c.lineWidth = r * .05; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * .36, -r * .2); c.lineTo(s * r * .38, -r * .7); c.stroke(); }
  c.fillStyle = 'rgba(60,40,24,.85)'; c.beginPath(); c.moveTo(-r, r * .2); c.quadraticCurveTo(-r * .2, r * 1.3, r * .5, r * .95); c.quadraticCurveTo(0, r * .75, -r, r * .2); c.fill(); // matted hair
}
// cracked doll torso hanging by a hook
export function paintTorso(P, rnd = P.rnd) {
  const c = P.c, por = [212, 194, 166];
  const body = (k, e) => { k.moveTo(-.1, .72); k.lineTo(-.12, .6); k.quadraticCurveTo(-.5 + e, .6 - e, -.48 + e, .38); k.quadraticCurveTo(-.4 + e, .05, -.28 + e, -.18); k.quadraticCurveTo(-.4 + e, -.45, -.36 + e, -.62);
    k.lineTo(-.22, -.74 + e); k.lineTo(-.1, -.62 + e); k.lineTo(.04, -.76 + e); k.lineTo(.16, -.6 + e); k.lineTo(.36 - e, -.66); k.quadraticCurveTo(.4 - e, -.45, .28 - e, -.18); k.quadraticCurveTo(.4 - e, .05, .48 - e, .38); k.quadraticCurveTo(.5 - e, .6 - e, .12, .6); k.lineTo(.1, .72); k.closePath(); };
  for (const [e, z, l] of [[0, .2, .55], [.07, .34, .8], [.15, .46, 1], [.24, .54, 1.12]]) P.fill(k => body(k, e), rgb(por, l), z); // stepped heights → rounded porcelain bust
  let g = c.createRadialGradient(-.15, .2, .05, 0, 0, .7); g.addColorStop(0, 'rgba(255,245,225,.25)'); g.addColorStop(1, 'rgba(40,25,12,.55)'); c.fillStyle = g; c.beginPath(); body(c, 0); c.fill();
  P.fill(k => { k.moveTo(-.3, -.6); k.lineTo(-.2, -.7); k.lineTo(-.08, -.58); k.lineTo(.04, -.7); k.lineTo(.14, -.56); k.lineTo(.3, -.62); k.lineTo(.22, -.48); k.lineTo(-.24, -.46); k.closePath(); }, '#0c0503', .1); // broken-open belly
  for (const s of [-1, 1]) P.fill(k => k.ellipse(s * .38, .45, .08, .065, 0, 0, TAU), '#140805', .12); // empty arm sockets
  P.cyl(-.08, .55, .16, .2, [190, 170, 140], .3, .45); P.fill(k => k.ellipse(0, .76, .09, .04, 0, 0, TAU), '#1a0c06', .3); // snapped neck
  c.strokeStyle = 'rgba(60,40,24,.9)'; c.lineWidth = .018; c.beginPath(); c.moveTo(-.2, .28); c.quadraticCurveTo(-.08, .18, -.02, .22); c.moveTo(.2, .28); c.quadraticCurveTo(.08, .18, .02, .22); c.stroke(); // collarbone shadow
  c.strokeStyle = 'rgba(30,14,6,.95)'; c.lineWidth = .016; for (let k = 0; k < 5; k++) { let x = (rnd() - .5) * .6, y = .5 - rnd() * .3; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rnd() - .5) * .15; y -= .1; c.lineTo(x, y); } c.stroke(); }
  c.strokeStyle = 'rgba(50,30,20,.9)'; c.lineWidth = .014; c.beginPath(); c.moveTo(0, .15); c.lineTo(0, -.42); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-.05, .1 - i * .09); c.lineTo(.05, .06 - i * .09); c.stroke(); } // stitched seam
  c.fillStyle = 'rgba(100,6,4,.8)'; c.beginPath(); c.ellipse(.16, -.12, .1, .16, .3, 0, TAU); c.fill(); drips(P, -.25, .25, -.62, 5, [92, 6, 4], .35);
}
export function paintSpider(P) {
  for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, a = (i % 4) * .45 - .7; P.tube(k => { k.moveTo(0, 0); k.lineTo(s * .22, .1 * Math.cos(a) + .12 * Math.sin(a) + .06); k.lineTo(s * .38, -.22 + (i % 4) * .14); }, .018, [30, 22, 18], .1, false); }
  P.disc(0, .02, .1, [40, 28, 22], .1, .22); P.disc(0, -.16, .14, [36, 22, 16], .1, .26);
  P.c.fillStyle = 'rgba(150,20,10,.8)'; P.c.beginPath(); P.c.arc(0, -.18, .04, 0, TAU); P.c.fill();
}
export function paintGear(P, teeth, module, col, spokes) {
  const g = gearOutline(teeth, module), c = P.c, h = P.h;
  P.fill(k => { g.pts.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); }, rgb(col, .9), .7);
  P.fill(k => k.arc(0, 0, g.rf * .82, 0, TAU), rgb(col, .7), .45);
  P.ring(0, 0, g.rf * .86, module * .55, col, .82);
  if (spokes) { for (const k of [c, h]) { k.save(); k.globalCompositeOperation = 'destination-out'; }
    for (let s = 0; s < spokes; s++) { const a0 = s * TAU / spokes + .3, a1 = (s + 1) * TAU / spokes - .3; for (const k of [c, h]) { k.beginPath(); k.arc(0, 0, g.rf * .74, a0, a1); k.arc(0, 0, g.rp * .34, a1 - .1, a0 + .1, true); k.closePath(); k.fill(); } }
    for (const k of [c, h]) k.restore(); }
  { const gg = c.createRadialGradient(0, 0, g.rp * .2, 0, 0, g.rp * .55); gg.addColorStop(0, 'rgba(12,8,4,.8)'); gg.addColorStop(1, 'rgba(12,8,4,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, g.rp * .55, 0, TAU); c.fill(); } // black grease squeezed out of the bearing
  P.disc(0, 0, g.rp * .3, col, .6, 1); P.disc(0, 0, g.rp * .1, C.irnD, .9, 1);
  c.fillStyle = 'rgba(255,220,160,.35)'; c.beginPath(); c.arc(-g.rp * .03, g.rp * .03, g.rp * .03, 0, TAU); c.fill(); // wet glint on the axle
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
  const E = (x, y, rx, ry, f, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(w * x, w * y, w * rx, w * ry, a, 0, TAU); c.fill(); };
  const crack = (x, y, dx, dy, n, lw, br) => { // branching crack: dark groove + dirt halo + light chipped lip
    for (const [col, k, o] of [['rgba(70,50,30,.35)', 3.2, 0], ['rgba(240,226,200,.5)', 1, .004], ['rgba(18,8,4,.95)', 1, 0]]) {
      c.strokeStyle = col; c.lineWidth = w * lw * k; let X = x, Y = y; const R = mul(rnd); c.beginPath(); c.moveTo(w * (X + o), w * (Y + o));
      for (let j = 0; j < n; j++) { X += dx + (R() - .5) * .05; Y += dy + (R() - .5) * .05; c.lineTo(w * (X + o), w * (Y + o)); } c.stroke();
    }
    if (br > 0) for (let b = 0; b < 2; b++) crack(x + dx * (2 + b * 2), y + dy * (2 + b * 2), dy * (b ? 1 : -1) * .8 + dx * .3, dx * (b ? -1 : 1) * .5 + dy * .4, 3, lw * .6, br - 1);
  };
  const st = rnd() * 1e6 | 0, mul = () => { let q = st; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  let g = c.createRadialGradient(w * .42, w * .36, w * .04, w * .5, w * .55, w * .58); g.addColorStop(0, '#e6d6bc'); g.addColorStop(.55, '#b59d7e'); g.addColorStop(1, '#4e3a28'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${40 + rnd() * 40 | 0},${28 + rnd() * 20 | 0},14,${rnd() * .18})`; c.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 5, 1 + rnd() * 3); } // pitted, grimy glaze
  g = c.createLinearGradient(0, w * .6, 0, w); g.addColorStop(0, 'rgba(40,26,14,0)'); g.addColorStop(1, 'rgba(40,26,14,.6)'); c.fillStyle = g; c.fillRect(0, 0, w, w); // filth gathers on the chin
  // furrowed, pained brow: dark wedges pulled down to the nose
  for (const s of [-1, 1]) { c.fillStyle = 'rgba(50,28,16,.55)'; c.beginPath(); c.moveTo(w * (.5 + s * .06), w * .4); c.quadraticCurveTo(w * (.5 + s * .2), w * .26, w * (.5 + s * .36), w * .32); c.lineTo(w * (.5 + s * .34), w * .36); c.quadraticCurveTo(w * (.5 + s * .2), w * .32, w * (.5 + s * .07), w * .44); c.fill(); }
  c.strokeStyle = 'rgba(40,20,10,.6)'; c.lineWidth = w * .006; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(w * .44, w * (.2 + k * .04)); c.quadraticCurveTo(w * .5, w * (.24 + k * .04), w * .56, w * (.2 + k * .04)); c.stroke(); }
  // sunken, soot-black sockets with a bruised ring
  for (const [x, r] of [[.34, .16], [.67, .145]]) {
    g = c.createRadialGradient(w * x, w * .49, w * .02, w * x, w * .49, w * r * 1.35); g.addColorStop(0, '#050202'); g.addColorStop(.5, '#1e0c08'); g.addColorStop(.75, 'rgba(70,25,30,.7)'); g.addColorStop(1, 'rgba(90,50,40,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(w * x, w * .49, w * r * 1.35, w * r * 1.15, 0, 0, TAU); c.fill();
  }
  // gaping blackened mouth, broken teeth, scorched lips
  g = c.createRadialGradient(w * .5, w * .79, w * .01, w * .5, w * .79, w * .17); g.addColorStop(0, 'rgba(10,4,2,.9)'); g.addColorStop(1, 'rgba(30,14,8,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.fillStyle = '#0a0302'; c.beginPath(); c.moveTo(w * .37, w * .77); c.quadraticCurveTo(w * .5, w * .71, w * .63, w * .77); c.quadraticCurveTo(w * .58, w * .91, w * .5, w * .92); c.quadraticCurveTo(w * .42, w * .91, w * .37, w * .77); c.fill();
  c.strokeStyle = 'rgba(60,8,6,.9)'; c.lineWidth = w * .014; c.stroke();
  for (let i = 0; i < 7; i++) { const x = .4 + i * .033, hgt = [.03, .045, .018, .04, 0, .035, .022][i]; if (!hgt) continue; c.fillStyle = i % 3 ? '#cdbf92' : '#a89660'; c.beginPath(); c.moveTo(w * x, w * .755); c.lineTo(w * (x + .026), w * .755); c.lineTo(w * (x + .02 - (i % 2) * .01), w * (.755 + hgt)); c.lineTo(w * (x + .004), w * (.755 + hgt * .7)); c.fill(); }
  for (let i = 0; i < 4; i++) { const x = .44 + i * .04; c.fillStyle = '#9c8a58'; c.beginPath(); c.moveTo(w * x, w * .9); c.lineTo(w * (x + .025), w * .9); c.lineTo(w * (x + .014), w * (.87 - (i % 2) * .015)); c.fill(); }
  // deep branching cracks across the porcelain
  crack(.5, .02, .012, .05, 6, .008, 2); crack(.08, .3, .05, .02, 5, .007, 1); crack(.9, .42, -.03, .05, 6, .007, 2); crack(.62, .62, .03, .05, 5, .006, 1); crack(.2, .7, .03, .04, 4, .006, 1);
  E(.78, .22, .07, .05, '#140804', .5); E(.78, .22, .045, .03, '#050202', .5); // knocked-out chip
  // dried blood: dark crust under, wetter red over, from the eyes, nose and mouth
  const run = (x, y, l, lw) => { for (const [col, k] of [['rgba(40,4,2,.9)', 1.4], ['rgba(120,10,6,.85)', 1]]) { c.strokeStyle = col; c.lineWidth = w * lw * k; c.beginPath(); c.moveTo(w * x, w * y); c.bezierCurveTo(w * (x + .02), w * (y + l * .4), w * (x - .015), w * (y + l * .7), w * (x + .008), w * (y + l)); c.stroke(); E(x + .008, y + l + .004, lw * .9, lw * 1.1, 'rgba(70,6,4,.95)'); } };
  for (const [x, l] of [[.28, .38], [.33, .27], [.38, .16], [.64, .34], [.71, .22]]) run(x, .58, l, .012);
  run(.48, .9, .09, .01); run(.56, .88, .11, .012); run(.5, .6, .1, .008);
  E(.27, .68, .035, .05, 'rgba(90,8,6,.5)'); E(.7, .74, .04, .03, 'rgba(90,8,6,.45)'); // smears
  c.fillStyle = '#4a3624'; c.beginPath(); c.moveTo(w * .02, w * .32); c.quadraticCurveTo(w * .2, w * -.03, w * .6, w * .07); c.quadraticCurveTo(w * .42, w * .16, w * .3, w * .3); c.quadraticCurveTo(w * .18, w * .2, w * .02, w * .32); c.fill(); // torn rag cap
  c.strokeStyle = 'rgba(20,12,6,.75)'; c.lineWidth = w * .006; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(w * (.06 + k * .08), w * (.27 - k * .03)); c.lineTo(w * (.12 + k * .08), w * (.1 - k * .01)); c.stroke(); }
}
// floor junk pile: snapped gear, bolts, a pipe stub, a fallen doll head (relief)
export function paintDebris(P, flip = 1) {
  const c = P.c; c.save(); P.h.save(); for (const k of [c, P.h]) k.scale(flip, 1);
  P.tube(k => { k.moveTo(-1.6, -.3); k.lineTo(-.3, -.05); }, .13, [70, 40, 22], .26);
  c.save(); P.h.save(); for (const k of [c, P.h]) { k.translate(.5, -.15); k.rotate(.4); k.beginPath(); k.rect(-.7, -.7, 1.4, .8); k.clip(); } paintGear(P, 14, .075, [120, 70, 36], 0); c.restore(); P.h.restore();
  for (let i = 0; i < 7; i++) { const x = -1.2 + i * .36 + (P.rnd() - .5) * .15, y = -.38 + P.rnd() * .12; P.rect(x - .05, y, .1, .07, rgb([60, 40, 25]), .1); P.disc(x, y + .1, .07, [90, 60, 34], .08, .16); }
  c.restore(); P.h.restore();
  c.save(); P.h.save(); for (const k of [c, P.h]) { k.translate(-1.0 * flip, -.05); k.rotate(-.5 * flip); } paintDollHead(P, .3); c.restore(); P.h.restore();
}
// cobweb: radial threads + sagging spiral + dust, transparent canvas (w×h px, anchor corner ax,ay in 0..1)
export function paintWeb(c, w, h, rnd, ax = 0, ay = 0) {
  const X = ax * w, Y = ay * h, n = 9, R = Math.hypot(w, h);
  const ang = i => Math.atan2(h * .5 - Y, w * .5 - X) + (i / (n - 1) - .5) * 2.2;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(205,215,200,.42)'; c.lineWidth = 1.4; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(ang(i)) * R, Y + Math.sin(ang(i)) * R); c.stroke(); }
  for (let r = R * .12; r < R * .95; r *= 1.22) { c.strokeStyle = `rgba(200,210,195,${.36 - r / R * .2})`; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < n; i++) { const a0 = ang(i), a1 = ang(i + 1), r0 = r * (.95 + rnd() * .1); const p0 = [X + Math.cos(a0) * r0, Y + Math.sin(a0) * r0], p1 = [X + Math.cos(a1) * r0, Y + Math.sin(a1) * r0];
      if (i === 0) c.moveTo(...p0); if (i < n - 1) c.quadraticCurveTo((p0[0] + p1[0]) / 2 + (X - (p0[0] + p1[0]) / 2) * .12, (p0[1] + p1[1]) / 2 + (Y - (p0[1] + p1[1]) / 2) * .12 + r * .05, ...p1); } c.stroke(); }
  for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(190,200,185,.3)'; c.beginPath(); const x = rnd() * w, y = rnd() * h; c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + 40, x + (rnd() - .5) * 30, y + 60 + rnd() * 60); c.stroke(); } // torn strands hanging
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${150 + rnd() * 60 | 0},${150 + rnd() * 60 | 0},140,${rnd() * .35})`; const a = ang(rnd() * n), r = rnd() * R * .8; c.fillRect(X + Math.cos(a) * r, Y + Math.sin(a) * r, 1 + rnd() * 2, 1 + rnd() * 2); }
}
// torn, filthy hanging rag (transparent canvas, top edge is the hanging line)
export function paintRag(c, w, h, rnd, base = [92, 80, 62]) {
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0);
  for (let i = 10; i >= 0; i--) { const x = w * i / 10, y = h * (.55 + .45 * Math.abs(Math.sin(i * 2.3 + rnd()))) * (.7 + rnd() * .3); c.lineTo(x + (rnd() - .5) * w * .05, y); }
  c.closePath(); c.save(); c.clip();
  let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgb(base, .8)); g.addColorStop(1, rgb(base, .35)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) { c.strokeStyle = `rgba(20,14,8,${.15 + rnd() * .25})`; c.lineWidth = 1 + rnd() * 3; const x = rnd() * w; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + (rnd() - .5) * 20, h * .5, x + (rnd() - .5) * 30, h); c.stroke(); } // folds
  for (let i = 0; i < 9; i++) { g = c.createRadialGradient(0, 0, 0, 0, 0, 1); const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 26, blood = rnd() < .35; c.fillStyle = blood ? `rgba(90,6,4,${.4 + rnd() * .4})` : `rgba(25,18,10,${.3 + rnd() * .4})`; c.beginPath(); c.ellipse(x, y, r, r * (1 + rnd()), 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,1)'; c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(rnd() * w, h * (.2 + rnd() * .6), 2 + rnd() * 7, 3 + rnd() * 10, rnd(), 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } // holes
  c.restore();
}
