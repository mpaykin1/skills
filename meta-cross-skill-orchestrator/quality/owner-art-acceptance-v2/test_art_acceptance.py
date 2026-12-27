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

class LocalLightTests(unittest.TestCase):
 def test_vertical_swap(self):
  from art_acceptance import photo,compare_light
  with tempfile.TemporaryDirectory() as d:
   d=pathlib.Path(d);a=Image.new("RGB",(240,135),(36,46,58));ImageDraw.Draw(a).rectangle((20,5,219,31),fill=(192,107,56));a.save(d/"a.png")
   a.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(d/"b.png")
   p,q=photo(d/"a.png"),photo(d/"b.png")
   self.assertAlmostEqual(p["mean"],q["mean"]);self.assertAlmostEqual(p["warm"],q["warm"])
   self.assertIn("WARM_LIGHT_VERTICAL_DISPLACEMENT",compare_light(p,q,{})["flags"])
 def test_semantic_swap(self):
  from art_acceptance import semantic_masks
  with tempfile.TemporaryDirectory() as d:
   d=pathlib.Path(d);a=Image.new("RGB",(100,100),(22,34,45));ImageDraw.Draw(a).rectangle((0,0,40,30),fill=(190,115,60));a.save(d/"a.png");a.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(d/"b.png")
   reg=[{"id":"lamp","role":"warm-source","observation":"actual local lamp","reference_bbox":[0,0,.4,.3],"candidate_bbox":[0,0,.4,.3]},
        {"id":"window","role":"cold-aperture","observation":"window","reference_bbox":[.6,.05,.95,.4],"candidate_bbox":[.6,.05,.95,.4]},
        {"id":"dark","role":"shadow-pocket","observation":"shadow pocket","reference_bbox":[0,.65,.4,.95],"candidate_bbox":[0,.65,.4,.95]}]
   _,f=semantic_masks(d/"a.png",d/"b.png",reg);self.assertIn("lamp:REGION_WARM",f)
 def test_source_spill(self):
  from art_acceptance import source_differential
  with tempfile.TemporaryDirectory() as d:
   d=pathlib.Path(d);a=Image.new("RGB",(100,100),(20,20,20));a.save(d/"off.png");Image.new("RGB",(100,100),(130,80,60)).save(d/"on.png")
   p={"source_id":"lamp","fixed_camera_time_exposure":True,"on":{"path":"on.png","sha256":sha(d/"on.png")},"off":{"path":"off.png","sha256":sha(d/"off.png")},"intended_masks":[[.1,.1,.4,.4]],"outside_max_ratio":.2}
   self.assertIn("SOURCE_LIGHT_SPILL",source_differential(d,p)["flags"])
 def test_localized_positive(self):
  from art_acceptance import source_differential
  with tempfile.TemporaryDirectory() as d:
   d=pathlib.Path(d);a=Image.new("RGB",(100,100),(20,20,20));a.save(d/"off.png");ImageDraw.Draw(a).rectangle((12,12,37,37),fill=(145,92,70));a.save(d/"on.png")
   p={"source_id":"lamp","fixed_camera_time_exposure":True,"on":{"path":"on.png","sha256":sha(d/"on.png")},"off":{"path":"off.png","sha256":sha(d/"off.png")},"intended_masks":[[.1,.1,.4,.4]],"outside_max_ratio":.2}
   self.assertEqual(source_differential(d,p)["flags"],[])

class SchemaTwoTests(Gate):
 def setUp(self):
  super().setUp();self.m["schema"]=2
  s=self.m["shots"][0]
  s["frozen_capture"]={"camera":"camera A","time":"0.0s","exposure":"1","geometry_overlay":self.ev("macro.png")}
  s["semantic_regions"]=[{"id":i,"role":r,"observation":i,"reference_bbox":b,"candidate_bbox":b} for i,r,b in [
   ("lamp","warm-source",[0,0,.1,.2]),("window","cold-aperture",[.5,.1,.8,.4]),("shadow","shadow-pocket",[.1,.7,.4,.9])]]
  a=Image.new("RGB",(80,48),(20,20,20));a.save(self.root/"off.png");ImageDraw.Draw(a).rectangle((1,1,6,6),fill=(129,77,56));a.save(self.root/"on.png")
  s["source_pairs"]=[{"source_id":"lamp","fixed_camera_time_exposure":True,"on":self.ev("on.png"),"off":self.ev("off.png"),"intended_masks":[[0,0,.12,.2]]}]
 def test_missing_frozen(self):
  del self.m["shots"][0]["frozen_capture"];self.assertEqual(self.go()["status"],"BLOCKED_EVIDENCE")
 def test_missing_roles(self):
  self.m["shots"][0]["semantic_regions"].pop();self.assertEqual(self.go()["status"],"BLOCKED_EVIDENCE")
 def test_no_source_ab(self):
  del self.m["shots"][0]["source_pairs"];self.assertEqual(self.go()["status"],"BLOCKED_EVIDENCE")
if __name__=="__main__":unittest.main()
