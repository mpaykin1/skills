#!/usr/bin/env python3
"""Compare measured baseline/candidate snapshots. Does not generate observations."""
import argparse, hashlib, json, math, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parent.parent

def load(path):
    def pairs(items):
        out={}
        for k,v in items:
            if k in out: raise ValueError('duplicate key: '+k)
            out[k]=v
        return out
    return json.loads(pathlib.Path(path).read_text(), object_pairs_hook=pairs, parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))

def artifact(snapshot):
    p=pathlib.Path(snapshot['artifact'])
    if not p.is_file(): raise ValueError('missing artifact')
    h=hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda:f.read(1<<20),b''): h.update(chunk)
    if h.hexdigest()!=snapshot['sha256']: raise ValueError('artifact hash mismatch')
    return p.stat().st_size

def compare(a,b,profiles):
    if not isinstance(a,dict) or not isinstance(b,dict): raise ValueError('snapshot must be object')
    for k in ('context','target','profiles'):
        if not a.get(k) or a[k]!=b.get(k): raise ValueError('missing or different '+k)
    if not isinstance(a['context'],dict) or not all(a['context'].get(k) for k in ('environment','scenario','input_sha256','method')): raise ValueError('incomplete measurement context')
    if not isinstance(a['target'],str): raise ValueError('invalid target')
    names=a['profiles']
    if not isinstance(names,list) or not names or not all(isinstance(n,str) for n in names) or len(set(names))!=len(names): raise ValueError('invalid profiles')
    required={n for n,p in profiles.items() if a['target'] in p['skills']}
    if not required or not required.issubset(names) or any(n not in profiles for n in names): raise ValueError('unregistered target or missing profile')
    if not all(isinstance(s.get('checks'),dict) and isinstance(s.get('metrics'),dict) for s in (a,b)): raise ValueError('invalid checks/metrics')
    ab,bb=artifact(a),artifact(b)
    checks={c for n in names for c in profiles[n]['checks']}
    bad=[]; unknown=[]; gains=[]
    for c in sorted(checks):
        v=b['checks'].get(c)
        if v is False: bad.append(c)
        elif v is not True: unknown.append(c)
    metrics={}
    for n in names:
        for k,d in profiles[n]['metrics'].items():
            if k in metrics and metrics[k]!=d: raise ValueError('conflicting metric '+k)
            metrics[k]=d
    for k,d in sorted(metrics.items()):
        x,y=(ab,bb) if k=='bytes' else (a['metrics'].get(k),b['metrics'].get(k))
        if any(type(z) not in (int,float) or not math.isfinite(z) or z<0 for z in (x,y)):
            unknown.append(k); continue
        if (d=='min' and y>x) or (d=='max' and y<x): bad.append(k)
        elif x!=y: gains.append(k)
    return {'status':'REJECT' if bad else 'BLOCKED' if unknown else 'ACCEPT' if gains else 'NO_GAIN','regressions':bad,'unknown':unknown,'improvements':gains,'baseline_bytes':ab,'candidate_bytes':bb,'observations':'caller_supplied; only hashes and bytes independently computed'}

def main():
    p=argparse.ArgumentParser(); p.add_argument('baseline'); p.add_argument('candidate'); args=p.parse_args()
    try: r=compare(load(args.baseline),load(args.candidate),load(ROOT/'assets/evolution-profiles.json')['profiles'])
    except (ValueError,KeyError,TypeError,OSError,OverflowError) as e: r={'status':'BLOCKED','reason':str(e)}
    print(json.dumps(r,ensure_ascii=False)); return 0 if r['status']=='ACCEPT' else 1
if __name__=='__main__': sys.exit(main())
