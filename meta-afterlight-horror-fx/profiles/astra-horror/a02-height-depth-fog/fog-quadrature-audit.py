import numpy as np,json,pathlib
p=pathlib.Path('.')
def sm(a,b,x):f=np.clip((x-a)/(b-a),0,1);return f*f*(3-2*f)
def rho(q):
 h=np.maximum(0,q[:,1]-.225);out=.00165+.026*np.exp(-h/1.06)*(1-sm(31,48,-q[:,2]))+.042*(1-sm(4,19,np.abs(q[:,2]+29)))*np.exp(-h/1.42)+.006*sm(26,76,-q[:,2])
 for z,y in zip([-33.8,-44.8,-56.1,-70.1],[.9,4.7,10,16.2]):out+=(1-sm(1,10,np.abs(q[:,2]-z)))*(1-sm(.3,4.8,np.abs(q[:,1]-y)))*.020
 return out
eye=np.array([.2,1.48,8.45]);r=[]
for z in [-10,-20,-30,-40,-50,-60,-75,-85]:
 for y in [.3,1,3,6,9,12,16,20]:
  b=np.array([0.,y,z]);d=b-eye;L=np.linalg.norm(d);tau=[rho(eye+(np.arange(n)[:,None]+.5)/n*d).mean()*L for n in [8,12,16,1024]];r.append({'endpoint':b.tolist(),'tau':tau,'extinction8AbsError':abs((1-np.exp(-tau[0]))-(1-np.exp(-tau[3])))})
out={'rays':len(r),'meanExtinctionAbsError8':float(np.mean([x['extinction8AbsError']for x in r])),'maxExtinctionAbsError8':max(x['extinction8AbsError']for x in r),'comparison':'8,12,16 midpoint CPU integral versus independent dense 1024 sample reference; near branch analytic','raw':r}
assert out['maxExtinctionAbsError8']<.012
(p/'fog-quadrature-audit.json').write_text(json.dumps(out,indent=2));print(out['rays'],out['meanExtinctionAbsError8'],out['maxExtinctionAbsError8'])
