import {dist,dot,sub,mad} from './src/core/math.js';
function thin(s, stems, slack, most) {
  const N = s.nodes, keep = new Set([0, N.length - 1]); for (const b of stems) if (b.from?.stem === s) keep.add(b.from.at)
  const out = [0]; for (let i = 1; i < N.length; i++) {
    const a = out[out.length - 1]; let far = i - a >= most
    if (!far && i + 1 < N.length) { const e = N[i + 1].p, d = sub(e, N[a].p), l = dot(d, d) || 1; for (let j = a + 1; j <= i && !far; j++) { const t = dot(sub(N[j].p, N[a].p), d) / l; if (dist(N[j].p, mad(N[a].p, d, t)) > slack) far = true } }
    if (far || keep.has(i)) out.push(i)
  }
  return out
}

export {thin};
