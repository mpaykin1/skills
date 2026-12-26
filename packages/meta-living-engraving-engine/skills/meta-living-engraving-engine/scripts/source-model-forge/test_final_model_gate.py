import unittest
from final_model_gate import audit
GOOD=dict(id='house-A',kind='house',role='final',source_sha256='a'*64,provenance='CLEARED',construction='source building assembly',fallback_primitive=False,native_geometry=True,triangles=12500,source_route='derived_master',semantic_parts=['wall','window','roof'],visual_checks=3,atlas_readback=True)
class Gate(unittest.TestCase):
    def test_valid(self):self.assertTrue(audit([GOOD])['pass'])
    def test_box(self):self.assertFalse(audit([dict(GOOD,construction='box')])['pass'])
    def test_fallback(self):self.assertFalse(audit([dict(GOOD,fallback_primitive=True)])['pass'])
    def test_provenance(self):self.assertFalse(audit([dict(GOOD,provenance='UNKNOWN')])['pass'])
    def test_missing_views(self):self.assertFalse(audit([dict(GOOD,visual_checks=1)])['pass'])
    def test_sha(self):self.assertFalse(audit([dict(GOOD,source_sha256='')])['pass'])
    def test_atlas(self):self.assertFalse(audit([dict(GOOD,atlas_readback=False)])['pass'])
    def test_single_shell(self):self.assertTrue(audit([dict(GOOD,semantic_parts=['shell'],sculpted_silhouette_verified=True)])['pass'])
    def test_simple_thing(self):self.assertFalse(audit([dict(GOOD,semantic_parts=['box'])])['pass'])
    def test_functional_child(self):self.assertTrue(audit([dict(role='functional_child',parent_verified=True)])['pass'])
    def test_visible_fake_collider(self):self.assertFalse(audit([dict(role='invisible_collider',visible=True)])['pass'])
    def test_invisible_collider(self):self.assertTrue(audit([dict(role='invisible_collider',visible=False)])['pass'])
    def test_empty(self):self.assertFalse(audit([])['pass'])
if __name__=='__main__':unittest.main()
