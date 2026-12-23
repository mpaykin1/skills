import fs from 'fs';
// kit + art + demo.mjs + shell.html → index.html (one file). Each module is inlined as an object (K, ART).
const inline = (file, name, pre = '') => { const src = fs.readFileSync(file, 'utf8').replace(/^import .*$/gm, ''); const names = [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
  return `const ${name} = (() => {\n${pre}${src.replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };\n})();`; };
const kitInline = inline('../../kit/mechanism-kit.mjs', 'K'), artInline = inline('art.mjs', 'ART', 'const { TAU, rgb, gearOutline } = K;\n');
let demo = fs.readFileSync('demo.mjs', 'utf8').replace(/^import \* as (K|ART) from .*$/gm, '');
const m = demo.match(/^import \* as THREE.*$/m)[0];
demo = demo.replace(m, '');
const app = m + '\n' + kitInline + '\n' + artInline + '\n' + demo;
fs.writeFileSync('index.html', fs.readFileSync('shell.html', 'utf8').replace('/*APP*/', () => app));
console.log('KB', (fs.statSync('index.html').size / 1024).toFixed(1));
