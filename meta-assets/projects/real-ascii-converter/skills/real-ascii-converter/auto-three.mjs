import {readFile, realpath, writeFile} from 'node:fs/promises';
import {dirname, extname, isAbsolute, relative, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {observerV7Source} from './observer-v7-shaders.mjs';
import {instrumentThreeRenderer} from './three-bridge-source.mjs';

const runtime = fileURLToPath(new URL('./auto-three-runtime.mjs', import.meta.url));
const scriptPattern = /<script\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script\s*>/gi;

function attribute(tag, name) {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

async function readBytes(url, localRoot) {
  if (url.protocol === 'file:') {
    if (!localRoot) throw new Error('Remote sources cannot load local files');
    const path = await realpath(fileURLToPath(url));
    const offset = relative(localRoot, path);
    if (offset === '..' || offset.startsWith('../') || offset.startsWith('..\\') || isAbsolute(offset)) {
      throw new Error('Local dependency is outside its game directory');
    }
    return readFile(path);
  }
  if (url.protocol !== 'https:') throw new Error(`Unsupported dependency protocol: ${url.protocol}`);
  const response = await fetch(url, {signal: AbortSignal.timeout(20_000)});
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

const cssTypes = new Map([
  ['.woff2', 'font/woff2'], ['.woff', 'font/woff'], ['.ttf', 'font/ttf'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'], ['.gif', 'image/gif'], ['.svg', 'image/svg+xml'],
]);

async function inlinePageResources(html, scripts, entryScript, sourceURL, loadBytes) {
  const resources = new Map();
  const patches = [];
  const fetchData = (url, type) => {
    if (!resources.has(url.href)) {
      resources.set(url.href, loadBytes(url).then((bytes) => `data:${type};base64,${bytes.toString('base64')}`));
    }
    return resources.get(url.href);
  };
  for (const script of scripts) {
    const src = attribute(script[1], 'src');
    if (!src || script === entryScript || src.startsWith('data:')) continue;
    const type = attribute(script[1], 'type');
    if (type && !/^(text|application)\/javascript$/i.test(type)) continue;
    const url = new URL(src, sourceURL);
    const data = await fetchData(url, 'text/javascript');
    const attrs = script[1].replace(/(\ssrc\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i, `$1"${data}"`);
    patches.push({start: script.index, end: script.index + script[0].length, text: `<script${attrs}>${script[2]}</script>`});
  }
  const styles = /<style\b[^>]*>([\s\S]*?)<\/style\s*>|<link\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  for (const style of html.matchAll(styles)) {
    const inScript = scripts.some((script) => style.index >= script.index && style.index < script.index + script[0].length);
    if (inScript) continue;
    const attributes = style[2];
    const href = attributes === undefined ? undefined : attribute(attributes, 'href');
    if (attributes !== undefined && (!href || attribute(attributes, 'rel')?.toLowerCase() !== 'stylesheet' ||
        href.startsWith('data:') || attribute(attributes, 'integrity'))) continue;
    const stylesheetURL = href ? new URL(href, sourceURL) : sourceURL;
    let css = href ? (await loadBytes(stylesheetURL)).toString('utf8') : style[1];
    const urls = /url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/gi;
    for (const match of [...css.matchAll(urls)].reverse()) {
      const src = match[1] ?? match[2] ?? match[3];
      if (src.startsWith('data:') || src.startsWith('#')) continue;
      const url = new URL(src, stylesheetURL);
      const type = cssTypes.get(extname(url.pathname).toLowerCase());
      if (!type) continue;
      const data = await fetchData(url, type);
      css = css.slice(0, match.index) + `url("${data}${url.hash}")` + css.slice(match.index + match[0].length);
    }
    const text = href
      ? `<link${attributes.replace(/(\shref\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i, () =>
          ` href="data:text/css;base64,${Buffer.from(css).toString('base64')}"`)}>`
      : style[0].slice(0, style[0].indexOf('>') + 1) + css + '</style>';
    patches.push({start: style.index, end: style.index + style[0].length, text});
  }
  return patches;
}

function moduleURL(specifier, parent, imports, entryURL) {
  const relativeSpecifier = /^(?:\.{0,2}\/|https:\/\/)/.test(specifier);
  const key = relativeSpecifier ? new URL(specifier, parent).href : specifier;
  if (imports.has(key)) return imports.get(key);
  const prefix = [...imports.keys()].filter((candidate) => candidate.endsWith('/') && key.startsWith(candidate))
    .sort((a, b) => b.length - a.length)[0];
  if (prefix) return new URL(imports.get(prefix) + key.slice(prefix.length), entryURL).href;
  if (relativeSpecifier) return key;
  throw new Error(`Unresolved module ${specifier} in ${parent}`);
}

export async function buildAutoThree(sourceURL, output) {
  const localRoot = sourceURL.protocol === 'file:'
    ? await realpath(dirname(fileURLToPath(sourceURL)))
    : undefined;
  const loadBytes = (url) => readBytes(url, localRoot);
  const read = async (url) => (await loadBytes(url)).toString('utf8');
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
    define: {REAL_ASCII_OBSERVER_V7: JSON.stringify(sourceURL.href === observerV7Source)},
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
  const patches = await inlinePageResources(html, scripts, entry, sourceURL, loadBytes);
  patches.push({start: entry.index, end: entry.index + entry[0].length, text: `<script type="module">\n${bundle}</script>`});
  let transformed = html;
  for (const {start, end, text} of patches.sort((a, b) => b.start - a.start)) {
    transformed = transformed.slice(0, start) + text + transformed.slice(end);
  }
  await writeFile(output, transformed);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error('Usage: node auto-three.mjs SOURCE.html OUTPUT.html');
  const source = /^https:\/\//.test(input) ? new URL(input) : pathToFileURL(resolve(input));
  await buildAutoThree(source, output);
}
