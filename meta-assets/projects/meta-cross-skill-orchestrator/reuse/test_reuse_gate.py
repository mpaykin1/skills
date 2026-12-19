import copy, unittest
from reuse_gate import evaluate
def sha(c):
    return c * 64
def proof(c):
    return {'build_sha256':sha(c),'native':True,'status':'validated','evidence':'test fixture evidence'}
def fixture():
    return {'schema':'meta-assets-reuse-v1','cards':[{
        'id':'vegetation-v1','origin_project':'consequences','reuse_scope':'owner-projects','status':'verified-source',
        'provenance':'owner authored','fallback':'keep old adapter','negative_case':'no weather trigger should not animate','origin_proof':proof('a'),
        'artifact':{'ref':'fixture:asset','sha256':sha('b')},
        'targets':[{'project':'afterlight','state':'adopted','authorized':True,'compatible':True,
                    'source_sha256':sha('b'),'before_sha256':sha('c'),'proof':proof('d'),
                    'checks':dict(behavior=True,art=True,performance=True,regressions=True)}]
    }]}
class Tests(unittest.TestCase):
    def test_donor_plus_confirmed_receiver(self):
        r=evaluate(fixture());self.assertTrue(r['ok']);self.assertEqual(r['metrics']['solutions_in_two_or_more_projects'],1)
        self.assertEqual(r['metrics']['returned_improvements'],0)
    def test_handoff_not_counted(self):
        a=fixture();c=a['cards'][0];c['targets']=[dict(project='afterlight',state='proposed',need='visible drought',compatible=True,authorized=True)]
        r=evaluate(a);self.assertEqual(r['metrics']['solutions_in_two_or_more_projects'],0);self.assertEqual(len(r['offers']),1)
        c['targets'][0]['owned_elsewhere']=True;self.assertEqual(evaluate(a)['offers'],[])
    def test_block_restricted_or_unknown(self):
        for s in ('restricted','unknown'):
            a=fixture();a['cards'][0]['reuse_scope']=s
            r=evaluate(a);self.assertFalse(r['ok']);self.assertEqual(r['metrics']['adoptions'],0)
    def test_no_mock_or_same_build(self):
        for x in ('native','same'):
            a=fixture();row=a['cards'][0]['targets'][0]
            if x=='native':row['proof']['native']=False
            else:row['proof']['build_sha256']=row['before_sha256']
            self.assertFalse(evaluate(a)['ok'])
    def test_return_requires_real_donor_retest(self):
        a=fixture();row=a['cards'][0]['targets'][0];row['returned']={'origin_project':'consequences','revision_sha256':sha('e'),'improvement':'no second scene loop','sync_verified':True,'origin_proof':proof('f')}
        r=evaluate(a);self.assertTrue(r['ok']);self.assertEqual(r['metrics']['returned_improvements'],1)
        row['returned']['origin_proof']['native']=False;self.assertFalse(evaluate(a)['ok'])
    def test_no_duplicate_asset_or_target(self):
        a=fixture();b=copy.deepcopy(a['cards'][0]);b['id']='dup';a['cards'].append(b)
        self.assertIn('duplicate-artifact:dup',evaluate(a)['errors'])
        c=a['cards'][0];c['targets'].append(c['targets'][0])
        self.assertIn('duplicate-or-invalid-target:vegetation-v1:afterlight',evaluate(a)['errors'])
    def test_never_change_existing_target_without_permission(self):
        a=fixture();a['cards'][0]['targets'][0]['authorized']=False
        self.assertFalse(evaluate(a)['ok'])
    def test_regression_or_art_change_holds_credit(self):
        a=fixture();a['cards'][0]['targets'][0]['checks']['art']=False
        self.assertEqual(evaluate(a)['metrics']['solutions_in_two_or_more_projects'],0)
if __name__=='__main__':unittest.main()
