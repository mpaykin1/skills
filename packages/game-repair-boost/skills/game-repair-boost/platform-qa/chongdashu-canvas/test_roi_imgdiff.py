import json, subprocess,sys,tempfile,unittest,os
from pathlib import Path
from PIL import Image
import numpy as np
from roi_imgdiff import inspect_image_pair
ROOT=Path(__file__).resolve().parent; PROOF=Path(os.environ.get('META_PROOF_DIR',ROOT/'proof')); UPSTREAM=Path(os.environ.get('META_UPSTREAM_IMGDIFF',ROOT/'vendor/scripts/imgdiff.py'))
class TestGate(unittest.TestCase):
 def setUp(self):
  self.d=tempfile.TemporaryDirectory();self.p=Path(self.d.name)
  self.src=PROOF/'landscape-0-playing.png'
  self.base=self.p/'a.png';
  if self.src.is_file():
   with Image.open(self.src) as im: im.convert('RGBA').save(self.base)
  else:
   # Public synthetic fixture; private proof is produced by real browser replay.
   a=np.zeros((450,720,4),np.uint8);a[:,:,:3]=[12,30,42];a[:,:,3]=255;Image.fromarray(a).save(self.base)
  self.same=self.p/'b.png';self.same.write_bytes(self.base.read_bytes());self.report=self.p/'r.json';self.heat=self.p/'heat.png'
 def tearDown(self):self.d.cleanup()
 def altered(self,rect,color):
  a=Image.open(self.base).convert('RGBA');a.paste(color,rect);a.save(self.same)
 def test_exact(self):
  r,h=inspect_image_pair(self.base,self.same);self.assertEqual(r['status'],'PASS');self.assertEqual(r['scopes'][0]['changed_pixels'],0)
 def test_real_frame_local_regression(self):
  self.altered((20,20,23,23),(250,0,250,255));allow={'max_rms':2,'max_channel':255,'max_changed_pixels':1000};cfg={'global':allow,'regions':[{'name':'critical HUD patch','rect':[20,20,23,23]}]};r,heat=inspect_image_pair(self.base,self.same,cfg);self.assertTrue(r['scopes'][0]['pass']);self.assertFalse(r['scopes'][1]['pass']);self.assertEqual(r['scopes'][1]['changed_pixels'],9);self.assertEqual(r['status'],'FAIL');self.assertEqual(heat.mode,'RGB');self.assertGreater(np.asarray(heat).max(),0)
  up=subprocess.run([sys.executable,str(UPSTREAM),str(self.base),str(self.same),'--out',str(self.p/'up.png'),'--max-rms','2'],capture_output=True);self.assertEqual(up.returncode,0); self.assertEqual(Image.open(self.p/'up.png').getpixel((20,20))[3],0)
  if self.src.is_file():
   (PROOF/'negative-local.json').write_text(json.dumps(r,indent=2));heat.save(PROOF/'negative-local-heat.png')
 def test_visible_alpha_and_raw(self):
  im=Image.new('RGBA',(16,16),(255,0,0,0));im.save(self.base);im.putpixel((5,5),(255,0,0,255));im.save(self.same);r,h=inspect_image_pair(self.base,self.same,{'global':{'mode':'visible'}});self.assertEqual(r['alpha_changes'],1);self.assertEqual(r['status'],'FAIL');self.assertEqual(r['scopes'][0]['max_channel'],255)
 def test_transparent_hidden_data(self):
  im=Image.new('RGBA',(16,16),(255,0,0,0));im.save(self.base);im.putpixel((5,5),(0,255,0,0));im.save(self.same);self.assertEqual(inspect_image_pair(self.base,self.same)[0]['status'],'FAIL');self.assertEqual(inspect_image_pair(self.base,self.same,{'global':{'mode':'visible'}})[0]['status'],'PASS')
 def test_exact_binary_mask(self):
  self.altered((20,20,23,23),(250,0,250,255));im=Image.new('L',(720,450));im.paste(255,(20,20,23,23));mask=self.p/'mask.png';im.save(mask);r,_=inspect_image_pair(self.base,self.same,{'global':{'max_rms':2,'max_channel':255,'max_changed_pixels':1000},'regions':[{'name':'protected mask','mask':str(mask)}]});self.assertEqual(r['scopes'][1]['changed_pixels'],9);self.assertFalse(r['scopes'][1]['pass'])
 def test_invalid_guards(self):
  for cfg in [{'global':{'max_rms':float('nan')}},{'global':{'max_changed_pixels':-1}},{'global':{'max_channel':256}},{'regions':[{'name':'bad','rect':[0,0,0,1]}]},{'regions':[{'name':'bad','rect':[0,0,721,2]}]},{'backgrounds':[]},{'regions':[{'name':'same','rect':[0,0,2,2]},{'name':'same','rect':[1,1,2,2]}]}]:
   with self.subTest(cfg=cfg):
    with self.assertRaises(ValueError):inspect_image_pair(self.base,self.same,cfg)
 def test_wrong_dimensions(self):
  Image.new('RGBA',(1,1)).save(self.same)
  with self.assertRaises(ValueError):inspect_image_pair(self.base,self.same)
 def test_cli_alias_no_overwrite(self):
  original=self.base.read_bytes();r=subprocess.run([sys.executable,str(Path(__file__).with_name('roi_imgdiff.py')),str(self.base),str(self.same),'--receipt',str(self.base),'--heatmap',str(self.heat)],capture_output=True);self.assertEqual(r.returncode,2);self.assertEqual(self.base.read_bytes(),original)
if __name__=='__main__':unittest.main(verbosity=2)
