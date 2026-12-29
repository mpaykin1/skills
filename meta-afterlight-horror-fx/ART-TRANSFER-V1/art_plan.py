"""Produce a fail-closed, source-informed *plan*, never a gameplay patch or PASS."""
import argparse,json
from pathlib import Path
ROOT=Path(__file__).parent
TAGS={'architecture','interior','outdoor','water','machine','creature'}
def plan(tags, protected=()):
    tags=set(tags)
    if not tags or not tags <= TAGS:
        raise ValueError('declare nonempty, known scene tags after inspecting the real target')
    data=json.loads((ROOT/'registry.json').read_text())
    selected=[]; deferred=[]
    for f in data['features']:
        applies='all' in f['scene_tags'] or bool(tags.intersection(f['scene_tags']))
        row={k:f[k] for k in ('id','group','technique','route','status')}
        row['disposition']='PLAN_ONLY' if applies and f['id'] not in protected else 'NOT_SELECTED'
        (selected if row['disposition']=='PLAN_ONLY' else deferred).append(row)
    return {'mode':'audit-and-plan-only','tags':sorted(tags),'protected':sorted(protected),'selected':selected,'deferred':deferred,'verified_transfers':0,'requires':['immutable source SHA and backups','scope owner exclusions','matched actual before HQ frame','target-specific implementation','matched actual after and compact frames','route/tap/collision/animation/first-frame checks','owner artistic acceptance if requested']}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--tags',required=True);p.add_argument('--protect',default='');a=p.parse_args()
    print(json.dumps(plan(a.tags.split(','),[x for x in a.protect.split(',') if x]),indent=2))
