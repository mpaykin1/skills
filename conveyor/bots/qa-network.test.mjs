import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {chromium, webkit} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core/index.mjs';
import {preflight} from './qa.mjs';

for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
test(name + ': QA rejects WebSocket attempts without connecting to the external server', {timeout: 30_000}, async context => {
  const root = await mkdtemp(join(tmpdir(), 'qa-network-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const baseline = join(root, 'baseline.html'), candidate = join(root, 'candidate.html');
  const prefix = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;overflow:hidden}</style>';
  let upgrades = 0;
  const server = createServer((request, response) => response.end(prefix));
  server.on('upgrade', (request, socket) => { upgrades++; socket.destroy(); });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  context.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const socketURL = origin.replace('http:', 'ws:') + '/game';
  // Positive control: the listener is reachable by the same browser engine.
  // A rejected handshake is sufficient to observe an actual upgrade attempt.
  const browser = await engine.launch(engine === chromium ? {executablePath: process.env.CONVEYOR_CHROMIUM || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']} : {});
  try {
    const page = await browser.newPage();
    await page.goto(origin);
    await page.evaluate(url => new Promise(resolve => {
      const socket = new WebSocket(url);
      socket.onerror = () => resolve(); socket.onclose = () => resolve();
    }), socketURL);
    assert.equal(upgrades, 1, 'Positive control must reach the listening server');
  } finally { await browser.close(); }
  await writeFile(baseline, prefix + '<!--' + ' '.repeat(500) + '-->');
  await writeFile(candidate, prefix + '<script>new WebSocket(' + JSON.stringify(socketURL) + ');</script>');
  const selectedProfiles = [{name: name + '-390x844', engine,
    options: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}}];
  const clean = await preflight({baseline, candidate: baseline, selectedProfiles});
  assert.equal(clean.status, 'pending', JSON.stringify(clean));
  const broken = await preflight({baseline, candidate, selectedProfiles});
  assert.equal(broken.status, 'fail', JSON.stringify(broken));
  assert.deepEqual(broken.errors, []); // A network failure, not the byte budget.
  assert.ok(broken.checks[0].errors.some(error => error.includes('Внешний WebSocket: ' + socketURL)));
  assert.equal(upgrades, 1, 'Guarded preflight must not make another server connection');
});
}
