import unittest,numpy as np
from contact_shape_guard import preserve_contact_shape
from silhouette_warp import ShapeWarp
class ContactShapeTests(unittest.TestCase):
 def test_shared_core_and_unaffected(self):
  p=np.array([[0,.25,0],[.015,.25,0],[0,.26,0],[0,.25,.004],[.015,.25,.004],[0,.26,.004],[.5,.8,.2]])
  F=np.array([[0,1,2],[3,4,5]]);w=ShapeWarp([0,.5,1],[0,.6,1],[1,1.1,1],[1,1.15,1],[]);a=w(p);J=w.derivative(p);x,j,r=preserve_contact_shape(p,F,a,J,[[0,1]],radius=.075,affine_step=.0625,position_grid=2**-16)
  self.assertTrue(r['commonAffineCoreVerified']);self.assertTrue((np.linalg.det(j)>0).all());np.testing.assert_allclose(x[-1],a[-1],atol=1e-12)
  np.testing.assert_allclose(x[1]-x[0],x[4]-x[3],atol=1e-12)
 def test_fail_local_fold(self):
  p=np.array([[0,0,0],[.1,0,0],[0,.1,0],[0,0,.01],[.1,0,.01],[0,.1,.01]]);F=np.array([[0,1,2],[3,4,5]]);j=np.repeat(np.diag([-1,1,1])[None],6,axis=0)
  with self.assertRaises(ValueError):preserve_contact_shape(p,F,p,j,[[0,1]],radius=.2,affine_step=.0625,position_grid=2**-16)
if __name__=='__main__':unittest.main(verbosity=2)
