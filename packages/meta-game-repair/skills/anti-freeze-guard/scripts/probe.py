#!/usr/bin/env python3
"""Independent browser freeze probe. Diagnostic only, not a game or release verdict."""
import argparse, json, os, pathlib, signal, subprocess, sys, tempfile, time, statistics

INIT = r'''(() => {
 const s = window.__antiFreeze = {frames:0, last:performance.now(), gaps:[], long:[], errors:[], lost:0, restored:0};
 const push=(a,v)=>{if(a.length>=20000)a.shift();a.push(v)};
 function tick(t){push(s.gaps,t-s.last);s.last=t;s.frames++;requestAnimationFrame(tick)}
 requestAnimationFrame(tick);
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())push(s.long,e.duration)}).observe({type:'longtask',buffered:true})}catch(e){s.longtaskUnsupported=true}
 addEventListener('error',e=>push(s.errors,String(e.message||'resource error')),true);
 addEventListener('unhandledrejection',e=>push(s.errors,String(e.reason)),true);
 addEventListener('webglcontextlost',()=>s.lost++,true);
 addEventListener('webglcontextrestored',()=>s.restored++,true);
})()'''

def worker(a):
 from playwright.sync_api import sync_playwright
 errors=[]; crashes=[]; blocked=[]; rows=[]
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True, **({'executable_path':a.chromium} if a.chromium else {}))
  try:
   ctx=b.new_context(viewport={'width':a.width,'height':a.height},service_workers='block')
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','data:','blob:','about:')) else (blocked.append(r.request.url.split('?')[0]),r.abort())[1])
   pg=ctx.new_page();pg.set_default_timeout(5000);pg.add_init_script(INIT)
   pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('crash',lambda _:crashes.append('page crash'))
   pg.goto(pathlib.Path(a.html).resolve().as_uri(),wait_until='domcontentloaded',timeout=15000)
   if a.start_selector:pg.locator(a.start_selector).click(timeout=8000)
   cdp=ctx.new_cdp_session(pg);cdp.send('Performance.enable')
   if a.profile:cdp.send('Profiler.enable');cdp.send('Profiler.start')
   if a.hold:pg.keyboard.down(a.hold)
   end=time.monotonic()+a.seconds
   while time.monotonic()<end:
    pg.wait_for_timeout(350)
    st=pg.evaluate('''()=>{const s=window.__antiFreeze;const g=s.gaps.slice().sort((a,b)=>a-b);return {frames:s.frames, maxGapMs:g.at(-1)||0,p95Ms:g[Math.floor(g.length*.95)]||0,p99Ms:g[Math.floor(g.length*.99)]||0,longTasks:s.long.length,longTaskMs:s.long.reduce((a,b)=>a+b,0),longtaskUnsupported:!!s.longtaskUnsupported,lost:s.lost,restored:s.restored,errors:s.errors.slice(-10),visibility:document.visibilityState}}''')
    st['elapsed']=round(a.seconds-(end-time.monotonic()),2);st['metrics']={m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics'] if m['name'] in ('JSHeapUsedSize','JSHeapTotalSize','Nodes','Documents','TaskDuration','ScriptDuration')}
    rows.append(st);print(json.dumps({'heartbeat':st},ensure_ascii=False),flush=True)
   if a.hold:pg.keyboard.up(a.hold)
   if a.profile:
    profile=cdp.send('Profiler.stop')['profile'];pathlib.Path(a.profile).write_text(json.dumps(profile))
   final={'status':'OBSERVED_FREEZE_OR_ERROR' if crashes or errors or any(r['maxGapMs']>=1000 or r['lost'] or r['errors'] for r in rows) else 'NO_FREEZE_OBSERVED_IN_WINDOW' if rows else 'UNVERIFIED','pageErrors':errors,'crashes':crashes,'blockedExternalCount':len(blocked),'samples':len(rows),'visualAndGameProgress':'UNVERIFIED'}
   print(json.dumps(final,ensure_ascii=False),flush=True)
  finally:b.close()

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('html');p.add_argument('--start-selector');p.add_argument('--hold');p.add_argument('--seconds',type=float,default=15);p.add_argument('--width',type=int,default=844);p.add_argument('--height',type=int,default=390);p.add_argument('--chromium');p.add_argument('--profile',metavar='CPU_PROFILE_JSON');p.add_argument('--worker',action='store_true',help=argparse.SUPPRESS);a=p.parse_args()
 if not pathlib.Path(a.html).is_file() or not 1<=a.seconds<=1800:p.error('local HTML and 1–1800 seconds required')
 if a.worker:worker(a);return
 kwargs={'start_new_session':True} if os.name=='posix' else {'creationflags':subprocess.CREATE_NEW_PROCESS_GROUP}
 proc=subprocess.Popen([sys.executable,__file__,*sys.argv[1:],'--worker'],**kwargs)
 try:code=proc.wait(timeout=a.seconds+40)
 except subprocess.TimeoutExpired:
  if os.name=='posix':os.killpg(proc.pid,signal.SIGKILL)
  else:subprocess.run(['taskkill','/PID',str(proc.pid),'/T','/F'],capture_output=True)
  proc.wait();print(json.dumps({'status':'WATCHDOG_TIMEOUT','visualAndGameProgress':'UNVERIFIED'}),flush=True);sys.exit(2)
 if code:print(json.dumps({'status':'UNVERIFIED_WORKER_FAILED','exitCode':code}),flush=True);sys.exit(code)
if __name__=='__main__':main()
