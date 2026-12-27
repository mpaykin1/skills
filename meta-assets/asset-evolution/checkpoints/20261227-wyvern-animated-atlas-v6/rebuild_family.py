"""Reproduce the already existing four v5 candidates, not newly authored motion."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(*args,env=None):subprocess.run(list(map(str,args)),check=True,env=env)
def main():
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--checkpoints',type=Path,required=True);p.add_argument('--dest',type=Path,required=True);p.add_argument('--vendor',type=Path,required=True);a=p.parse_args()
 dest=a.dest.resolve();dest.mkdir(parents=True,exist_ok=True);c=a.checkpoints.resolve();e=dict(os.environ,META_MESHOPT_DIR=str(a.vendor.resolve()),OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',MKL_NUM_THREADS='1')
 profiles={'Ironback':'Ironback-Meshopt-Lossless.glb','Needlewing':'Needlewing-Meshopt-Lossless.glb','Crownback':'Crownback-Meshopt.glb','Reedclaw':'Reedclaw-Meshopt.glb'}
 built=[]
 for name,filename in profiles.items():
  v3=c/'20261226-wyvern-contact-gait-v3';v4=c/'20261226-wyvern-quad-v4';v5=c/'20261227-wyvern-membrane-v5';base=a.base/filename;walk=dest/f'{name}-Walk.glb';quad=dest/f'{name}-Quad.glb';decoded=dest/f'{name}-Quad-Decoded.glb';corrected=dest/f'{name}-Corrected.glb';out=dest/f'{name}-Animated-Atlas.glb'
  assert all(not x.exists() for x in (walk,quad,decoded,corrected,out)),'Never overwrite original or previous output'
  run(sys.executable,v3/'animation_delta.py','restore',base,v3/f'{name}-animation.delta.b64',walk,env=e)
  run(sys.executable,v4/'animation_delta.py','restore',walk,v4/f'{name}-quad.delta.b64',quad,env=e)
  run('node',v5/'decode_meshopt.mjs',quad,decoded,env=e)
  extra=['--frames','12','--iterations','250','--relax-free-boundary'] if name=='Crownback' else []
  run(sys.executable,v5/'membrane.py',quad,decoded,corrected,*extra,env=e)
  expected=json.loads((v5/f'{name}-Corrected.json').read_text())['output_sha256']
  if sha(corrected)!=expected:raise ValueError(f'{name}: actual existing corrected hash mismatch; HOLD')
  run('node',Path(__file__).with_name('meshopt_extra.mjs'),corrected,out,env=e)
  built.append(out)
 run(sys.executable,Path(__file__).with_name('shared_texture_bundle.py'),dest/'shared',*built,env=e)
if __name__=='__main__':main()
