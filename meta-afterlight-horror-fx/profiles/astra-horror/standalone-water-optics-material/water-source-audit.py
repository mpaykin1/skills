import json,hashlib,re
from pathlib import Path
import numpy as np
base=Path('../drowned-city-reference-round5');files=['architecture-reference.mjs','art-kit.source.js','entry-head.mjs','entry-tail.mjs','surface-forge.mjs','weathered-materials.mjs','material-detail-v2.mjs','prop-weathering.mjs','worker.mjs','build.py']
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
same={n:{'old':sha(base/n),'new':sha(n),'exact':sha(base/n)==sha(n)}for n in files}
s=Path('water-optics.mjs').read_text();old=(base/'water-optics.mjs').read_text();geometry=re.search(r'PlaneGeometry\(([^)]+)\)',s).group(1);oldgeom=re.search(r'PlaneGeometry\(([^)]+)\)',old).group(1)
# Approximate analytical CPU sample of the same wave packet grammar, excluding rain/contact and screen footprint.
# GPU sin/hash rounding differs and no infinite non-repeat guarantee. Native normal frames remain independent evidence.
N=301;step=.045;x,z=np.meshgrid((np.arange(N)-N/2)*step,(np.arange(N)-N/2)*step)
def fract(x):return x-np.floor(x)
def noise(x,z,co=(127.1,311.7)):
 i,j=np.floor(x),np.floor(z);u,v=fract(x),fract(z);u=u*u*(3-2*u);v=v*v*(3-2*v)
 H=lambda a,b:fract(np.sin(a*co[0]+b*co[1])*43758.5453)
 a=H(i,j)*(1-u)+H(i+1,j)*u;b=H(i,j+1)*(1-u)+H(i+1,j+1)*u
 return a*(1-v)+b*v
wn=lambda x,z:noise(x,z,(103.7,299.1))
def metrics(g):
 g=g-np.mean(g);ac=[];rng=np.arange(11,90,3)
 for d in rng:
  for dx,dz in [(d,0),(0,d),(d,d),(d,-d)]:
   xx0=max(0,-dx);xx1=min(N,N-dx);zz0=max(0,-dz);zz1=min(N,N-dz)
   a=g[zz0:zz1,xx0:xx1];b=g[zz0+dz:zz1+dz,xx0+dx:xx1+dx]
   ac.append(float(np.sum(a*b)/max(1e-12,np.sqrt(np.sum(a*a)*np.sum(b*b)))))
 fft=np.abs(np.fft.fft2(g))**2;fft[0,0]=0
 return {'nonlocalShiftSamples':len(ac),'maxAbsCorrelation':float(max(abs(v)for v in ac)),'meanAbsCorrelation':float(np.mean(np.abs(ac))),'topSpectralPeakPowerFraction':float(fft.max()/fft.sum()),'scope':'analytical finite grid .045m; not a GPU or art similarity score'}
low=[(.29,.957,3.91,5.08,.71,.0039,'a'),(-.61,.792,5.63,6.45,2.4,.0027,'b'),(.86,.51,8.27,8.90,-1.65,.0019,'a'),(-.91,.414,11.4,10.42,4.3,.0012,'b'),(.48,-.877,15.31,12.25,.32,.0008,'c')]
hi=[(.12,.993,22.7,15.12,0,.00110,'e0'),(.48,.877,31.4,17.82,2.71,.00089,'e1'),(-.34,.940,37.9,19.42,4.18,.00075,'e2'),(.84,.543,47.2,21.84,-1.30,.00055,'e0'),(-.73,.684,58.6,24.34,.75,.00047,'e1'),(.35,-.937,71.1,27.13,3.4,.00032,'e2'),(-.52,-.854,87.9,30.36,-2.1,.00022,'e0')]
def field(t):
 qx=x+.36*(wn(x*.29+11,z*.29+3)-.5);qz=z+.26*(wn(x*.34-7,z*.34+19)-.5)
 env={'a':.55+.45*wn(x*.61+5,z*.61+5),'b':.51+.49*wn(x*.49-17,z*.49-17),'c':.70,'e0':.42+.58*noise(x*.77+5.1,z*.77-6.2),'e1':.42+.58*noise(x*.93-10,z*.93+13),'e2':.40+.60*noise(x*1.27+3,z*1.27+23)}
 ph=2.2*noise(x*.51+13,z*.51+13);phscale=[1,-.7,.4,1,-.37,.6,.3];gx=np.zeros_like(x);gz=np.zeros_like(x)
 for i,(dx,dz,k,w,p,A,e) in enumerate(low+hi):
  phase=p+(ph*phscale[i-len(low)] if i>=len(low) else 0)
  q=A*env[e]*k*np.cos((qx*dx+qz*dz)*k-t*w+phase);gx+=q*dx;gz+=q*dz
 return gx,gz
def oldfield(t):
 gx=np.zeros_like(x);gz=np.zeros_like(x);blend=.48+.52*noise(x*.72,z*.72)
 for dx,dz,k,w,p,A,E in [(.91,.414,4.28,4.72,0,.0053,1),(-.37,.929,6.81,6.93,1.7,.0035,1),(.71,-.704,10.5,9.5,-2.4,.0024,1),(.23,.973,26.8,15.4,blend*3,.0017,blend),(.85,-.527,44.1,21.2,1.7*blend,.00115,blend),(-.58,.815,63.9,26.7,0,.0009,blend)]:
  q=A*E*k*np.cos((x*dx+z*dz)*k-t*w+p);gx+=q*dx;gz+=q*dz
 return gx,gz
disp=[]
for _,_,k,w,_,a,_ in low+hi:
 physical=np.sqrt((9.81*k+.000073*k**3)*np.tanh(k*.18));disp.append({'k_rad_per_m':k,'omega_authored':w,'omega_shallow_capillary_approx':float(physical),'relative_error':float(abs(w-physical)/physical),'amplitudeM':a})
result={'scope':'only independent water optical source changed','exactUnrelatedSourceFiles':same,'restPlaneGeometry':geometry,'sameRestGeometry':geometry==oldgeom,'baseWaterSourceSHA256':sha(base/'water-optics.mjs'),'newWaterSourceSHA256':sha('water-optics.mjs'),'lowDisplacementBoundM':sum(v[5]for v in low),'waterLevelM':.225,'dispersionApprox':disp,'analyticalFieldDiagnostics':[]}
for t in [1.15,2.45,4.05]:
 a,b=oldfield(t);c,d=field(t);result['analyticalFieldDiagnostics'].append({'time':t,'R5_x':metrics(a),'R5_z':metrics(b),'candidate_x':metrics(c),'candidate_z':metrics(d)})
json.dump(result,open('water-source-audit.json','w'),indent=2)
print('unchanged source',all(v['exact']for v in same.values()),'geometry',geometry,'height bound',result['lowDisplacementBoundM'])
for q in result['analyticalFieldDiagnostics']:print(q['time'],q['R5_x']['meanAbsCorrelation'],q['candidate_x']['meanAbsCorrelation'],q['R5_z']['meanAbsCorrelation'],q['candidate_z']['meanAbsCorrelation'])
