import copy,unittest,tempfile,json
from pathlib import Path
from unittest.mock import patch
from check_reference_standards import evaluate,digest,STANDARDS,IMAGE_KINDS
from PIL import Image
class Gate(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
  for n in ['a.html','freeze.json','presence.json','frame.png','v2.json','old.html']:(self.root/n).write_text(n)
  self.cat=json.loads(STANDARDS.read_text())
  for i,k in enumerate(sorted(IMAGE_KINDS)):Image.new('RGB',(80,48),(10+i*10,20,30)).save(self.root/(k+'.png'))
  self.ev=lambda n: {'path':n,'sha256':digest(self.root/n),'observation':'actual paired native observation'}
  self.m={'schema':1,'standard_catalog_sha256':digest(STANDARDS),'scene_id':'demo-scene','reviewer':'Independent visual reviewer','owner_scope':'review pending','artifact':self.ev('a.html'),'frozen_reference_contract':self.ev('freeze.json'),'owner_art_v2_manifest':self.ev('v2.json'),'feature_inventory':{f:{'state':'present','reason':'feature inspected and exists','evidence':self.ev('presence.json')} for f in self.cat['features']},'rule_reviews':[{'id':r['id'],'status':'observed-pass','observation':'defined negative and actual observation','artifact_sha256':self.ev('a.html')['sha256'],'evidence':{k:self.ev(k+'.png' if k in IMAGE_KINDS else 'frame.png') for k in r['required_evidence']}} for r in self.cat['rules']]}
  self.v2={'status':'READY_FOR_ART_REVIEW','artifact_sha256':self.ev('a.html')['sha256']}
 def tearDown(self):self.tmp.cleanup()
 def go(self):
  with patch('check_reference_standards.run_v2',return_value=self.v2):return evaluate(self.m,self.root)
 def test_all_rules(self):
  a=self.go();self.assertEqual(a['status'],'READY_FOR_SCOPED_OWNER_REVIEW');self.assertEqual(a['applicable_rules'],85);self.assertEqual(a['artistic_parity'],'NOT ESTABLISHED')
 def test_missing_rule(self):self.m['rule_reviews'].pop();self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_duplicate_rule(self):self.m['rule_reviews'].append(self.m['rule_reviews'][0]);self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_hash(self):self.m['standard_catalog_sha256']='x';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_artifact(self):self.m['artifact']['sha256']='wrong';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_stale_review(self):self.m['rule_reviews'][0]['artifact_sha256']='old';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_absent_core(self):self.m['feature_inventory']['core']['state']='absent';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_absent_feature_valid(self):
  self.m['feature_inventory']['water']['state']='absent'
  water={r['id'] for r in self.cat['rules'] if r['feature']=='water'}
  self.m['rule_reviews']=[r for r in self.m['rule_reviews'] if r['id'] not in water]
  a=self.go();self.assertEqual(a['status'],'READY_FOR_SCOPED_OWNER_REVIEW');self.assertEqual(len(a['not_applicable_rules']),len(water))
 def test_required_feature(self):self.m['scene_id']='A02-FLOODED-CITY';self.m['feature_inventory']['water']['state']='absent';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_protected(self):self.m['scene_id']='A02-FLOODED-CITY';self.assertIn('protected baseline',self.go()['reason'])
 def test_missing_evidence_kind(self):self.m['rule_reviews'][0]['evidence'].pop('portrait');self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_path_escape(self):self.m['artifact']['path']='../a.html';self.assertIn('outside',self.go()['reason'])
 def test_missing_observation(self):self.m['rule_reviews'][0]['observation']='';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_failed_art_rule(self):self.m['rule_reviews'][0]['status']='needs-rework';self.assertEqual(self.go()['status'],'NEEDS_REWORK')
 def test_v2_fails(self):self.v2['status']='NEEDS_REWORK';self.assertIn('OWNER_ART_V2',self.go()['failed_rule_ids'])
 def test_reject_v2_stale(self):self.v2['artifact_sha256']='x';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_v2_blocked(self):self.v2={'status':'BLOCKED_EVIDENCE','reason':'missing source pair'};self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_forged_visual_evidence(self):self.m['rule_reviews'][0]['evidence']['portrait']=self.ev('frame.png');self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_identical_evidence(self):
  self.m['rule_reviews'][0]['evidence']['portrait']=self.ev('matched-hero.png');self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_alias_required(self):self.m['scene_id']='A02-REF-ARCH-R4';self.m['feature_inventory']['water']['state']='absent';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_no_catalog_feature(self):self.m['feature_inventory'].pop('water');self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_unqualified_owner_pass_not_done(self):self.v2['status']='OWNER_ACCEPTED_SCOPED';self.assertEqual(self.go()['status'],'READY_FOR_SCOPED_OWNER_REVIEW')
if __name__=='__main__':unittest.main()
