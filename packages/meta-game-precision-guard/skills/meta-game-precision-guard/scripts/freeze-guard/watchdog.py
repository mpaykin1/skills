import argparse, hashlib, json, multiprocessing as mp, pathlib, queue, time
import psutil
from playwright.sync_api import sync_playwright

PROBE = r'''() => {
 const p={frames:[],long:[],events:[],count:0,last:null,heartbeat:0};
 const push=(a,x)=>{a.push(x);if(a.length>4096)a.shift();};
 let prev=null;
 function frame(t){if(prev!==null)push(p.frames,t-prev);prev=t;p.last=t;p.count++;requestAnimationFrame(frame);}
 requestAnimationFrame(frame);setInterval(()=>p.heartbeat++,100);
 p.longSupported=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes.includes('longtask');
 if(p.longSupported)new PerformanceObserver(l=>{for(const e of l.getEntries())push(p.long,{start:e.startTime,duration:e.duration});}).observe({type:'longtask',buffered:true});
 for(const name of ['webglcontextlost','webglcontextrestored','unhandledrejection','error'])addEventListener(name,e=>push(p.events,{type:name,time:performance.now(),message:String(e.message||e.reason||'').slice(0,300)}),true);
 Object.defineProperty(window,'__precisionFreezeProbe',{value:p});
}'''
SNAP = r'''sel=>{const p=window.__precisionFreezeProbe;if(!p)throw Error('probe missing');const el=sel?document.querySelector(sel):null;return {time:performance.now(),frames:p.frames.slice(),count:p.count,heartbeat:p.heartbeat,long:p.long.slice(),longSupported:p.longSupported,events:p.events.slice(),hidden:document.hidden,heap:performance.memory?.usedJSHeapSize??null,progress:el?el.textContent.slice(0,500):null};}'''

def send(q,kind,**data): q.put({'kind':kind,**data})

def worker(q,config):
    def stage(name): send(q,'stage',name=name)
    try:
        with sync_playwright() as p:
            stage('launch'); browser=p.chromium.launch(executable_path=config['chromium'],headless=True)
            try:
                context=browser.new_context(viewport=config['viewport'],device_scale_factor=1,service_workers='block')
                context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(('file:','data:','blob:','about:')) else route.abort())
                page=context.new_page(); page.set_default_timeout(config['timeout']*1000)
                page.on('pageerror',lambda err:send(q,'pageerror',message=str(err)[:500]))
                page.on('crash',lambda:send(q,'crash'))
                page.on('requestfailed',lambda req:send(q,'requestfailed',url=req.url[:300],failure=req.failure))
                page.add_init_script('('+PROBE+')()')
                stage('navigation')
                if config['fixture']:
                    block="while(true){}" if config['fixture']=='hang' else "const end=performance.now()+120;while(performance.now()<end){};document.querySelector('#progress').textContent='done'"
                    page.set_content('<button id="go">go</button><span id="progress">ready</span><script>document.querySelector("#go").onclick=()=>{'+block+'}</script>')
                    page.evaluate(PROBE)
                else: page.goto(pathlib.Path(config['game']).as_uri(),wait_until='domcontentloaded')
                stage('initial_observation'); send(q,'sample',label='initial',data=page.evaluate(SNAP,config['progress_selector']))
                for i,a in enumerate(config['actions']):
                    stage('action:'+str(i)+':'+a['kind'])
                    if a['kind']=='click': page.locator(a['selector']).click()
                    elif a['kind']=='press': page.keyboard.press(a['key'])
                    elif a['kind']=='wait': page.wait_for_timeout(a['ms'])
                    else: raise ValueError('unknown action')
                    send(q,'action_done',index=i)
                    stage('observe:'+str(i)); send(q,'sample',label='after:'+str(i),data=page.evaluate(SNAP,config['progress_selector']))
                for i in range(config['samples']):
                    stage('sample:'+str(i)); page.wait_for_timeout(250); send(q,'sample',label='tail:'+str(i),data=page.evaluate(SNAP,config['progress_selector']))
                stage('close'); context.close()
            finally: browser.close()
        send(q,'done')
    except BaseException as exc: send(q,'error',message=f'{type(exc).__name__}: {exc}'[:1000])

def stop(proc):
    try: descendants=psutil.Process(proc.pid).children(recursive=True)
    except psutil.NoSuchProcess: descendants=[]
    for child in reversed(descendants):
        try: child.terminate()
        except psutil.NoSuchProcess: pass
    if proc.is_alive(): proc.terminate()
    _,alive=psutil.wait_procs(descendants,timeout=1)
    for child in alive:
        try: child.kill()
        except psutil.NoSuchProcess: pass
    proc.join(2)
    if proc.is_alive(): proc.kill(); proc.join(2)

