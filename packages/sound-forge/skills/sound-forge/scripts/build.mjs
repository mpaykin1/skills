// Собирает демо в один файл: node scripts/build.mjs [выход.html]  (движок вставляется внутрь, печатает размер в КБ)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), A = path.join(here, '../assets');
const eng = fs.readFileSync(path.join(A, 'sound-forge.js'), 'utf8'), html = fs.readFileSync(path.join(A, 'demo.html'), 'utf8');
const out = process.argv[2] || 'sound-forge-demo.html';
const res = html.replace('<script src="sound-forge.js"></script>', () => '<script>\n' + eng + '\n</script>');
if (res === html) throw new Error('нет метки <script src="sound-forge.js">');
fs.writeFileSync(out, res);
console.log(`${out}: ${(Buffer.byteLength(res) / 1024).toFixed(1)} КБ (движок ${(Buffer.byteLength(eng) / 1024).toFixed(1)} КБ, страница ${((Buffer.byteLength(res) - Buffer.byteLength(eng)) / 1024).toFixed(1)} КБ)`);
