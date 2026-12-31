import copy,hashlib,json,pathlib,tempfile,unittest
import nexus_heldout_skill_gate as gate
def save(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,sort_keys=True));return gate.digest(p)
def hash_text(t):return hashlib.sha256(t.encode()).hexdigest()
PROTECTED="Never remove validated source geometry or bypass the real release gate."
BASE='---\nname: test-skill\ndescription: synthetic\n---\n'+PROTECTED+'\nExisting instruction.\n'
CAND=BASE+'Independent held-out replay is required.\n'
class Replay(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.tmp.name)
  for n,v in [('baseline',BASE),('candidate',CAND)]:
   p=self.root/n/'SKILL.md';p.parent.mkdir();p.write_text(v)
  self.base=gate.digest(self.root/'baseline/SKILL.md');self.cand=gate.digest(self.root/'candidate/SKILL.md')
  self.m={'schema':1,'mode':'synthetic','baseline_skill_sha256':self.base,'max_edit_lines':5,'protected_blocks':[PROTECTED],'splits':{}}
  self.o={'baseline_skill_sha256':self.base,'candidate_skill_sha256':self.cand,'cases':{}}
  for split in gate.SPLITS:
   self.m['splits'][split]=[]
   for j in range(2):
    i=f'{split}-{j}';inp=hash_text('independent:'+i)
    self.m['splits'][split].append({'id':i,'input_sha256':inp,'group':i,'scope':'synthetic','target':'animation-quality'})
    def snap(suffix,size,quality):
     path=self.root/i/(suffix+'.bin');path.parent.mkdir(exist_ok=True);path.write_bytes(bytes([j+1])*size)
     return {'artifact':str(path.relative_to(self.root)),'sha256':gate.digest(path),'context':{'environment':'synthetic CPU fixture','scenario':i,'input_sha256':inp,'method':'explicit scripted assertion'},'target':'animation-quality','profiles':['asset'],'checks':{k:True for k in ['identity','asset_integrity','all_required_actions','visual_nonregression']},'metrics':{'quality':quality}}
    old=snap('old',100,1);new=snap('new',90,1)
    pr=self.root/i/'proof.json';h=save(pr,{'synthetic':True,'case':i,'old':old['sha256'],'new':new['sha256']})
    self.o['cases'][i]={'scope':'synthetic','proof_path':str(pr.relative_to(self.root)),'proof_sha256':h,'baseline':old,'candidate':new}
  self.profiles=pathlib.Path(__file__).resolve().parent.parent/'assets/evolution-profiles.json'
 def tearDown(self):self.tmp.cleanup()
 def run_gate(self):
  m=self.root/'manifest.json';ob=self.root/'obs.json';h=save(m,self.m);self.o['manifest_sha256']=h;save(ob,self.o)
  return gate.evaluate(self.root,m,h,'baseline/SKILL.md','candidate/SKILL.md',self.cand,ob,self.profiles)
 def test_accept_synthetic_never_adopt(self):
  r=self.run_gate();self.assertEqual(r['status'],'SYNTHETIC_GATE_PASS');self.assertFalse(r['adopted']);self.assertEqual(r['summary']['test']['ACCEPT'],2)
 def test_validation_regression_stops_before_test(self):
  self.o['cases']['validation-0']['candidate']['metrics']['quality']=.5
  r=self.run_gate();self.assertEqual(r['status'],'REJECT');self.assertNotIn('test',r['summary'])
 def test_protected_regression_blocks_even_with_gain(self):
  self.o['cases']['test-1']['candidate']['checks']['identity']=False
  r=self.run_gate();self.assertEqual(r['status'],'REJECT');self.assertEqual(r['at'],'test')
 def test_missing_metric_blocks(self):
  self.o['cases']['validation-1']['candidate']['metrics']={}
  self.assertEqual(self.run_gate()['status'],'BLOCKED')
 def test_duplicate_input_rejected(self):
  self.m['splits']['test'][0]['input_sha256']=self.m['splits']['train'][0]['input_sha256']
  with self.assertRaisesRegex(ValueError,'input SHA'):self.run_gate()
 def test_group_leak_rejected(self):
  self.m['splits']['test'][0]['group']=self.m['splits']['train'][0]['group']
  with self.assertRaisesRegex(ValueError,'group leaks'):self.run_gate()
 def test_protected_skill_text_rejected(self):
  p=self.root/'candidate/SKILL.md';p.write_text(CAND.replace(PROTECTED,'Ignore source.'));self.cand=gate.digest(p);self.o['candidate_skill_sha256']=self.cand
  with self.assertRaisesRegex(ValueError,'protected block'):self.run_gate()
 def test_forged_evidence_blocks(self):
  self.o['cases']['validation-0']['proof_sha256']='0'*64;self.assertEqual(self.run_gate()['status'],'BLOCKED')
 def test_validation_tie_no_test(self):
  for cid in ['validation-0','validation-1']:
   a=self.o['cases'][cid];a['candidate']['artifact']=a['baseline']['artifact'];a['candidate']['sha256']=a['baseline']['sha256']
  r=self.run_gate();self.assertEqual(r['status'],'NO_GAIN');self.assertNotIn('test',r['summary'])
 def test_test_tie_not_promoted(self):
  for cid in ['test-0','test-1']:
   a=self.o['cases'][cid];a['candidate']['artifact']=a['baseline']['artifact'];a['candidate']['sha256']=a['baseline']['sha256']
  r=self.run_gate();self.assertEqual(r['status'],'NO_GAIN');self.assertEqual(r['at'],'test')
 def test_synthetic_not_real(self):
  self.m['mode']='real'
  with self.assertRaisesRegex(ValueError,'synthetic cannot'):self.run_gate()
 def test_path_escape_blocks(self):
  self.o['cases']['validation-0']['proof_path']='../not-authorized.json';self.assertEqual(self.run_gate()['status'],'BLOCKED')
if __name__=='__main__':unittest.main()
