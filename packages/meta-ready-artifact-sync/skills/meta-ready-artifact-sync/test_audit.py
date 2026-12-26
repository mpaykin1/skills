import tempfile,unittest, pathlib, subprocess
from audit import *
class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.p=pathlib.Path(self.tmp.name)/'scene.html';self.p.write_text('<html>actual candidate</html>')
        self.c={'path':str(self.p),'provenance':'CLEARED','proof_scope':'desktop runtime','evidence':'test-receipt'}
        self.i=identities(self.p)
        self.o=dict(self.i,repo='mpaykin1/meta6-lab',present=True,ref_exists=True,ref_type='branch',commit='a'*40,path='scene.html',readback_sha256=self.i['sha256'])
    def tearDown(self):self.tmp.cleanup()
    def test_exact(self):self.assertEqual(classify(self.c,[self.o])['status'],'ARCHIVED_BRANCH')
    def test_main(self):self.assertEqual(classify(self.c,[dict(self.o,ref_type='main')])['status'],'ARCHIVED_MAIN')
    def test_closed(self):self.assertEqual(classify(self.c,[dict(self.o,ref_type='closed_pr')])['status'],'CLOSED_PR_ONLY')
    def test_blob(self):self.assertEqual(classify(self.c,[dict(self.o,ref_exists=False)])['status'],'BLOB_ONLY')
    def test_changed_bytes(self):self.assertEqual(classify(self.c,[dict(self.o,readback_sha256='b'*64)])['status'],'BLOB_ONLY')
    def test_unconfirmed(self):self.assertEqual(classify(self.c,[])['status'],'UNKNOWN')
    def test_all_missing(self):
        obs=[dict(blob=self.i['blob'],repo=r,present=False,search_complete=True) for r in REPOS]
        self.assertEqual(classify(self.c,obs,True)['status'],'PENDING_TRANSFER')
        self.assertEqual(classify(self.c,obs[:-1],True)['status'],'UNKNOWN')
    def test_rights(self): self.assertEqual(classify(dict(self.c,provenance='UNKNOWN'),[self.o])['status'],'HOLD')
    def test_proof(self):self.assertEqual(classify(dict(self.c,evidence=''),[self.o])['status'],'HOLD')
    def test_secret(self):
        self.p.write_text('-----BEGIN PRIVATE KEY-----')
        self.assertEqual(classify(self.c,[])['status'],'HOLD')
    def test_duplicate(self):self.assertEqual(audit([dict(self.c,name='one'),dict(self.c,name='two')],[self.o])[1]['duplicate_of'],'one')
    def test_real_git(self):
        cwd=self.p.parent
        def g(*a):subprocess.check_call(['git','-C',str(cwd),*a],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        g('init','-b','main');g('add','scene.html');g('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','test')
        self.assertEqual(classify(self.c,list(local_observations('mpaykin1/meta6-lab',cwd,'main',['scene.html'])))['status'],'ARCHIVED_MAIN')
if __name__=='__main__':unittest.main()
