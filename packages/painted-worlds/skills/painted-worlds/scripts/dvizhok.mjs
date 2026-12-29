// Движок одним текстом: assets/src/*.js по порядку номеров
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/src');
export const dvizhok = () => fs.readdirSync(src).filter(f => /^\d.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
