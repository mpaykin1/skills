import json,copy,unittest
from pathlib import Path
from datetime import datetime,timezone,timedelta
from board import validate,transition
B=json.loads(Path(__file__).with_name('test-fixture.json').read_text());NOW=datetime(2026,12,27,11,tzinfo=timezone.utc)
class Board(unittest.TestCase):
 def change(self,b,id,act,who,**kw):return transition(b,b["revision"],id,act,who,NOW,**kw)
 def test_valid(self):self.assertEqual(len(validate(B)),26)
 def test_claim(self):
  c=self.change(B,"A04-ART","claim","tester",branch="lab/astra-horror-a04-test");self.assertEqual(c["revision"],2);self.assertEqual(validate(c)["A04-ART"]["status"],"IN_PROGRESS")
 def test_no_duplicate_claim(self):
  with self.assertRaises(ValueError):self.change(B,"A02-ART","claim","another",branch="lab/astra-horror-a02-test")
 def test_deps(self):
  with self.assertRaisesRegex(ValueError,"dependencies"):self.change(B,"A02-HQ","claim","tester",branch="lab/astra-horror-hq-test")
 def test_stale(self):
  with self.assertRaisesRegex(ValueError,"stale"):transition(B,0,"A04-ART","claim","tester",NOW,branch="lab/astra-horror-a04-test")
 def test_bad_branch(self):
  with self.assertRaises(ValueError):self.change(B,"A04-ART","claim","tester",branch="main")
 def test_wrong_owner(self):
  with self.assertRaisesRegex(ValueError,"mismatch"):self.change(B,"A02-ART","release","intruder",claim="initial-A02-ART",reason="x")
 def test_no_proof(self):
  with self.assertRaisesRegex(ValueError,"evidence"):self.change(B,"A02-ART","submit","art-lab",claim="initial-A02-ART")
 def test_review(self):
  ev=[{"uri":"https://github.com/mpaykin1/skills/pull/1","commit":"a"*40,"note":"mock input"}]
  c=self.change(B,"A02-ART","submit","art-lab",claim="initial-A02-ART",evidence=ev)
  self.assertEqual(validate(c)["A02-ART"]["status"],"REVIEW")
  with self.assertRaises(ValueError):self.change(c,"A02-ART","accept","art-lab",claim="initial-A02-ART",evidence=ev,reason="mock")
  e=self.change(c,"A02-ART","accept","qa",claim="initial-A02-ART",evidence=ev,reason="mock verification")
  self.assertEqual(validate(e)["A02-ART"]["status"],"DONE")
 def test_expired_not_free(self):
  old=copy.deepcopy(B);validate(old)["A02-ART"]["lease_until"]="2026-12-27T10:00:00Z"
  with self.assertRaises(ValueError):self.change(old,"A02-ART","claim","tester",branch="lab/astra-horror-a02-test")
  c=self.change(old,"A02-ART","review-release","qa",reason="checked branch; no open work",claim="initial-A02-ART");self.assertEqual(validate(c)["A02-ART"]["status"],"FREE")
 def test_active_lease_not_stolen(self):
  with self.assertRaisesRegex(ValueError,"still active"):self.change(B,"A02-ART","review-release","qa",reason="x",claim="initial-A02-ART")
 def test_done_without_evidence(self):
  c=copy.deepcopy(B);validate(c)["A01-PILOT"]["evidence"]=[]
  with self.assertRaises(ValueError):validate(c)
if __name__=="__main__":unittest.main()
