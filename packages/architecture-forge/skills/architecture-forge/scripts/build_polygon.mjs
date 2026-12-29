// Собрать полигон в один файл: node scripts/build_polygon.mjs выход.html [--life путь/к/life-forge/assets]
// Нужны: npm i three esbuild. Код уровня обёрнут в одну функцию (iife) — имена не сталкиваются со страницей.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
import { modelsData } from './models_data.mjs';
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets'), i = process.argv.indexOf('--life'), LIFE = i > 0 ? process.argv[i + 1] : path.join(A, '../../life-forge/assets');
const req = createRequire(path.join(process.cwd(), 'x.js')), out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'polygon.html';
const { build, transform } = await import(pathToFileURL(req.resolve('esbuild')).href).then(m => m.default ?? m);
const R = (d, f) => fs.readFileSync(path.join(d, f), 'utf8').replace(/if \(typeof module[^\n]*/g, '');
const MODELS_JS = modelsData(A); /* модели владельца из assets/models/*.glb → base64 при сборке */
const skill = ['archsys.js', 'arch-core.js', 'arch-types.js', 'arch-mesh.js'].map(f => R(A, f)).join('\n'), life = R(LIFE, 'life-core.js') + R(LIFE, 'life-three.js'), three = R(A, 'arch-three.js') + '\n' + (fs.existsSync(path.join(A, 'arch-giant.js')) ? R(A, 'arch-giant.js') : '') + '\n' + (fs.existsSync(path.join(A, 'arch-flora.js')) ? R(A, 'arch-flora.js') : '') + '\n' + MODELS_JS + (fs.existsSync(path.join(A, 'arch-models.js')) ? R(A, 'arch-models.js') : '') + '\n' + ['afterlight/gothic-pool.js', 'afterlight/doll-kit.js'].filter(f => fs.existsSync(path.join(A, f))).map(f => R(A, f)).join('\n');
const ZM_FILE = './zm/arhitektura.mjs', GL2_FILE = './arch-gl2.js'; // пути внутри assets/
const zm = fs.existsSync(path.join(A, 'zm/arhitektura.mjs')) ? `import * as ZM from '${ZM_FILE}'; ArchMesh.zm = ZM;\n` : '';
const gl2 = fs.existsSync(path.join(A, 'arch-gl2.js')) ? `import { mountGL2 } from '${GL2_FILE}'; window.__mountGL2 = mountGL2;\n` : '';
const hero = ['traveler-data.js', 'monk-data.js', 'arch-hero.js'].filter(f => fs.existsSync(path.join(A, f))).map(f => R(A, f)).join('\n');
const code = skill + '\n' + life + '\n' + three + '\n' + hero + '\n' + zm + gl2 + R(A, 'polygon.src.js');
const b = await build({ stdin: { contents: code, resolveDir: A, loader: 'js' }, bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'inline', nodePaths: [path.join(process.cwd(), 'node_modules')] });
const js = b.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); fs.writeFileSync(out, fs.readFileSync(path.join(A, 'polygon.html'), 'utf8').replace('/*APP*/', () => js));
const models = MODELS_JS.length, own = (await transform(skill + three, { minify: true })).code.length - models, lifeK = (await transform(life, { minify: true })).code.length;
const heroK = (await transform(hero, { minify: true })).code.length;
console.log(`${out}: ${(fs.statSync(out).size / 1024).toFixed(0)} КБ · архитектура ${(own / 1024).toFixed(0)} КБ · жизнь ${(lifeK / 1024).toFixed(0)} КБ · герой ${(heroK / 1024).toFixed(0)} КБ · модели владельца ${(models / 1024).toFixed(0)} КБ`);
