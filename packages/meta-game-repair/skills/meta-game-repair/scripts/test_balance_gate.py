import unittest,copy
from balance_gate import check
class Tests(unittest.TestCase):
 def trace(self):
  profiles=[dict(cap=c,hp=h,dmg=h) for c,h in zip([2,2,4,6,8],[.4,.65,1,1.35,1.7])]
  return dict(tiers=[dict(admitted=p['cap'],state=dict(profile=p)) for p in profiles],samples=[dict(active=2,profile=profiles[0],difficulty=0,ammo=60,broken=False,reload=0,creatures=[dict(type=['a','b','c','d'][i%4])],contacts=i,kills=i//10,over=False) for i in range(60)],errors=[])
 def test_valid(self):self.assertEqual(check(self.trace())['status'],'PASS')
 def test_empty_world(self):
  t=self.trace()
  for s in t['samples']:s['creatures']=[];s['contacts']=0
  self.assertEqual(check(t)['status'],'FAIL')
 def test_offscreen(self):
  t=self.trace()
  for s in t['samples']:s['contacts']=0
  self.assertEqual(check(t)['status'],'FAIL')
 def test_immortal_slots(self):
  t=self.trace()
  for s in t['samples']:s['kills']=0
  self.assertEqual(check(t)['status'],'FAIL')
 def test_population(self):t=self.trace();t['samples'][1]['active']=3;self.assertEqual(check(t)['status'],'FAIL')
 def test_inverted_curve(self):t=self.trace();t['tiers'][4]['state']['profile']['hp']=.1;self.assertEqual(check(t)['status'],'FAIL')
 def test_missing(self):self.assertEqual(check({})['status'],'BLOCKED')
if __name__=='__main__':unittest.main()
