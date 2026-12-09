"""Two-sided balance regression: population ceiling is not proof of combat."""
import argparse,json,sys
def check(data):
    tiers=data.get('tiers',[]);samples=data.get('samples',[])
    if len(tiers)!=5 or len(samples)<60:return {'status':'BLOCKED','reason':'Need all five profiles and >=60 continuous normal-play observations'}
    profiles=[t['state']['profile'] for t in tiers];fail=[]
    if [p['cap'] for p in profiles][:2]!=[2,2]:fail.append('Both easy tiers require cap two')
    for i in range(1,5):
        a,b=profiles[i-1:i+1]
        if not(b['hp']>a['hp'] and b['dmg']>a['dmg']):fail.append('Strength curve is not increasing')
        if b['cap']<a['cap'] or (i>1 and b['cap']<=a['cap']):fail.append('Crowd curve is not increasing')
    for t,p in zip(tiers,profiles):
        if t['admitted']!=p['cap']:fail.append('Admission does not match declared cap')
    types=set()
    for s in samples:
        if s['active']>s['profile']['cap']:fail.append('Threat cap breached')
        if s['difficulty']<=1 and (s['ammo']<=0 or s['broken'] or s['reload']>0):fail.append('Easy supplies unavailable')
        types.update(m['type'] for m in s['creatures'])
    if len(types)<4:fail.append('Not enough observed variety')
    if samples[-1]['contacts']<=samples[0]['contacts']:fail.append('No real attack contacts: empty/offscreen chase')
    if samples[-1]['kills']<=samples[0]['kills']:fail.append('Occupied slots never turn over')
    if any(s['over'] for s in samples):fail.append('Easy normal-play replay ended in defeat')
    if data.get('errors'):fail.append('Runtime error during combat')
    return {'status':'FAIL' if fail else 'PASS','failures':sorted(set(fail)),'types':sorted(types),'scope':'Observed replay plus profile admission; not proof of every campaign outcome.'}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('trace');a=p.parse_args()
    try:r=check(json.load(open(a.trace,encoding='utf-8')))
    except (KeyError,ValueError,TypeError,OSError) as e:r={'status':'BLOCKED','reason':str(e)}
    print(json.dumps(r,indent=2));sys.exit(0 if r['status']=='PASS' else 1)
