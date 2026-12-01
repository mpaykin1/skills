#!/usr/bin/env python3
"""Read-only META FINISH queue reconciliation. No claims, writes or remote calls."""
import argparse
import hashlib
import json
import unicodedata
from collections import Counter
from pathlib import Path


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def token(value):
    return isinstance(value, str) and bool(value.strip())


def goal_key(t):
    return tuple(' '.join(unicodedata.normalize('NFKC', str(t.get(k, ''))).casefold().split())
                 for k in ('project', 'goal'))


def plan(ledger, imports=(), reserved_projects=(), verified_done=()):
    if not isinstance(ledger, dict) or ledger.get('schema') != 1 or not isinstance(ledger.get('tasks'), list):
        raise ValueError('invalid canonical ledger')
    records, origin, errors, patches, conflicts = {}, {}, [], [], []
    def add(t, source):
        if not isinstance(t, dict) or not token(t.get('id')):
            errors.append({'source':source,'kind':'invalid_id'}); return
        i=t['id']
        if i in records:
            if canonical(records[i]) != canonical(t):
                conflicts.append({'id':i,'source':source,'kind':'existing_id_differs'})
            return
        records[i]=t; origin[i]=source
    for t in ledger['tasks']:
        if isinstance(t, dict) and token(t.get('id')) and t['id'] in records:
            errors.append({'kind':'duplicate_canonical_id','id':t['id']})
        add(t,'canonical')
    for name, document in imports:
        if not isinstance(document,dict) or not isinstance(document.get('tasks'),list):
            errors.append({'source':name,'kind':'invalid_import'}); continue
        for t in document['tasks']: add(t,name)
        for p in document.get('patch_existing',[]):
            if not isinstance(p,dict) or not token(p.get('id')):
                errors.append({'source':name,'kind':'invalid_patch'}); continue
            patches.append({'source':name,'patch':p})
    goals={}
    for i,t in records.items():
        k=goal_key(t)
        if all(k): goals.setdefault(k,[]).append(i)
    duplicates={i for v in goals.values() if len(v)>1 for i in v}
    deps={}
    for i,t in records.items():
        d=t.get('dependencies',[])
        if not isinstance(d,list) or any(not token(x) for x in d):
            errors.append({'kind':'invalid_dependencies','id':i}); d=[]
        deps[i]=d
    # A dependency cycle blocks every member; missing IDs remain unresolved.
    visited, active, cyclic = set(), [], set()
    def visit(i):
        if i in active:
            cyclic.update(active[active.index(i):]); return
        if i in visited: return
        active.append(i)
        for d in deps[i]:
            if d in records: visit(d)
        active.pop(); visited.add(i)
    for i in records: visit(i)
    done={i for i in verified_done if i in records and records[i].get('status')=='done' and origin[i]=='canonical'}
    reserved=set(reserved_projects)
    pending_patch_ids={p['patch'].get('id') for p in patches if isinstance(p['patch'],dict)}
    conflict_ids={c['id'] for c in conflicts}
    entries=[]
    for i,t in records.items():
        reasons=[]
        status=t.get('status')
        if not isinstance(status,str): status='invalid'
        if origin[i]!='canonical': reasons.append('import_not_committed')
        if i in pending_patch_ids: reasons.append('pending_existing_patch')
        if i in duplicates: reasons.append('duplicate_normalized_goal')
        if i in conflict_ids: reasons.append('conflicting_record')
        if i in cyclic: reasons.append('dependency_cycle')
        if any(d not in records for d in deps[i]): reasons.append('missing_dependency')
        if any(d not in done for d in deps[i]): reasons.append('dependency_not_verified_done')
        if token(t.get('project')) and t['project'] in reserved: reasons.append('reserved_project')
        if t.get('owner') or t.get('leaseUntil'): reasons.append('lease_reconcile_required')
        if status!='ready': reasons.append('status_not_ready')
        if not all(token(t.get(k)) for k in ('project','goal','source','checkpoint','nextAction')):
            reasons.append('incomplete_recovery_context')
        priority=t.get('priority')
        if type(priority) is not int or not 0<=priority<=3: reasons.append('invalid_priority'); priority=4
        if not isinstance(t.get('acceptance'),list) or not t['acceptance'] or not all(token(a) for a in t['acceptance']):
            reasons.append('missing_acceptance')
        entries.append({'id':i,'project':t.get('project'),'origin':origin[i],'status':status,
                        'priority':priority,'updatedAt':str(t.get('updatedAt') or ''),'reasons':reasons})
    entries.sort(key=lambda e:(e['priority'],e['updatedAt'],e['id']))
    candidates=[e['id'] for e in entries if not e['reasons']] if not errors else []
    return {'schema':1,'ledger_revision':ledger.get('revision'),
            'ledger_sha256':hashlib.sha256(canonical(ledger).encode()).hexdigest(),
            'canonical_count':sum(v=='canonical' for v in origin.values()),
            'import_new_count':sum(v!='canonical' for v in origin.values()),
            'total_candidate_count':len(records),'status_counts':dict(Counter(e['status'] for e in entries)),
            'pending_patches':patches,'conflicts':conflicts,'errors':errors,'entries':entries,
            'next_review_candidates':candidates,'claim_allowed':False,
            'required_before_execution':['fresh source and authorization','exclusive guarded claim by META FINISH','confirm current writer reservations','checkpoint before mutation'],
            'note':'Read-only candidates; never execute or overwrite TASKS.json from this output.'}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('ledger',type=Path); p.add_argument('--import-file',type=Path,action='append',default=[])
    p.add_argument('--reserve-project',action='append',default=[])
    p.add_argument('--verified-done',action='append',default=[])
    a=p.parse_args()
    load=lambda f:json.loads(f.read_text(encoding='utf-8'))
    print(json.dumps(plan(load(a.ledger),[(f.name,load(f)) for f in a.import_file],a.reserve_project,a.verified_done),ensure_ascii=False,indent=2))

if __name__=='__main__': main()
