import unittest
from model_policy import choose_live
class Tests(unittest.TestCase):
  def test_highest(self): self.assertEqual(choose_live(['strong','lower']),{'status':'attempt','model':'strong'})
  def test_unsupported(self): self.assertEqual(choose_live(['strong','lower'],{'strong':'unsupported'})['model'],'lower')
  def test_quota_not_evaded(self): self.assertEqual(choose_live(['strong','lower'],{'strong':'quota'})['status'],'blocked')
  def test_pinned_is_respected(self): self.assertEqual(choose_live(['strong','lower'],{'strong':'unsupported'},pinned='strong')['status'],'blocked')
  def test_call_not_result(self):
    self.assertEqual(choose_live(['strong'],{'strong':'started'})['status'],'in-use')
    self.assertEqual(choose_live(['strong','lower'],{'strong':'ambiguous'})['status'],'blocked')
if __name__=='__main__':unittest.main()
