import unittest, tempfile, json, hashlib
from pathlib import Path
from meta_guard import *
from src.feedback_descent import FeedbackDescent, EvaluationResult
class Test(unittest.TestCase):
    def setUp(self):
        self.train=[Evidence('r1','render',Metric('draw_count',55,30)),Evidence('r2','render',Metric('draw_count',48,30)),Evidence('r3','physics',Metric('contact_error',0,0))]
        self.held={'h1','h2','h3'}
        self.base=[Score(k,.5,REQUIRED)for k in self.held]
        self.good=[Score(k,.8,REQUIRED)for k in self.held]
        self.c=Candidate('bounded-macrotiles',('opaque-static-root','exact-pixel-return','device-profile-required'))
    def test_actual_upstream_query(self):
        q=query_from_train(self.train,self.held);self.assertIn('Current Failures (2 samples',q);self.assertIn('draw_count',q);self.assertNotIn('contact_error',q);self.assertNotIn('h1',q)
    def test_review_version(self):
        r=propose_review(self.train,self.held,self.c,self.base,self.good);self.assertTrue(r['decision']['review_eligible']);self.assertTrue(r['version']['no_frontier']);self.assertTrue(r['version']['baseline_unchanged']);self.assertEqual(r['version']['lineage'],['candidate','base'])
    def test_regression_blocks_mean_win(self):
        score=[Score('h1',.1,REQUIRED),Score('h2',1.,REQUIRED),Score('h3',1.,REQUIRED)]
        d=compare(self.base,score,self.held);self.assertFalse(d['review_eligible']);self.assertGreater(d['candidate'],d['baseline'])
    def test_missing_protected_gate_blocks(self):
        score=[Score('h1',1.,REQUIRED-{'exact_return'}),Score('h2',1.,REQUIRED),Score('h3',1.,REQUIRED)]
        self.assertFalse(compare(self.base,score,self.held)['review_eligible'])
    def test_tie_blocks(self):self.assertFalse(compare(self.base,self.base,self.held)['review_eligible'])
    def test_leakage_rejected(self):
        with self.assertRaises(ValueError):query_from_train(self.train,{'r1'})
    def test_incomplete_duplicate_rejected(self):
        with self.assertRaises(ValueError):compare(self.base,self.good[:-1],self.held)
        with self.assertRaises(ValueError):compare(self.base,[self.good[0]]*3,self.held)
    def test_untrusted_inputs_rejected(self):
        for fn in [lambda:Evidence('../private','render',Metric('draw_count',1,1)),lambda:Metric('raw_trace',1,1),lambda:Metric('draw_count',float('nan'),1),lambda:Candidate('injected',('run shell',))]:
            with self.assertRaises(ValueError):fn()
    def test_no_failure_no_proposal(self):self.assertEqual(propose_review(self.train[-1:],self.held,self.c,self.base,self.good),{'status':'NO_FAILURE_NO_PROPOSAL'})
    def test_real_upstream_feedback_descent_mock(self):
        class Proposer:
            def __init__(self):self.i=0
            def generate_initial(self,p):return 'v0'
            def propose(self,b,h):self.i+=1;return 'v'+str(self.i)
        class Evaluator:
            def evaluate(self,b,c):return EvaluationResult(c=='v1','synthetic heldout judgment')
        r=FeedbackDescent(Proposer(),Evaluator(),max_iterations=3,no_improvement_limit=2).run('synthetic')
        self.assertEqual(r.best,'v1');self.assertEqual(r.iterations,3);self.assertEqual(len(r.feedback_history),2)
if __name__=='__main__':unittest.main(verbosity=2)
