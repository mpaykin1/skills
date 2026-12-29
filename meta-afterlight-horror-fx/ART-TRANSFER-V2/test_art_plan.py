import unittest,json
from pathlib import Path
from art_plan import plan
class Test(unittest.TestCase):
 def test_inventory(self):
  data=json.loads(Path('registry.json').read_text());f=data['features'];self.assertEqual(len(f),100);self.assertEqual(len({x['id'] for x in f}),100);self.assertEqual(sum(x['status']=='SOURCE_MARKER_PRESENT' for x in f),76)
 def test_scope(self):
  p=plan(['architecture','interior']); sel={x['id'] for x in p['selected']};self.assertIn('ART16',sel);self.assertNotIn('ART43',sel);self.assertEqual(p['verified_transfers'],0)
 def test_water(self):
  p=plan(['water']);sel={x['id'] for x in p['selected']};self.assertIn('ART40',sel);self.assertNotIn('ART50',sel)
 def test_protected(self):
  self.assertNotIn('ART06',{x['id'] for x in plan(['outdoor'],['ART06'])['selected']})
 def test_invalid(self):
  for tags in ([],['unknown'],['water','unknown']):
   with self.assertRaises(ValueError):plan(tags)
 def test_identity(self):
  inv=json.loads(Path('source_inventory.json').read_text());self.assertEqual(len(inv),4);self.assertEqual(inv['a1']['worker_sha256'],inv['a3']['worker_sha256']);self.assertEqual(inv['a3']['worker_sha256'],inv['a4']['worker_sha256']);self.assertNotEqual(inv['a2']['worker_sha256'],inv['a1']['worker_sha256'])
 def test_no_false_pass(self):
  for tags in (['architecture'],['water'],['machine'],['creature']):
   p=plan(tags);self.assertEqual(p['verified_transfers'],0);self.assertTrue(all(x['disposition']=='PLAN_ONLY' for x in p['selected']))
if __name__=='__main__':unittest.main()
