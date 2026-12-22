#!/usr/bin/env node
// ВЕС ИГРЫ: что занимает место. С --out делает копию, где встроенные PNG сжаты в WebP БЕЗ ПОТЕРЬ (каждый пиксель сверен).
//   node size.mjs игра.html            node size.mjs игра.html --out игра-лёгкая.html
import fs from 'node:fs'; import crypto from 'node:crypto'; import { need } from './lib.mjs';
const [file] = process.argv.slice(2), oi = process.argv.indexOf('--out'), out = oi > 0 ? process.argv[oi + 1] : null;
if (!file || !fs.existsSync(file)) { console.error('node size.mjs игра.html [--out новая.html]'); process.exit(2); }
let s = fs.readFileSync(file, 'utf8'); const was = Buffer.byteLength(s), KB = n => (n / 1024).toFixed(1) + ' КБ';
const re = /data:([\w.+-]+\/[\w.+-]+)(?:;[\w=.-]+)*;base64,([A-Za-z0-9+/=]{64,})/g, by = {}, seen = new Map(); let embedded = 0;
for (const m of s.matchAll(re)) { const k = by[m[1]] ||= { n: 0, b: 0, max: 0 }; k.n++; k.b += m[0].length; k.max = Math.max(k.max, m[0].length); embedded += m[0].length; const h = crypto.createHash('sha1').update(m[2]).digest('hex'); const e = seen.get(h) || seen.set(h, { n: 0, b: m[0].length, type: m[1], at: m.index }).get(h); e.n++; }
console.log(`${file}: ${KB(was)} (код и разметка ${KB(was - embedded)}, вложения ${KB(embedded)})`);
for (const [t, k] of Object.entries(by).sort((a, b) => b[1].b - a[1].b)) console.log(`  ${t}: ${k.n} шт., ${KB(k.b)}, самый большой ${KB(k.max)}`);
const dup = [...seen.values()].filter(e => e.n > 1); if (dup.length) { console.log(`  Точные копии: лишних ${KB(dup.reduce((a, e) => a + e.b * (e.n - 1), 0))} — оставить одну и ссылаться на неё`); for (const e of dup.slice(0, 5)) console.log(`    ${e.type} ×${e.n} по ${KB(e.b)}, первая на строке ${s.slice(0, e.at).split('\n').length}`); }
if (out) {
  const sharp = need('sharp'); if (!sharp) { console.error('Нужен sharp: npm i sharp'); process.exit(2); }
  const done = new Map(); let ok = 0, skip = 0;
  for (const m of s.matchAll(re)) {
    if (m[1] !== 'image/png' || done.has(m[0])) continue; const b = Buffer.from(m[2], 'base64');
    try {
      if (b.includes('acTL') || b.includes('iCCP')) { skip++; continue; }          // анимация и цветовой профиль — не трогаем
      const w = await sharp(b).webp({ lossless: true, effort: 6 }).toBuffer(); const raw = x => sharp(x).toColourspace('srgb').ensureAlpha().raw().toBuffer();
      const [a, c] = await Promise.all([raw(b), raw(w)]); if (w.length > b.length * .97 || !a.equals(c)) { skip++; continue; }
      done.set(m[0], 'data:image/webp;base64,' + w.toString('base64')); ok++;
    } catch { skip++; }
  }
  s = s.replace(re, m => done.get(m) || m); fs.writeFileSync(out, s); const now = Buffer.byteLength(s);
  console.log(`Сжато без потерь: ${ok}, оставлено как было: ${skip}. ${KB(was)} → ${KB(now)} (${now <= was ? '−' : '+'}${KB(Math.abs(was - now))}). Файл: ${out}`);
}
