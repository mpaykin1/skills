// Банк готовых файлов для игры (правило meta6: в игре — файлы, mp3 для iPhone/Safari).
// node scripts/bake.mjs <папка> [виды через запятую|all] [штук=4] [low|full] [зерно=1]
// Пишет <вид>_NN.wav и .mp3 (если есть ffmpeg) + bank.json { имя: { file, kind, place, gain } } и печатает размер в КБ.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
let NWA; try { NWA = require('node-web-audio-api'); } catch (e) { NWA = require(process.env.NWA || '/tmp/nwa/node_modules/node-web-audio-api'); }
globalThis.OfflineAudioContext = NWA.OfflineAudioContext;
const SF = require(path.join(here, '../assets/sound-forge.js'));
const [out = 'bank', ks = 'all', cnt = '4', mode = 'low', seed = '1'] = process.argv.slice(2);
const kinds = ks === 'all' ? SF.KINDS : ks.split(',');
fs.mkdirSync(out, { recursive: true });
const files = await SF.bake({ kinds, count: +cnt, mode, seed: +seed }), bank = {}; let kb = 0, mp3 = true;
for (const f of files) {
  const wav = path.join(out, f.name + '.wav'); fs.writeFileSync(wav, Buffer.from(f.wav));
  let file = f.name + '.wav';
  if (mp3) try { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '64k', path.join(out, f.name + '.mp3')]); file = f.name + '.mp3'; } catch (e) { mp3 = false; }
  kb += fs.statSync(path.join(out, file)).size / 1024;
  bank[f.name] = { file, kind: f.R.kind, place: f.R.place, seed: f.R.seed, mode };
}
fs.writeFileSync(path.join(out, 'bank.json'), JSON.stringify(bank, null, 1));
console.log(`${files.length} звуков → ${out}, ${kb.toFixed(0)} КБ (${mp3 ? 'mp3 64 кбит/с' : 'wav'})`);
