import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const converterPath = 'meta-assets/projects/real-ascii-converter/skills/real-ascii-converter';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const validHash = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));

export function converterFingerprint(checkout) {
  const entries = execFileSync('git', ['ls-tree', '-rz', 'HEAD', '--', converterPath,
    'conveyor/bots/ascii-inbox.mjs'], {cwd: checkout});
  if (!entries.length) throw Error('No tracked converter files');
  return sha256(entries);
}

async function replaceFile(path, contents) {
  const staged = path + '.tmp';
  await mkdir(dirname(path), {recursive: true});
  await writeFile(staged, contents);
  await rename(staged, path);
}

// Use a dedicated gh-pages checkout under the publication lock. The caller
// commits the game and manifest together only after this function succeeds.
export async function stagePublication(site, output, {passed, date}) {
  const report = await readJson(join(output, 'ascii-report.json'));
  const candidates = report.filter((row) => row.sourceSha256);
  if (!candidates.length) return false;
  if (candidates.length !== 1) throw Error('Expected a single selected publication candidate');
  const {id, sourceSha256, converterSha256, status, sha256: outputHash, bytes} = candidates[0];
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(id) || id === 'island' ||
      !validHash(sourceSha256) || !validHash(converterSha256) || !['inbox', 'look'].includes(status)) {
    throw Error('Invalid publication candidate');
  }
  if (passed && status !== 'look') throw Error('Cannot publish an unfinished candidate');

  const root = join(site, 'real-ascii-auto');
  const manifestPath = join(root, 'manifest.json');
  const manifest = await readJson(manifestPath).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return {schema: 'real-ascii-auto/1', games: []};
  });
  if (manifest.schema !== 'real-ascii-auto/1' || !Array.isArray(manifest.games)) {
    throw Error('Invalid publication manifest');
  }

  const entry = {id, sourceSha256, converterSha256, date, status: passed ? 'published' : 'failed'};
  if (passed) {
    const html = await readFile(join(output, 'games', id, 'ascii', 'index.html'));
    if (!html.length || bytes !== html.length || outputHash !== sha256(html)) {
      throw Error('Verified HTML differs from the publication report');
    }
    entry.sha256 = outputHash;
    await replaceFile(join(root, id, 'index.html'), html);
  }

  const index = manifest.games.findIndex((game) => game.id === id);
  if (index === -1) manifest.games.push(entry);
  else manifest.games[index] = entry;
  await replaceFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, first, second, outcome] = process.argv.slice(2);
  if (command === 'fingerprint' && first && !second) {
    console.log(converterFingerprint(first));
  } else if (command === 'stage' && first && second && ['passed', 'failed'].includes(outcome)) {
    await stagePublication(first, second, {passed: outcome === 'passed', date: new Date().toISOString()});
  } else {
    throw Error('Usage: ascii-publication.mjs fingerprint CHECKOUT | stage SITE OUTPUT passed|failed');
  }
}
