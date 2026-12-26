"""Independent actual wood source attributes vs covariance eigenvector and reconstructed metric frame."""
import numpy as np,json,gzip
from pathlib import Path
out=[];summary={'parts':0,'anisotropic_parts':0,'min_principal_alignment':1.,'max_axis_length_error':0.,'max_orthogonality_error':0.,'max_metric_fit_error':0.,'diagonal_axes':0}
for f in sorted(Path('native-data').glob('*.json.gz')):
 d=json.loads(gzip.decompress(f.read_bytes()));old=d['base']['wood'];new=d['new']['wood'];P=np.asarray(old['p'],np.float64).reshape(-1,3);I=np.asarray(old['i'] if old['i'] is not None else list(range(len(P))));N=np.asarray(new['p'],np.float64).reshape(-1,3);J=np.asarray(new['i'] if new['i'] is not None else list(range(len(N))));G=np.asarray(new['grain'],np.float64).reshape(-1,3);assert len(N)==len(G)
 r={'family':f.name.split('.')[0],'parts':0,'anisotropic_parts':0,'min_principal_alignment':1.,'max_axis_length_error':0.,'max_orthogonality_error':0.,'max_metric_fit_error':0.,'diagonal_axes':0}
 for a,b in zip(d['parts'],d['newParts']):
  if a['m']!='wood':continue
  pp=np.unique(P[I[a['start']*3:(a['start']+a['count'])*3]],axis=0);q=N[J[b['start']*3:(b['start']+b['count'])*3]];g=G[J[b['start']*3:(b['start']+b['count'])*3]];q0=q-q.mean(axis=0);g0=g-g.mean(axis=0);mat=np.linalg.lstsq(q0,g0,rcond=None)[0];assert np.linalg.matrix_rank(q0)==3;fit=float(np.max(np.abs(q0@mat-g0)));length=float(np.max(np.abs(np.linalg.norm(mat,axis=0)-1)));ortho=float(np.max(np.abs(mat.T@mat-np.eye(3))));assert fit<8e-6 and length<.001 and ortho<.002,(f,a,fit,length,ortho)
  D=pp-pp.mean(axis=0);eig,vec=np.linalg.eigh(D.T@D);axis=mat[:,2]/np.linalg.norm(mat[:,2]);alignment=abs(float(axis@vec[:,-1]));r['parts']+=1;r['max_axis_length_error']=max(r['max_axis_length_error'],length);r['max_orthogonality_error']=max(r['max_orthogonality_error'],ortho);r['max_metric_fit_error']=max(r['max_metric_fit_error'],fit)
  if eig[-1]>1.25*eig[-2]:assert alignment>.994,(f,a,alignment);r['anisotropic_parts']+=1;r['min_principal_alignment']=min(r['min_principal_alignment'],alignment)
  if np.sum(np.abs(axis)>.2)>=2:r['diagonal_axes']+=1
 out.append(r);print(r,flush=True)
for r in out:
 for k in ['parts','anisotropic_parts','diagonal_axes']:summary[k]+=r[k]
 for k in ['max_axis_length_error','max_orthogonality_error','max_metric_fit_error']:summary[k]=max(summary[k],r[k])
 summary['min_principal_alignment']=min(summary['min_principal_alignment'],r['min_principal_alignment'])
assert len(out)==8;Path('grain-axis-T-proof.json').write_text(json.dumps({'summary':summary,'families':out},indent=2));print('ACTUAL GRAIN AXIS PASS',summary)
