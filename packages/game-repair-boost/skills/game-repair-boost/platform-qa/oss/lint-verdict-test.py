"""Offline health tests; running this file does not launch a browser or connect to a platform."""
import copy, unittest
from lint_verdict import browser_check
def rows():
    a={'tool':'axe','mobile':False,'page_errors':[],'warnings_errors':[],'start':{'passes':1,'violations':[]},'gameplay':{'passes':1,'violations':[]}}
    m=copy.deepcopy(a);m['mobile']=True
    s=dict(active=True,unsupported=0,lost=0,removedOrReplaced=0,contexts=1,requests=1)
    return [a,m,dict(tool='webgl-lint',mobile=False,page_errors=[],warnings_errors=[],instrumentation=True,lifetime_before=dict(s),lifetime_after=dict(s))]
class Test(unittest.TestCase):
    def test_valid(self):self.assertEqual(browser_check(rows()),"PASS_SCOPED")
    def test_duplicate_rows(self):
        a=rows();a[1]=a[0];self.assertEqual(browser_check(a),'BLOCKED')
    def test_expired_and_replaced(self):
        for k,v in [('lost',1),('removedOrReplaced',1),('active',False),('unsupported',1),('contexts',0),('requests',0)]:
            for t in ['lifetime_before','lifetime_after']:
                with self.subTest(k=k,t=t):
                    a=rows();a[2][t][k]=v;self.assertEqual(browser_check(a),'BLOCKED')
    def test_missing_warning_evidence(self):
        a=rows();del a[2]['warnings_errors'];self.assertEqual(browser_check(a),'BLOCKED')
    def test_warning_not_clean_pass(self):
        a=rows();a[2]['warnings_errors']=[{'type':'warning','text':'uniform time does not exist'}];self.assertEqual(browser_check(a),'FINDINGS')
    def test_game_error(self):
        a=rows();a[1]['page_errors']=['TypeError'];self.assertEqual(browser_check(a),'FINDINGS')
    def test_missing_phase(self):
        a=rows();del a[0]['gameplay'];self.assertEqual(browser_check(a),'BLOCKED')
    def test_missing_lifetime(self):
        a=rows();del a[2]['lifetime_before'];self.assertEqual(browser_check(a),'BLOCKED')
    def test_tool_crash(self):
        a=rows();a[2]['probe_error']='timeout';self.assertEqual(browser_check(a),'BLOCKED')
    def test_missing_page_evidence(self):
        a=rows();del a[2]['page_errors'];self.assertEqual(browser_check(a),'BLOCKED')
    def test_axe_violation(self):
        a=rows();a[0]['start']['violations']=['name'];self.assertEqual(browser_check(a),'FINDINGS')
if __name__=='__main__':unittest.main()
