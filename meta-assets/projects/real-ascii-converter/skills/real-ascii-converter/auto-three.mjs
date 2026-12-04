import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {instrumentThreeRenderer} from './three-bridge-source.mjs';

const runtime = fileURLToPath(new URL('./auto-three-runtime.mjs', import.meta.url));
const scriptPattern = /<script\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script\s*>/gi;

function attribute(tag, name) {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

async function read(url) {
  if (url.protocol === 'file:') return readFile(url, 'utf8');
  if (url.protocol !== 'https:') throw new Error(`Unsupported dependency protocol: ${url.protocol}`);
  const response = await fetch(url, {signal: AbortSignal.timeout(20_000)});
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

function moduleURL(specifier, parent, imports, entryURL) {
  const relative = /^(?:\.{0,2}\/|https:\/\/)/.test(specifier);
  const key = relative ? new URL(specifier, parent).href : specifier;
  if (imports.has(key)) return imports.get(key);
  const prefix = [...imports.keys()].filter((candidate) => candidate.endsWith('/') && key.startsWith(candidate))
    .sort((a, b) => b.length - a.length)[0];
  if (prefix) return new URL(imports.get(prefix) + key.slice(prefix.length), entryURL).href;
  if (relative) return key;
  throw new Error(`Unresolved module ${specifier} in ${parent}`);
}

export async function buildAutoThree(sourceURL, output) {
  const html = await read(sourceURL);
  const scripts = [...html.matchAll(scriptPattern)];
  const modules = scripts.filter((script) => attribute(script[1], 'type') === 'module');
  const maps = scripts.filter((script) => attribute(script[1], 'type') === 'importmap');
  if (modules.length !== 1 || maps.length > 1) {
    throw new Error('Expected one ES module entry and at most one import map');
  }
  const map = maps.length ? JSON.parse(maps[0][2]) : {};
  if (Object.keys(map.scopes ?? {}).length) throw new Error('Scoped import maps require a manual adapter');
  const imports = new Map(Object.entries(map.imports ?? {}).map(([key, value]) => [
    /^(?:\.{0,2}\/|https:\/\/)/.test(key) ? new URL(key, sourceURL).href : key,
    new URL(value, sourceURL).href,
  ]));
  const entry = modules[0];
  const entrySrc = attribute(entry[1], 'src');
  const entryURL = entrySrc ? new URL(entrySrc, sourceURL) : sourceURL;
  let renderers = 0;
  const result = await build({
    entryPoints: ['real-ascii:entry'],
    outdir: 'out',
    bundle: true,
    format: 'esm',
    target: 'es2022',
    write: false,
    logLevel: 'silent',
    plugins: [{
      name: 'real-ascii-three',
      setup(plugin) {
        plugin.onResolve({filter: /^real-ascii:entry$/}, () => ({path: entryURL.href, namespace: 'game'}));
        plugin.onResolve({filter: /^real-ascii:runtime$/, namespace: 'game'}, () => ({path: runtime}));
        plugin.onResolve({filter: /.*/, namespace: 'game'}, (args) => ({
          path: moduleURL(args.path, args.importer, imports, entryURL),
          namespace: 'game',
        }));
        plugin.onLoad({filter: /.*/, namespace: 'game'}, async ({path}) => {
          let contents = path === entryURL.href && !entrySrc ? entry[2] : await read(new URL(path));
          // Avoid touching application classes that merely use the renderer.
          if (/class\s+WebGLRenderer\b/.test(contents) && /\bconst\s+REVISION\s*=/.test(contents)) {
            contents = instrumentThreeRenderer(contents);
            renderers++;
          }
          return {contents, loader: 'js'};
        });
      },
    }],
  });
  if (renderers !== 1 || result.outputFiles.length !== 1 || result.warnings.length) {
    throw new Error('Build requires one identifiable Three.js renderer and one warning-free JS bundle');
  }
  const bundle = result.outputFiles[0].text;
  if (/<\/script/i.test(bundle)) throw new Error('Unsafe inline script terminator in generated bundle');
  const transformed = html.slice(0, entry.index) + '<script type="module">\n' + bundle +
    '</script>' + html.slice(entry.index + entry[0].length);
  await writeFile(output, transformed);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error('Usage: node auto-three.mjs SOURCE.html OUTPUT.html');
  const source = /^https:\/\//.test(input) ? new URL(input) : pathToFileURL(resolve(input));
  await buildAutoThree(source, output);
}
