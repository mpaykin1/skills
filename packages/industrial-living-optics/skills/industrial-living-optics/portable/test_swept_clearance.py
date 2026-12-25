import unittest
from swept_clearance import sweep_aabb,route_hits
class Sweep(unittest.TestCase):
 def test_crossing_clear_endpoints(self):self.assertAlmostEqual(sweep_aabb((-6,0,0),(6,0,0),(1,1,2),(-1,-1,-1),(1,1,1)),1/3,places=6)
 def test_reverse(self):self.assertIsNotNone(sweep_aabb((6,0,0),(-6,0,0),(1,1,2),(-1,-1,-1),(1,1,1)))
 def test_clear_side(self):self.assertIsNone(sweep_aabb((-6,0,4),(6,0,4),(1,1,2),(-1,-1,-1),(1,1,1)))
 def test_above_clear(self):self.assertIsNone(sweep_aabb((-6,8,0),(6,8,0),(1,1,2),(-1,-1,-1),(1,1,1)))
 def test_touch_is_allowed(self):self.assertIsNone(sweep_aabb((-6,0,3),(6,0,3),(1,1,2),(-1,-1,-1),(1,1,1)))
 def test_stationary_inside(self):self.assertEqual(sweep_aabb((0,0,0),(0,0,0),(1,1,2),(-1,-1,-1),(1,1,1)),0)
 def test_open_door(self):
  walls=[{"id":"left","low":(-5,-1,-1),"high":(-2,4,1)},{"id":"right","low":(2,-1,-1),"high":(5,4,1)}]
  self.assertEqual(route_hits([(0,0,-5),(0,0,5)],(1,1,2),walls),[])
 def test_invalid(self):self.assertRaises(ValueError,sweep_aabb,(float("nan"),0,0),(0,0,0),(1,1,1),(-1,-1,-1),(1,1,1))
if __name__=="__main__":unittest.main()
