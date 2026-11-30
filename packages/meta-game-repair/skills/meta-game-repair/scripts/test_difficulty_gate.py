import unittest
from difficulty_gate import check
class Tests(unittest.TestCase):
 def trace(self):return {'samples':[dict(active=2,ammo=60,reload=0,broken=False,enabled=True) for _ in range(20)]}
 def test_valid(self):self.assertEqual(check(self.trace())['status'],'PASS')
 def test_over_cap(self):t=self.trace();t['samples'][4]['active']=3;self.assertEqual(check(t)['status'],'FAIL')
 def test_empty(self):t=self.trace();t['samples'][4]['ammo']=0;self.assertEqual(check(t)['status'],'FAIL')
 def test_jam(self):t=self.trace();t['samples'][4]['broken']=True;self.assertEqual(check(t)['status'],'FAIL')
 def test_reload(self):t=self.trace();t['samples'][4]['reload']=2;self.assertEqual(check(t)['status'],'FAIL')
 def test_missing(self):self.assertEqual(check({})['status'],'BLOCKED')
if __name__=='__main__':unittest.main()
