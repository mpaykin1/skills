from pathlib import Path
import subprocess,tempfile,json,sys,numpy as np,collections
p=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as d:
 d=Path(d);exe=d/'clip'
 subprocess.run(['g++','-O2','-std=c++17','-I',str(p/'upstream/include'),str(p/'clip-fracture.cpp'),*(str(q)for q in (p/'upstream/src').glob('*.cpp')),'-o',str(exe)],check=True)
 plans=[{'id':i,'district':0,'mode':1,'vertical':i%2==0,'count':3,'extent':2.,'standoff':.3,'zoneNormal':[0.,0.,1.],'hit':{'position':[i*5.,2.,0.]}} for i in range(5)]
 g=[{'id':i,'scale':2/(3.57 if i%2==0 else 3.15),'source':'synthetic rail'} for i in range(5)]
 v={'checks':[{'id':i,'groundPixels':30}for i in range(5)]}
 for file,obj in [('p',plans),('g',g),('v',v)]: (d/file).write_text(json.dumps(obj))
 subprocess.run([sys.executable,str(p/'generate-housing.py'),'--plans',str(d/'p'),'--geometry',str(d/'g'),'--visibility',str(d/'v'),'--clipper',str(exe),'--out',str(d/'out')],check=True)
 a=json.loads((d/'out').read_text());assert len(a)>=16 and {r['recipe']for r in a}==set(range(5))
 for r in a:
  vv=np.array(r['V']);ff=np.array(r['F']);edges=collections.Counter(tuple(sorted((f[i],f[(i+1)%3])))for f in ff for i in range(3));assert set(edges.values())=={2}
  T=vv[ff];vol=np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])).sum()/6;assert vol>0
  assert np.isfinite(vv).all()
 print(json.dumps({'fixture':'original synthetic five recipe alternating signs','closedVolumes':len(a),'allFiveRecipes':True,'upstreamNativeClipperPositiveNegativeFixtures':True}))
