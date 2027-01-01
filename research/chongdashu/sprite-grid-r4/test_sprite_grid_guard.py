import unittest
from PIL import Image
from hashlib import sha256
from sprite_grid_guard import verify
class GridTests(unittest.TestCase):
    def setUp(self):
        self.a=Image.new("RGBA",(25,20)); self.cfg=dict(cols=3,rows=2,frame_width=5,frame_height=6,margin=3,spacing=2,clips={'idle':[0,1],'run':[2,3,4]},empty_slots=[5])
        self.expected={}
        for i in range(5):
            tile=Image.new("RGBA",(5,6),(10+i,20,30,255))
            self.a.paste(tile,(3+(i%3)*7,3+(i//3)*8))
            self.expected[i]=sha256(tile.tobytes()).hexdigest()
    def test_exact(self): self.assertEqual(verify(self.a,**self.cfg,expected=self.expected),self.expected)
    def bad(self, **kw):
        c=dict(self.cfg);c.update(kw)
        with self.assertRaises(ValueError): verify(self.a,**c)
    def test_wrong_grid(self): self.bad(frame_width=6)
    def test_invalid_clip(self): self.bad(clips={'idle':[5]})
    def test_wrong_margin(self): self.bad(margin=0)
    def test_duplicate_expected_missing(self): self.bad(expected={0:self.expected[0]})
    def test_clip_outside(self): self.bad(clips={'bad':[-1]})
    def test_non_square_valid(self): self.assertEqual(len(verify(self.a,**self.cfg)),5)
    def test_gutter(self): self.a.putpixel((8,3),(10,0,0,255));self.bad()
    def test_blank(self): self.a.paste((0,0,0,0),(3,3,8,9));self.bad()
    def test_swap(self):
        a=self.a.crop((3,3,8,9));b=self.a.crop((10,3,15,9));self.a.paste(b,(3,3));self.a.paste(a,(10,3));self.bad(expected=self.expected)
    def test_opaque_empty(self): self.a.putpixel((17,11),(10,0,0,255));self.bad()
if __name__=='__main__':unittest.main()
