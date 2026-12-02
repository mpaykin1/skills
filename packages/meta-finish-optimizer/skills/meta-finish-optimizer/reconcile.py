"""Create a private append-only proposal, never a canonical ledger or lease."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
from preflight import discover, load, preview
from optimizer import analyze


def digest(obj):
    return hashlib.sha256(json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()).hexdigest()


def plan(ledger, imports, now):
    scan = preview(ledger, imports)
    if scan.get('status') == 'invalid_ledger' or scan.get('conflicts') or not scan.get('projected_valid'):
        return {'kind':'meta-finish-reconciliation-proposal','status':'blocked','base_revision':ledger.get('revision'),'base_sha256':digest(ledger),'diagnostics':scan,'write_performed':False}
    existing={t['id']:t for t in ledger['tasks']}
    added={}; patches=[]; metadata={}; duplicates=[]
    goals={(t['project'].casefold(), ' '.join(t['goal'].casefold().split())): t['id'] for t in existing.values()}
    for name,doc in imports:
        for task in doc['tasks']:
            i=task['id']
            if i in existing or i in added:
                continue
            if task.get('leaseUntil') or task.get('owner') or task['status']=='running':
                return {'kind':'meta-finish-reconciliation-proposal','status':'blocked','reason':'imported_active_or_unknown_lease','write_performed':False}
            key=(task['project'].casefold(), ' '.join(task['goal'].casefold().split()))
            if key in goals:
                duplicates.append({'id':i,'same_goal_as':goals[key]})
            goals[key]=i
            t=copy.deepcopy(task)
            history=t.get('history') or []
            if not isinstance(history,list):
                return {'kind':'meta-finish-reconciliation-proposal','status':'blocked','reason':'invalid_history','write_performed':False}
            t['history']=history+[{'at':now,'status':'discovered','note':'Imported candidate; reconcile current project checkpoint before promotion. Original status: '+t['status']}]
            t['status']='discovered';t['owner']=None;t['leaseUntil']=None
            t['updatedAt']=now
            added[i]=t
        patches.extend({'source':name,'patch':copy.deepcopy(p)} for p in doc.get('patch_existing',[]))
        for k,v in (doc.get('projects') or {}).items():
            metadata.setdefault(k,[]).append({'source':name,'value':v})
        if doc.get('projectMetadata'):
            metadata.setdefault(doc['project'],[]).append({'source':name,'value':doc['projectMetadata']})
    # Candidate only; do not silently merge patches, metadata or same-goal records.
    projection=copy.deepcopy(ledger)
    projection['tasks'].extend(added.values())
    check=analyze(projection)
    return {'kind':'meta-finish-reconciliation-proposal','status':'blocked' if duplicates or not check['valid'] else 'review_required',
            'base_revision':ledger['revision'],'base_sha256':digest(ledger),'source_digests':{n:digest(d) for n,d in imports},
            'existing_count':len(existing),'append_count':len(added),'projected_count':len(projection['tasks']),
            'existing_records_unchanged':projection['tasks'][:len(existing)]==ledger['tasks'],
            'append_only':list(added.values()),'patches_for_review':patches,'metadata_for_review':metadata,'possible_duplicates':duplicates,
            'projected_valid':check['valid'],'projected_missing_dependencies':check.get('missing_dependencies',[]),'projected_cycles':check.get('cycles',[]),
            'projected_statuses':dict(Counter(t['status'] for t in projection['tasks'])), 'write_performed':False,
            'apply_gate':'META FINISH only: re-fetch complete sources and base; compare digest; verify project checkpoints, review patches/duplicates/metadata, use storage CAS with actual observed version and readback; otherwise no write.'}


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('ledger',type=Path);p.add_argument('--imports',required=True,type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    files,_=discover(a.imports)
    if not files: p.error('No authorized import files found')
    if a.out.resolve()==a.ledger.resolve() or a.out.name.lower()=='tasks.json':p.error('Refusing canonical ledger destination')
    result=plan(load(a.ledger),[(str(f.relative_to(a.imports.resolve())),load(f)) for f in files],datetime.now(timezone.utc).isoformat())
    # Exclusive creation. Caller chooses private directory; existing proposals remain immutable.
    with a.out.open('x',encoding='utf-8') as stream:json.dump(result,stream,ensure_ascii=False,indent=2)
    print(json.dumps({k:result.get(k) for k in ('status','base_revision','existing_count','append_count','projected_count','existing_records_unchanged','projected_valid','projected_statuses','write_performed')},ensure_ascii=False))

if __name__=='__main__':main()