def audit(config):
    ctx=mp.get_context('spawn'); q=ctx.Queue(); proc=ctx.Process(target=worker,args=(q,config)); proc.start()
    last='worker_start'; deadline=time.monotonic()+config['timeout']; total=time.monotonic()+config['total_timeout']; events=[]; status='WORKER_EXIT_RUNTIME_UNVERIFIED'
    try:
        while time.monotonic()<min(deadline,total):
            try: e=q.get(timeout=min(.2,max(.001,min(deadline,total)-time.monotonic())))
            except queue.Empty:
                if not proc.is_alive(): break
                continue
            events.append(e)
            if e['kind']=='stage': last=e['name']; deadline=time.monotonic()+config['timeout']
            elif e['kind']=='done': status='SCAN_COMPLETED_RUNTIME_UNVERIFIED'; break
            elif e['kind'] in ('error','crash'): status='BROWSER_ERROR_RUNTIME_UNVERIFIED'; break
        else: status='WATCHDOG_TIMEOUT_RUNTIME_UNVERIFIED'
    finally: stop(proc); q.close(); q.join_thread()
    samples=[e['data'] for e in events if e['kind']=='sample']; tail=samples[-1] if samples else {}; frames=sorted(tail.get('frames',[])); n=len(frames)
    percentile=lambda p: frames[min(n-1,int((n-1)*p))] if n else None
    return {'status':status,'last_stage':last,'fixture':config['fixture'],'game_sha256':config.get('game_sha256'),'contractHash':config.get('contractHash'),'case':config.get('case'),'viewport':config['viewport'],'samples':len(samples),'raf_proxy_ms':{'p50':percentile(.5),'p95':percentile(.95),'p99':percentile(.99),'max':frames[-1] if n else None},'long_tasks':tail.get('long',[]),'long_task_supported':tail.get('longSupported',False),'progress_samples':[s['progress'] for s in samples],'events':events}

def main():
    p=argparse.ArgumentParser(); p.add_argument('--game',type=pathlib.Path); p.add_argument('--plan',type=pathlib.Path); p.add_argument('--scenario',type=pathlib.Path); p.add_argument('--fixture',choices=['normal','hang']); p.add_argument('--chromium',default='/usr/bin/chromium'); p.add_argument('--timeout',type=int,default=6); p.add_argument('--total-timeout',type=int,default=45); a=p.parse_args()
    if not 2<=a.timeout<=60 or not a.timeout<=a.total_timeout<=300: p.error('invalid timeout')
    c={'chromium':a.chromium,'timeout':a.timeout,'total_timeout':a.total_timeout,'fixture':a.fixture,'viewport':{'width':390,'height':844},'samples':4,'progress_selector':'#progress','actions':[{'kind':'click','selector':'#go'}]}
    if a.fixture:
        if any((a.game,a.plan,a.scenario)): p.error('fixture is not a game run')
    else:
        if not all((a.game,a.plan,a.scenario)): p.error('authorized game, actual Ajv plan and scenario required')
        plan=json.loads(a.plan.read_text()); s=json.loads(a.scenario.read_text()); game=a.game.resolve(strict=True)
        if game.suffix.lower()!='.html' or not game.is_file(): p.error('local HTML required')
        if plan.get('status')!='CONTRACT_VALID_RUNTIME_UNVERIFIED' or any(plan.get(k)!=s.get(k) for k in ('game','revision','contractHash')): p.error('plan identity mismatch')
        case=[x for x in plan['cases'] if (x['contractId'],x['scenarioId'])==(s['contractId'],s['scenarioId'])]
        if len(case)!=1: p.error('unknown case')
        digest=hashlib.sha256(game.read_bytes()).hexdigest()
        if s.get('gameSha256')!=digest: p.error('game hash mismatch')
        actions=s['actions']; viewport=s['viewport']; samples=s['samples']
        if not isinstance(actions,list) or not 1<=len(actions)<=64 or not 1<=samples<=120 or any(type(viewport.get(k))!=int or not 200<=viewport[k]<=2560 for k in ('width','height')): p.error('invalid scenario bounds')
        for action in actions:
            k=action.get('kind'); value=action.get({'click':'selector','press':'key','wait':'ms'}.get(k,''))
            if k=='wait':
                if type(value)!=int or not 0<=value<=min(5000,a.timeout*1000-500): p.error('invalid wait')
            elif k not in ('click','press') or not isinstance(value,str) or not 1<=len(value)<=300: p.error('invalid action')
        c.update(game=str(game),game_sha256=digest,contractHash=plan['contractHash'],case=[s['contractId'],s['scenarioId']],actions=actions,viewport=viewport,samples=samples,progress_selector=s.get('progress_selector'))
    result=audit(c); print(json.dumps(result,ensure_ascii=False)); return 0 if result['status']=='SCAN_COMPLETED_RUNTIME_UNVERIFIED' else 2
if __name__=='__main__': raise SystemExit(main())
