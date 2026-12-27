import unittest,tempfile,copy,pathlib,json
from PIL import Image,ImageDraw
from art_acceptance import evaluate,sha
class Gate(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.tmp.name);r=self.root
  for f,c in [('ref.png',(40,50,65)),('view.png',(41,51,66)),('bright.png',(150,170,196)),('warm.png',(160,92,60)),('macro.png',(43,51,63))]:
   im=Image.new('RGB',(80,48),c);ImageDraw.Draw(im).rectangle((0,0,7,8),fill=(100,83,58));im.save(r/f)
  for f in ['a.html','native.json','opt.json','approved.html']:(r/f).write_text(f)
  def ev(n):return {'path':n,'sha256':sha(r/n)}
  self.ev=ev
  landmarks=[{'id':'window','kind':'bbox','reference':[.40,.03,.99,.94],'candidate':[.42,.04,.99,.97],'observation':'main window dominates right'},
  {'id':'vanish','kind':'point','reference':[.20,.42],'candidate':[.21,.43],'observation':'perspective destination'},
  {'id':'lamp','kind':'point','reference':[.13,.13],'candidate':[.16,.12],'observation':'localized warm source'}]
  self.m={'schema':1,'scene_id':'test','scope':'pilot','frozen_contract':'fixed scene contract before capture','artifact':ev('a.html'),'native_proof':ev('native.json'),
  'technical':{k:True for k in ['actual_native_frames','zero_unexpected_errors','offline_verified','landscape','portrait']},
  'shots':[{'id':'hero','kind':'hero','camera_match_observation':'same field of view and camera role','reference':ev('ref.png'),'candidate':ev('view.png'),'landmarks':landmarks}],
  'required_material_ids':['steel'],'material_review':[{'id':'steel','status':'visually-checked','frame':ev('macro.png'),'observation':'rough metal actually visible'}],
  'optimization':{'performed':True,'proof':ev('opt.json'),'no_regression_verified':True},'owner_decision':{'status':'pending'}}
 def tearDown(self):self.tmp.cleanup()
 def go(self):return evaluate(self.m,self.root)
 def test_candidate(self):self.assertEqual(self.go()['status'],'READY_FOR_ART_REVIEW')
 def test_missing_capture(self):self.m['shots']=[];self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_bad_hash(self):self.m['artifact']['sha256']='x';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_self(self):self.m['shots'][0]['candidate']=self.ev('ref.png');self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_bad_camera(self):self.m['shots'][0]['camera_match_observation']='';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_bright(self):self.m['shots'][0]['candidate']=self.ev('bright.png');self.assertIn('hero:GLOBAL_LUMA_DRIFT',self.go()['diagnostic_flags'])
 def test_warm(self):self.m['shots'][0]['candidate']=self.ev('warm.png');self.assertIn('hero:WARM_LIGHT_SPREAD',self.go()['diagnostic_flags'])
 def test_layout(self):self.m['shots'][0]['landmarks'][0]['candidate']=[.01,.14,.18,.3];self.assertEqual(self.go()['status'],'NEEDS_REWORK')
 def test_material_missing(self):self.m['material_review']=[];self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_macro_required(self):self.m['scope']='full-scene';self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_opt_fail(self):self.m['optimization']['no_regression_verified']=False;self.assertEqual(self.go()['status'],'NEEDS_REWORK')
 def test_receipt(self):self.m['owner_decision']={'status':'accepted','verified_owner_evidence':'verified owner message','artifact_sha256':self.ev('a.html')['sha256']};self.assertEqual(self.go()['status'],'OWNER_ACCEPTED_SCOPED')
 def test_reject(self):self.m['owner_decision']={'status':'rejected','verified_owner_evidence':'verified explicit rejection','artifact_sha256':self.ev('a.html')['sha256']};self.assertEqual(self.go()['status'],'NEEDS_REWORK')
 def test_stale_acceptance(self):self.m['owner_decision']={'status':'accepted','verified_owner_evidence':'verified prior version','artifact_sha256':'wrong'};self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_protected(self):self.m['protected_accepted_version']=self.ev('approved.html');(self.root/'approved.html').write_text('changed');self.assertEqual(self.go()['status'],'BLOCKED_EVIDENCE')
 def test_art_fail_even_optimized(self):self.m['shots'][0]['candidate']=self.ev('bright.png');self.assertEqual(self.go()['status'],'NEEDS_REWORK')
if __name__=='__main__':unittest.main()
