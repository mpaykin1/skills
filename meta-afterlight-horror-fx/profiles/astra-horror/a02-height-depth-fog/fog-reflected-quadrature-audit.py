import pathlib,numpy as np,json
p=pathlib.Path('.')
s=(p/'fog-quadrature-audit.py').read_text();ns={};exec(s[:s.index('eye=np.array')],ns);rho=ns['rho'];eye=np.array([.2,2*.225-1.48,8.45]);r=[]
for z in [-5,-10,-20,-30,-40,-60,-75]:
 for y in [.3,1,3,6,9,12,16,20]:
  b=np.array([0.,y,z]);d=b-eye;L=np.linalg.norm(d);x=[]
  for n in [8,1024]:
   pts=eye+(np.arange(n)[:,None]+.5)/n*d;pts[:,1]=.225+np.abs(pts[:,1]-.225);x.append(rho(pts).mean()*L)
  r.append({'endpoint':b.tolist(),'tau':x,'extinctionAbsError':abs((1-np.exp(-x[0]))-(1-np.exp(-x[1])))})
out={'rays':len(r),'meanError':float(np.mean([x['extinctionAbsError']for x in r])),'maxError':max(x['extinctionAbsError']for x in r),'status':'APPROXIMATION_LIMIT','scope':'Separate folded virtual reflection path, 8 vs 1024 midpoint samples. Cusp at water plane increases numerical error; not exact reflected radiometry. Future direct water adapter should split at waterline, integrate legs independently and avoid double count.','raw':r}
(p/'fog-reflected-quadrature-audit.json').write_text(json.dumps(out,indent=2));print(out['rays'],out['meanError'],out['maxError'])
