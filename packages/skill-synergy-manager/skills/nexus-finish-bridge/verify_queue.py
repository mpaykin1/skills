from nexus_finish_queue import plan

def task(i, **kw):
    t=dict(id=i,project='p',goal='goal '+i,status='ready',source='source',checkpoint='checkpoint',nextAction='next',acceptance=['verify'],priority=1,dependencies=[])
    t.update(kw); return t

def ledger(*ts): return dict(schema=1,revision=1,tasks=list(ts))

def reasons(r,i): return next(x['reasons'] for x in r['entries'] if x['id']==i)

r=plan(ledger(task('a'),task('b',dependencies=['a'])),[('import',{'tasks':[task('c')],'patch_existing':[{'id':'a'}]})])
assert r['canonical_count']==2 and r['import_new_count']==1 and r['total_candidate_count']==3
assert 'pending_existing_patch' in reasons(r,'a') and 'dependency_not_verified_done' in reasons(r,'b')
assert 'import_not_committed' in reasons(r,'c') and not r['claim_allowed']
r=plan(ledger(task('a',status='done'),task('b',dependencies=['a'])))
assert 'dependency_not_verified_done' in reasons(r,'b')
assert plan(ledger(task('a',status='done'),task('b',dependencies=['a'])),verified_done=['a'])['next_review_candidates']==['b']
r=plan(ledger(task('a',dependencies=['b']),task('b',dependencies=['a']),task('c',dependencies=['missing'])))
assert 'dependency_cycle' in reasons(r,'a') and 'dependency_cycle' in reasons(r,'b') and 'missing_dependency' in reasons(r,'c')
r=plan(ledger(task('a',goal='same'),task('b',goal=' SAME '),task('c',owner='codex'),task('d',project='other')),reserved_projects=['p'])
assert 'duplicate_normalized_goal' in reasons(r,'a') and 'lease_reconcile_required' in reasons(r,'c') and r['next_review_candidates']==['d']
r=plan(ledger(task('a')),[('import',{'tasks':[task('a',goal='changed')]})])
assert r['conflicts'] and r['canonical_count']==1 and 'conflicting_record' in reasons(r,'a')
assert plan(ledger(task('a'),task('a')))['errors']
assert plan(ledger(task('a',id=[])))['errors']
print('NEXUS_FINISH_QUEUE_GUARD_PASS')
