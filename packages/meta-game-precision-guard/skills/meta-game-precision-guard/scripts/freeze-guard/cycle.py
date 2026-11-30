"""Orchestrate existing diagnostic adapters; trusted caller supplies normal-input replay.
All outputs are scoped observations, never game release certification.
"""
import math
import statistics
import hashlib
import json
from pathlib import Path
import allocation
import capture
import cpu_profile
import deep_probe
import interaction
import watchdog

MODES=('clean','cpu','heap','trace','allocation','interaction','trend')

def file_identity(path):
    p=Path(path).resolve(strict=True)
    if not p.is_file(): raise ValueError('file required')
    with p.open('rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
    return {'sha256':digest,'bytes':p.stat().st_size}

def workload_hash(workload):
    return hashlib.sha256(json.dumps(workload,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()

def metrics(snapshot):
    frames=sorted(snapshot['frames'])
    if snapshot['hidden'] or not frames or any(not math.isfinite(v) or v<0 for v in frames): raise ValueError('invalid foreground cadence')
    def pct(p): return frames[max(0,math.ceil(p*len(frames))-1)]
    return {'raf_p95_ms':pct(.95),'raf_p99_ms':pct(.99),'raf_max_ms':frames[-1],
            'raf_samples':len(frames),'long_task_ms':sum(x['duration'] for x in snapshot['long']) if snapshot['longSupported'] else None}

def run_phase(factory, replay, observe, mode, identity, workload, cycles=2, stage=None):
    """factory() is a context manager yielding a fresh, initialized trusted Playwright page.
    replay(page) performs normal input; observe(page) returns independent JSON outcome.
    Invoke in an independently time-bounded worker. Each phase uses a fresh context.
    """
    if mode not in MODES or not 2<=cycles<=8: raise ValueError('invalid phase/cycles')
    if not all(identity.get(k) for k in ('game','revision','contractHash','scenarioId','sha256')): raise ValueError('missing identity')
    notify=stage or (lambda name: None)
    outcomes=[]; errors=[]; data={}
    notify('browser_open')
    with factory() as page:
        notify('browser_ready')
        page.on('pageerror',lambda e:errors.append(str(e)[:500])); page.on('crash',lambda:errors.append('page crash'))
        cdp=page.context.new_cdp_session(page) if mode not in ('clean','trend') else None
        def one():
            n=len(outcomes)
            notify('replay:'+str(n))
            replay(page)
            notify('observation:'+str(n))
            result=observe(page); json.dumps(result,allow_nan=False)
            if result is None: raise ValueError('missing independent outcome')
            outcomes.append(result)
            notify('observed:'+str(n))
        def all_cycles():
            for _ in range(cycles): one()
        notify('diagnostic_setup:'+mode)
        if mode=='clean':
            if not page.evaluate('Boolean(window.__precisionFreezeProbe)'): page.evaluate(watchdog.PROBE)
            # Clear only observer samples, not the game or authoritative state.
            page.evaluate('()=>{const p=window.__precisionFreezeProbe;p.frames.length=0;p.long.length=0;p.events.length=0;}')
            all_cycles(); page.wait_for_timeout(200)
            snap=page.evaluate(watchdog.SNAP,None); data=metrics(snap); data['events']=snap['events']
        elif mode=='trend':
            import trend_capture
            settings=workload.get('settings',workload)['trendCapture']
            window_ms,count=settings['window_ms'],settings['count']
            if type(window_ms) is not int or not 100<=window_ms<=5000 or type(count) is not int or not 8<=count<=120:
                raise ValueError('invalid predeclared trend window')
            trend_capture.start(page)
            try:
                all_cycles()
                remaining=page.evaluate('([w,n])=>window.__pgTrend.start+w*n-performance.now()',[window_ms,count])
                if remaining<0:
                    raise ValueError('replay exceeded predeclared trend window')
                notify('trend_observation_tail')
                page.wait_for_timeout(remaining+200)
            finally:
                raw=trend_capture.stop(page)
            data=trend_capture.windows(raw,window_ms,count)
        elif mode=='cpu':
            cdp.send('Profiler.enable'); cdp.send('Profiler.start')
            try: all_cycles()
            finally: profile=cdp.send('Profiler.stop')['profile']; cdp.send('Profiler.disable')
            data=cpu_profile.summarize(profile)
        elif mode=='heap':
            snapshots=[capture.heap_snapshot(cdp)]; dom=[allocation.dom_counters(cdp)]
            for _ in range(cycles): one(); snapshots.append(capture.heap_snapshot(cdp)); dom.append(allocation.dom_counters(cdp))
            data={'heap':deep_probe.heap_growth(snapshots),'dom':allocation.lifecycle(dom)}
        elif mode=='trace':
            events=capture.trace_capture(cdp,all_cycles,lambda:page.wait_for_timeout(50)); data=deep_probe.trace_summary(events)
        elif mode=='allocation':
            data=allocation.summarize(allocation.capture(cdp,all_cycles))
        else:
            interaction.install(page); all_cycles(); page.wait_for_timeout(350); data=interaction.summarize(interaction.capture(page))
        notify('browser_close')
    notify('phase_complete')
    return {'status':'PHASE_OBSERVED_RUNTIME_UNVERIFIED','mode':mode,'identity':identity,'workloadHash':workload_hash(workload),'cycles':cycles,'outcomes':outcomes,'errors':errors,'data':data}

def compare_clean(before,after,expected,tolerances,absolute_limits=None):
    """Compare >=3 distinct clean runs; expected is independent approved outcome sequence.
    Caller independently verifies provenance, comparable conditions, and visual/physics parity.
    """
    if not 3<=len(before)<=12 or not 3<=len(after)<=12: raise ValueError('three comparable runs per build required')
    allruns=before+after; first=allruns[0]; keys=('game','contractHash','scenarioId')
    ids=[r.get('runId') for r in allruns]
    if any(not x for x in ids) or len(set(ids))!=len(ids): raise ValueError('distinct run IDs required')
    for r in allruns:
        if r['mode']!='clean' or r['status']!='PHASE_OBSERVED_RUNTIME_UNVERIFIED' or r['workloadHash']!=first['workloadHash'] or r['cycles']!=first['cycles'] or any(r['identity'][k]!=first['identity'][k] for k in keys): raise ValueError('incomparable run')
    for group in (before,after):
        if len({(r['identity']['sha256'],r['identity']['revision'],r['identity']['bytes']) for r in group})!=1: raise ValueError('mixed builds')
    old,new=before[0]['identity'],after[0]['identity']; failures=[]
    if new['bytes']>old['bytes']: failures.append('raw HTML grew')
    if len(expected)!=first['cycles']: raise ValueError('independent expected outcomes required')
    for r in after:
        if r['errors'] or r['data'].get('events') or r['outcomes']!=expected: failures.append('candidate outcome/error: '+r['runId'])
    absolute_failures=[]
    if absolute_limits is not None:
        from run_limits import check_limits
        absolute_failures=check_limits(after,absolute_limits)
        failures.extend('absolute budget: '+x['runId']+' '+x['metric'] for x in absolute_failures)
    rows={}
    allowed={'raf_p95_ms','raf_p99_ms','raf_max_ms','long_task_ms'}
    if set(tolerances)!=allowed: raise ValueError('predeclared tolerances for all metrics required')
    for k in sorted(allowed):
        limit=tolerances[k]; a=[r['data'][k] for r in before]; b=[r['data'][k] for r in after]
        if not math.isfinite(limit) or limit<0 or any(x is None or not math.isfinite(x) or x<0 for x in a+b): raise ValueError('missing/invalid comparable metric '+k)
        x,y=statistics.median(a),statistics.median(b); rows[k]={'before':x,'after':y,'delta':y-x,'allowed_regression':limit}
        if y-x>limit: failures.append(k+' median regression')
    return {'status':'REJECTED' if failures else 'CLEAN_PROXY_NONREGRESSION_RUNTIME_UNVERIFIED','failures':failures,'absolute_budget_checked':absolute_limits is not None,'absolute_failures':absolute_failures,'metrics':rows,'bytes_before':old['bytes'],'bytes_after':new['bytes']}
