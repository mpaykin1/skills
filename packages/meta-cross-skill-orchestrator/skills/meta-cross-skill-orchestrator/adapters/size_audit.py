#!/usr/bin/env python3
"""Read-only offline size inventory and probe comparison. Never a release verdict."""
import argparse, base64, collections, gzip, hashlib, json, math, pathlib, re, statistics
DATA = re.compile(rb'data:([A-Za-z0-9.+/-]+)(?:;[A-Za-z0-9=_.+-]+)*;base64,([A-Za-z0-9+/]+={0,2})(?![A-Za-z0-9+/=])', re.I)

def inventory(path):
    data = pathlib.Path(path).read_bytes()
    groups = collections.defaultdict(lambda: {'occurrences':0,'decoded_bytes':0,'embedded_bytes':0})
    hashes = collections.defaultdict(list)
    invalid = 0
    for m in DATA.finditer(data):
        try: raw = base64.b64decode(m[2], validate=True)
        except ValueError: invalid += 1; continue
        mime = m[1].decode('ascii').lower(); size=len(m[0]); digest=hashlib.sha256(raw).hexdigest()
        g=groups[mime];g['occurrences']+=1;g['decoded_bytes']+=len(raw);g['embedded_bytes']+=size
        hashes[(mime,digest)].append((m.start(),size))
    embedded=sum(g['embedded_bytes'] for g in groups.values())
    dup=[{'mime':m,'sha256':h,'occurrences':len(items),'potential_duplicate_embedded_bytes':sum(s for _,s in items[1:]),'offsets':[o for o,_ in items]} for (m,h),items in hashes.items() if len(items)>1]
    return {'file':str(path),'raw_bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'gzip_bytes_diagnostic':len(gzip.compress(data,compresslevel=6,mtime=0)),'recognized_data_url_bytes':embedded,'other_bytes':len(data)-embedded,'mime_groups':dict(sorted(groups.items(),key=lambda kv:-kv[1]['embedded_bytes'])),'duplicates':sorted(dup,key=lambda d:-d['potential_duplicate_embedded_bytes']),'invalid_recognized_urls':invalid,'coverage':'Literal contiguous standard base64 data URLs only; not a full semantic asset inventory. No automatic deduplication.'}

def finite(x): return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x)

def read_run(path):
    rows=[json.loads(line) for line in pathlib.Path(path).read_text(encoding='utf-8').splitlines() if line.lstrip().startswith('{')]
    heart=[r['heartbeat'] for r in rows if isinstance(r.get('heartbeat'),dict)]
    terminals=[r for r in rows if 'status' in r]
    if not heart or len(terminals)!=1 or terminals[0].get('status')!='NO_FREEZE_OBSERVED_IN_WINDOW' or terminals[0].get('samples')!=len(heart): raise ValueError('Missing, failed, incomplete or ambiguous probe run: '+str(path))
    if terminals[0].get('blockedExternalCount',0): raise ValueError('External requests blocked: '+str(path))
    if any(h.get('visibility')!='visible' or h.get('lost') or h.get('errors') for h in heart): raise ValueError('Hidden page or runtime errors: '+str(path))
    first,last=heart[0],heart[-1]
    dt=last['elapsed']-first['elapsed']; df=last['frames']-first['frames']
    if not finite(dt) or dt<=0 or not finite(df) or df<=0: raise ValueError('No measured animation-frame progress: '+str(path))
    result={'raf_rate_proxy':df/dt,'elapsed_span_s':dt,'p95_ms_cumulative':last['p95Ms'],'p99_ms_cumulative':last['p99Ms'],'worst_gap_ms_cumulative':last['maxGapMs']}
    heap=[r.get('metrics',{}).get('JSHeapUsedSize') for r in heart];heap=[v for v in heap if finite(v) and v>=0]
    if heap: result['sampled_peak_js_heap_bytes']=max(heap);result['last_js_heap_bytes']=heap[-1]
    if not any(h.get('longtaskUnsupported') for h in heart): result['long_task_ms_cumulative']=last['longTaskMs']
    if not all(finite(v) and v>=0 for v in result.values()): raise ValueError('Invalid metrics: '+str(path))
    return result

def summarize(paths):
    if len(paths)<3 or len({str(pathlib.Path(p).resolve()) for p in paths})!=len(paths): raise ValueError('At least 3 distinct run files per build required')
    rows=[read_run(p) for p in paths];keys=set.intersection(*(set(r) for r in rows))
    return {k:statistics.median(r[k] for r in rows) for k in sorted(keys)}

def compare(args):
    b,c=inventory(args.baseline),inventory(args.candidate)
    if set(map(lambda x:str(pathlib.Path(x).resolve()),args.baseline_run)) & set(map(lambda x:str(pathlib.Path(x).resolve()),args.candidate_run)): raise ValueError('Baseline and candidate runs must be separate')
    out={'baseline_bytes':b['raw_bytes'],'candidate_bytes':c['raw_bytes'],'bytes_saved':b['raw_bytes']-c['raw_bytes'],'size_reduction_pct':100*(b['raw_bytes']-c['raw_bytes'])/max(b['raw_bytes'],1),'baseline_sha256':b['sha256'],'candidate_sha256':c['sha256'],'release_status':'UNVERIFIED','visual_gameplay_comparability':'Requires independent same-scenario replay and rendered frame review. rAF is not presented FPS; cumulative windows include startup.'}
    if args.baseline_run or args.candidate_run:
        bm,cm=summarize(args.baseline_run),summarize(args.candidate_run)
        out['baseline_probe_medians']=bm;out['candidate_probe_medians']=cm
        out['candidate_minus_baseline']={k:cm[k]-bm[k] for k in sorted(bm.keys()&cm.keys())}
    return out

def main():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='cmd',required=True)
    a=sub.add_parser('inventory');a.add_argument('html')
    a=sub.add_parser('compare');a.add_argument('baseline');a.add_argument('candidate');a.add_argument('--baseline-run',action='append',default=[]);a.add_argument('--candidate-run',action='append',default=[])
    args=p.parse_args()
    try: print(json.dumps(inventory(args.html) if args.cmd=='inventory' else compare(args),ensure_ascii=False,indent=2))
    except (ValueError,OSError,KeyError,TypeError) as e: p.exit(2,f'UNVERIFIED: {e}\n')
if __name__=='__main__': main()
