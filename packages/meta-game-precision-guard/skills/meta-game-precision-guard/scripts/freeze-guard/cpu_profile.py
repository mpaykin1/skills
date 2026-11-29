import argparse, collections, json, math
from pathlib import Path

def summarize(profile):
    nodes={}
    for node in profile['nodes']:
        if node['id'] in nodes: raise ValueError('duplicate profile node')
        nodes[node['id']]=node
    samples=profile['samples']; deltas=profile['timeDeltas']
    if not samples or len(samples)!=len(deltas): raise ValueError('missing aligned CPU samples')
    self_time=collections.Counter(); parents={}
    for nid,node in nodes.items():
        for child in node.get('children',[]):
            if child not in nodes or child in parents: raise ValueError('invalid profile tree')
            parents[child]=nid
    for nid,dt in zip(samples,deltas):
        if nid not in nodes or not isinstance(dt,(int,float)) or not math.isfinite(dt) or dt<0: raise ValueError('invalid sample')
        self_time[nid]+=dt
    total=sum(deltas)
    if total<=0: raise ValueError('no positive sampled time')
    inclusive=collections.Counter()
    for nid,dt in self_time.items():
        seen=set()
        while nid is not None:
            if nid in seen: raise ValueError('cyclic profile')
            seen.add(nid); inclusive[nid]+=dt; nid=parents.get(nid)
    def row(nid):
        f=nodes[nid]['callFrame']; return {'node':nid,'function':f['functionName'],'url':f['url'],'line0':f['lineNumber'],'column0':f['columnNumber'],'self_ms':self_time[nid]/1000,'inclusive_ms':inclusive[nid]/1000,'sample_share':self_time[nid]/total}
    return {'status':'CPU_PROFILE_PROXY_RUNTIME_UNVERIFIED','sample_count':len(samples),'sample_interval_sum_ms':total/1000,'top_self':[row(n) for n,_ in self_time.most_common(30)],'top_inclusive':[row(n) for n,_ in inclusive.most_common(30)]}

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('profile',type=Path); a=p.parse_args()
    if a.profile.stat().st_size>64*1024*1024: p.error('profile too large')
    print(json.dumps(summarize(json.loads(a.profile.read_text())),ensure_ascii=False))
