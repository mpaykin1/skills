"""Concrete host adapter for the existing META dispatcher. No cloud, no scheduler.
Uses original META lantern forge, exact Meshoptimizer route, and MIT Yoru checks.
This is an audited civilian lamp family pilot, not whole-game publication."""
import argparse, hashlib, importlib.util, json, os, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from route_contract import plan,feedback
ROOT=Path(__file__).resolve().parent
PINS={'street_lantern_forge.py':'b4b9521b0409e3246d06e01f0f523aec8a1ad024a15b233be5d673b2828021d1','pack_lanterns.cjs':'1e9393b2db6f0fca7726ae765bcdad892bde8bcb750f87a7416a522cd4a5288b'}
NAMES=['vesper-37','briar-115','foundry-157']
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def command(args,cwd,log):
 with open(log,'w') as f:subprocess.run([str(x) for x in args],cwd=cwd,stdout=f,stderr=subprocess.STDOUT,check=True)
def load_module(name,path):
 s=importlib.util.spec_from_file_location(name,path);assert s and s.loader
 m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def verify_model(p,q):
 # Actual upstream Game Asset Modeling parser/triangle math, not the complete
 # game-specific brief validator (the latter needs the target game's spec).
 m=load_module('yoru_validator',ROOT/'vendor/validate_glb.py')
 j,b=m.load_glb(p);k,c=m.load_glb(q)
 assert j==k and b==c
 assert not j.get('animations') and not j.get('skins') # this route is static lamp only
 assert len(j['meshes'])==1 and len(j['materials'])==4 and len(j['images'])==3
 rows=[]
 for a in m.mesh_data(j,b,0):
  pos,t,uv=a['pos'],a['idx'],a['uv0']
  assert np.isfinite(pos).all() and np.isfinite(uv).all() and t.min()>=0 and t.max()<len(pos)
  area=m.tri_area3(pos,t);assert (area>0).all()
  rows.append({'triangles':len(t),'vertices':len(pos),'min_triangle_area_m2':float(area.min()),'uv_range':[float(uv.min()),float(uv.max())],'uv_zero_area':int((m.tri_area2(uv,t)==0).sum())})
 socket=next(x for x in j['nodes'] if x['name']=='LIGHT_SOCKET')
 assert socket.get('translation') and 0<socket['translation'][1]
 return {'source_sha256':digest(p),'decoded_sha256':digest(q),'actual_arrays':rows,'socket':socket['translation'],'all_source_bytes_exact':p.read_bytes()==q.read_bytes()}
