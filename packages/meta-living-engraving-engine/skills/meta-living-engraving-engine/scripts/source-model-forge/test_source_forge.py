import hashlib,json,tempfile,unittest,sys
from pathlib import Path
import numpy as np
from morph_glb import RECIPES,H,parse,pack,run,shape
class Check(unittest.TestCase):
 def test_real_source(self):
  src=SOURCE;raw=src.read_bytes();d,b=parse(raw);sha=H(raw)
  with tempfile.TemporaryDirectory() as tmp:
   paths=[]
   for name in RECIPES:
    out=Path(tmp)/(name+'.glb');p=run(src,out,name,sha);a=out.read_bytes()
    q=run(src,out,name,sha);self.assertEqual(a,out.read_bytes());self.assertEqual(p,q)
    nd,nb=parse(a);paths.append(H(nb))
    self.assertEqual(p['triangles'],144162);self.assertEqual(p['indices_uv_images_exact'],True)
    if name=='identity':self.assertEqual(nb,b)
   self.assertEqual(len(set(paths)),4)
   for bad in ['0'*64,'x']:
    with self.assertRaises(AssertionError):run(src,Path(tmp)/'bad.glb','identity',bad)
   for key,val in [('skins',[{}]),('animations',[{}]),('extensionsUsed',['EXT_meshopt_compression'])]:
    dd=json.loads(json.dumps(d));dd[key]=val;f=Path(tmp)/'in.glb';f.write_bytes(pack(dd,b))
    with self.assertRaises(AssertionError):run(f,Path(tmp)/'bad.glb','identity',H(f.read_bytes()))
   dd=json.loads(json.dumps(d));dd['nodes'][0]['translation']=[1,0,0];f.write_bytes(pack(dd,b))
   with self.assertRaises(AssertionError):run(f,Path(tmp)/'bad.glb','identity',H(f.read_bytes()))
 def test_positive_jacobian(self):
  y=np.linspace(-.6,.6,20001)
  for name,c in RECIPES.items():
   sx,sz,dx,dz=shape(y,c)
   self.assertTrue(np.all(sx*sz>.65));self.assertTrue(np.all(sx*sz<1.5))
   self.assertTrue(np.array_equal(sx[y<=-.33],np.ones_like(sx[y<=-.33])))
   self.assertTrue(np.array_equal(sz[y<=-.33],np.ones_like(sz[y<=-.33])))
if __name__=='__main__':
 SOURCE=Path(sys.argv.pop(1));unittest.main()
