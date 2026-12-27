import tempfile,unittest
from pathlib import Path
from PIL import Image,ImageDraw
from visual_diagnostics import compare,luminance,summary
class Diagnostics(unittest.TestCase):
 def test_identical(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'a.png';Image.new('RGB',(240,135),(50,60,70)).save(p)
   a=compare(p,p);self.assertEqual(a['global']['reference'],a['global']['candidate']);self.assertEqual(a['grid']['reference'],a['grid']['candidate'])
 def test_fine_structure(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'a.png';q=Path(d)/'b.png'
   a=Image.new('RGB',(240,135),(50,50,50));a.save(p);draw=ImageDraw.Draw(a)
   for x in range(0,240,5):draw.line((x,0,x,134),fill=(100,100,100))
   a.save(q);r=compare(p,q);self.assertGreater(r['global']['candidate']['edge_density_0p045'],r['global']['reference']['edge_density_0p045'])
 def test_grid_local_shift(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'a.png';q=Path(d)/'b.png'
   a=Image.new('RGB',(240,135),(22,22,22));ImageDraw.Draw(a).rectangle((0,0,79,44),fill=(190,190,190));a.save(p);a.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(q)
   r=compare(p,q);self.assertAlmostEqual(r['global']['reference']['mean_luma'],r['global']['candidate']['mean_luma']);self.assertGreater(r['grid']['reference']['row1-col1']['mean_luma'],r['grid']['candidate']['row1-col1']['mean_luma'])
if __name__=='__main__':unittest.main()
