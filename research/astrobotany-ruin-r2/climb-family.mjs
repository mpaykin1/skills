// Exact source habits, outlines and thin() extracted from AstrobotanyJS b0306fa94, src/climb-dress.js, MIT.
import { Rng } from './src/core/rng.js';
import { clamp,mix,dist,dot,sub,mad,smooth } from './src/core/math.js';
const BASE = { size: 1, mains: [2, 3], gap: 2.2, every: 0.62, pair: false, rise: 1, wander: 0.45, shun: 1, hang: 0.35, strand: 0.28, fuse: 0.5, girth: 1, depth: 3, stem: 'cord', leaf: ['ivy', 'heart', 'oval', 'split', 'palm'], face: 1, wears: {} }
export const HABITS = {
  /** Cords that join where they meet, a pulse running through all of them; crowns on the young wood. */
  wallvine: { hang: 0.4, fuse: 0.85, leaf: ['ivy', 'oval', 'split'], wears: { crown: 0.22, bud: 1.4 } },
  /** A closed net: finer mesh, small shingled leaves, a lit knot at every join, curtains of thread. */
  ruinvine: { size: 0.85, gap: 1.9, fuse: 1, wander: 0.65, hang: 0.55, strand: 0.4, leaf: ['ivy', 'palm'], wears: { knot: 1, thread: 0.7 } },
  /** A grooved rope with heart leaves, springs that feel for a hold, and paper lanterns. */
  skyvine: { mains: [1, 2], gap: 2.5, wander: 0.7, hang: 0.5, fuse: 0.2, stem: 'rope', leaf: ['heart'], wears: { lantern: 0.7, spring: 0.9 } },
  /** Knuckled canes, broad glossy hearts, beaded catkins. */
  spicepepper: { size: 1.1, mains: [2, 3], gap: 2.1, every: 0.7, wander: 0.25, hang: 0.25, fuse: 0.1, girth: 1.15, stem: 'cane', leaf: ['heart'], wears: { catkin: 1.5 } },
  /** Rough bines that race upwards and pour back down, heavy with lit cones. */
  crophops: { size: 0.95, mains: [3, 4], gap: 2.2, every: 1.3, pair: true, rise: 1.5, wander: 0.3, hang: 0.8, strand: 0.42, fuse: 0.1, stem: 'rope', leaf: ['ivy', 'palm'], wears: { cone: 2.4, spring: 0.4 } },
  /** Fat green cords, thick tongues of leaves, long pods in hands and roots let down through the air. */
  spicevanilla: { size: 1.25, mains: [1, 3], gap: 1.9, every: 0.55, wander: 0.5, hang: 0.5, strand: 0.35, fuse: 0, girth: 2, stem: 'flesh', leaf: ['tongue'], face: 0.4, wears: { pod: 0.8, airroot: 0.7 } },
  /** No leaves: one gut or two, gulping, stuck on with suckers, open mouths at the ends. */
  gutvine: { size: 1.1, mains: [2, 3], gap: 2.3, wander: 1.1, hang: 0.4, strand: 0.2, fuse: 0, girth: 3.4, depth: 2, stem: 'gut', leaf: [], wears: { mouth: 1, sucker: 7, villus: 9 } },
  /** Thorned blue wood, few leaves, and threads of glue hung out under every branch. */
  netvine: { size: 0.8, gap: 2.4, every: 1.5, wander: 0.35, hang: 0.3, fuse: 0.6, girth: 1.3, stem: 'wood', leaf: ['tongue', 'oval'], wears: { thread: 5, thorn: 5 } },
}
const leafLook = (r, kind) => ({ kind, lobes: kind === 'palm' ? r.pick([5, 7]) : r.pick([3, 5, 5]), deep: kind === 'palm' ? r.range(0.6, 0.78) : r.range(0.4, 0.62), wide: r.range(0.88, 1.12), cup: r.range(-0.15, 0.35), fold: r.range(0.05, 0.4), droop: r.range(0.15, 0.5), veins: r.range(0.35, 1), light: r.pick(['heart', 'rim', 'heart', 'vein']), stalk: r.range(0.4, 0.75), turn: r.range(0.5, 1), slits: r.int(3, 5) })
/** A lobed blade stops short of closing: this far round either side of the tip. */
const SINUS = Math.PI * 0.88
/** Where the edge is at angle a from the tip, and how much of a vein runs there. */
function edge(o, a) {
  const b = Math.abs(a), notch = 1 - 0.75 * Math.exp(-(((b - Math.PI) / 0.32) ** 2))
  if (o.kind === 'tongue') { const e = 0.9; return [(1 - e) / (1 - e * Math.cos(a)), Math.exp(-((b / 0.1) ** 2))] }
  if (o.kind === 'oval') { const e = 0.66; return [(1 - e) / (1 - e * Math.cos(a)) * (1 + 0.12 * Math.exp(-((b / 0.3) ** 2))) / 1.12, Math.max(Math.exp(-((b / 0.16) ** 2)), 0.5 * Math.abs(Math.cos(a * 4)) ** 8)] }
  const heart = (0.44 * (1 + 0.32 * Math.cos(a)) + 0.42 * Math.exp(-((b / 0.42) ** 2))) * notch
  if (o.kind === 'heart') return [heart, Math.abs(Math.cos(a * 3)) ** 10 * (1 - b * 0.2)]
  if (o.kind === 'split') { const k = Math.abs(Math.cos(a * o.slits)); return [heart * 1.08 * (0.52 + 0.48 * Math.min(1, k * 1.8)), k ** 6] }
  const l = Math.abs(Math.cos(a / SINUS * Math.PI * o.lobes / 2)); return [(0.4 + 0.6 * Math.cos(a / 2) ** 1.2) * (1 - o.deep + o.deep * l) * notch, l ** 6]
}
const COLS = { ivy: o => o.lobes * 4, palm: o => o.lobes * 4, split: o => o.slits * 8, heart: () => 14, oval: () => 12, tongue: () => 12 }

