import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';

const [, , input, output, mode = 'ascii'] = process.argv;
if (!input || !output || !['ascii', 'baseline'].includes(mode) || resolve(input) === resolve(output)) {
  throw new Error('Usage: node build-isle.mjs SOURCE.html OUTPUT.html [ascii|baseline]');
}
const html = await readFile(input, 'utf8');
const expected = '955397a5965bc7e451e4b1972eb4fb5bc498c446ed3618c63201b566a1786d96';
if (createHash('sha256').update(html).digest('hex') !== expected) {
  throw new Error('Unexpected game revision. Review the integration points before adapting a different build.');
}
const directory = dirname(fileURLToPath(import.meta.url));
const slices = html.match(/([\s\S]*?)<script type="importmap">[\s\S]*?<\/script>\s*<script type="module">([\s\S]*?)<\/script>([\s\S]*)/);
let [, head, game, tail] = slices;
head = head.replace(/^<link[^\n]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^\n]+\n/gm, '');
const fontDirectory = new URL('./fonts/', import.meta.url);
let fontCSS = await readFile(new URL('font.css', fontDirectory), 'utf8');
for (const [subset, suffix] of Object.entries({ cyrillic: 'JnkEi1lR', 'latin-ext': 'JnMEi1lR', latin: 'Jn0Eiw' })) {
  const bytes = await readFile(new URL(subset + '.woff2', fontDirectory));
  fontCSS = fontCSS.replace(new RegExp('https://[^)]+/' + 'CHylV-3HFUT7aC4iv1TxGDR9' + suffix + '\\.woff2'),
    'data:font/woff2;base64,' + bytes.toString('base64'));
}
if (fontCSS.includes('https://')) throw new Error('Font stylesheet contains an external URL');
const fontLicense = await readFile(new URL('Pixelify-OFL.txt', fontDirectory), 'utf8');
head += `<!-- Pixelify Sans license\n${fontLicense}-->\n<style>${fontCSS}</style>`;
if (mode === 'ascii') {
  // Recover the space used by the adapter without changing styles or assets.
  for (const style of [...head.matchAll(/<style>([\s\S]*?)<\/style>/g)]) {
    const { code } = await transform(style[1], { loader: 'css', minifyWhitespace: true });
    head = head.replace(style[0], () => `<style>${code}</style>`);
  }
  game = `import { createAsciiConverter } from './three-ascii.mjs';\nimport { attachMonochromePass } from './postprocess.mjs';\n` + game;
  const bridge = await readFile(new URL('./isle-ascii.mjs', import.meta.url), 'utf8');
  game = game.replace('function frame(now) {', bridge + '\nfunction frame(now) {');
  game = game.replace('  composer.render(raw);', '  refreshAscii();\n  composer.render(raw);');
}
const bundle = await build({
  stdin: { contents: game, resolveDir: directory, sourcefile: 'isle.mjs' },
  minify: true,
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  legalComments: 'inline',
});
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
await writeFile(output, `${head}<script type="module">\n${script}</script>${tail}`, { flag: 'wx' });
