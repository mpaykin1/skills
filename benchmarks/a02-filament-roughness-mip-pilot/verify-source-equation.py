from pathlib import Path
import numpy as np,hashlib,json,subprocess
p=Path('private');n=np.fromfile(p/'rail-crown-normal.rgba',np.uint8).reshape(768,768,4)[128:640,128:640,:3].astype(float)/127.5-1
n/=np.linalg.norm(n,axis=-1,keepdims=True);r=np.fromfile(p/'rail-crown-orm.rgba',np.uint8).reshape(768,768,4)[128:640,128:640,1].astype(float)/255
results=[]
for l in range(6):
 f=2**l;s=512//f;nr=n.reshape(s,f,s,f,3).mean((1,3));rr=r.reshape(s,f,s,f).mean((1,3));R=np.clip(np.linalg.norm(nr,axis=-1),1e-12,1);v=.25*(1-R*R)/(3*R-R**3);z=rr if l==0 else np.sqrt(rr*rr+np.minimum(2*v,.04));a=np.fromfile(p/('native-cpu-crop-L'+str(l)+'.f32'),'<f4').reshape(s,s);e=np.abs(a-z)
 results.append({'level':l,'texels':a.size,'maximumAbsError':float(e.max()),'meanAbsError':float(e.mean()),'passFloatTolerance':float(e.max())<=3e-6,'mip0RoundtripByteExact':bool(np.array_equal(np.rint(a*255).astype('uint8'),np.rint(rr*255).astype('uint8'))) if l==0 else None})
neg=[]
for name,args in [('bad_extent',['768','128','511','2']),('bad_source',['767','128','512','2']),('bad_level',['768','128','512','22'])]:
 q=subprocess.run([str(p/'filament-equation-cpu'),str(p/'rail-crown-normal.rgba'),str(p/'rail-crown-orm.rgba'),*args,str(p/'negative.f32')],capture_output=True);neg.append({'id':name,'exit':q.returncode,'rejected':q.returncode!=0})
out={'scope':'native C++ mathematical source equation port, actual source tool binary blocked by GLIBC; exact crop no resize','results':results,'negative':neg}
Path('native-equation-proof.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
