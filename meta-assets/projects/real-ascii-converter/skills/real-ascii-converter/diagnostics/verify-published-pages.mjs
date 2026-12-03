// Read-only publication gate: a green build or gh-pages commit is not proof of a live page.
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readdir, stat} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';

const [greenArg, baseArg = 'https://mpaykin1.github.io/skills/real-ascii-auto/'] = process.argv.slice(2);
if (!greenArg) throw Error('Usage: node verify-published-pages.mjs GREEN [HTTPS_BASE]');
const root = resolve(greenArg);
const base = new URL(baseArg);
if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash || !base.pathname.endsWith('/')) {
  throw Error('Expected an HTTPS base directory URL');
}
const budgetMs = 180_000;
const deadline = Date.now() + budgetMs;
const manifest = [];
async function collect(dir, parts) {
  for (const entry of (await readdir(dir, {withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))) {
    const file = join(dir,entry.name);
    const next = [...parts, entry.name];
    if (entry.isDirectory()) { await collect(file,next); continue; }
    if (!entry.isFile()) throw Error('Non-regular artifact entry: '+next.join('/'));
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    manifest.push({path:next.join('/'), url:new URL(next.map(encodeURIComponent).join('/'),base), bytes:(await stat(file)).size, sha256:hash.digest('hex')});
  }
}
const games = await readdir(root,{withFileTypes:true});
if (!games.length) throw Error('No green game artifacts');
for (const game of games) {
  if (!game.isDirectory() || !/^[a-z0-9][a-z0-9-]*$/.test(game.name)) throw Error('Invalid game entry: '+game.name);
  const html = await stat(join(root,game.name,'index.html'));
  if (!html.isFile() || !html.size) throw Error('Missing playable HTML: '+game.name);
  await collect(join(root,game.name),[game.name]);
}
if (!manifest.length) throw Error('Empty publication manifest');
async function probe(entry) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw Error('Publication deadline expired');
  const url = new URL(entry.url);
  url.searchParams.set('ra_sha',entry.sha256);
  url.searchParams.set('ra_probe',String(Date.now()));
  const response = await fetch(url,{redirect:'error',cache:'no-store',headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'},signal:AbortSignal.timeout(Math.min(15_000,remaining))});
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw Error('HTTP '+response.status);
  }
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > entry.bytes) throw Error('Response larger than green artifact');
    hash.update(chunk);
  }
  const actual = hash.digest('hex');
  if (bytes !== entry.bytes || actual !== entry.sha256) throw Error('SHA/size mismatch: '+actual+' / '+bytes);
}
const pending = new Map(manifest.map(entry=>[entry.path,entry]));
const failures = new Map();
while (pending.size && Date.now() < deadline) {
  for (const [path,entry] of pending) {
    if (Date.now() >= deadline) break;
    try {
      await probe(entry);
      pending.delete(path); failures.delete(path);
      console.log('LIVE SHA256 '+entry.sha256+' '+entry.url.href);
    } catch (error) { failures.set(path,error.message); }
  }
  if (pending.size && Date.now() < deadline) await sleep(Math.min(5000,deadline-Date.now()));
}
if (pending.size) {
  for (const [path] of pending) console.error('NOT PUBLISHED '+path+': '+(failures.get(path)??'deadline exceeded'));
  process.exitCode = 1;
} else console.log('LIVE BYTE PARITY: '+manifest.length+' files, '+games.length+' games');
