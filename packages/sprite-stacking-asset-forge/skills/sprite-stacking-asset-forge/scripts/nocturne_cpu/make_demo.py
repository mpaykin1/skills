#!/usr/bin/env python3
"""Build a launchable, fully embedded demo.html for the NOCTURNE CPU asset pipeline (A-017 android).
Run: python3 make_demo.py PACK8_DIR SLICES_DIR CONTACT_REPORT.json CATWALK.webp OUT.html
Shows: every clip in all 8 directions from real Blender renders, the clip's contact-gate result,
genuine sprite stacking of the RGBA horizontal slices (rotatable), and the CITY-21 catwalk prop."""
import sys, json, base64, pathlib
pack, slices, report, catwalk, out = map(pathlib.Path, sys.argv[1:6])
u = lambda p, m: f"data:{m};base64," + base64.b64encode(p.read_bytes()).decode()
meta = json.loads((pack / "a017_sprites.json").read_text())
for c in meta["clips"].values():
    for d, pages in c["pages"].items(): c["pages"][d] = [u(pack / f, "image/webp") for f in pages]
sm = json.loads((slices / "slices_meta.json").read_text())
want = ["idle/0", "walk/0", "walk/8", "run/4", "jump_air/0", "repair/8", "attack/8", "shutdown/32"]
st = {k: u(slices / sm["poses"][k]["file"], "image/png") for k in want if k in sm["poses"]}
data = {"sprites": meta, "slices": {"grid": sm["grid"], "n": sm["slices"], "poses": st}, "report": json.loads(report.read_text()), "catwalk": u(catwalk, "image/webp")}
html = """<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>A-017 · NOCTURNE CPU pipeline demo</title><style>
body{margin:0;background:#0b0c0a;color:#e3d9bd;font:14px system-ui,sans-serif}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;padding:14px}
section{background:#131510;border:1px solid #9f977540;border-radius:6px;padding:10px}h1{font-size:16px;letter-spacing:.2em;margin:14px 14px 0}h2{font-size:13px;margin:0 0 8px;color:#c9bf9f}
canvas{display:block;width:100%;background:#080807;border-radius:4px;touch-action:none}button{background:#20221a;color:#e3d9bd;border:1px solid #9f977560;border-radius:4px;padding:6px 8px;margin:2px;font:inherit;font-size:12px}
button.on{background:#5a5238}#stat{font-size:12px;color:#b8ae90;white-space:pre-line;margin-top:6px}</style></head><body>
<h1>A-017 · NOCTURNE CPU ASSET PIPELINE</h1><main>
<section><h2>Полные позы · Blender 5.3 + Rigify, 8 ракурсов (тяни по холсту — поворот)</h2><canvas id="pose" width="480" height="420"></canvas><div id="clips"></div><div id="dirs"></div><div id="stat"></div></section>
<section><h2>Настоящие RGBA-срезы · sprite stacking (тяни — вращение)</h2><canvas id="stack" width="480" height="420"></canvas><div id="poses"></div></section>
<section><h2>Реквизит CITY-21 · мостик между крышами + A-017 в масштабе</h2><canvas id="prop" width="480" height="300"></canvas></section>
</main><script>const D=__DATA__;
const S=D.sprites,cv=document.getElementById('pose'),g=cv.getContext('2d');let clip='walk',dir=90,t0=performance.now();const pages={};
const img=src=>pages[src]||(pages[src]=Object.assign(new Image(),{src}));
const cl=document.getElementById('clips');for(const n of Object.keys(S.clips)){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{clip=n;t0=performance.now();sync()};cl.append(b)}
const dl=document.getElementById('dirs');for(const d of [0,45,90,135,180,225,270,315]){const b=document.createElement('button');b.textContent=d+'°';b.onclick=()=>{dir=d;sync()};dl.append(b)}
function sync(){for(const b of cl.children)b.classList.toggle('on',b.textContent===clip);for(const b of dl.children)b.classList.toggle('on',b.textContent===dir+'°');const r=D.report[clip],c=S.clips[clip];
document.getElementById('stat').textContent=`${c.n} кадров · ${S.fps} к/с · ${c.loop?'цикл':'однократный'} · скорость ${c.speed_mps.toFixed(2)} м/с\\nконтакт стоп: ${r?`скольжение ${r.max_planted_slide_mps} м/с, проникновение ${r.max_penetration_m} м, шов цикла ${r.loop_gap_m} м → ${r.pass?'PASS':'FAIL'}`:'—'}\\nсобытия: ${c.events.map(e=>e.name+'@'+(+e.t).toFixed(2)).join(', ')||'—'}`}
let drag=null;cv.onpointerdown=e=>{drag={x:e.clientX,d:dir};cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(drag){dir=((Math.round((drag.d+(e.clientX-drag.x)*.8)/45)*45)%360+360)%360;sync()}};cv.onpointerup=()=>drag=null;
function drawPose(now){const c=S.clips[clip];let i=Math.floor((now-t0)/1000*S.fps);i=c.loop?i%c.n:Math.min(i,c.n-1);const ps=c.pages[String(dir)],pg=Math.floor(i/S.per),j=i%S.per,im=img(ps[pg]);
g.fillStyle='#080807';g.fillRect(0,0,cv.width,cv.height);g.strokeStyle='#9f977540';g.beginPath();g.moveTo(0,370);g.lineTo(cv.width,370);g.stroke();
if(im.complete){const k=2.1;g.drawImage(im,(j%S.pc)*S.w,Math.floor(j/S.pc)*S.h,S.w,S.h,cv.width/2-S.origin[0]*k,370-S.origin[1]*k,S.w*k,S.h*k)}}
const sc=document.getElementById('stack'),sg=sc.getContext('2d');let pose=Object.keys(D.slices.poses)[1]||Object.keys(D.slices.poses)[0],ang=.6,auto=true;const pl=document.getElementById('poses');
for(const k of Object.keys(D.slices.poses)){const b=document.createElement('button');b.textContent=k;b.onclick=()=>{pose=k;for(const x of pl.children)x.classList.toggle('on',x.textContent===k)};pl.append(b)}
let sd=null;sc.onpointerdown=e=>{sd={x:e.clientX,a:ang};auto=false;sc.setPointerCapture(e.pointerId)};sc.onpointermove=e=>{if(sd)ang=sd.a+(e.clientX-sd.x)*.01};sc.onpointerup=()=>sd=null;
function drawStack(){const im=img(D.slices.poses[pose]),G=D.slices.grid,n=D.slices.n;sg.fillStyle='#080807';sg.fillRect(0,0,sc.width,sc.height);if(!im.complete)return;
const k=3.4,cx=sc.width/2,cy=360;for(let s=0;s<n;s++){sg.save();sg.translate(cx,cy-s*k*1.6);sg.scale(1,.5);sg.rotate(ang);sg.drawImage(im,s*G,0,G,G,-G*k/2,-G*k/2,G*k,G*k);sg.restore()}}
const pc=document.getElementById('prop'),pg2=pc.getContext('2d'),cw=img(D.catwalk);
function drawProp(now){pg2.fillStyle='#080807';pg2.fillRect(0,0,pc.width,pc.height);if(cw.complete)pg2.drawImage(cw,20,40,cw.width*2,cw.height*2);
const c=S.clips.walk,i=Math.floor(now/1000*S.fps)%c.n,ps=c.pages['270'],im=img(ps[Math.floor(i/S.per)]),j=i%S.per,f=2*76*0.615/S.px_per_m,x=60+((now/1000*1.05*0.615*76*2)%(2.1*152)),y=40+cw.height*2-20-(x-40)/(2.1*152)*0.588*152;
if(im.complete)pg2.drawImage(im,(j%S.pc)*S.w,Math.floor(j/S.pc)*S.h,S.w,S.h,x-S.origin[0]*f,y-S.origin[1]*f,S.w*f,S.h*f)}
function loop(now){drawPose(now);if(auto)ang+=.01;drawStack();drawProp(now);requestAnimationFrame(loop)}sync();requestAnimationFrame(loop);
</script></body></html>"""
out.write_text(html.replace("__DATA__", json.dumps(data, separators=(",", ":"))), encoding="utf-8")
print("DEMO", out, out.stat().st_size)
