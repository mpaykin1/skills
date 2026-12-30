import unittest
import numpy as np
from scipy.spatial.transform import Rotation as R
from rig_transfer import *
from triangle_contact import crossing

class RigTransferTest(unittest.TestCase):
 def test_weld_map_preserves_original_order(self):
  v=np.array([[0,0,0],[1,0,0],[0,1,0],[0,0,0],[1,1,0.]],float);f=np.array([[0,1,2],[3,2,4]],int)
  p,T,inv=weld_surface(v,f);self.assertEqual(len(p),4);np.testing.assert_array_equal(p[inv],v);np.testing.assert_array_equal(p[T],v[f]);self.assertEqual(inv[0],inv[3])
 def test_skin_sum_and_tiny_graph(self):
  p=np.array([[0,0,0],[.2,0,0],[.2,.2,0],[0,.2,0],[0,.4,0],[.2,.4,0]])
  f=np.array([[0,1,2],[0,2,3],[3,2,5],[3,5,4]])
  a=np.array([[0,0,0],[0,.2,0]]);b=np.array([[0,.2,0],[0,.4,0]])
  W=harmonic_skin(p,f,a,b,np.ones((6,2),bool),3);j,w=top_four(W);self.assertTrue(np.allclose(w.sum(1),1));self.assertEqual(j.shape,(6,4))
  with self.assertRaises(ValueError):harmonic_skin(p,f,a,b)
 def test_unsupported_eligibility_fails(self):
  points=np.array([[0,0,0],[1,0,0],[0,1,0]]);F=[[0,1,2]];a=[[0,0,0]];b=[[1,0,0]]
  with self.assertRaises(ValueError):harmonic_skin(points,F,a,b,[[1],[0],[1]])
 def test_quant_exact_integer_sum_both(self):
  W=np.array([[.1,.2,.3,.4],[1,0,0,0],[.25,.25,.25,.25]],float)
  for bits in [8,16]:
   x=normalized_unsigned(W,bits);m=(1<<bits)-1;np.testing.assert_array_equal(x.sum(1),m);self.assertLessEqual(abs(x/m-W).max(),1/m+1e-12);np.testing.assert_array_equal(x,normalized_unsigned(W,bits))
  with self.assertRaises(ValueError):normalized_unsigned([[-1,1,1,0]],8)
 def test_donor_axis_and_actual_angle_delta(self):
  a=R.from_euler('z',30,degrees=True).as_matrix();b=R.from_euler('x',20,degrees=True).as_matrix();d=R.from_euler('y',12,degrees=True).as_matrix();c=b@d
  np.testing.assert_allclose(rebase_donor_world(a,b,b),a,atol=1e-12);np.testing.assert_allclose(rebase_donor_world(a,b,c),a@d,atol=1e-12)
  with self.assertRaises(ValueError):rebase_donor_world(np.diag([-1,1,1]),b,c)
 def test_ik_neutral_and_unreachable(self):
  d=np.sqrt(2+2*np.cos(np.deg2rad(9)));h=np.array([0.,d,0]);a=np.array([0.,0,0]);k=neutral_ik(h,a,1,1,[1,0,0])
  self.assertAlmostEqual(np.linalg.norm(h-k),1,10);self.assertAlmostEqual(np.linalg.norm(k-a),1,10);self.assertAlmostEqual(knee_flex(h,k,a),9,9)
  with self.assertRaises(ValueError):neutral_ik([0,3,0],[0,0,0],1,1,[1,0,0])
 def test_skin_exact_rest_and_motion(self):
  p=np.array([[0.,0,0],[1,0,0]]);j=np.zeros((2,4),int);w=np.array([[1.,0,0,0],[1,0,0,0]]);M=np.array([np.eye(4)])
  np.testing.assert_array_equal(skin_vertices(p,j,w,M),p);M[0,0,3]=2;np.testing.assert_array_equal(skin_vertices(p,j,w,M),p+[2,0,0])
 def test_local_weight_repair(self):
  p=np.array([[0,0,0],[.01,0,0],[0,.01,0],[0,0,.005],[.01,0,.005],[0,.01,.005],[1,1,0]],float);f=np.array([[0,1,2],[3,4,5]]);w=np.array([[1,0],[.9,.1],[1,0],[.2,.8],[.3,.7],[0,1],[0,1]],float)
  out=repair_contact_weights(p,f,w,[[0,1]],.03,True);np.testing.assert_array_equal(out[:6],np.repeat(out[0,None],6,axis=0));np.testing.assert_array_equal(out[-1],w[-1]);self.assertTrue(np.allclose(out.sum(1),1))
 def test_frozen_stream_guard(self):
  q={'jpeg':b'a','positions':b'b'};assert_frozen_streams(q,dict(q))
  with self.assertRaises(ValueError):assert_frozen_streams(q,dict(q,positions=b'c'))
 def test_actual_triangle_narrowphase(self):
  A=np.array([[0,0,0],[1,0,0],[0,1,0.]])
  self.assertEqual(crossing(A,[[.3,.3,-1],[.3,.3,1],[.5,.3,-1]])[0],'crossing')
  self.assertEqual(crossing(A,[[.3,.3,1],[.3,.3,2],[.5,.3,1]])[0],'separated')
  self.assertEqual(crossing(A,[[0,0,0],[-1,.3,0],[0,-1,0]])[0],'coplanarTouchOrSeparated')
  self.assertEqual(crossing(A,[[.1,.1,0],[.5,.1,0],[.1,.5,0]])[0],'coplanarAreaOverlap')
  self.assertEqual(crossing(A,[[2,2,0],[3,2,0],[2,3,0]])[0],'coplanarTouchOrSeparated')
 def test_degenerate_triangle_not_pass(self):
  self.assertEqual(crossing([[0,0,0],[1,0,0],[2,0,0]],[[0,0,0],[1,1,0],[0,1,0]])[0],'degenerate')

if __name__=='__main__':unittest.main(verbosity=2)
