import json,numpy as np,pathlib,subprocess
from scipy.spatial.transform import Rotation
out=[]
def fk(x,parents):
 n=x.shape[1];R=Rotation.from_quat(x[:,:,:4].reshape(-1,4)).as_matrix().reshape(x.shape[0],n,3,3)
 p=x[:,:,4:7].copy();m=R*x[:,:,None,7:10]
 for j,par in enumerate(parents):
  if par>=0:
   p[:,j]=p[:,par]+np.einsum('kij,kj->ki',m[:,par],p[:,j]);m[:,j]=np.einsum('kij,kjl->kil',m[:,par],m[:,j])
 return p,m
for f in sorted(pathlib.Path('.').glob('*-Walk_*.json')):
 j=json.loads(f.read_text());rows=np.array(j['rows']);times=np.array(j['times']);parent=j['parents'];n=len(parent)
 samples=rows[::2];rad=np.array([max(.2,min(20,np.linalg.norm(rows[0,i,4:7]))) for i in range(n)])
 lines=[f'{n} {len(samples)} {len(times)} 60 0.001']
 for i,p in enumerate(parent):
  lines.append(f'{p} {rad[i]:.9g}');lines.extend(' '.join(f'{v:.9g}' for v in ar) for ar in samples[:,i,:])
 lines.extend(f'{t:.12g}' for t in times)
 proc=subprocess.run(['./aq_acl_worker',str(f.with_suffix('.acl'))],input='\n'.join(lines)+'\n',text=True,capture_output=True)
 if proc.returncode:print(f, 'failed',proc.returncode,proc.stderr[:200]);continue
 lines=proc.stdout.strip().splitlines();head=lines[0].split();Y=np.array([[float(v) for v in l.split()] for l in lines[1:]])
 decoded=Y[:,1:].reshape(-1,n,10);p,m=fk(rows,parent);q,k=fk(decoded,parent)
 err=np.linalg.norm(p-q,axis=-1);maxpos=float(err.max());# point-shell displacement bound using matrix norm
 shell=err+np.linalg.norm(m-k,ord=2,axis=(-2,-1))*rad;worst=np.unravel_index(shell.argmax(),shell.shape)
 rec={'name':f.stem,'bones':n,'sampleCount':len(times),'nativeBytes':int(head[2]),'rawTRSBytes':int(samples.size*4),'duration':float(head[1]),'sourceDuration':j['duration'],'poseMaxModelUnits':maxpos,'shellBoundModelUnits':float(shell.max()),'worstBone':j['nodes'][worst[1]],'nativeCPU':True,'scope':'skeletal walk diagnostic; not used in browser GLTF or morph clips'}
 out.append(rec);print(rec)
pathlib.Path('acl-receipt.json').write_text(json.dumps(out,indent=2))
