import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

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

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const validHash = (hash) => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash);

export async function fingerprintSource(source) {
  if (source.protocol === 'file:') {
    const entry = fileURLToPath(source);
    if (!(await lstat(entry)).isFile()) throw Error('Expected a regular source entry');
    const digest = createHash('sha256').update('local-source-tree/1\0');
    // The converter can load relative scripts, fonts and models. Hash their
    // contents too, so an unchanged index.html cannot hide a dependency fix.
    const visit = async (directory, prefix = '') => {
      if (!(await lstat(directory)).isDirectory()) throw Error('Expected a regular source directory');
      const entries = await readdir(directory, {withFileTypes: true});
      entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      for (const item of entries) {
        const path = join(directory, item.name), name = prefix + item.name;
        const info = await lstat(path);
        if (info.isDirectory()) { await visit(path, name + '/'); continue; }
        if (!info.isFile()) throw Error('Unsupported source dependency: ' + name);
        const file = createHash('sha256');
        for await (const chunk of createReadStream(path)) file.update(chunk);
        digest.update(name + '\0').update(file.digest());
      }
    };
    await visit(dirname(entry));
    return digest.digest('hex');
  }
  const response = await fetch(source, {signal: AbortSignal.timeout(20_000)});
  if (!response.ok) throw Error('Source HTTP ' + response.status + ': ' + source);
  // The pinned revision also identifies relative scripts, models and other
  // assets that can change while the entry HTML stays byte-for-byte identical.
  return createHash('sha256').update(source.href + '\n')
    .update(Buffer.from(await response.arrayBuffer())).digest('hex');
}

export async function runInbox(root, output, {build, verify, selection}) {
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

  const previous = new Map();
  if (selection) {
    if (!validHash(selection.converterSha256) || selection.manifest?.schema !== 'real-ascii-auto/1' ||
        !Array.isArray(selection.manifest.games)) {
      throw Error('Expected a versioned publication manifest and a converter SHA-256');
    }
    for (const entry of selection.manifest.games) {
      if (entry?.id === 'island') continue;
      if (typeof entry?.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(entry.id) ||
          previous.has(entry.id) || !['published', 'failed'].includes(entry.status) ||
          !validHash(entry.sourceSha256) || !validHash(entry.converterSha256) ||
          (entry.status === 'published' && !validHash(entry.sha256))) {
        throw Error('Invalid or duplicate publication record: ' + entry?.id);
      }
      previous.set(entry.id, entry);
    }
  }

  // The checked-in queue is read-only. The conveyor robot can consume the
  // proposed queue update and its matching build artifacts after this run.
  await mkdir(output, {recursive: false});
  const report = [];
  try {
    for (const game of queue.games) {
      if (game.stage !== 'inbox') continue;
      if (selection && game.id === 'island') continue;
      let staging;
      let fingerprint;
      let step = 'source';
      try {
        const source = await resolveSource(root, game);
        if (selection) {
          fingerprint = {sourceSha256: await fingerprintSource(source), converterSha256: selection.converterSha256};
          const record = previous.get(game.id);
          if (record?.sourceSha256 === fingerprint.sourceSha256 &&
              record.converterSha256 === fingerprint.converterSha256) continue;
        }
        staging = await mkdtemp(join(output, '.build-'));
        const html = join(staging, 'index.html');
        step = 'build';
        await build(source, html);
        const bytes = Buffer.from(await readRegularFile(html));
        if (!bytes.length) throw Error('The converter produced empty HTML');
        const details = {bytes: bytes.length, sha256: sha256(bytes)};
        step = 'verify';
        if (await verify({id: game.id, source, html, candidate: staging}) !== true) {
          throw Error('The game has no passing verification scenario');
        }
        // A verifier may write diagnostics, but must not replace the build it
        // just tested. Keep the queue and report tied to those exact bytes.
        if (!(await readFile(html)).equals(bytes)) {
          throw Error('HTML changed during verification; rebuild and verify again');
        }
        if (fingerprint && source.protocol === 'file:' &&
            await fingerprintSource(source) !== fingerprint.sourceSha256) {
          throw Error('Local source changed during build or verification; retry the new version');
        }
        step = 'stage';
        const destination = join(output, 'games', game.id);
        await mkdir(destination, {recursive: true});
        await rename(staging, join(destination, 'ascii'));
        game.stage = 'look';
        report.push({id: game.id, status: 'look', ...fingerprint, ...details});
      } catch (error) {
        report.push({id: game.id, status: 'inbox', step, ...fingerprint, error: error.message});
      } finally {
        if (staging) await rm(staging, {recursive: true, force: true});
      }
      // A source read error has no fingerprint and can be retried on the next run.
      if (selection && fingerprint) break;
    }
    if (selection && !report.some((entry) => entry.sourceSha256)) {
      console.log(report.length ? 'No readable new source' : 'новых игр нет');
    }
    await writeJson(join(output, 'queue.json'), queue);
    await writeJson(join(output, 'ascii-report.json'), report);
  } catch (error) {
    await rm(output, {recursive: true, force: true});
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [root, output, manifestPath, converterSha256] = process.argv.slice(2);
  if (!root || !output || Boolean(manifestPath) !== Boolean(converterSha256)) {
    throw Error('Usage: node ascii-inbox.mjs CONVEYOR_ROOT NEW_OUTPUT_DIRECTORY [MANIFEST CONVERTER_SHA256]');
  }
  const selection = manifestPath
    ? {manifest: JSON.parse(await readRegularFile(manifestPath)), converterSha256}
    : undefined;
  const {buildAutoThree} = await import(new URL('auto-three.mjs', converterRoot));
  await runInbox(resolve(root), resolve(output), {
    selection,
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
