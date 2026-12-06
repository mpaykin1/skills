import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, symlink, utimes, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';
import {fingerprintSource, runInbox} from './ascii-inbox.mjs';
import {stagePublication} from './ascii-publication.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');

test('verification cannot promote a changed or removed HTML build', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-verified-bytes-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const inbox = join(root, 'inbox', 'game');
  await mkdir(inbox, {recursive: true});
  await writeFile(join(inbox, 'index.html'), 'original');
  await writeFile(join(inbox, 'source.json'), '{}');
  const queue = JSON.stringify({schema: 'conveyor/1', games: [{id: 'game', stage: 'inbox'}]});
  await writeFile(join(root, 'queue.json'), queue);

  for (const change of ['same-size', 'removed', 'unchanged']) {
    const output = join(root, change);
    await runInbox(root, output, {
      build: async (source, target) => writeFile(target, await readFile(source)),
      async verify({html, candidate}) {
        // Diagnostics are allowed; changing the candidate is not.
        await writeFile(join(candidate, 'diagnostics.json'), '{}');
        if (change === 'same-size') await writeFile(html, 'modified');
        if (change === 'removed') await rm(html);
        return true;
      },
    });
    const [report] = JSON.parse(await readFile(join(output, 'ascii-report.json'), 'utf8'));
    const proposed = JSON.parse(await readFile(join(output, 'queue.json'), 'utf8'));
    const accepted = change === 'unchanged';
    assert.equal(report.status, accepted ? 'look' : 'inbox');
    assert.equal(proposed.games[0].stage, accepted ? 'look' : 'inbox');
    const staged = join(output, 'games', 'game', 'ascii', 'index.html');
    if (accepted) {
      assert.equal(hash(await readFile(staged)), report.sha256);
    } else {
      assert.equal(report.step, 'verify');
      await assert.rejects(readFile(staged), {code: 'ENOENT'});
      if (change === 'same-size') assert.match(report.error, /changed during verification/);
    }
    assert.equal(await readFile(join(root, 'queue.json'), 'utf8'), queue);
  }
});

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
  const sourceHashes = new Map(await Promise.all(ids.map(async id =>
    [id, await fingerprintSource(pathToFileURL(sourcePath(id)))])));
  const fingerprint = (id) => ({id, sourceSha256: sourceHashes.get(id), converterSha256});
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
  assert.equal(failed[0].sourceSha256, sourceHashes.get('next'));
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

test('local dependency changes retry a game without changing its entry HTML', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-local-source-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const inbox = join(root, 'inbox', 'game');
  await mkdir(join(inbox, 'assets'), {recursive: true});
  const html = '<script src="assets/game.js"></script>';
  await writeFile(join(inbox, 'index.html'), html);
  await writeFile(join(inbox, 'source.json'), '{}');
  const dependency = join(inbox, 'assets', 'game.js');
  await writeFile(dependency, 'version one');
  await writeFile(join(root, 'queue.json'), JSON.stringify({schema: 'conveyor/1',
    games: [{id: 'game', stage: 'inbox'}]}));
  const selection = {manifest: {schema: 'real-ascii-auto/1', games: []}, converterSha256: hash('converter')};
  let builds = 0;
  const run = async name => {
    const output = join(root, name);
    await runInbox(root, output, {selection, verify: async () => true,
      async build(source, target) { builds++; await writeFile(target, await readFile(source)); }});
    return {output, rows: JSON.parse(await readFile(join(output, 'ascii-report.json'), 'utf8'))};
  };
  const first = await run('first');
  const site = join(root, 'site');
  await stagePublication(site, first.output, {passed: true, date: '2026-12-06'});
  selection.manifest = JSON.parse(await readFile(join(site, 'real-ascii-auto', 'manifest.json'), 'utf8'));
  assert.deepEqual((await run('unchanged')).rows, []);
  assert.equal(builds, 1);
  await writeFile(dependency, 'version two'); // Same byte length, unchanged HTML.
  const changed = await run('changed');
  assert.equal(changed.rows[0].status, 'look');
  assert.notEqual(changed.rows[0].sourceSha256, first.rows[0].sourceSha256);
  assert.equal(changed.rows[0].sha256, first.rows[0].sha256);
  assert.equal(builds, 2);
  // Deletion and rename also alter the fingerprint; file timestamps do not.
  const entry = pathToFileURL(join(inbox, 'index.html'));
  await utimes(dependency, new Date('2020-01-01'), new Date('2020-01-01'));
  assert.equal(await fingerprintSource(entry), changed.rows[0].sourceSha256);
  await rm(dependency);
  await writeFile(join(inbox, 'assets', 'renamed.js'), 'version two');
  assert.notEqual(await fingerprintSource(entry), changed.rows[0].sourceSha256);
  await rm(join(inbox, 'assets', 'renamed.js'));
  assert.notEqual(await fingerprintSource(entry), first.rows[0].sourceSha256);
});

test('local source hashing rejects linked dependency directories', async context => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-linked-source-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const game = join(root, 'game'), outside = join(root, 'outside');
  await mkdir(game); await mkdir(outside);
  await writeFile(join(game, 'index.html'), 'entry');
  await writeFile(join(outside, 'private.txt'), 'must not be followed');
  const link = join(game, 'linked');
  await symlink(outside, link, 'junction');
  context.after(() => rm(link, {force: true}));
  await assert.rejects(fingerprintSource(pathToFileURL(join(game, 'index.html'))), /Unsupported source dependency/);
});

