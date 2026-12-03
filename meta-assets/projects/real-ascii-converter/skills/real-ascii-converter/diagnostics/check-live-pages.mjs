import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = 'https://mpaykin1.github.io/skills/real-ascii-auto/';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function inventory(dir, parts = []) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const name = entry.name;
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
      throw new Error('Unsafe artifact path: ' + [...parts, name].join('/'));
    }
    const absolute = join(dir, name);
    const relative = [...parts, name];
    if (entry.isDirectory()) files.push(...await inventory(absolute, relative));
    else if (entry.isFile()) files.push({ absolute, relative });
    else throw new Error('Unsupported artifact entry: ' + relative.join('/'));
  }
  return files;
}

// Read the exact artifact from the gated build, not from the mutable Pages branch.
export async function verifyLivePages(root, { fetchImpl = fetch, attempts = 3, retryMs = 15000 } = {}) {
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 5) throw new Error('Invalid attempts');
  const games = await readdir(root, { withFileTypes: true });
  if (!games.length || games.some(e => !e.isDirectory() || !/^[a-z0-9][a-z0-9-]*$/.test(e.name))) {
    throw new Error('Expected a nonempty tree of gated game directories');
  }
  const files = await inventory(root);
  for (const game of games) {
    if (!files.some(f => f.relative.join('/') === game.name + '/index.html')) {
      throw new Error('Missing gated index: ' + game.name);
    }
  }
  const pending = new Map();
  for (const file of files) {
    const name = file.relative.join('/');
    pending.set(name, hash(await readFile(file.absolute)));
  }
  const failures = new Map();
  for (let attempt = 1; attempt <= attempts && pending.size; attempt++) {
    for (const [name, expected] of pending) {
      const url = new URL(name, BASE);
      url.searchParams.set('ra-sha256', expected);
      try {
        const response = await fetchImpl(url, {
          redirect: 'error', cache: 'no-store',
          headers: { 'cache-control': 'no-cache' },
          signal: AbortSignal.timeout(10000),
        });
        if (response.status !== 200) throw new Error('HTTP ' + response.status);
        const actual = hash(Buffer.from(await response.arrayBuffer()));
        if (actual !== expected) throw new Error('SHA-256 mismatch: ' + actual + ' != ' + expected);
        pending.delete(name);
        failures.delete(name);
        console.log('LIVE SHA-256 MATCH ' + name + ' ' + expected);
      } catch (error) {
        failures.set(name, String(error.message || error));
      }
    }
    if (pending.size && attempt < attempts) await new Promise(resolve => setTimeout(resolve, retryMs));
  }
  if (pending.size) {
    throw new Error('Pages publication NOT verified:\n' +
      [...failures].map(([name, why]) => name + ': ' + why).join('\n'));
  }
  return files.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) {
    console.error('Usage: node diagnostics/check-live-pages.mjs PATH_TO_GATED_ARTIFACT');
    process.exitCode = 2;
  } else {
    try {
      const count = await verifyLivePages(process.argv[2]);
      console.log('LIVE PAGES BYTE GATE PASS: ' + count + ' files');
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
