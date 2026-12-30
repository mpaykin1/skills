// МЕРКА. Считает по двум снимкам одного ракурса: «глина» (только форма) и цвет без пост-обработки.
export const dec = b => { const s = Buffer.from(b, 'base64'); return new Uint8Array(s.buffer, s.byteOffset, s.length); };
export function forma(clay, proj, W, H, up = [0, 1, 0], move = null) { // форма: по глубине восстанавливаем точки и нормали, ищем большие гладкие плоскости
  const N = W * H, P = new Float32Array(N * 3), Z = new Float32Array(N), nrm = new Float32Array(N * 3), A = proj, ok = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = clay[i * 4], g = clay[i * 4 + 1], b = clay[i * 4 + 2]; if (r === 255 && g === 255 && b === 255) { Z[i] = Infinity; continue; }
    const z = r / 255 + g / 255 / 255 + b / 255 / 65025, zv = -A[14] / (2 * z - 1 + A[10]), x = i % W, y = (i / W) | 0; ok[i] = 1; Z[i] = -zv;
    P[i * 3] = -zv * ((2 * (x + .5) / W - 1) + A[8]) / A[0]; P[i * 3 + 1] = -zv * ((2 * (y + .5) / H - 1) + A[9]) / A[5]; P[i * 3 + 2] = zv;
  }
  const pick = (i, a, b) => { const da = ok[a] ? Math.abs(Z[a] - Z[i]) : 1e9, db = ok[b] ? Math.abs(Z[b] - Z[i]) : 1e9; return da < db ? [a, 1] : [b, -1]; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (!ok[i]) continue; const [a, sa] = pick(i, i + 1, i - 1), [b, sb] = pick(i, i + W, i - W); if (!ok[a] || !ok[b]) continue;
    const ax = (P[a * 3] - P[i * 3]) * sa, ay = (P[a * 3 + 1] - P[i * 3 + 1]) * sa, az = (P[a * 3 + 2] - P[i * 3 + 2]) * sa, bx = (P[b * 3] - P[i * 3]) * sb, by = (P[b * 3 + 1] - P[i * 3 + 1]) * sb, bz = (P[b * 3 + 2] - P[i * 3 + 2]) * sb;
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nrm[i * 3] = nx / l; nrm[i * 3 + 1] = ny / l; nrm[i * 3 + 2] = nz / l;
  }
  const par = new Int32Array(N).map((_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[b] = a; };
  const C3 = Math.cos(3 * Math.PI / 180), C15 = Math.cos(15 * Math.PI / 180); let crease = 0, geo = 0; const edge = new Uint8Array(N);
  const rel = (i, j) => { if (!ok[i] || !ok[j]) return ok[i] || ok[j] ? 2 : 0; const d = nrm[i * 3] * nrm[j * 3] + nrm[i * 3 + 1] * nrm[j * 3 + 1] + nrm[i * 3 + 2] * nrm[j * 3 + 2], off = Math.abs(nrm[i * 3] * (P[j * 3] - P[i * 3]) + nrm[i * 3 + 1] * (P[j * 3 + 1] - P[i * 3 + 1]) + nrm[i * 3 + 2] * (P[j * 3 + 2] - P[i * 3 + 2])); if (off > .02 * Z[i] + .02) return 2; if (d > C3 && off < .0015 * Z[i] + .002) return 0; return d < C15 ? 2 : 1; };
  for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) { const i = y * W + x; const a = rel(i, i + 1), b = rel(i, i + W); if (ok[i]) { geo++; if (!a) uni(i, i + 1); if (!b) uni(i, i + W); } if (a === 2 || b === 2) { edge[i] = 1; crease++; } }
  const area = new Map(), sum = new Map(); for (let i = 0; i < N; i++) if (ok[i]) { const r = find(i); area.set(r, (area.get(r) || 0) + 1); let s = sum.get(r); if (!s) sum.set(r, s = [0, 0, 0]); s[0] += nrm[i * 3]; s[1] += nrm[i * 3 + 1]; s[2] += nrm[i * 3 + 2]; }
  let big = 0, huge = 0, max = 0, wsum = 0, wall = 0, floor = 0, water = 0; const flat = new Uint8Array(N), bigSet = new Map(), moving = new Map();
  if (move) for (let i = 0; i < N; i++) if (ok[i] && move[i]) { const r = find(i); moving.set(r, (moving.get(r) || 0) + 1); }
  for (const [r, a] of area) { const s = sum.get(r), R = Math.hypot(...s) / a; if (R < Math.cos(5 * Math.PI / 180)) continue; wsum += a * a; if (a > .01 * N) {
    big += a; if (a > .03 * N) huge += a; max = Math.max(max, a); const u = (s[0] * up[0] + s[1] * up[1] + s[2] * up[2]) / a; let k = 1; if (Math.abs(u) > .94) { k = 2; if ((moving.get(r) || 0) > a * .05) k = 3; } if (k === 1) wall += a; else if (k === 2) floor += a; else water += a; bigSet.set(r, k); } }
  for (let i = 0; i < N; i++) if (ok[i]) { const k = bigSet.get(find(i)); if (k) flat[i] = k; }
  const all = Math.max(1, geo); let n1 = 0, n2 = 0, n3 = 0, n4 = 0; for (let i = 0; i < N; i++) { const z = Z[i]; if (z === Infinity) n4++; else if (z < 4) n1++; else if (z < 15) n2++; else n3++; }
  return { geo: geo / N, flat: big / all, wall: wall / all, floor: floor / all, water: water / all, huge: huge / all, maxPatch: max / N, patch: wsum / all / N, crease: crease / all, near: n1 / N, mid: n2 / N, far: n3 / N, sky: n4 / N, _flat: flat, _edge: edge, _ok: ok, _Z: Z };
}
const LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
export function lum(rgba, W, H) { const L = new Float32Array(W * H); for (let i = 0; i < L.length; i++) L[i] = .2126 * rgba[i * 4] + .7152 * rgba[i * 4 + 1] + .0722 * rgba[i * 4 + 2]; return L; } // яркость 0..255 как видит глаз
function blur(L, W, H, r) { const t = new Float32Array(L.length), o = new Float32Array(L.length), k = 1 / (2 * r + 1); for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += L[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { t[y * W + x] = s * k; s += L[y * W + Math.min(W - 1, x + r + 1)] - L[y * W + Math.max(0, x - r)]; } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { o[y * W + x] = s * k; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } } return o; }
export function faktura(rgba, F, W, H) { // фактура: сколько мелкой, средней и крупной детали на поверхностях, и сколько «лысых» пятен
  const L = lum(rgba, W, H), bands = []; let prev = L; for (const r of [1, 2, 4, 8, 16, 32]) { const b = blur(L, W, H, r); const d = new Float32Array(L.length); for (let i = 0; i < d.length; i++) d[i] = (prev[i] - b[i]); bands.push(d); prev = b; }
  const base = blur(L, W, H, 12), out = { oct: [] };
  for (const d of bands) { let s = 0, n = 0; for (let i = 0; i < d.length; i++) if (F._ok[i]) { s += Math.abs(d[i]) / (base[i] + 8); n++; } out.oct.push(s / Math.max(1, n)); }
  const T = 24; let bald = 0, tiles = 0, inside = 0, insideN = 0; const mask = new Uint8Array(W * H);
  for (let y = 0; y + T <= H; y += T) for (let x = 0; x + T <= W; x += T) {
    let g = 0, m = 0, e = 0, v = 0, dark = 0; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const k = (y + j) * W + x + i; g += F._ok[k]; m += L[k]; e += F._edge[k]; }
    if (g < T * T * .6) continue; m /= T * T; tiles++; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const k = (y + j) * W + x + i; v += Math.abs(bands[0][k] + bands[1][k] + bands[2][k]); }
    const c = v / (T * T) / (m + 8); if (c < .022 && e < T * T * .03) { bald++; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) mask[(y + j) * W + x + i] = 1; }
  }
  out.bald = bald / Math.max(1, tiles); out._bald = mask; return out;
}
export function svet(rgba, W, H) { // свет: темнота, пересвет, размах, тёплое против холодного
  const L = lum(rgba, W, H), h = new Uint32Array(256); let warm = 0, cold = 0, sat = 0; const N = W * H;
  for (let i = 0; i < N; i++) { h[Math.min(255, L[i] | 0)]++; const r = rgba[i * 4], b = rgba[i * 4 + 2], g = rgba[i * 4 + 1], m = Math.max(r, g, b); if (m > 24) { const k = (r - b) / m; if (k > .18) warm++; else if (k < -.12) cold++; sat += (m - Math.min(r, g, b)) / m; } }
  const q = p => { let s = 0; for (let i = 0; i < 256; i++) { s += h[i]; if (s >= p * N) return i; } return 255; }; let crush = 0, burn = 0; for (let i = 0; i < 6; i++) crush += h[i]; for (let i = 250; i < 256; i++) burn += h[i];
  return { p5: q(.05), p25: q(.25), p50: q(.5), p75: q(.75), p95: q(.95), p99: q(.99), crush: crush / N, burn: burn / N, warm: warm / N, cold: cold / N, sat: sat / N };
}
export function dvizh(a, b, W, H) { // что изменилось между двумя кадрами одного ракурса
  const A = lum(a, W, H), B = lum(b, W, H), m = new Uint8Array(W * H); let n = 0; for (let i = 0; i < m.length; i++) if (Math.abs(A[i] - B[i]) > 3 + .04 * A[i]) { m[i] = 1; n++; } m.share = n / m.length; return m;
}
// Откуда смотрят: наклон камеры вниз (градусы) и сколько метров до того, на что она смотрит (середина кадра)
export function vzglyad(F, up, W, H) { const z = []; for (let y = (H * .35) | 0; y < H * .65; y += 2) for (let x = (W * .35) | 0; x < W * .65; x += 2) { const v = F._Z[y * W + x]; if (v !== Infinity) z.push(v); } z.sort((a, b) => a - b); return { nak: Math.asin(Math.max(-1, Math.min(1, up[2]))) * 180 / Math.PI, dal: z.length ? z[z.length >> 1] : 0 }; }
export const blizhe = (F, m) => { let n = 0; for (const z of F._Z) if (z < m) n++; return n / F._Z.length; }; // какая доля кадра ближе m метров
// Готовый кадр против картинки владельца: те же октавы детали и тот же свет. Ничего не сравнивается точка в точку: цель — уровень проработки, а не копия.
export function kartina(rgba, W, H) { const N = W * H, F = { _ok: new Uint8Array(N).fill(1), _edge: new Uint8Array(N) }, K = faktura(rgba, F, W, H), S = svet(rgba, W, H); return { oct: K.oct, bald: K.bald, p5: S.p5, p50: S.p50, p95: S.p95, warm: S.warm, cold: S.cold }; }
export const vse = (s, s2) => { const W = s.W, H = s.H, mv = s2 ? dvizh(dec(s.color), dec(s2.color), W, H) : null, F = forma(dec(s.clay), s.proj, W, H, s.up, mv), c = dec(s.color), K = faktura(c, F, W, H); return { F, K, S: svet(c, W, H), c, vz: vzglyad(F, s.up, W, H), mv: mv ? mv.share : null, tri: s.tri, calls: s.calls }; };
