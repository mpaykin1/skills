// Бот Кузницы звука: рисует звуки тем же движком (OfflineAudioContext в Node), пишет WAV и recipes.json.
// node scripts/bot.mjs <папка> [штук на вид=12] [low|full|both]   → потом python3 scripts/check.py <папка>
// Нужен node-web-audio-api (BSD-3, только для бота): npm i node-web-audio-api; на Linux ещё libpipewire-0.3-0
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
let NWA; try { NWA = require('node-web-audio-api'); } catch (e) { NWA = require(process.env.NWA || '/tmp/nwa/node_modules/node-web-audio-api'); }
globalThis.OfflineAudioContext = NWA.OfflineAudioContext;
const SF = require(path.join(here, '../assets/sound-forge.js'));
const out = process.argv[2] || 'check-sound', N = +(process.argv[3] || 12), modes = (process.argv[4] || 'both') === 'both' ? ['low', 'full'] : [process.argv[4]];
fs.mkdirSync(out, { recursive: true });
const rawEnd = b => { const d = b.getChannelData(0), n = b.sampleRate * 0.05 | 0; let e = 0, p = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; if (i >= d.length - n) e += d[i] * d[i]; } return +(20 * Math.log10(Math.sqrt(e / n) / (p + 1e-9) + 1e-9)).toFixed(1); }; const meta = []; const t0 = Date.now();
for (const mode of modes) {
  const files = await SF.bake({ count: N, mode, seed: 1 });
  for (const f of files) { const nm = `${mode}_${f.name}.wav`; fs.writeFileSync(path.join(out, nm), Buffer.from(f.wav)); meta.push({ file: nm, mode, kind: f.R.kind, place: f.R.place, dist: f.R.dist, dur: f.R.dur, minDist: f.R.minDist, loud: +f.buf.sf.loud.toFixed(1), gain: +f.buf.sf.gain.toFixed(2), layers: f.R.layers.length, rawEnd: rawEnd(f.buf) }); }
}
fs.writeFileSync(path.join(out, 'recipes.json'), JSON.stringify(meta, null, 1));
const ms = Date.now() - t0; console.log(`нарисовано ${meta.length} звуков за ${ms} мс (${(ms / meta.length).toFixed(0)} мс на звук) → ${out}`);