function thin(s, stems, slack, most) {
  const N = s.nodes, keep = new Set([0, N.length - 1]); for (const b of stems) if (b.from?.stem === s) keep.add(b.from.at)
  const out = [0]; for (let i = 1; i < N.length; i++) {
    const a = out[out.length - 1]; let far = i - a >= most
    if (!far && i + 1 < N.length) { const e = N[i + 1].p, d = sub(e, N[a].p), l = dot(d, d) || 1; for (let j = a + 1; j <= i && !far; j++) { const t = dot(sub(N[j].p, N[a].p), d) / l; if (dist(N[j].p, mad(N[a].p, d, t)) > slack) far = true } }
    if (far || keep.has(i)) out.push(i)
  }
  return out
}

// Known base-family resolver with empty genome genes; the source habitOf branch falls back to the same labelled RNG draws.
export function habit(base,seed,height,spread){
 const r=new Rng(`habit:${base}:${seed}`),gene=(k,lo,hi)=>r.fork(k).range(lo,hi),own=HABITS[base];if(!own)throw Error('unknown source family');
 const h={...BASE,...own},size=0.105*clamp(height/2.5,0.25,6)**0.45*h.size*gene('leafSize',0.82,1.2),step=size*0.38;
 return {...h,size,step,gap:size*h.gap*r.fork('gap').range(0.9,1.15),mains:Math.max(1,Math.round(r.fork('mains').range(...h.mains)*clamp(spread/height*1.3,0.5,1.8))),leaf:h.leaf.length?r.fork('leaf').pick(h.leaf):null,girth:h.girth*gene('girth',0.85,1.2),hang:clamp(h.hang*r.fork('hanging').range(0.7,1.4)),strand:height*h.strand,reach:size*3.4,under:size*8,flat:size*r.fork('flat').range(4,9),every:h.every/gene('coverDensity',0.8,1.25)};
}
export { leafLook,edge,COLS,SINUS,thin };

const knuckle = (s, o) => Math.exp(-((((s / (o.size * 1.15) + o.ph) % 1 - 0.5) / 0.1) ** 2))
const STEMS = {
  cord: { flat: 0.85, skin: [0.42, 0.55], section: (a, s, o) => 1 + 0.1 * Math.sin(s / o.size * 2.6 + o.ph * 9) + 0.07 * Math.sin(a * 3 + s / o.size * 1.4), tone: (y, out) => [0.12 + y * 0.72 + out * 0.08, 0.16 + 0.6 * out ** 3 * (0.4 + y * 0.6)] },
  rope: { flat: 0.95, skin: [0.3, 0.4], section: (a, s, o) => 1 - 0.16 * Math.abs(Math.sin(a * 1.5 + s / o.size * 2.8)), tone: (y, out, a, s, o) => { const g = Math.abs(Math.sin(a * 1.5 + s / o.size * 2.8)); return [0.1 + y * 0.66 + (1 - g) * 0.14, 0.5 * (1 - g) ** 3] } },
  cane: { flat: 0.95, skin: [0.35, 0.65], section: (a, s, o) => 1 + 0.42 * knuckle(s, o), tone: (y, out, a, s, o) => { const k = knuckle(s, o); return [0.16 + y * 0.6 + k * 0.16, k * 0.7 + 0.08] } },
  flesh: { flat: 0.8, skin: [0.6, 0.8], section: (a, s, o) => 1 - 0.18 * smooth(0.6, 1, Math.sin(a)) + 0.05 * Math.sin(s / o.size * 3), tone: (y, out) => [0.3 + y * 0.55, 0.5 * smooth(0.75, 1, out)] },
  gut: { flat: 0.82, skin: [0.75, 0.75], section: (a, s, o) => 1 - 0.2 * Math.abs(Math.cos(s / o.size * 3.6 + o.ph * 6)) ** 6 + 0.1 * Math.sin(s / o.size * 0.9), tone: (y, out, a, s, o) => { const f = Math.abs(Math.cos(s / o.size * 3.6 + o.ph * 6)) ** 6; return [0.35 + y * 0.45 + out * 0.15 - f * 0.25, 0.12 + f * 0.6] } },
  wood: { flat: 0.95, skin: [0.12, 0.3], section: (a, s, o) => 1 + 0.12 * Math.sin(a * 4 + Math.sin(s / o.size * 1.7) * 2) + 0.12 * Math.sin(s / o.size * 1.9 + o.ph * 7), tone: (y, out, a, s, o) => { const g = Math.sin(a * 4 + Math.sin(s / o.size * 1.7) * 2); return [0.1 + y * 0.6 + g * 0.07, smooth(-0.75, -1, g) * 0.8] } },
}

export {STEMS};