def adapter(project,phase,proposal):
 s=Path(project['staging']).resolve();f=Path(project['forge_dir']).resolve();reference=Path(project['reference_dir']).resolve();deps=Path(project['dependencies']).resolve()
 if phase=='assess':
  for n,sha in PINS.items():
   if digest(f/n)!=sha:raise ValueError('unapproved changed producer: '+n)
  for n in NAMES:
   r=reference/(n+'-high-receipt.json');assert r.is_file()
   plan('street-lantern',json.loads(r.read_text())['sha256'],'owner-projects')
  return {'task':'Rebuild original lantern sources; Yoru native checks; exact Atlas pack and feedback; no full game claim','target':'violet3.street-lanterns.cpu-proof','priority':100}
 assert phase=='execute' and s.is_dir()
 work=s/'route';work.mkdir(exist_ok=False)
 masters=work/'masters';receipts={n:json.loads((reference/(n+'-high-receipt.json')).read_text()) for n in NAMES}
 command([sys.executable,f/'street_lantern_forge.py','--out',masters,'--families',','.join(x.replace('-',':') for x in NAMES)],work,work/'producer.log')
 for n in NAMES:
  p=masters/(n+'-high.glb');r=reference/(n+'-high-receipt.json')
  assert digest(p)==receipts[n]['sha256'],'source rebuild changed '+n
  command(['blender','-b','-t','6','--python-exit-code','1','--python',ROOT/'native_audit.py','--',p,p,r,work/n,'preflight'],work,work/(n+'-preflight.log'))
  assert (work/n/'source-preflight.json').is_file()
 # Execute the existing Atlas implementation, with only its existing batch-name
 # literal parameterized in a staging copy. No changes to original forge sources.
 script=(f/'pack_lanterns.cjs').read_text()
 old="names=['vesper-19','vesper-26','briar-83','briar-102','foundry-109','foundry-144']"
 assert script.count(old)==1;script=script.replace(old,'names='+json.dumps(NAMES,separators=(',',':')))
 staged=work/'pack_lanterns.cjs';staged.write_text(script)
 os.symlink(deps,work/'deps',target_is_directory=True)
 command(['node',staged],work,work/'atlas.log')
 packing=json.loads((work/'exact-shared/receipt.json').read_text());assert len(packing['models'])==3
 reports=[];artifacts=[]
 for n in NAMES:
  p=masters/(n+'-high.glb');q=work/'decoded-masters'/(n+'-high.glb');r=reference/(n+'-high-receipt.json');a=verify_model(p,q)
  command(['blender','-b','-t','6','--python-exit-code','1','--python',ROOT/'native_audit.py','--',p,q,r,work/n],work,work/(n+'-native.log'))
  native=json.loads((work/n/'native-proof.json').read_text())
  models=[v for v in packing['models'] if v['name']==n];assert len(models)==1
  m=models[0];assert m['source_restored_exact'] and m['all_material_params_exact'] and m['source_validator_errors']==m['shared_validator_errors']==0
  assert all(v['iou']==1 for v in native['decoded_views'].values()) and all(v['iou']==1 for v in native['restored_views'].values())
  assert not native['negative_transform']['dim_gate']['passed']
  reports.append({'id':n,'game_asset_modeling':a,'native_checks':native,'atlas':m,'feedback':{**feedback('proportions',native['negative_transform']['dim_gate'],'placement'),'bad_fixture':'intentional x scale 1.18; not a world change','repair':'restore original transform','verification':'native dimensions and all 3 fixed reference views repeated','after_repair':'PASSED_NATIVE_RECHECK'}})
  artifacts.extend([work/n/'native-proof.json',work/n/'source-preflight.json'])
  artifacts.extend(sorted((work/n).glob('*-diff.png')))
 out={'scope':'civilian street-lamp family exact-source preservation and source-stage feedback, asset-level; no complete game, renderer light equivalence, physical iPhone or artistic parity claim','run_id':project['run_id'],'real_regenerated_seeds':NAMES,'source_producer_pins':PINS,'stages':['Engraving CPU Lantern Forge','Yoru Reference Modeling native preflight','Atlas Lithium original exact pack','Yoru Game Asset Modeling upstream parser/math','Khronos','Yoru dimension/topology and three-view native acceptance','failed placement fixture rollback and recheck','existing META dispatcher hash-deduplicated storage'],'packing':packing,'models':reports,'unsupported':{'animation':'static street lamps; no body motion created','artistic_parity':'not tested here','whole_violet3_scene':'not changed/tested','non_manifold_edges':'preserved source topology incl UV/material seam edges. No closed-manifold claim.'}}
 proof=work/'route-receipt.json';proof.write_text(json.dumps(out,indent=2))
 artifacts.extend([proof,work/'exact-shared/receipt.json']+sorted((work/'exact-shared').glob('*.gltf'))+sorted((work/'exact-shared').glob('*.bin'))+sorted((work/'exact-shared').glob('*.png')))
 return {'validated':True,'artifacts':[str(p.resolve()) for p in artifacts]}
def main():
 p=argparse.ArgumentParser()
 for name in ['forge-dir','reference-dir','dependencies','staging','library','dispatcher']:
  p.add_argument('--'+name,type=Path,required=True)
 p.add_argument('--run-id',default='yoru-lantern-pilot-w18')
 a=p.parse_args();a.staging.mkdir(parents=True,exist_ok=True)
 d=load_module('meta_dispatcher',a.dispatcher)
 project={'route_contract':'meta-existing-dispatcher-yoru-route-1','scope':'isolated Violet3 street-lamp model family, not full scene','run_id':a.run_id,**{name:str(getattr(a,name).resolve()) for name in ['forge_dir','reference_dir','dependencies','staging']}}
 result=d.dispatch(project,{'yoru-meta-lantern-route':'0.1.0'},{'yoru-meta-lantern-route':adapter},a.library,a.run_id,max_jobs=1)
 print(json.dumps(result,indent=2))
 assert result['jobs']['violet3.street-lanterns.cpu-proof']['status']=='saved_local',result
if __name__=='__main__':main()
