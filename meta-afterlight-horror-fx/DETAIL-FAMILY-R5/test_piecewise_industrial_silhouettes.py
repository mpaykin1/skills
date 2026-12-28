import numpy as np, unittest
from piecewise_industrial_silhouettes import _mat,_hinge,generate_source_silhouette,silhouette_recipe

# Synthetic watertight cube only as a mathematical QA fixture. Not a delivered asset.
P=np.array([[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,2,-1],[1,2,-1],[1,2,1],[-1,2,1]],np.float32)
I=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]],np.uint32)
UV=(P[:,[0,2]]*.4+.5).astype(np.float32)
N=P-np.array([0,1,0],np.float32);N=(N/np.linalg.norm(N,axis=1)[:,None]).astype(np.float32)
FM=np.arange(len(I),dtype=np.int16)

class Tests(unittest.TestCase):
 def test_split_partition_and_material(self):
    r={'steps':[{'amplitude':.30,'offset':.75,'slopeX':.14,'slopeZ':.05}],'supportMaxY':.05}
    proof,q=generate_source_silhouette(P,I,N,UV,r,FM)
    self.assertEqual(proof['status'],'PASS');self.assertGreater(len(q['I']),len(I));self.assertEqual(proof['resultOpenEdges'],0)
    self.assertTrue(np.array_equal(q['faceMaterial'],FM[q['sourceFaceIds']]))
    self.assertTrue(proof['sourceUVOriginalCornersExact']);self.assertTrue(proof['foundationOriginalCornersExact'])
    self.assertLess(proof['rootCoverageMaxError'],1e-12)
 def test_composed_coordinate_shear(self):
    r={'steps':[{'axis':0,'amplitude':.25,'offset':.7,'slopeX':0.,'slopeZ':.04},{'axis':2,'amplitude':-.16,'offset':.88,'slopeX':.02,'slopeZ':0.}],'supportMaxY':.05}
    proof,q=generate_source_silhouette(P,I,N,UV,r)
    self.assertEqual(proof['status'],'PASS');self.assertEqual(proof['newUnexpectedOpenEdges'],0);self.assertAlmostEqual(proof['minimumHingeDeterminant'],1.)
 def test_near_plane_exact_vertices(self):
    # Plane passes exactly through two cube lower vertices. A safe support band
    # is protected. Split along the exact diagonal through upper vertices.
    r={'steps':[{'amplitude':.15,'offset':1.8,'slopeX':.2,'slopeZ':0.}],'supportMaxY':.01}
    p,q=generate_source_silhouette(P,I,N,UV,r)
    self.assertEqual(p['status'],'PASS');self.assertEqual(p['resultOpenEdges'],0)
 def test_original_open_edges_are_not_invented_holes(self):
    r={'steps':[{'amplitude':.20,'offset':.8,'slopeX':.12,'slopeZ':.03}],'supportMaxY':.05}
    p,q=generate_source_silhouette(P,I[2:],N,UV,r)
    self.assertEqual(p['status'],'PASS');self.assertGreater(p['sourceOpenEdges'],0);self.assertEqual(p['newUnexpectedOpenEdges'],0)
 def test_reject_noninvertible(self):
    with self.assertRaises(ValueError):_mat({'amplitude':-1,'offset':.5,'slopeX':0,'slopeZ':0})
 def test_reject_foundation(self):
    r={'steps':[{'amplitude':.2,'offset':-.01,'slopeX':0.,'slopeZ':0.}],'supportMaxY':.05}
    p,q=generate_source_silhouette(P,I,N,UV,r);self.assertEqual(p['status'],'HOLD');self.assertIsNone(q)
 def test_reject_excess_texture_distortion(self):
    r={'steps':[{'amplitude':1.5,'offset':.75,'slopeX':0.,'slopeZ':0.}],'supportMaxY':.05}
    p,q=generate_source_silhouette(P,I,N,UV,r);self.assertEqual(p['status'],'HOLD');self.assertIsNone(q)
 def test_seed_replay(self):
    for style in ['long-rise','low-sweep','asymmetric-crown']:
      self.assertEqual(silhouette_recipe(P,11,style),silhouette_recipe(P,11,style))
 def test_missing_attributes_fail(self):
    with self.assertRaises(ValueError):generate_source_silhouette(P,I,N,UV[:-1],silhouette_recipe(P,11,'long-rise'))
 def test_malformed_material_fail(self):
    with self.assertRaises(ValueError):generate_source_silhouette(P,I,N,UV,silhouette_recipe(P,11,'long-rise'),FM[:-1])

if __name__=='__main__':unittest.main()
