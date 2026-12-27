from pathlib import Path
import json,numpy as np,hashlib
from PIL import Image
p=Path('private');gate=json.load(open('gate.json'))
# Direct CPU evaluation of the actual Three GGX direct specular terms, with source normalScale.
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-12)
def mean(a,f):
 h,w=a.shape[:2];tail=a.shape[2:];assert h%f==0 and w%f==0
 return a.reshape(h//f,f,w//f,f,*tail).mean(axis=(1,3))
def vmf(average_normal):
 r=np.clip(np.linalg.norm(average_normal,axis=-1),1e-10,1.0)
 variance=np.zeros_like(r);m=r<1-1e-12;rv=r[m]
 variance[m]=.25*(1-rv*rv)/(3*rv-rv**3)
 return np.minimum(2*variance,.2**2)
def fresnel(f0,lh):return f0+(1-f0)*(1-lh)**5
def direct_spec(n,r,m,f0,L,V): 
 H=(L+V)/np.linalg.norm(L+V);nh=np.clip(n@H,0,1);nv=np.clip(n@V,1e-5,1);nl=np.clip(n@L,0,1);lh=np.clip(L@H,0,1)
 alpha=np.maximum(r,.0525)**2; a2=alpha*alpha
 D=a2/(np.pi*(nh*nh*(a2-1)+1)**2)
 vis=.5/np.maximum(nl*np.sqrt(a2+(1-a2)*nv*nv)+nv*np.sqrt(a2+(1-a2)*nl*nl),1e-10)
 F=fresnel(f0,lh)
 return D*vis*F*nl
def read(role,k):return np.fromfile(p/(role+'-'+k+'.rgba'),np.uint8).reshape(768,768,4)
def stats(x):return {'min':float(np.min(x)),'median':float(np.median(x)),'max':float(np.max(x)),'mean':float(np.mean(x))}
def direction(deg,az):rad=np.deg2rad(deg);a=np.deg2rad(az);return np.array([np.sin(rad)*np.cos(a),np.sin(rad)*np.sin(a),np.cos(rad)])
roles={}
for role in gate['sourceRoles']:
 N=read(role,'normal');orm=read(role,'orm');C=read(role,'color')
 scale=.32 if role=='roof-glass' else .78
 n0=N[:,:,:3].astype(float)/127.5-1
 ns=n0.copy();ns[:,:,:2]*=scale;fineN=norm(ns);r0=orm[:,:,1].astype(float)/255
 metal=orm[:,:,2].astype(float)/255 if role!='roof-glass' else np.full(r0.shape,.08)
 colors=C[:,:,:3].astype(float)/255
 linear=np.where(colors<=.04045,colors/12.92,((colors+.055)/1.055)**2.4)
 # scalar luminance specular response; rail original m.color tint included; other roles dry normative F0.
 if role=='rail-crown':
  t=np.array([170,169,159])/255;t=np.where(t<=.04045,t/12.92,((t+.055)/1.055)**2.4);linear*=t
 lum=linear@np.array([.2126,.7152,.0722]);f0=.04*(1-metal)+lum*metal
 levels=[];states=[('dry',1.0),('wet',.60)] if role=='rail-crown' else [('dry',1.)]
 for level in gate['footprintLevels']:
  f=2**level;avg=mean(fineN,f);var=vmf(avg);coarseN=norm(mean(ns,f));cr=mean(r0,f);cf=mean(f0,f)
  # Tool equation directly fed perceptual roughness, and correct alpha-domain translation for Three.
  tool=np.minimum(1,np.sqrt(cr**2+var));alpha=np.minimum(1,(cr**4+var)**.25)
  rec={'level':level,'size':768//f,'normalResultant':stats(np.linalg.norm(avg,axis=-1)),'varianceAddAlphaSquared':stats(var),'directToolDelta':stats(tool-cr),'alphaDomainDelta':stats(alpha-cr),'states':{}}
  for state,wet in states:
   accum={m:[0.,0.,0.,0.] for m in ['baseline','tool-direct','alpha-domain','alpha-wet-aware']};perLight=[]
   for va in gate['viewAnglesDegrees']:
    V=direction(va,0)
    for la in gate['lightAnglesDegrees']:
     for az in [0,90]:
      L=direction(la,az);target=mean(direct_spec(fineN,r0*wet,metal,f0,L,V),f)
      options={'baseline':cr*wet,'tool-direct':tool*wet,'alpha-domain':alpha*wet,'alpha-wet-aware':np.minimum(1,((cr*wet)**4+var)**.25)}
      for method,rr in options.items():
       guess=direct_spec(coarseN,rr,mean(metal,f),cf,L,V);d=guess-target;ss=float(np.sum(d*d));den=float(np.sum(target*target));accum[method][0]+=ss;accum[method][1]+=den;accum[method][2]+=float(np.sum(np.abs(d)));accum[method][3]+=float(np.sum(np.abs(target)))
   ms={}
   for method,(ss,den,ab,t) in accum.items():ms[method]={'nrmse':float(np.sqrt(ss/max(den,1e-30))),'relativeMAE':ab/max(t,1e-30)}
   for method in ms:
    ms[method]['improvementPct']=(1-ms[method]['nrmse']/ms['baseline']['nrmse'])*100
   rec['states'][state]=ms
  levels.append(rec);print(role,level,[(state,round(ms['baseline']['nrmse'],6),round(ms['alpha-domain']['improvementPct'],2),round(ms['alpha-wet-aware']['improvementPct'],2),round(ms['tool-direct']['improvementPct'],2)) for state,ms in rec['states'].items()],flush=True)
 roles[role]={'sourceNormalScale':scale,'sourceRoughness':stats(r0),'sourceMetalness':stats(metal),'baseMapSha256':{k:hashlib.sha256((p/(role+'-'+k+'.rgba')).read_bytes()).hexdigest() for k in ['normal','orm','color']},'levels':levels}
# Compare direct native Filament tool on exact 512 crop separately.
r={'contract':gate,'roles':roles,'scope':'CPU direct reflection microfacet fixture with actual source maps; not source scene frames, not renderer parity','decision':{}}
for method in ['tool-direct','alpha-domain','alpha-wet-aware']:
 report={}
 for role,record in roles.items():
  values=[q['states'][state][method]['improvementPct'] for q in record['levels'] for state in q['states']]
  report[role]={'meanImprovementPct':float(np.mean(values)),'worstPct':min(values),'passes':float(np.mean(values))>=gate['requiredMeanNRMSEImprovementPercent'] and min(values)>=-gate['maximumPerLevelRegressionPercent']}
 r['decision'][method]=report
Path('cpu-proof.json').write_text(json.dumps(r,indent=2)+'\n');print(r['decision'])
