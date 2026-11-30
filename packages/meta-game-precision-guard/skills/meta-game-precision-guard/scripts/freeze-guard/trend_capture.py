"""Timestamped foreground browser observations for predictive-trends.mjs; diagnostic only."""
import math
import json
from pathlib import Path
import subprocess
import tempfile

START = r'''() => {
 if(window.__pgTrend)throw Error('capture already active');
 const p={start:performance.now(),origin:performance.timeOrigin,frames:[],loaf:[],long:[],overflow:false,hidden:document.hidden,observers:[]};
 const add=(a,v)=>{if(a.length>=12000)p.overflow=true;else a.push(v);};
 const supported=PerformanceObserver.supportedEntryTypes||[];
 p.supported={loaf:supported.includes('long-animation-frame'),long:supported.includes('longtask')};
 const visibility=()=>{if(document.hidden)p.hidden=true;};
 document.addEventListener('visibilitychange',visibility);
 p.visibility=visibility;
 for(const [key,type] of [['loaf','long-animation-frame'],['long','longtask']]){
  if(!p.supported[key])continue;
  const record=entries=>{for(const e of entries){if(e.startTime>=p.start)add(p[key],{t:e.startTime+e.duration,v:e.duration,blocking:key==='loaf'?e.blockingDuration:null});}};
  const o=new PerformanceObserver(l=>record(l.getEntries()));o.observe({type});p.observers.push([o,record]);
 }
 let prev=null;
 const frame=t=>{if(prev!==null)add(p.frames,{t,v:t-prev});prev=t;p.raf=requestAnimationFrame(frame);};
 p.raf=requestAnimationFrame(frame);window.__pgTrend=p;
}'''
STOP = r'''() => {
 const p=window.__pgTrend;if(!p)throw Error('capture missing');
 const end=performance.now();cancelAnimationFrame(p.raf);
 for(const [o,record] of p.observers){record(o.takeRecords());o.disconnect();}
 document.removeEventListener('visibilitychange',p.visibility);delete window.__pgTrend;
 return {start:p.start,end,origin:p.origin,frames:p.frames,loaf:p.loaf,long:p.long,supported:p.supported,overflow:p.overflow,hidden:p.hidden||document.hidden};
}'''


def start(page):
    page.evaluate(START)


def stop(page):
    return page.evaluate(STOP)


def windows(raw, window_ms=250, count=8):
    if type(window_ms) is not int or not 100<=window_ms<=5000 or type(count) is not int or not 8<=count<=120:
        raise ValueError('invalid capture window')
    if raw['hidden'] or raw['overflow'] or not all(math.isfinite(raw[k]) for k in ('start','end','origin')):
        raise ValueError('incomplete or hidden capture')
    t0=raw['start']; end=t0+window_ms*count
    if raw['end']<end: raise ValueError('capture too short')
    supported=raw['supported']; keys=['raf_max_ms']
    if supported['long']: keys.append('longtask_max_ms')
    if supported['loaf']: keys.extend(('loaf_max_ms','loaf_blocking_max_ms'))
    buckets={k:[[] for _ in range(count)] for k in keys}
    def add(rows,key,value='v'):
        for r in rows:
            t,v=r['t'],r[value]
            if not all(isinstance(x,(int,float)) and math.isfinite(x) for x in (t,v)) or v<0: raise ValueError('invalid browser metric')
            if t0<=t<end: buckets[key][int((t-t0)//window_ms)].append(v)
    add(raw['frames'],'raf_max_ms')
    if supported['long']: add(raw['long'],'longtask_max_ms')
    if supported['loaf']:
        add(raw['loaf'],'loaf_max_ms');add(raw['loaf'],'loaf_blocking_max_ms','blocking')
    if any(not b for b in buckets['raf_max_ms']): raise ValueError('window without RAF observation')
    return {'window_ms':window_ms,'count':count,'supported':supported,'scope':'foreground_browser_proxy',
            'series':{k:[{'t':(i+1)*window_ms,'v':max(b,default=0)} for i,b in enumerate(v)] for k,v in buckets.items()},
            'frame_counts':[len(b) for b in buckets['raf_max_ms']]}


def make_input(baseline,candidate,configs):
    for k in ('window_ms','count','supported','scope'):
        if baseline[k]!=candidate[k]: raise ValueError('incomparable capture: '+k)
    if set(baseline['series'])!=set(candidate['series']) or set(configs)!=set(candidate['series']): raise ValueError('calibration required for all supported metrics')
    return {'metrics':[{'id':k,'unit':'ms','scope':baseline['scope']+':'+str(baseline['window_ms'])+'ms windows',
                        'baseline':baseline['series'][k],'samples':candidate['series'][k],'config':configs[k]} for k in sorted(configs)]}


def analyze(payload, runner, node='node'):
    runner=Path(runner).resolve(strict=True)
    if runner.name!='predictive-trends.mjs': raise ValueError('trusted predictive runner required')
    with tempfile.TemporaryDirectory(prefix='pg-trends-') as d:
        p=Path(d)/'observations.json';p.write_text(json.dumps(payload,allow_nan=False),encoding='utf-8')
        result=subprocess.run([node,str(runner),str(p)],capture_output=True,timeout=15,check=True)
        if len(result.stdout)>2_000_000: raise ValueError('oversized analysis')
        return json.loads(result.stdout)
