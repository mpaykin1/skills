import unittest,numpy as np
from silhouette_warp import ShapeWarp,silhouette_metrics
class WarpTests(unittest.TestCase):
 def test_identity(self):
  P=np.array([[0,0,0],[.1,.3,.2],[.5,1.,-.2]])
  w=ShapeWarp([0,.5,1],[0,.5,1],[1]*3,[1]*3,[]);np.testing.assert_allclose(w(P),P,atol=1e-12);np.testing.assert_allclose(w.derivative(P),np.repeat(np.eye(3)[None],len(P),axis=0),atol=1e-12)
 def test_vary_head_and_body_without_topology(self):
  p=np.array([[.13,.1,-.12],[.18,.4,.23],[.1,.95,.09]])
  w=ShapeWarp([0,.5,1],[0,.6,1.2],[1,1.1,1.25],[1,1.4,.8],[{'center':[.1,.7,.1],'radii':[.2,.2,.15],'scale':[1.1,1,.9]}])
  h=w(p);m=silhouette_metrics(p,h);self.assertEqual(h.shape,p.shape);self.assertTrue(np.all(np.linalg.det(w.derivative(p))>0));self.assertGreater(m['normalizedHeightMedianDisplacement'],.05)
  J=w.derivative(p);d=1e-6
  for k in range(3):
   v=np.eye(3)[k]*d;np.testing.assert_allclose(J[:,:,k],(w(p+v)-w(p-v))/(2*d),atol=1e-6)
 def test_normals_follow_transformed_tangent(self):
  w=ShapeWarp([0,.5,1],[0,.5,1],[1,2,1],[1,1,2],[]);p=np.array([[.2,.4,.1]])
  J=w.derivative(p)[0];n,det=w.transform_normals(p,[[0,0,1]]);self.assertAlmostEqual(float(n[0]@J[:,1]),0,10);self.assertAlmostEqual(np.linalg.norm(n[0]),1,10)
 def test_fail_reversal(self):
  with self.assertRaises(ValueError):ShapeWarp([0,.5,1],[0,.8,.7],[1]*3,[1]*3,[])
if __name__=='__main__':unittest.main(verbosity=2)
