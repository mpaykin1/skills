"""Validate declared priority acceptance state. This is a workflow gate, not an anatomy detector."""
import argparse, hashlib, json
from pathlib import Path

def main():
 p=argparse.ArgumentParser();p.add_argument('ledger',type=Path);p.add_argument('--secondary',action='store_true');a=p.parse_args();j=json.loads(a.ledger.read_text());assert j['schema']=='priority-goal-v1';goals=j['goals'];assert isinstance(goals,list) and goals;ids=set();pending=[]
 for g in goals:
  assert g['id'] not in ids;ids.add(g['id']);assert g['priority'] in ('primary','secondary');assert g['criteria'];cids=set()
  for c in g['criteria']:
   assert c['id'] not in cids;cids.add(c['id']);assert c['status'] in ('pass','fail','blocked','unverified');assert str(c['method']).strip()
   if c['status']=='pass':
    assert c.get('observations') and c.get('evidence'), 'pass needs actual observations and files'
    for e in c['evidence']:
     f=(a.ledger.parent/e['file']).resolve();assert f.is_relative_to(a.ledger.parent.resolve()) and f.is_file();assert hashlib.sha256(f.read_bytes()).hexdigest()==e['sha256']
   else:
    assert c.get('next_action') or c.get('blocker'),'unresolved criterion requires actionable next step'
    if g['priority']=='primary':pending.append([g['id'],c['id'],c['status']])
 assert any(g['priority']=='primary' for g in goals)
 result={'primary_complete':not pending,'secondary_allowed':not pending,'release_allowed':not pending and all(c['status']=='pass' for g in goals for c in g['criteria']),'pending_primary':pending,'note':'validates declared evidence references, not semantic truth or biomechanics'};print(json.dumps(result,ensure_ascii=False));return 2 if pending and a.secondary else 0
if __name__=='__main__':raise SystemExit(main())
