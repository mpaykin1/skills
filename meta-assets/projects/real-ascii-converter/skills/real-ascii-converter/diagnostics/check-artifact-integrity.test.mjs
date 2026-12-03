import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshot, verify } from './check-artifact-integrity.mjs';

async function fixture(t) {
  const temp = await mkdtemp(join(tmpdir(), 'ra-integrity-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = join(temp, 'green');
  await mkdir(join(root, 'island', 'assets'), { recursive: true });
  await writeFile(join(root, 'island', 'index.html'), '<html>game</html>');
  await writeFile(join(root, 'island', 'assets', 'mesh.bin'), Buffer.from([1, 2, 3]));
  return { temp, root };
}

test('copy preserves deterministic manifest', async t => {
  const { temp, root } = await fixture(t);
  const manifest = await snapshot(root);
  assert.equal(manifest.files.length, 2);
  assert.equal(manifest.files[0].sha256, '039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81');
  const downloaded = join(temp, 'downloaded');
  await cp(root, downloaded, { recursive: true });
  assert.deepEqual(await verify(downloaded, manifest), manifest);
});
test('same-length corruption is rejected', async t => {
  const { root } = await fixture(t);
  const manifest = await snapshot(root);
  await writeFile(join(root, 'island', 'assets', 'mesh.bin'), Buffer.from([1, 2, 4]));
  await assert.rejects(verify(root, manifest), /manifest mismatch/);
});
test('extra file and missing file are rejected', async t => {
  const { root } = await fixture(t);
  const manifest = await snapshot(root);
  const extra = join(root, 'island', 'extra.txt');
  await writeFile(extra, 'unexpected');
  await assert.rejects(verify(root, manifest), /manifest mismatch/);
  await rm(extra);
  await rm(join(root, 'island', 'assets', 'mesh.bin'));
  await assert.rejects(verify(root, manifest), /manifest mismatch/);
});
test('symlink inside game is rejected', async t => {
  const { root } = await fixture(t);
  await symlink('index.html', join(root, 'island', 'alias.html'));
  await assert.rejects(snapshot(root), /Non-regular artifact/);
});
test('symlink game directory is rejected', async t => {
  const { root } = await fixture(t);
  await symlink('island', join(root, 'second-game'), 'dir');
  await assert.rejects(snapshot(root), /real directory/);
});
test('embedded git metadata is rejected', async t => {
  const { root } = await fixture(t);
  await mkdir(join(root, 'island', '.git'));
  await assert.rejects(snapshot(root), /Unsafe artifact path/);
});
test('empty index and invalid game IDs are rejected', async t => {
  const { root } = await fixture(t);
  await writeFile(join(root, 'island', 'index.html'), '');
  await assert.rejects(snapshot(root), /nonempty index.html/);
  await mkdir(join(root, 'Invalid-ID'));
  await assert.rejects(snapshot(root), /Invalid game ID/);
});
