import json,tempfile,unittest,pathlib,copy,os
from validate_fixture_source import verify
ROOT=pathlib.Path(__file__).resolve().parent
class Gate(unittest.TestCase):
 def setUp(self):self.raw=json.loads(pathlib.Path(os.environ.get('META_FIXTURE_TEMPLATES', ROOT/'head-templates.json')).read_text());self.tmp=tempfile.TemporaryDirectory();self.p=pathlib.Path(self.tmp.name)/'templates.json';self.m=pathlib.Path(os.environ.get('META_LANTERN_MASTERS', ROOT.parent/'lantern-gpu-assets/masters'))
 def tearDown(self):self.tmp.cleanup()
 def run_gate(self,v):self.p.write_text(json.dumps(v));return verify(self.p,self.m)
 def test_original(self):self.assertEqual(len(self.run_gate(self.raw)),3)
 def test_wrong_hash(self):
  v=copy.deepcopy(self.raw);v[0]['source']='0'*64
  with self.assertRaises(ValueError):self.run_gate(v)
 def test_duplicate(self):
  v=copy.deepcopy(self.raw);v[2]=v[0]
  with self.assertRaises(ValueError):self.run_gate(v)
 def test_missing_emitter(self):
  v=copy.deepcopy(self.raw);v[0]['primitives'].pop(2)
  with self.assertRaises(ValueError):self.run_gate(v)
 def test_wrong_source_buffer(self):
  v=copy.deepcopy(self.raw);v[0]['primitives'][0]['position']=v[1]['primitives'][0]['position']
  with self.assertRaises(ValueError):self.run_gate(v)
if __name__=='__main__':unittest.main()
