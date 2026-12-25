import sys,tempfile,hashlib,copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from motion_donor_gate import check,REQUIRED_SEARCH,REQUIRED_QA
with tempfile.TemporaryDirectory() as d:
 f=Path(d)/'synthetic-test-fixture.bin';f.write_bytes(b'nonmotion policy test fixture only')
 match={'motion':'run','source':str(f),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'source_clip':'fixture_clip','rights':'owner_authorized','provenance':'unit policy fixture, not production evidence','source_samples':2,'semantic_match':'fixture only','method':'actual_donor_retarget'}
 m={'phase':'preflight','allow_authored_fallback':False,'search':{k:{'checked':True,'evidence':'unit fixture'} for k in REQUIRED_SEARCH},'requested_motions':['run'],'matches':[match]}
 assert check(m)['status']=='DONOR_PREFLIGHT_PASS'
 a=copy.deepcopy(m);a['phase']='acceptance';a['matches'][0]['qa']={k:True for k in REQUIRED_QA};assert check(a)['status']=='DONOR_ACCEPTANCE_PASS'
 negative=[]
 def bad(n,fn):
  x=copy.deepcopy(m);fn(x);r=check(x);assert r['status']=='HOLD_TRANSFER_TO_CLAUDE' and r['notify_owner'] and not r['allow_authored_fallback'];negative.append(n)
 bad('authored fallback permitted',lambda x:x.update(allow_authored_fallback=True))
 bad('missing license',lambda x:x['matches'][0].update(rights='unknown'))
 bad('unmatched movement',lambda x:x.update(requested_motions=['run','jump']))
 bad('no search META games',lambda x:x['search'].pop('authorized_META_games'))
 bad('no search META Assets',lambda x:x['search'].pop('META_Assets'))
 bad('no search OSS',lambda x:x['search'].pop('licensed_open_motion_libraries'))
 bad('missing semantic match',lambda x:x['matches'][0].update(semantic_match=''))
 bad('proxy procedural',lambda x:x['matches'][0].update(method='procedural'))
 bad('wrong source hash',lambda x:x['matches'][0].update(sha256='0'*64))
 bad('source unavailable',lambda x:x['matches'][0].update(source='notfile'))
 bad('unvalidated acceptance',lambda x:x.update(phase='acceptance'))
 bad('not actual samples',lambda x:x['matches'][0].update(source_samples=0))
 bad('wrong motion source',lambda x:x['matches'][0].update(source_clip=''))
 print('PASS strict motion donor policy: 2 positive structural fixtures, '+str(len(negative))+' negative fixtures; no real animation accepted by this fixture.')
