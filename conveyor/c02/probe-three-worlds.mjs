// Diagnostic build only. Never advances the queue or enables publication.
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {createRequire} from 'node:module';

const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {build, transform} = requireTool('esbuild');
const sourceHash = '2aafc5360d33a7a57ea52b5fbdfa48cd312bd79273df130d7431db36763ae41c';
const runtime = fileURLToPath(new URL('./three-worlds-probe-runtime.mjs', import.meta.url));

const [input, output, option] = process.argv.slice(2);
if (option && !['--character-shader', '--compositor', '--frame-probe'].includes(option)) throw Error('Unknown diagnostic option');
const characterShader = option === '--character-shader';
const compositor = option === '--compositor';
const frameProbe = option === '--frame-probe';
if (!input || !output) throw Error('Usage: node probe-three-worlds.mjs PINNED_SOURCE.html NEW_DIAGNOSTIC.html [--character-shader|--compositor|--frame-probe]');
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
let patched = pretty.slice(0, begin) + wrapper + pretty.slice(end + '\n        };'.length);
if (compositor) {
  const frame = 'Di.render(f), ob(f);';
  if (patched.split(frame).length !== 2) throw Error('Pinned compositor seam changed');
  patched = patched.replace(frame, 'globalThis.__c02RenderCompositor ||= () => Di.render(0);' + frame);
}
if (frameProbe) {
  const frame = 'Di.render(f), ob(f);';
  if (patched.split(frame).length !== 2) throw Error('Pinned source-frame seam changed');
  patched = patched.replace(frame, 'Di.render(f);globalThis.__c02FrameProbeReady=true;globalThis.__c02FrameCounters?.completed();ob(f);');
}
// Parse and compact the modified source before producing the temporary page.
const compact = (await transform(patched, {minify: true})).code;
const characterModule = fileURLToPath(new URL('./three-worlds-character-shader.mjs', import.meta.url)).replaceAll('\\', '/');
const plugins = characterShader ? [{name: 'pinned-character-experiment', setup(builder) {
  builder.onLoad({filter: /auto-three-runtime\.mjs$/}, async args => {
    const source = await readFile(args.path, 'utf8');
    const anchor = 'resolveShader: REAL_ASCII_OBSERVER_V7 ? resolveObserverV7Shader : undefined,';
    if (source.split(anchor).length !== 2) throw Error('Runtime resolver seam changed');
    return {loader: 'js', resolveDir: dirname(args.path), contents:
      `import {isThreeWorldsCharacter,resolveThreeWorldsCharacter} from ${JSON.stringify(characterModule)};\n` +
      source.replace(anchor, `resolveShader: resolveThreeWorldsCharacter,resolve: (m,o)=>isThreeWorldsCharacter(m,o)?'skin':o.userData?.asciiMaterial||m.userData?.asciiMaterial||'default',`)};
  });
}}] : [];
const bundled = await build({plugins,entryPoints: [runtime], bundle: true, write: false,
  format: 'iife', globalName: 'C02AsciiProbe', minify: true,
  define: {REAL_ASCII_OBSERVER_V7: 'false'}});
if (bundled.outputFiles.length !== 1 || bundled.warnings.length) throw Error('Unexpected probe runtime output');
const replacement = `<script>${bundled.outputFiles[0].text}</script><script>${compact}</script>`;
const candidate = html.slice(0, script.index) + replacement + html.slice(script.index + script[0].length);
await writeFile(output, candidate, {flag: 'wx'});
console.log(JSON.stringify({sourceSha256: sourceHash, sourceBytes: bytes.length,
  candidateBytes: Buffer.byteLength(candidate), candidateSha256: createHash('sha256').update(candidate).digest('hex'), characterShader, compositor, frameProbe, diagnosticOnly: true}));
