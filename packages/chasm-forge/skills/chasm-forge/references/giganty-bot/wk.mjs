// WebKit bot: node wk.mjs file.html outprefix [w h] [stepsJSON]
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [,, file, out='/tmp/bot/o', W='390', H='844', steps='[]'] = process.argv;
const disp=':'+(90+Math.floor(Math.random()*9)), port=4400+Math.floor(Math.random()*500);
const X = spawn('Xvfb', [disp, '-screen', '0', '1600x1000x24'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
const D = spawn('WebKitWebDriver', ['--port='+port], { stdio: 'ignore', env: { ...process.env, DISPLAY: disp } }); await new Promise(r => setTimeout(r, 1500));
const api = async (m, p, b) => { const r = await fetch('http://127.0.0.1:'+port + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return (await r.json()).value; };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let res = {shots:[]};
try {
  const s = await api('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--enable-webgl=true'] } } } });
  const id = s.sessionId; await api('POST', `/session/${id}/window/rect`, { width: +W, height: +H });
  await api('POST', `/session/${id}/url`, { url: 'file://' + file });
  const ex = (script)=>api('POST', `/session/${id}/execute/sync`, { script, args: [] });
  for (const st of JSON.parse(steps)) {
    if (st.wait) await sleep(st.wait*1000);
    if (st.js) { const v=await ex(st.js); if(st.log) res[st.log]=v; }
    if (st.shot) { fs.writeFileSync(out+'-'+st.shot+'.png', Buffer.from(await api('GET', `/session/${id}/screenshot`), 'base64')); res.shots.push(st.shot); }
  }
  res.state = await ex('return {E:window.__E,F:window.__F,load:document.getElementById("load")&&getComputedStyle(document.getElementById("load")).display+"|"+document.getElementById("load").textContent.slice(0,300),gl2:!!document.createElement("canvas").getContext("webgl2"),body:document.body.className}');
  await api('DELETE', `/session/${id}`);
} catch (e) { res.error = String(e); }
console.log(JSON.stringify(res, null, 1)); D.kill(); X.kill(); process.exit(0);
