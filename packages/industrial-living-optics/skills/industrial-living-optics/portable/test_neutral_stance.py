import unittest,math
from neutral_stance import audit_pose,knee_flex
def leg(deg,planted=True):
 # synthetic definition: thigh straight, shin flexed by specified angle.
 return {"hip":[0,1,0],"knee":[0,.5,0],"ankle":[0,.5-.5*math.cos(math.radians(deg)),.5*math.sin(math.radians(deg))],"planted":planted}
class Stance(unittest.TestCase):
 def test_upright(self):self.assertEqual(audit_pose({"mode":"idle","legs":[leg(8),leg(12)],"hyperextended":False})["errors"],[])
 def test_both_bent(self):self.assertTrue(audit_pose({"mode":"standing","legs":[leg(40),leg(42)],"hyperextended":False})["errors"])
 def test_support_unplanted(self):self.assertTrue(audit_pose({"mode":"idle","legs":[leg(8,False),leg(19)],"hyperextended":False})["errors"])
 def test_non_support_limit(self):self.assertTrue(audit_pose({"mode":"idle","legs":[leg(8),leg(35)],"hyperextended":False})["errors"])
 def test_deliberate_sit(self):self.assertEqual(audit_pose({"mode":"sit","legs":[leg(90),leg(100)],"authored_action_verified":True})["errors"],[])
 def test_fake_crouch_exemption(self):self.assertTrue(audit_pose({"mode":"crouch","legs":[leg(90),leg(90)]})["errors"])
 def test_unknown(self):self.assertTrue(audit_pose({"mode":"unknown","legs":[leg(8),leg(8)]})["errors"])
if __name__=="__main__":unittest.main()
