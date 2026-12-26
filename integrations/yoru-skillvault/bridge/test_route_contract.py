import unittest
from route_contract import plan, feedback, motion_diagnostics
class Gate(unittest.TestCase):
 def test_route(self):
  self.assertEqual(plan('street-lantern','a'*64,'owner-projects')['stage'],'planned_not_executed')
  for category in ['house','castle','mechanism','tree','vehicle','monster','titan','character','horror-interior']:self.assertEqual(plan(category,'a'*64,'license-cleared')['stage'],'planned_not_executed')
  with self.assertRaises(PermissionError):plan('street-lantern','a'*64,'unknown')
  with self.assertRaises(ValueError):plan('street-lantern','bad','owner-projects')
  with self.assertRaises(ValueError):plan('unknown','a'*64,'owner-projects')
  with self.assertRaises(ValueError):plan('character','a'*64,'owner-projects','invented')
 def test_feedback(self):
  f=feedback('proportions',{'passed':False},'placement');self.assertFalse(f['allow_delivery']);self.assertIn('Precision Guard',f['owner'])
  self.assertEqual(feedback('silhouette',{'iou':.9},'post-pack')['owner'],'Atlas Lithium')
  with self.assertRaises(ValueError):feedback('unmapped',{'fail':True},'world')
  with self.assertRaises(ValueError):feedback('contact',{},'world')
 def test_motion(self):
  self.assertFalse(motion_diagnostics(['No issues found.'])['full_motion_acceptance'])
  self.assertEqual(motion_diagnostics(['FOOT SLIDE (L): 0.02'])['status'],'HOLD_NATIVE_MOTION_REVIEW')
if __name__=='__main__':unittest.main()
