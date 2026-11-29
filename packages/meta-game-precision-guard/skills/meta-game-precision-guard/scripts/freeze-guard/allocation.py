"""Chrome allocation sampling and DOM lifecycle counters; diagnostic only."""
import math
from collections import Counter


def capture(cdp, action, mode='churn', interval=16384):
    if mode not in ('churn','live') or type(interval)!=int or not 1024<=interval<=1048576:
        raise ValueError('invalid sampling configuration')
    cdp.send('HeapProfiler.enable')
    try:
        cdp.send('HeapProfiler.startSampling',{'samplingInterval':interval,
            'includeObjectsCollectedByMajorGC':mode=='churn',
            'includeObjectsCollectedByMinorGC':mode=='churn'})
        try:
            action()
        finally:
            result=cdp.send('HeapProfiler.stopSampling')['profile']
    finally:
        cdp.send('HeapProfiler.disable')
    return {'mode':mode,'interval':interval,'profile':result}


def summarize(record, top=20):
    if record['mode'] not in ('churn','live') or not 1<=top<=100:
        raise ValueError('invalid profile options')
    p=record['profile']; stack=[(p['head'],None)]; nodes={}; parent={}; own={}; frames={}
    while stack:
        n,par=stack.pop(); i=n['id']; s=n['selfSize']; f=n['callFrame']
        if i in nodes or len(nodes)>=200000 or not math.isfinite(s) or s<0:
            raise ValueError('invalid allocation tree')
        nodes[i]=n; parent[i]=par; own[i]=s
        frames[i]=(f['functionName'],f['url'],f['lineNumber'],f['columnNumber'])
        stack.extend((c,i) for c in n['children'])
    samples=p['samples']; sampled=Counter(); seen=set()
    if len(samples)>2000000: raise ValueError('sample limit')
    for s in samples:
        i=s['nodeId']; size=s['size']; ordinal=s['ordinal']
        if i not in nodes or ordinal in seen or not math.isfinite(size) or size<0:
            raise ValueError('invalid allocation sample')
        seen.add(ordinal); sampled[i]+=size
    # selfSize is the protocol's estimated allocation size, samples are separately reported.
    totals=Counter(); sample_totals=Counter()
    for i,s in own.items():
        totals[frames[i]]+=s; sample_totals[frames[i]]+=sampled[i]
    rows=[{'function':k[0],'url':k[1],'line0':k[2],'column0':k[3],
           'estimated_self_bytes':v,'sample_bytes':sample_totals[k]} for k,v in totals.most_common(top)]
    return {'status':'ALLOCATION_PROXY_RUNTIME_UNVERIFIED','mode':record['mode'],
            'interval':record['interval'],'samples':len(samples),'estimated_total_bytes':sum(own.values()),
            'top_allocators':rows}


def dom_counters(cdp):
    d=cdp.send('Memory.getDOMCounters')
    out={k:d[k] for k in ('documents','nodes','jsEventListeners')}
    if any(type(v)!=int or v<0 for v in out.values()): raise ValueError('invalid DOM counters')
    return out


def lifecycle(samples):
    if not 3<=len(samples)<=32: raise ValueError('need comparable checkpoints')
    out={}
    for k in ('documents','nodes','jsEventListeners'):
        vals=[s[k] for s in samples]
        if any(type(v)!=int or v<0 for v in vals): raise ValueError('invalid checkpoint')
        out[k]={'counts':vals,'monotonic_growth_suspect':vals[-1]>vals[0] and all(a<=b for a,b in zip(vals,vals[1:]))}
    return {'status':'DOM_LIFECYCLE_PROXY_RUNTIME_UNVERIFIED','counters':out}
