// node bot-geroy-webkit.mjs <папка демо> <папка снимков> — нужны apt webkit2gtk-driver и xvfb
// WebKit (движок iPhone) через WebKitWebDriver: занятые глобалы t P g W H, все движения, загрузка эскиза, потеря видеокарты
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
const ROOT = process.argv[2], OUT = process.argv[3]; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
const PRE = `<script>var t=1,P=2,g=3,W=4,H=5;window.__errs=[];addEventListener('error',e=>__errs.push('error '+e.message+' '+(e.filename||'')+':'+e.lineno));addEventListener('unhandledrejection',e=>__errs.push('reject '+String(e.reason&&e.reason.stack||e.reason)));</script>`;
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(ROOT, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (u === '/index.html') d = Buffer.from(d.toString().replace('<head>', '<head>' + PRE)); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8766);
const drv = spawn('xvfb-run', ['-a', '-s', '-screen 0 1280x1024x24', 'WebKitWebDriver', '--port=4456'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 2500));
const W3 = async (m, u, b) => { const r = await fetch('http://127.0.0.1:4456' + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return (await r.json()).value; };
let sid; const wait = ms => new Promise(r => setTimeout(r, ms));
try {
  const s = await W3('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--user-agent=Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'] } } } });
  sid = s.sessionId; if (!sid) throw new Error(JSON.stringify(s));
  const S = '/session/' + sid;
  await W3('POST', S + '/window/rect', { width: 390, height: 844 });
  await W3('POST', S + '/url', { url: 'http://127.0.0.1:8766/' });
  const js = async (code, args = []) => W3('POST', S + '/execute/sync', { script: code, args });
  const shot = async n => { const b = await W3('GET', S + '/screenshot'); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(b, 'base64')); };
  for (let i = 0; i < 40; i++) { await wait(1000); if (await js('return !!(window.__hero&&__hero.H&&!__hero.intro.on)')) break; }
  console.log('webgl2', await js('const c=document.createElement("canvas");return !!c.getContext("webgl2")'), 'ready', await js('return [__hero.frames(), __hero.info()]'));
  for (const st of ['idle', 'walk', 'attack', 'roar']) { await js('__hero.setState(arguments[0])', [st]); await wait(2200); await shot('wk-' + st); }
  // свой эскиз: тот же лист как «загруженный»
  console.log('upload', await js('const d=arguments[arguments.length-1]; return 1'), await W3('POST', S + '/execute/async', { script: 'const done=arguments[arguments.length-1]; __hero.loadSheet("./rycar-eskiz.webp", true).then(done)', args: [] }));
  await wait(3000);
  await js('const c=document.querySelector("#stage canvas"); (c.getContext("webgl2")||c.getContext("webgl")).getExtension("WEBGL_lose_context").loseContext(); return 1');
  await wait(3000); await shot('wk-lost');
  console.log('lost/frames', await js('return [__hero.lost(), __hero.frames(), document.querySelectorAll("#stage canvas").length]'));
  const errs = await js('return window.__errs'); console.log('WEBKIT ERRORS', errs.length, JSON.stringify(errs.slice(0, 10)));
} catch (e) { console.log('WK FAIL', e.message); }
if (sid) await W3('DELETE', '/session/' + sid).catch(() => {});
drv.kill(); srv.close(); process.exit(0);
