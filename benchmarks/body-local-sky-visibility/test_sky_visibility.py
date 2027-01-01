"""Run with blender -b --factory-startup --python test_visibility.py."""
import os,sys,numpy as np,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from local_sky_visibility import bake
def mk(k,g,p,n,i,protected=None):
    return dict(key=k,group=g,p=p,norm=[n]*len(p),i=i,protected=[False]*len(p) if protected is None else protected,radius=.15)
floor=mk('floor','rigid',[(0,0,0),(.2,0,0),(0,0,.2),(.2,0,.2)],(0,1,0),[(0,2,1),(1,2,3)],[False,False,True,False])
wall=mk('wall','rigid',[(.025,0,-.2),(.025,.25,-.2),(.025,0,.4),(.025,.25,.4)],(-1,0,0),[(0,2,1),(1,2,3)])
a,ra=bake([floor],{"rigid"});assert (a['floor']==0).all()
b,rb=bake([floor,wall],{"rigid"});assert (b['floor'][0]>0).all() and b['floor'][0,0]!=b['floor'][0,1] and (b['floor'][1:]==0).all()
c,rc=bake([floor,{**wall,'group':'moving'}],{'rigid'});assert np.array_equal(c['floor'],a['floor'])
d,rd=bake([floor,wall],{"rigid"});assert all(np.array_equal(b[k],d[k]) for k in b) and rb==rd
bad=[[],[dict(floor,protected=[0,0,0,0])],[dict(floor,i=[[0,1,5]])],[floor,dict(wall,key='floor')],[dict(floor,radius=.00001)]]
for v in bad:
    try: bake(v,{"rigid"})
    except ValueError: pass
    else: raise AssertionError("invalid input passed")
print(json.dumps(dict(plane=a['floor'].tolist(),corner=b['floor'].tolist(),separate=c['floor'].tolist(),repeat=True,rejected=len(bad),nativeBvh=True)))
