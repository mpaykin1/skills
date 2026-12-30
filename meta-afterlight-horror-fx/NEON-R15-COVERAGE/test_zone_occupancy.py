import unittest
from zone_occupancy import quotas, verified_zone_candidates
class T(unittest.TestCase):
 def test_per_district_not_global(self):
  self.assertEqual([r['additional'] for r in quotas([{'district':0,'eligibleZones':10,'occupiedZones':4},{'district':1,'eligibleZones':5,'occupiedZones':5}])],[5,0])
 def test_visible_and_contact(self):
  p=[{'id':i,'district':1,'zone':[i,0]}for i in range(3)]
  self.assertEqual(verified_zone_candidates(p,{0:6,1:0,2:8},{0:0,1:0,2:1}),p[:1])
 def test_duplicate(self):
  p=[{'id':1,'district':1,'zone':[0,0]},{'id':2,'district':1,'zone':[0,0]}]
  with self.assertRaises(ValueError):verified_zone_candidates(p,{}, {})
 def test_missing_receipt(self):
  self.assertEqual(verified_zone_candidates([{'id':1,'district':1,'zone':[0,0]}],{1:8},{}),[])
if __name__=='__main__':unittest.main()
