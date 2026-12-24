// Бот WebKit (движок iPhone) для безопасного запуска: node wksafe.mjs файл.html выход секунд [lose]
// lose=1 — дважды отнять видеокарту без restore (на 1/3 и 2/3 времени). Снимки: выход-1.png, -2.png, -3.png
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [,, file, out = '/tmp/wks', secs = '60', lose = '0'] = process.argv;
const X = spawn('Xvfb', [':96', '-screen', '0', '430x932x24'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const D = spawn('WebKitWebDriver', ['--port=4448'], { stdio: 'ignore', env: { ...process.env, DISPLAY: ':96' } }); await new Promise(r => setTimeout(r, 1500));
const api = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4448' + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return (await r.json()).value; };
const res = {};
try {
  const s = await api('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--enable-webgl=true'] } } } });
  const id = s.sessionId; await api('POST', `/session/${id}/window/rect`, { width: 390, height: 844 });
  await api('POST', `/session/${id}/url`, { url: 'file://' + file });
  const q = 'return {st:window.__TF_STATE,errs:window.__TF_ERRS,banner:!document.getElementById("err").hidden,sim:window.__SIMLOG&&window.__SIMLOG()}';
  for (let k = 1; k <= 3; k++) { await new Promise(r => setTimeout(r, +secs * 1000 / 3));
    res[k] = await api('POST', `/session/${id}/execute/sync`, { script: q, args: [] });
    fs.writeFileSync(`${out}-${k}.png`, Buffer.from(await api('GET', `/session/${id}/screenshot`), 'base64'));
    if (lose === '1' && k < 3) res['lose' + k] = await api('POST', `/session/${id}/execute/sync`, { script: 'var e=document.getElementById("c").getContext("webgl2").getExtension("WEBGL_lose_context");if(!e)return "noext";e.loseContext();return "lost"', args: [] }); }
  await api('DELETE', `/session/${id}`);
} catch (e) { res.error = String(e); }
console.log(JSON.stringify(res)); D.kill(); X.kill(); process.exit(0);
