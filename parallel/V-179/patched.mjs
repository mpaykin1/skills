// Byte-integrity gate for already gameplay/visual-approved game artifacts.
// Keep the manifest outside the publish tree; this does not modify game files.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, readFile, writeFile, realpath } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute, sep, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';

const gameId = /^[a-z0-9][a-z0-9-]*$/;

async function digest(path) {
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const chunk of createReadStream(path)) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  return { bytes, sha256: hash.digest('hex') };
}

export async function snapshot(root) {
  root = resolve(root);
  if (!(await lstat(root)).isDirectory()) throw Error('Artifact root must be a real directory');
  const games = (await readdir(root)).sort();
  if (!games.length) throw Error('No approved games');
  const files = [];
  async function walk(dir, prefix) {
    for (const name of (await readdir(dir)).sort()) {
      if (name.startsWith('.') || name.includes('\\') || /[\x00-\x1f\x7f]/.test(name)) {
        throw Error('Unsafe artifact path: ' + prefix + '/' + name);
      }
      const path = join(dir, name), key = prefix + '/' + name;
      const st = await lstat(path);
      if (st.isDirectory()) await walk(path, key);
      else if (st.isFile()) {
        const result = await digest(path);
        if (result.bytes !== st.size) throw Error('Artifact changed during hashing: ' + key);
        files.push({ path: key, ...result });
      } else throw Error('Non-regular artifact: ' + key);
    }
  }
  for (const id of games) {
    if (!gameId.test(id)) throw Error('Invalid game ID: ' + id);
    const dir = join(root, id);
    if (!(await lstat(dir)).isDirectory()) throw Error('Game must be a real directory: ' + id);
    const html = await lstat(join(dir, 'index.html'));
    if (!html.isFile() || !html.size) throw Error('Missing regular nonempty index.html: ' + id);
    await walk(dir, id);
  }
  return { version: 1, games, files };
}

export async function verify(root, expected) {
  const actual = await snapshot(root);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw Error('Artifact manifest mismatch: game list, file list, byte count or SHA-256 changed');
  }
  return actual;
}

async function main([mode, root, manifest, ...rest]) {
  if (!['snapshot', 'verify'].includes(mode) || !root || !manifest || rest.length) {
    throw Error('Usage: node check-artifact-integrity.mjs snapshot|verify ROOT MANIFEST.json');
  }
  const actualRoot = await realpath(root);
  const actualParent = await realpath(dirname(resolve(manifest)));
  const actualManifest = join(actualParent, basename(manifest));
  // Resolve the existing file too in verify mode (it can itself be a symlink).
  const target = mode === 'verify' ? await realpath(actualManifest) : actualManifest;
  const rel = relative(actualRoot, target);
  if (!rel || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))) {
    throw Error('Manifest must be outside the artifact root');
  }
  if (mode === 'snapshot') {
    const result = await snapshot(root);
    await writeFile(manifest, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    console.log('Integrity snapshot: ' + result.games.length + ' games, ' + result.files.length + ' files');
  } else {
    const result = await verify(root, JSON.parse(await readFile(manifest, 'utf8')));
    console.log('Integrity verified: ' + result.games.length + ' games, ' + result.files.length + ' files');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
