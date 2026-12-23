// node scripts/build.mjs  — ставит опенсорсы и собирает assets/chasm-forge.min.js и assets/demo-three.html
import { execSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const A = path.resolve(import.meta.dirname, '../assets'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'chasm-')); fs.cpSync(A, T, { recursive: true }); const run = c => execSync(c, { cwd: T, stdio: ['ignore', 'pipe', 'inherit'] });
run('npm install --no-audit --no-fund --silent'); const b = 'npx esbuild --bundle --minify --format=iife --legal-comments=none --log-level=error ';
run(b + '--global-name=ChasmForge --outfile=out.js src/index.js'); run(b + '--outfile=demo.js src/demo-three.js'); const O = process.argv[2] ? path.resolve(process.argv[2]) : A; fs.mkdirSync(O, { recursive: true });
fs.copyFileSync(T + '/out.js', O + '/chasm-forge.min.js'); const js = fs.readFileSync(T + '/demo.js', 'utf8').replaceAll('</script', '<\\/script');
fs.writeFileSync(O + '/demo-three.html', '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Кузница пропастей · пример на Three.js</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#222;touch-action:none}canvas{display:block}</style></head><body><script>' + js + '</script></body></html>');
fs.rmSync(T, { recursive: true, force: true }); console.log('движок', (fs.statSync(O + '/chasm-forge.min.js').size / 1024).toFixed(0), 'КБ →', O);
