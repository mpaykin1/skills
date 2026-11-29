"""Diagnostic only: Chrome heap snapshots and complete-duration trace events."""
import argparse, collections, json, math, pathlib


def heap_index(s):
    meta=s['snapshot']['meta']; nf=meta['node_fields']; ef=meta['edge_fields']
    ni={x:nf.index(x) for x in ('type','name','id','self_size','edge_count')}
    ei={x:ef.index(x) for x in ('type','name_or_index','to_node')}
    nt=meta['node_types'][ni['type']]; et=meta['edge_types'][ei['type']]
    nodes=s['nodes']; edges=s['edges']; strings=s['strings']; ns=len(nf); es=len(ef)
    if len(nodes)%ns or len(edges)%es or not nodes or len(nodes)//ns>2_000_000 or len(edges)//es>8_000_000: raise ValueError('invalid or oversized heap')
    result=[]; off=0; groups=collections.Counter(); sizes=collections.Counter(); ids=set()
    for i in range(0,len(nodes),ns):
        n=nodes[i:i+ns]; typ=nt[n[ni['type']]]; name=strings[n[ni['name']]]; oid=n[ni['id']]; size=n[ni['self_size']]; count=n[ni['edge_count']]
        if oid in ids or size<0 or count<0 or off+count*es>len(edges): raise ValueError('invalid node')
        ids.add(oid); key=(typ,name); groups[key]+=1; sizes[key]+=size
        result.append((key,oid,size,off,count)); off+=count*es
    if off!=len(edges): raise ValueError('edge count mismatch')
    return result,groups,sizes,(edges,strings,et,ei,es,ns)


def heap_growth(snapshots,top=20,focus=None):
    if not 3<=len(snapshots)<=8 or not 1<=top<=50: raise ValueError('need 3..8 comparable snapshots')
    indexes=[heap_index(s) for s in snapshots]; last,counts,sizes,edge_data=indexes[-1]
    rows=[]
    for key,n in counts.items():
        if key[0] not in ('object','closure','native','array','synthetic'): continue
        seq=[x[1][key] for x in indexes]; sz=[x[2][key] for x in indexes]
        if seq[-1]>seq[0] and all(b>=a for a,b in zip(seq,seq[1:])):
            rows.append({'type':key[0],'name':key[1],'counts':seq,'shallow_bytes':sz,'growth':seq[-1]-seq[0]})
    rows.sort(key=lambda r:(r['growth'],r['shallow_bytes'][-1]-r['shallow_bytes'][0]),reverse=True)
    earlier=set(x[1] for x in indexes[0][0]); mid=set(x[1] for x in indexes[-2][0]); keys={(r['type'],r['name']) for r in rows[:top]} if focus is None else {('object',focus)}
    targets={i for i,n in enumerate(last) if n[0] in keys and n[1] not in earlier and n[1] in mid}
    # One shortest root path on a strong-edge proxy; exclude weak edges.
    edges,strings,et,ei,es,ns=edge_data; parent={0:None}; todo=collections.deque([0]); found={}
    while todo and targets and len(found)<top:
        i=todo.popleft(); node=last[i]
        if i in targets:
            path=[]; j=i
            while parent[j] is not None and len(path)<64:
                src,name=parent[j]; path.append({'from':last[src][0],'edge':name,'to':last[j][0]}); j=src
            found[i]={'type':node[0][0],'name':node[0][1],'id':node[1],'root_path':path[::-1],'truncated':parent[j] is not None}; targets.remove(i)
        for k in range(node[3],node[3]+node[4]*es,es):
            e=edges[k:k+es]; typ=et[e[ei['type']]]; dest=e[ei['to_node']]
            if dest%ns or not 0<=dest//ns<len(last): raise ValueError('invalid destination')
            j=dest//ns
            if typ=='weak' or j in parent: continue
            name=e[ei['name_or_index']]; name=str(name) if typ in ('element','hidden') else strings[name]
            parent[j]=(i,name); todo.append(j)
    return {'status':'HEAP_GROWTH_SUSPECTS_RUNTIME_UNVERIFIED','snapshot_count':len(indexes),'shallow_total_bytes':[sum(x[2].values()) for x in indexes],'groups':rows[:top],'persistent_new_object_paths':list(found.values()),'limitations':'Same isolate and post-GC comparable checkpoints required. Shallow bytes, not retained size; paths exclude weak edges but do not model all ephemeron semantics.'}


def trace_summary(events):
    if not isinstance(events,list) or not 1<=len(events)<=1_000_000: raise ValueError('invalid trace')
    names={}; groups=collections.defaultdict(list); labels=collections.defaultdict(collections.Counter); markers=[]
    for e in events:
        key=(e.get('pid'),e.get('tid'))
        if e.get('ph')=='M' and e.get('name')=='thread_name': names[key]=e.get('args',{}).get('name','')
        if e.get('cat')=='blink.user_timing' and isinstance(e.get('ts'),(int,float)): markers.append({'name':e.get('name'),'ts_us':e['ts'],'pid':key[0],'tid':key[1]})
        if e.get('ph')!='X': continue
        ts=e.get('ts'); dur=e.get('dur'); name=e.get('name','')
        if not all(isinstance(v,(int,float)) and math.isfinite(v) for v in (ts,dur)) or dur<0: raise ValueError('invalid complete interval')
        if not isinstance(key[0],int) or not isinstance(key[1],int): raise ValueError('missing thread identity')
        groups[key].append((ts,ts+dur)); labels[key][name]+=dur
    if not groups: raise ValueError('no complete events; unsupported trace format or empty capture')
    rows=[]
    for key,intervals in groups.items():
        end=-math.inf; union=0
        for a,b in sorted(intervals):
            union+=max(0,b-max(a,end)); end=max(end,b)
        rows.append({'pid':key[0],'tid':key[1],'thread':names.get(key,'unknown'),'covered_wall_ms':union/1000,'top_labels_inclusive_ms':[[n,d/1000] for n,d in labels[key].most_common(12)]})
    return {'status':'TRACE_INTERVALS_RUNTIME_UNVERIFIED','threads':sorted(rows,key=lambda r:r['covered_wall_ms'],reverse=True)[:50],'markers':markers[:500],'limitations':'Union of complete intervals is not CPU utilization; nested label totals overlap. B/E, async, flow and scheduler events require Perfetto.'}


def main():
    p=argparse.ArgumentParser(); p.add_argument('mode',choices=['heap','trace']); p.add_argument('files',nargs='+',type=pathlib.Path); p.add_argument('--focus'); a=p.parse_args()
    if sum(x.stat().st_size for x in a.files)>180*1024*1024: p.error('input too large')
    data=[json.loads(x.read_text()) for x in a.files]
    if a.mode=='heap': out=heap_growth(data,focus=a.focus)
    else:
        if len(data)!=1: p.error('one trace required')
        out=trace_summary(data[0].get('traceEvents') if isinstance(data[0],dict) else data[0])
    print(json.dumps(out,ensure_ascii=False))
if __name__=='__main__': main()
