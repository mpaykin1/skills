// Diagnostic build only. Never advances the queue or enables publication.
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {build, transform} = requireTool('esbuild');
const sourceHash = '2aafc5360d33a7a57ea52b5fbdfa48cd312bd79273df130d7431db36763ae41c';
const runtime = fileURLToPath(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/auto-three-runtime.mjs', import.meta.url));

const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Usage: node probe-three-worlds.mjs PINNED_SOURCE.html NEW_DIAGNOSTIC.html');
const bytes = await readFile(input);
if (createHash('sha256').update(bytes).digest('hex') !== sourceHash) throw Error('Unexpected Three Worlds source SHA-256');
const html = bytes.toString('utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)];
const engine = scripts.filter(script => script[1].includes('this.render=function(q,ye){'));
if (engine.length !== 1) throw Error('Expected one pinned renderer');
const script = engine[0];
const pretty = (await transform(script[1], {minify: false})).code;
const anchor = 'this.render = function(q, ye) {';
const begin = pretty.indexOf(anchor), end = pretty.indexOf('\n        };', begin);
if (begin < 0 || end < 0 || pretty.indexOf(anchor, begin + 1) !== -1) throw Error('Renderer structure changed');
const bindings = 'CanvasTexture:Em,ClampToEdgeWrapping:Fn,LinearFilter:dn,LinearMipmapLinearFilter:Ms,ShaderChunk:Bt,ShaderMaterial:sn,Vector2:Ue';
const body = pretty.slice(begin + anchor.length, end);
const wrapper = `${anchor}if(q===globalThis.__isle?.scene)globalThis.__c02Scene=q;return C02AsciiProbe.renderWithAscii({${bindings}},q,()=>c02OriginalRender.call(this,q,ye));};function c02OriginalRender(q,ye){${body}\n        };`;
const patched = pretty.slice(0, begin) + wrapper + pretty.slice(end + '\n        };'.length);
// Parse and compact the modified source before producing the temporary page.
const compact = (await transform(patched, {minify: true})).code;
const bundled = await build({entryPoints: [runtime], bundle: true, write: false,
  format: 'iife', globalName: 'C02AsciiProbe', minify: true,
  define: {REAL_ASCII_OBSERVER_V7: 'false'}});
if (bundled.outputFiles.length !== 1 || bundled.warnings.length) throw Error('Unexpected probe runtime output');
const replacement = `<script>${bundled.outputFiles[0].text}</script><script>${compact}</script>`;
const candidate = html.slice(0, script.index) + replacement + html.slice(script.index + script[0].length);
await writeFile(output, candidate, {flag: 'wx'});
console.log(JSON.stringify({sourceSha256: sourceHash, sourceBytes: bytes.length,
  candidateBytes: Buffer.byteLength(candidate), diagnosticOnly: true}));
