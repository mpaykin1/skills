"""Diagnostic Event Timing + actual phase marks; no production code."""
import math
from collections import defaultdict
import networkx as nx

INSTALL = r'''() => {
 const allowed=PerformanceObserver.supportedEntryTypes||[];
 const state={supported:allowed.includes('event'),events:[],long:[],overflow:false};
 const add=(a,x)=>{if(a.length>=4096){state.overflow=true;return;}a.push(x);};
 const observers=[];
 if(state.supported){const o=new PerformanceObserver(list=>{for(const e of list.getEntries())add(state.events,{name:e.name,start:e.startTime,processingStart:e.processingStart,processingEnd:e.processingEnd,duration:e.duration,interactionId:e.interactionId||0});});o.observe({type:'event',buffered:true,durationThreshold:16});observers.push(o);}
 if(allowed.includes('longtask')){const o=new PerformanceObserver(list=>{for(const e of list.getEntries())add(state.long,{start:e.startTime,duration:e.duration});});o.observe({type:'longtask',buffered:true});observers.push(o);}
 window.__precisionInteraction={state,observers};
}'''
READ = r'''() => {const p=window.__precisionInteraction;if(!p)throw Error('observer missing');return {...p.state,hidden:document.hidden,timeOrigin:performance.timeOrigin,marks:performance.getEntriesByType('mark').filter(x=>x.name.startsWith('precision:')).slice(0,4096).map(x=>({name:x.name,start:x.startTime}))};}'''


def install(page):
    page.add_init_script('('+INSTALL+')()')
    # For an already loaded trusted document only; do not install twice.
    if not page.evaluate('Boolean(window.__precisionInteraction)'):
        page.evaluate(INSTALL)


def capture(page):
    return page.evaluate(READ)


def summarize(data):
    if data.get('overflow') or data.get('hidden') or not data.get('supported'):
        raise ValueError('unsupported, hidden or incomplete Event Timing capture')
    groups=defaultdict(list)
    for e in data['events']:
        t,p,q,d=(e[x] for x in ('start','processingStart','processingEnd','duration'))
        if not all(math.isfinite(x) for x in (t,p,q,d)) or not 0<=t<=p<=q or d<0: raise ValueError('invalid event interval')
        i=e['interactionId']
        if not isinstance(i,int) or i<0: raise ValueError('invalid interaction id')
        if i: groups[i].append({'event':e['name'],'input_delay_ms':p-t,'processing_ms':q-p,'rounded_duration_ms':d,'approx_post_processing_ms':max(0,t+d-q)})
    marks=defaultdict(dict)
    for m in data['marks']:
        parts=m['name'].split(':')
        if len(parts)!=3 or parts[2] not in ('input','admit','commit','submit'): continue
        _,action,phase=parts
        if phase in marks[action] or not math.isfinite(m['start']): raise ValueError('duplicate or invalid phase mark')
        marks[action][phase]=m['start']
    phases=[]
    for action,v in marks.items():
        order=['input','admit','commit','submit']; missing=[p for p in order if p not in v]
        if missing: phases.append({'action':action,'missing':missing});continue
        vals=[v[p] for p in order]
        if any(a>b for a,b in zip(vals,vals[1:])): raise ValueError('out of order action phases')
        phases.append({'action':action,'intervals_ms':{a+'_to_'+b:v[b]-v[a] for a,b in zip(order,order[1:])}})
    return {'status':'INTERACTION_PROXY_RUNTIME_UNVERIFIED','interaction_groups':[{'id':i,'events':v} for i,v in groups.items()], 'phases':phases,'long_tasks':data['long'],'limitations':'Thresholded/rounded Event Timing; submit is not display, no INP or actual hardware input-to-photon claim.'}


def wait_cycles(active_waits):
    """Observed simultaneous waits only; SCCs are suspects, not proof of deadlock."""
    if len(active_waits)>10000: raise ValueError('wait graph over budget')
    g=nx.DiGraph()
    for a in active_waits:
        src,dst=a['waiter'],a['dependency']
        if not all(isinstance(x,str) and 0<len(x)<=200 for x in (src,dst)) or a.get('active') is not True: raise ValueError('invalid active wait')
        g.add_edge(src,dst)
    cycles=[sorted(c) for c in nx.strongly_connected_components(g) if len(c)>1 or any(g.has_edge(n,n) for n in c)]
    return {'status':'WAIT_CYCLE_SUSPECTS_RUNTIME_UNVERIFIED','cycles':sorted(cycles),'nodes':len(g),'edges':g.number_of_edges()}
