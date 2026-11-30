"""Check observed easiest-mode invariants, not synthetic win conditions."""
import argparse,json,sys
def check(trace):
    samples=trace.get('samples',[])
    if len(samples)<20:return {'status':'BLOCKED','reason':'Need at least 20 observed running samples'}
    failures=[]
    for i,s in enumerate(samples):
        if not all(k in s for k in ['active','ammo','reload','broken','enabled']):return {'status':'BLOCKED','reason':'Missing authoritative observations'}
        if not s['enabled']:failures.append(f'{i}: wrong difficulty')
        if not isinstance(s['active'],int) or not 0<=s['active']<=2:failures.append(f'{i}: active threat cap breached')
        if s['ammo']<=0 or s['reload']>0 or s['broken']:failures.append(f'{i}: easiest ammunition assistance unavailable')
    return {'status':'FAIL' if failures else 'PASS','samples':len(samples),'failures':failures,
            'scope':'Observed cap/ammunition only. Attachment recovery, all admission paths, saves and campaign need separate replay.'}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('trace');a=p.parse_args()
    try:r=check(json.load(open(a.trace,encoding='utf-8')))
    except (ValueError,OSError,TypeError) as e:r={'status':'BLOCKED','reason':str(e)}
    print(json.dumps(r,indent=2));sys.exit(0 if r['status']=='PASS' else 1)
