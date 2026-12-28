// WebKit (движок iPhone) через WebKitWebDriver: занятые глобалы t P g W H, мазки, штамп, лепка, потеря видеокарты
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
const ROOT = process.argv[2], OUT = process.argv[3]; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' };
const PRE = `<script>var t=1,P=2,g=3,W=4,H=5;window.__errs=[];addEventListener('error',e=>__errs.push('error '+e.message+' '+(e.filename||'')+':'+e.lineno));addEventListener('unhandledrejection',e=>__errs.push('reject '+String(e.reason&&e.reason.stack||e.reason)));</script>`;
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(ROOT, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (u === '/index.html') d = Buffer.from(d.toString().replace('<head>', '<head>' + PRE)); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8765);
const drv = spawn('xvfb-run', ['-a', '-s', '-screen 0 1280x1024x24', 'WebKitWebDriver', '--port=4455'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 2500));
const W3 = async (m, u, b) => { const r = await fetch('http://127.0.0.1:4455' + u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return (await r.json()).value; };
let sid;
try {
  const s = await W3('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--user-agent=Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'] } } } });
  sid = s.sessionId; if (!sid) throw new Error(JSON.stringify(s));
  const S = '/session/' + sid;
  await W3('POST', S + '/window/rect', { width: 390, height: 844 });
  await W3('POST', S + '/url', { url: 'http://127.0.0.1:8765/' });
  await new Promise(r => setTimeout(r, 6000));
  const js = async (code, args = []) => W3('POST', S + '/execute/sync', { script: code, args });
  const shot = async n => { const b = await W3('GET', S + '/screenshot'); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(b, 'base64')); };
  console.log('webgl2', await js('const c=document.createElement("canvas");return !!c.getContext("webgl2")'), 'frames', await js('return window.__b3d&&__b3d.frames()'));
  await shot('wk1-start');
  const drag = `const [pts,type]=arguments; const st=document.getElementById('stage'); const ev=(n,x,y)=>st.dispatchEvent(new PointerEvent(n,{clientX:x,clientY:y,pointerId:7,pointerType:'touch',isPrimary:true,bubbles:true,button:0,buttons:n==='pointerup'?0:1}));
    ev('pointerdown',pts[0][0],pts[0][1]); for(const p of pts.slice(1)) ev('pointermove',p[0],p[1]); ev('pointerup',pts[pts.length-1][0],pts[pts.length-1][1]); return __b3d.parts.length;`;
  const line = (x0, y0, x1, y1, n = 20) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), y0 + (y1 - y0) * i / (n - 1)]);
  const W = await js('return [innerWidth, innerHeight]'); const cx = W[0] / 2, cy = W[1] / 2;
  for (const [m, b] of [['curve', 'pipe'], ['curve', 'tent'], ['kit', 'armor'], ['kit', 'spine'], ['sculpt', 'draw'], ['sculpt', 'crease']]) { await js('__b3d.setMode(arguments[0],arguments[1])', [m, b]); console.log(m, b, await js(drag, [line(cx - 60, cy - 30, cx + 60, cy + 10)])); await new Promise(r => setTimeout(r, 300)); }
  await js('__b3d.setMode("stamp","spikes")'); console.log('stamp', await js(drag, [[[cx, cy]]]));
  await new Promise(r => setTimeout(r, 1500)); await shot('wk2-drawn');
  await js('const c=document.querySelector("#stage canvas"); (c.getContext("webgl2")||c.getContext("webgl")).getExtension("WEBGL_lose_context").loseContext(); return 1');
  await new Promise(r => setTimeout(r, 3000)); await shot('wk3-lost');
  console.log('lost/frames', await js('return [__b3d.lost(), __b3d.frames(), document.querySelectorAll("#stage canvas").length]'));
  const errs = await js('return window.__errs'); console.log('WEBKIT ERRORS', errs.length, JSON.stringify(errs.slice(0, 10)));
} catch (e) { console.log('WK FAIL', e.message); }
if (sid) await W3('DELETE', '/session/' + sid).catch(() => {});
drv.kill(); srv.close(); process.exit(0);
