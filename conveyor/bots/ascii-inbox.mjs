import {createHash} from 'node:crypto';
import {lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const converterRoot = new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/', import.meta.url);

async function readRegularFile(path) {
  if (!(await lstat(path)).isFile()) throw Error('Expected a regular file: ' + path);
  return readFile(path, 'utf8');
}

async function resolveSource(root, game) {
  if (game.source) {
    const {repository, revision, path} = game.source;
    if (repository !== 'mpaykin1/meta6' || !/^[a-f0-9]{40}$/.test(revision) ||
        typeof path !== 'string' || !/^(?:[\w-]+\/)*index\.html$/.test(path)) {
      throw Error('Invalid pinned meta6 source');
    }
    return new URL('https://raw.githubusercontent.com/' + repository + '/' + revision + '/' + path);
  }
  const inbox = join(root, 'inbox', game.id);
  for (const directory of [join(root, 'inbox'), inbox]) {
    if (!(await lstat(directory)).isDirectory()) throw Error('Expected an inbox directory: ' + directory);
  }
  const metadata = JSON.parse(await readRegularFile(join(inbox, 'source.json')));
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw Error('Expected an object in source.json');
  }
  const html = join(inbox, 'index.html');
  if (!(await lstat(html)).isFile()) throw Error('Expected a regular inbox index.html');
  return pathToFileURL(html);
}

async function writeJson(path, data) {
  await writeFile(path, JSON.stringify(data, null, 2) + '\n');
}

export async function runInbox(root, output, {build, verify}) {
  const queue = JSON.parse(await readRegularFile(join(root, 'queue.json')));
  if (queue.schema !== 'conveyor/1' || !Array.isArray(queue.games)) {
    throw Error('Unsupported conveyor queue');
  }
  const ids = new Set();
  for (const game of queue.games) {
    if (typeof game?.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(game.id) || ids.has(game.id)) {
      throw Error('Invalid or duplicate game ID: ' + game?.id);
    }
    ids.add(game.id);
  }

  // The checked-in queue is read-only. The conveyor robot can consume the
  // proposed queue update and its matching build artifacts after this run.
  await mkdir(output, {recursive: false});
  const report = [];
  try {
    for (const game of queue.games) {
      if (game.stage !== 'inbox') continue;
      const staging = await mkdtemp(join(output, '.build-'));
      let step = 'source';
      try {
        const source = await resolveSource(root, game);
        const html = join(staging, 'index.html');
        step = 'build';
        await build(source, html);
        const bytes = Buffer.from(await readRegularFile(html));
        if (!bytes.length) throw Error('The converter produced empty HTML');
        const details = {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')};
        step = 'verify';
        if (await verify({id: game.id, source, html, candidate: staging}) !== true) {
          throw Error('The game has no passing verification scenario');
        }
        step = 'stage';
        const destination = join(output, 'games', game.id);
        await mkdir(destination, {recursive: true});
        await rename(staging, join(destination, 'ascii'));
        game.stage = 'look';
        report.push({id: game.id, status: 'look', ...details});
      } catch (error) {
        report.push({id: game.id, status: 'inbox', step, error: error.message});
      } finally {
        await rm(staging, {recursive: true, force: true});
      }
    }
    await writeJson(join(output, 'queue.json'), queue);
    await writeJson(join(output, 'ascii-report.json'), report);
  } catch (error) {
    await rm(output, {recursive: true, force: true});
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [root, output] = process.argv.slice(2);
  if (!root || !output) throw Error('Usage: node ascii-inbox.mjs CONVEYOR_ROOT NEW_OUTPUT_DIRECTORY');
  const {buildAutoThree} = await import(new URL('auto-three.mjs', converterRoot));
  await runInbox(resolve(root), resolve(output), {
    build: buildAutoThree,
    async verify(context) {
      for (const path of ['inbox-checks/' + context.id + '.mjs', 'adapters/' + context.id + '.ci.mjs']) {
        const gate = new URL(path, converterRoot);
        const stat = await lstat(gate).catch((error) => {
          if (error.code !== 'ENOENT') throw error;
        });
        if (!stat?.isFile()) continue;
        const {verify} = await import(gate);
        const diagnostics = join(context.candidate, 'diagnostics');
        await mkdir(diagnostics);
        return typeof verify === 'function' && await verify({...context, diagnostics});
      }
      return false;
    },
  });
}
