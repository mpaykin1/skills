"""Register read-only existing donor-motion QA in META dispatcher, no retarget/export."""
import argparse,hashlib,importlib.util,json,struct,subprocess
from pathlib import Path
from route_contract import plan
ROOT=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def adapter(project,phase,proposal):
 src=Path(project['source_dir']);stage=Path(project['staging'])
 files=sorted(src.glob('*-licensed-walking.glb'))
 assert len(files)==3,'requires three previous approved source titans'
 for p in files:
  b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);donor=g['extras']['source_donor']
  assert donor['source_only'] is True and donor['no_homemade_motion'] is True
  assert donor['license']=='CC0' and donor['commit']=='342da14956893dab0d2a4687588c2ce09f423e01'
  plan('titan',sha(p),'owner-projects')
 if phase=='assess':return {'task':'Read-only native Keyframe Coach diagnostics on 3 existing CC0 donor-driven titans; no accepted animation release','target':'violet3.titans.motion-diagnostics','priority':100}
 assert phase=='execute'
 rows=[];artifacts=[]
 for p in files:
  out=stage/p.stem;out.mkdir(exist_ok=False)
  with (out/'blender.log').open('w') as f:
   subprocess.run(['blender','-b','-t','4','--python-exit-code','1','--python',str(ROOT/'keyframe_audit.py'),'--',str(p),str(out)],stdout=f,stderr=subprocess.STDOUT,check=True)
  q=out/'keyframe-proof.json';r=json.loads(q.read_text());assert r['source_sha256']==sha(p) and len(r['rows'])==3
  assert all(x['feedback']['full_motion_acceptance'] is False for x in r['rows'])
  rows.append(r);artifacts.append(str(q))
 receipt=stage/'motion_diagnostic_receipt.json'
 receipt.write_text(json.dumps({'scope':'source action diagnostic only; every alert is a review queue, not a verdict on entire world runtime','previous_approved_assets_unchanged':True,'no_new_body_motion':True,'models':rows,'motion_release':'HOLD_NATIVE_MOTION_REVIEW; no invented motion, existing world baseline preserved'},indent=2))
 return {'validated':True,'artifacts':artifacts+[str(receipt)]}
def main():
 p=argparse.ArgumentParser()
 for k in ('source-dir','staging','library','dispatcher'):p.add_argument('--'+k,type=Path,required=True)
 a=p.parse_args();a.staging.mkdir(parents=True,exist_ok=True)
 spec=importlib.util.spec_from_file_location('meta_dispatcher',a.dispatcher);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 project={'source_dir':str(a.source_dir.resolve()),'staging':str(a.staging.resolve()),'scope':'existing source read-only action diagnostic'}
 r=m.dispatch(project,{'yoru-meta-keyframe-diagnostic':'0.1.0'},{'yoru-meta-keyframe-diagnostic':adapter},a.library,'yoru-titan-source-diagnostic-w18',max_jobs=1)
 print(json.dumps(r,indent=2));assert r['jobs']['violet3.titans.motion-diagnostics']['status']=='saved_local',r
if __name__=='__main__':main()
