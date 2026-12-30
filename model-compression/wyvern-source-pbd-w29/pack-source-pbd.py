"""Build the licensed source recipe from caller-supplied exact source arrays.
No external asset fetching. W29 default boundary-fixed format; record dimensions validated in replay."""
import argparse,hashlib,json,zlib
from pathlib import Path
import numpy as np
def read(p,dt):return np.fromfile(p,dt)
def write(p,obj):p.write_text(json.dumps(obj,separators=(',',':')))
def init(a):
 q=json.loads(a.morph_spec.read_text());s=json.loads(a.sail_spec.read_text())
 P=read(a.original_position,'<f4');p=read(a.generated_position,'<f4')
 if P.shape!=p.shape or P.size!=q['sourceVertices']*3:raise ValueError("position shape")
 N=read(a.original_normal,'<f4').reshape(-1,3);n=read(a.generated_normal,'<f4').reshape(-1,3)
 if N.shape!=n.shape or N.size!=P.size:raise ValueError("normal shape")
 bad=np.flatnonzero(np.linalg.norm(n,axis=1)<.5).astype('<u4')
 alts=json.loads(a.diagonal_exceptions.read_text())['alternate'];quad=np.array([sum(r['m']*r['n']for r in s['records'][:k])+i*s['records'][k]['n']+j for k,i,j in alts],dtype='<u4')
 B=read(a.pose_matrices_f64,'<f8').astype('<f4');C=read(a.authored_coefficients_f32,'<f4')
 xor=(P.view('u4')^p.view('u4')).view('u1').reshape(-1,4).T.copy()
 parts=[a.fallback_map.read_bytes(),xor.tobytes(),bad.tobytes(),N[bad].tobytes(),B.tobytes(),C.tobytes(),quad.tobytes()]
 spec={k:q[k]for k in ['name','count','sourceVertices','fallbackCount','fields']}
 spec.update(format='W29-source-PBD-owner-replay',sizes=[len(x)for x in parts],sourcePositionCRC=zlib.crc32(P.tobytes()),sourceTriangleCRC=zlib.crc32(a.original_indices.read_bytes()),sourcePositionSHA256=hashlib.sha256(P.tobytes()).hexdigest(),sourceTriangleSHA256=hashlib.sha256(a.original_indices.read_bytes()).hexdigest(),residualCount=0,frames=16,iterations=100,relax=False,alternateCount=len(quad),triangleCount=a.original_indices.stat().st_size//12)
 a.output_raw.write_bytes(b''.join(parts));write(a.output_spec,spec)
def complete(a):
 s=json.loads(a.input_spec.read_text());res=[]
 for i,f in enumerate(s['fields']):
  pred=read(a.predicted_dir/f"generated-morph-{i}.bin",'<f4').reshape(-1,3);target=read(a.target_dir/f"target-morph-{i}.bin",'<f4').reshape(-1,3)
  if pred.shape!=target.shape or pred.shape!=(s['count'],3):raise ValueError('morph shape')
  step=np.exp2(f['ex']);d=np.rint((target-pred)/step).astype('<i4');idx=np.flatnonzero(d);res.extend((i,int(k),int(d.flat[k]))for k in idx)
  restored=(pred+d*step).astype('<f4');restored[restored==0]=0
  if hashlib.sha256(restored.tobytes()).hexdigest()!=f['decodedSHA'] or restored.tobytes()!=target.tobytes():raise ValueError('nonexact target morph')
  f['crc32']=zlib.crc32(target.tobytes())
 s['residualCount']=len(res);a.output_raw.write_bytes(a.input_raw.read_bytes()+np.asarray(res,dtype='<i4').tobytes());write(a.output_spec,s);print('residual components',len(res))
if __name__=='__main__':
 p=argparse.ArgumentParser();sub=p.add_subparsers(dest='stage',required=True)
 a=sub.add_parser('initial')
 for name in ['morph-spec','sail-spec','original-position','generated-position','original-normal','generated-normal','original-indices','diagonal-exceptions','pose-matrices-f64','authored-coefficients-f32','fallback-map','output-raw','output-spec']:a.add_argument('--'+name,type=Path,required=True)
 a=sub.add_parser('complete')
 for name in ['input-spec','input-raw','predicted-dir','target-dir','output-raw','output-spec']:a.add_argument('--'+name,type=Path,required=True)
 q=p.parse_args();(init if q.stage=='initial'else complete)(q)