test('a dependency changed during verification cannot be staged with an old source hash', async context => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-changing-source-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const directory = join(root, 'inbox', 'game');
  await mkdir(directory, {recursive: true});
  await writeFile(join(directory, 'index.html'), 'game');
  await writeFile(join(directory, 'source.json'), '{}');
  const asset = join(directory, 'game.js');
  await writeFile(asset, 'old asset');
  await writeFile(join(root, 'queue.json'), JSON.stringify({schema: 'conveyor/1', games: [{id: 'game', stage: 'inbox'}]}));
  const selection = {manifest: {schema: 'real-ascii-auto/1', games: []}, converterSha256: hash('converter')};
  const output = join(root, 'output');
  await runInbox(root, output, {selection,
    build: async (source, target) => writeFile(target, await readFile(source)),
    async verify() { await writeFile(asset, 'new asset'); return true; }});
  const [row] = JSON.parse(await readFile(join(output, 'ascii-report.json'), 'utf8'));
  assert.equal(row.status, 'inbox');
  assert.equal(row.step, 'verify');
  assert.match(row.error, /Local source changed/);
  assert.notEqual(row.sourceSha256, await fingerprintSource(pathToFileURL(join(directory, 'index.html'))));
  await assert.rejects(readFile(join(output, 'games', 'game', 'ascii', 'index.html')), {code: 'ENOENT'});
});

test('a new pinned revision retries a game even when its HTML is unchanged', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-pinned-source-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const queuePath = join(root, 'queue.json');
  const site = join(root, 'site');
  const html = '<html>unchanged game entry</html>';
  const source = {repository: 'mpaykin1/meta6', revision: 'a'.repeat(40), path: 'game/index.html'};
  const queue = {schema: 'conveyor/1', games: [{id: 'game', stage: 'inbox', source}]};
  const manifestPath = join(site, 'real-ascii-auto', 'manifest.json');
  const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
  const requests = context.mock.method(globalThis, 'fetch', async () => new Response(html));
  const selection = {manifest: {schema: 'real-ascii-auto/1', games: []}, converterSha256: hash('converter')};
  const options = {
    selection,
    async build(url, target) {
      assert.equal(url.pathname, `/mpaykin1/meta6/${source.revision}/${source.path}`);
      await writeFile(target, html);
    },
    verify: async () => true,
  };

  await writeFile(queuePath, JSON.stringify(queue));
  const first = join(root, 'first');
  await runInbox(root, first, options);
  assert.equal(await stagePublication(site, first, {passed: true, date: '2026-12-04'}), true);

  selection.manifest = await readJson(manifestPath);
  const second = join(root, 'second');
  await runInbox(root, second, options);
  assert.deepEqual(await readJson(join(second, 'ascii-report.json')), []);

  source.revision = 'b'.repeat(40);
  await writeFile(queuePath, JSON.stringify(queue));
  const updated = join(root, 'updated');
  await runInbox(root, updated, options);
  const [candidate] = await readJson(join(updated, 'ascii-report.json'));
  assert.equal(candidate.status, 'look');
  assert.equal(candidate.sha256, selection.manifest.games[0].sha256);
  assert.notEqual(candidate.sourceSha256, selection.manifest.games[0].sourceSha256);
  assert.equal(requests.mock.callCount(), 3);
});

test('publication stages verified HTML and keeps it when a replacement fails', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'ascii-publication-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const site = join(root, 'site');
  const output = join(root, 'output');
  const html = 'verified HTML';
  const game = {id: 'game', sourceSha256: hash('source'), converterSha256: hash('converter'),
    status: 'look', bytes: Buffer.byteLength(html), sha256: hash(html)};
  const source = join(output, 'games/game/ascii');
  const published = join(site, 'real-ascii-auto');
  const report = (rows) => writeFile(join(output, 'ascii-report.json'), JSON.stringify(rows));
  const manifest = async () => JSON.parse(await readFile(join(published, 'manifest.json'), 'utf8'));
  const date = '2026-12-04T00:00:00.000Z';
  await mkdir(source, {recursive: true});
  await writeFile(join(source, 'index.html'), 'changed HTML');
  await report([game]);

  await assert.rejects(stagePublication(site, output, {passed: true, date}), /differs/);
  await writeFile(join(source, 'index.html'), html);
  assert.equal(await stagePublication(site, output, {passed: true, date}), true);
  assert.deepEqual((await manifest()).games, [{id: 'game', sourceSha256: game.sourceSha256,
    converterSha256: game.converterSha256, date, status: 'published', sha256: game.sha256}]);

  const newSource = hash('new source');
  await report([{...game, sourceSha256: newSource, status: 'inbox'}]);
  await stagePublication(site, output, {passed: false, date});
  assert.deepEqual((await manifest()).games, [{id: 'game', sourceSha256: newSource,
    converterSha256: game.converterSha256, date, status: 'failed'}]);
  assert.equal(await readFile(join(published, 'game/index.html'), 'utf8'), html);

  await report([]);
  assert.equal(await stagePublication(site, output, {passed: false, date}), false);
});
