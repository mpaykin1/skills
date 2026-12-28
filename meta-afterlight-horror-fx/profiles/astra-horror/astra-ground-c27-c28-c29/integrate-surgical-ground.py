"""Root-only integration helper. Create NEW outputs via an audited three-way merge of exactly three files; refuse any conflict and never overwrite source/approved scenes."""
from pathlib import Path as P
import tempfile,sys,json,hashlib,difflib,subprocess,argparse
FILES={'architecture-reference.mjs':'axis-architecture-runtime.mjs','entry-head.mjs':'supported-entry-head.mjs','entry-tail.mjs':'supported-entry-tail.mjs'}
def sha(b):return hashlib.sha256(b).hexdigest()
def merge(base,latest,candidate):
 if latest==base:return candidate
 if latest==candidate:return latest
 with tempfile.TemporaryDirectory(prefix='ground-merge-')as td:
  p=P(td)
  for n,b in [('new',latest),('base',base),('ground',candidate)]:(p/n).write_bytes(b)
  t=subprocess.run(['git','merge-file','-p','--diff3','--marker-size=13',str(p/'new'),str(p/'base'),str(p/'ground')],capture_output=True)
  if t.returncode:raise ValueError('source overlap or merge failure; no output written; manually combine the local feature and rerun validation')
  return t.stdout
def apply(base,latest,candidate,destination):
 if destination.exists():raise ValueError('a fresh destination is required; source, previous/approved builds and reports are never overwritten')
 out={};receipts=[]
 for name,derived in FILES.items():
  B=(base/name).read_bytes();L=(latest/name).read_bytes();A=(candidate/derived).read_bytes();M=merge(B,L,A)
  op=difflib.SequenceMatcher(None,B.splitlines(),A.splitlines(),autojunk=False).get_opcodes()
  receipts.append(dict(existingSource=name,generatedOutput=derived,baseSHA=sha(B),latestSHA=sha(L),candidateSHA=sha(A),mergedSHA=sha(M),independentDonorChangeBlocks=sum(t!='equal'for t,*_ in op),needsRuntimeTests=True));out[derived]=M
 destination.mkdir(parents=True,exist_ok=False)
 for name,data in out.items():(destination/name).write_bytes(data)
 (destination/'surgical-rebase.json').write_text(json.dumps({'status':'source merge only; not integrated art/physics acceptance','paths':receipts,'mustRepeat':['actual new branch + marble/camera/clock/roof and wet reservations','all protected physical component checks; author-mode regenerated shore mask if obstacles changed','author folded rail stock, 768 original maps, 23 windows, frozen optics/semantic masks and 551 route','source OFF is the ACTUAL supplied latest donor and reON returns exactly','every affected family independently, desktop/portrait/HQ/compact and true device separately']},indent=2))
 return receipts
def test(base,candidate):
 with tempfile.TemporaryDirectory(prefix='ground-transfer-test-')as td:
  t=P(td);latest=t/'latest';latest.mkdir()
  for k in FILES:(latest/k).write_bytes((base/k).read_bytes())
  same=apply(base,latest,candidate,t/'exact');assert all(r['mergedSHA']==r['candidateSHA']for r in same)
  p=latest/'entry-tail.mjs';new=p.read_bytes().replace(b'function floor(mat,back){',b'function floor(mat,back){/* sibling unrelated source identity */',1);assert new!=p.read_bytes();p.write_bytes(new);clean=apply(base,latest,candidate,t/'sibling');assert b'sibling unrelated source identity'in(t/'sibling/supported-entry-tail.mjs').read_bytes()
  k=latest/'architecture-reference.mjs';B=(base/k.name).read_text();assert 'const railRan=rng(50606)'in B;k.write_text(B.replace('const railRan=rng(50606)','const railRan=otherUncoordinatedShape',1))
  try:apply(base,latest,candidate,t/'bad')
  except ValueError:pass
  else:raise AssertionError('overlapping shape passed')
  assert not(t/'bad').exists()
  return {'unchangedDonorExact':same,'unrelatedSiblingCodeRetained':True,'intentionalConflictingRailChangeRejectedAtomically':True}
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--base',type=P,required=True);ap.add_argument('--candidate',type=P,required=True);ap.add_argument('--latest',type=P);ap.add_argument('--out',type=P);ap.add_argument('--self-test',action='store_true');a=ap.parse_args();print(json.dumps(test(a.base,a.candidate)if a.self_test else apply(a.base,a.latest,a.candidate,a.out),indent=2))
