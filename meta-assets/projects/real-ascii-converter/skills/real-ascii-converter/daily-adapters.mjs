import {cp, mkdir, readFile, readdir, stat, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {buildAutoThree} from './auto-three.mjs';

const [checksArg, greenArg] = process.argv.slice(2);
if (!checksArg || !greenArg) throw Error('Usage: node daily-adapters.mjs CHECKS GREEN');
const checks = resolve(checksArg);
const green = resolve(greenArg);
const directory = fileURLToPath(new URL('./adapters/', import.meta.url));
const inventory = JSON.parse(await readFile(new URL('./games.json', import.meta.url), 'utf8'));
const files = await readdir(directory).catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  return [];
});
const manual = new Set(files.filter((file) => file.endsWith('.mjs') && !file.endsWith('.ci.mjs'))
  .map((file) => file.slice(0, -4)));
const catalog = new Map(inventory.games.map((entry) => [entry.id, entry]));
const ids = new Set([...catalog.keys(), ...manual]);
const report = [];

await mkdir(checks, {recursive: true});
for (const id of [...ids].sort()) {
  let stage = 'configuration';
  try {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || id === 'island') throw Error('Invalid or reserved game ID');
    const entry = catalog.get(id);
    const useManual = manual.has(id);
    if (!useManual && entry.adapter !== 'auto-three') {
      report.push({id, status: 'excluded', reason: entry.reason});
      continue;
    }

    const candidate = join(checks, id, 'candidate');
    const diagnostics = join(checks, id, 'diagnostics');
    await mkdir(candidate, {recursive: true});
    await mkdir(diagnostics, {recursive: true});
    const runner = id + '.ci.mjs';
    const gates = files.includes(runner) ? await import(pathToFileURL(join(directory, runner)).href) : {};
    const context = {adapter: join(directory, id + '.mjs'), candidate, diagnostics};
    const html = join(candidate, 'index.html');

    stage = 'build';
    if (useManual) {
      if (typeof gates.build !== 'function') throw Error('Manual adapter has no CI build');
      await gates.build(context);
    } else {
      const {repository, revision} = inventory.source;
      const url = new URL(`https://raw.githubusercontent.com/${repository}/${revision}/${entry.path}`);
      await buildAutoThree(url, html);
    }
    const meta = await stat(html);
    if (!meta.isFile() || !meta.size || !/<html[\s>]/i.test(await readFile(html, 'utf8'))) {
      throw Error('Missing playable HTML');
    }

    stage = 'visual, cells, map and icons, primitives, mode toggle, mobile viewport, WebKit console';
    if (typeof gates.verify !== 'function') throw Error('Game has no reviewed CI scenario');
    if (await gates.verify(context) !== true) throw Error('Gate did not explicitly pass');

    stage = 'stage verified files';
    await cp(candidate, join(green, id), {recursive: true, errorOnExist: true, force: false});
    report.push({id, status: 'verified'});
  } catch (error) {
    report.push({id, status: 'failed', stage, error: error.message});
    console.error(`${id}: ${stage}: ${error.message}`);
  }
}
for (const file of files.filter((name) => name.endsWith('.ci.mjs'))) {
  const id = file.slice(0, -7);
  if (!ids.has(id)) report.push({id, status: 'failed', stage: 'configuration', error: 'Orphan CI runner'});
}
await writeFile(join(checks, 'games-report.json'), JSON.stringify(report, null, 2) + '\n');
