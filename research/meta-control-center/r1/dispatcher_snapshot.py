"""Read-only adapter for the existing META dispatcher state.
Validate actual saved-local bytes; don't infer publication or graphic acceptance.
"""
import argparse,hashlib,json,re
from pathlib import Path
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def snapshot(library,run_id):
 if not re.fullmatch(r'[A-Za-z0-9_-]{1,96}',run_id):raise ValueError('invalid run ID')
 base=Path(library).resolve(strict=True)
 state_path=base/'cross-skill'/run_id/'state.json'
 if not state_path.resolve(strict=True).is_relative_to(base) or state_path.stat().st_size>2_000_000:raise ValueError('invalid state path/size')
 s=json.loads(state_path.read_text());jobs=s.get('jobs');skills=s.get('skills')
 if not isinstance(jobs,dict) or not isinstance(skills,dict) or len(jobs)>4096 or len(skills)>4096:raise ValueError('invalid state')
 result=[]
 for id,j in sorted(jobs.items()):
  st=j.get('status','unknown');art=[]
  if st=='saved_local':
   for x in j.get('artifacts',[]):
    raw=x.get('path','');h=x.get('sha256','')
    p=(base/raw).resolve(strict=True)
    if not p.is_relative_to(base/'objects') or not p.is_file() or not re.fullmatch(r'[a-f0-9]{64}',h):raise ValueError('invalid artifact reference')
    actual=sha(p)
    if actual!=h:raise ValueError('artifact integrity')
    art.append({'name':Path(x.get('name','artifact')).name,'sha':h,'bytes':p.stat().st_size,'readback':'pass'})
   if not art:raise ValueError('saved job without artifact')
  result.append({'target':str(id)[:120],'skill':str(j.get('skill','unknown'))[:100],'status':st,'attempts':j.get('attempts',0),'artifacts':art,'scope':'dispatcher status and exact local bytes; other gates not inferred'})
 return {'schema':'meta-dispatcher-snapshot/1','runId':run_id,'stateSha':sha(state_path),'jobs':result,'skills':[{'name':str(n)[:100],'status':str(v.get('status','unknown'))[:40]}for n,v in sorted(skills.items())],'published':False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('library');p.add_argument('run_id');p.add_argument('output');a=p.parse_args();Path(a.output).write_text(json.dumps(snapshot(a.library,a.run_id),ensure_ascii=False,indent=2))
