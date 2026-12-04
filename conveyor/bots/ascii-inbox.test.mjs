import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {runInbox} from './ascii-inbox.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');

test('manifest selection retries games only when a fingerprint changes', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-inbox-'));
  context.after(() => rm(root, {recursive: true, force: true}));

  const ids = ['island', 'published', 'failed', 'next', 'later'];
  const queue = JSON.stringify({schema: 'conveyor/1', games: ids.map(id => ({id, stage: 'inbox'}))});
  const queuePath = join(root, 'queue.json');
  await writeFile(queuePath, queue);
  const sourcePath = (id) => join(root, 'inbox', id, 'index.html');
  for (const id of ids) {
    const directory = join(root, 'inbox', id);
    await mkdir(directory, {recursive: true});
    await writeFile(join(directory, 'source.json'), '{}');
    await writeFile(sourcePath(id), id);
  }

  const converterSha256 = hash('converter');
  const fingerprint = (id) => ({id, sourceSha256: hash(id), converterSha256});
  const manifest = {schema: 'real-ascii-auto/1', games: [
    {...fingerprint('published'), status: 'published', sha256: hash('output')},
    {...fingerprint('failed'), status: 'failed'},
  ]};
  const selection = {manifest, converterSha256};
  const run = async (directory, options, verify = async () => true) => {
    const output = join(root, directory);
    await runInbox(root, output, {
      selection: options,
      verify,
      build: async (source, target) => writeFile(target, await readFile(source)),
    });
    return JSON.parse(await readFile(join(output, 'ascii-report.json'), 'utf8'));
  };

  const failed = await run('rejected', selection, async () => false);
  assert.deepEqual(failed.map(row => [row.id, row.status, row.step]), [['next', 'inbox', 'verify']]);
  assert.equal(failed[0].sourceSha256, hash('next'));
  manifest.games.push({...fingerprint('next'), status: 'failed'});

  const passed = await run('passed', selection);
  assert.deepEqual(passed.map(row => [row.id, row.status, row.sha256]), [['later', 'look', hash('later')]]);
  manifest.games.push({...fingerprint('later'), status: 'published', sha256: passed[0].sha256});
  assert.deepEqual(await run('caught-up', selection), []);

  await writeFile(sourcePath('failed'), 'new source');
  assert.equal((await run('changed-source', selection))[0].id, 'failed');
  assert.equal((await run('changed-converter', {manifest, converterSha256: hash('new converter')}))[0].id, 'published');
  assert.deepEqual((await run('full-audit', undefined)).map(row => row.id), ids);
  assert.equal(await readFile(queuePath, 'utf8'), queue);
});
