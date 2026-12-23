// Бот WebKit (движок Safari/iPhone): WebKitWebDriver + MiniBrowser под Xvfb. Запуск: node webkit.mjs файл.html выход.png
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [,, file, out = '/tmp/wk.png', secs = '25'] = process.argv;
const X = spawn('Xvfb', [':97', '-screen', '0', '430x932x24'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const D = spawn('WebKitWebDriver', ['--port=4447'], { stdio: 'ignore', env: { ...process.env, DISPLAY: ':97' } }); await new Promise(r => setTimeout(r, 1500));
const api = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4447' + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return (await r.json()).value; };
let res = {};
try {
  const s = await api('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--enable-webgl=true'] } } } });
  const id = s.sessionId; await api('POST', `/session/${id}/window/rect`, { width: 390, height: 844 });
  await api('POST', `/session/${id}/url`, { url: 'file://' + file });
  const snap = async n => { await new Promise(r => setTimeout(r, +secs * 1000 / 3)); res[n] = await api('POST', `/session/${id}/execute/sync`, { script: 'return {st:window.__TF_STATE,errs:window.__TF_ERRS,ua:navigator.userAgent.slice(0,80),gl2:!!document.createElement("canvas").getContext("webgl2")}', args: [] }); fs.writeFileSync(out.replace('.png', '-' + n + '.png'), Buffer.from(await api('GET', `/session/${id}/screenshot`), 'base64')); };
  await snap('gallery');
  await api('POST', `/session/${id}/execute/sync`, { script: 'document.getElementById("bt-room").click();return 1', args: [] }); await snap('room');
  await api('POST', `/session/${id}/execute/sync`, { script: 'document.getElementById("bt-room").click();return 1', args: [] }); await snap('street');
  await api('POST', `/session/${id}/execute/sync`, { script: 'document.getElementById("bt-ascii").click();return 1', args: [] }); await snap('ascii');
  await api('DELETE', `/session/${id}`);
} catch (e) { res.error = String(e); }
console.log(JSON.stringify(res, null, 1)); D.kill(); X.kill(); process.exit(0);
