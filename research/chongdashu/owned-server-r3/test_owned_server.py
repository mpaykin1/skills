import contextlib,hashlib,http.client,json,os,shlex,socket,subprocess,sys,tempfile,time,unittest
from pathlib import Path
from owned_server import OwnedServer, QAError
P=Path(__file__).resolve().parent
def port():
    with socket.socket() as s:s.bind(('127.0.0.1',0));return s.getsockname()[1]
def closed(n):
    for _ in range(30):
        try:
            with socket.create_connection(('127.0.0.1',n),timeout=.08):pass
        except OSError:return True
        time.sleep(.03)
    return False
def open_wait(n):
    for _ in range(80):
        try:
            with socket.create_connection(('127.0.0.1',n),timeout=.08):return True
        except OSError:time.sleep(.025)
    return False
def argv(n,kind='normal',artifact=None):
    a=[sys.executable,str(P/'fixture_server.py'),'--port',str(n),'--kind',kind]
    if artifact:a+=['--artifact',str(artifact)]
    return a
class Tests(unittest.TestCase):
    def test_success_exact_file(self):
        n=port();data=b'<html><canvas></canvas></html>'
        with tempfile.TemporaryDirectory() as td:
            f=Path(td)/'index.html';f.write_bytes(data)
            with OwnedServer(argv(n,artifact=f),n) as s:
                script="import os,http.client,hashlib; assert 'META_QA_NONCE' not in os.environ; c=http.client.HTTPConnection('127.0.0.1',int(os.environ['META_QA_PORT']));c.request('GET','/index.html');r=c.getresponse();assert r.status==200 and hashlib.sha256(r.read()).hexdigest()=="+repr(hashlib.sha256(data).hexdigest())
                self.assertEqual(s.run([sys.executable,'-c',script]),0)
            self.assertTrue(closed(n))
    def test_stale_listener_upstream_and_guard(self):
        n=port();old=subprocess.Popen(argv(n,'wrong'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            self.assertTrue(open_wait(n))
            with tempfile.TemporaryDirectory() as td:
                mark=Path(td)/'wrong-pass';script=f'from pathlib import Path;Path({str(mark)!r}).write_text("ran")'
                upstream=[sys.executable,str(P/'vendor/with_server.py'),'--server',shlex.join(argv(n)),'--port',str(n),'--timeout','2','--','python','-c',script]
                result=subprocess.run(upstream,capture_output=True,timeout=10);self.assertEqual(result.returncode,0);self.assertTrue(mark.exists())
                mark.unlink()
                with self.assertRaisesRegex(QAError,'occupied'):
                    with OwnedServer(argv(n),n) as q:q.run([sys.executable,'-c',script])
                self.assertFalse(mark.exists());self.assertIsNone(old.poll());self.assertTrue(open_wait(n))
        finally:old.terminate();old.wait(timeout=2)
        self.assertTrue(closed(n))
    def test_wrong_nonce(self):
        n=port()
        with self.assertRaisesRegex(QAError,'exact ready response'):
            with OwnedServer(argv(n,'wrong'),n):self.fail('test reached wrong listener')
        self.assertTrue(closed(n))
    def test_early_exit(self):
        n=port()
        with self.assertRaisesRegex(QAError,'exited'):
            with OwnedServer(argv(n,'exit'),n,timeout=2):self.fail()
        self.assertTrue(closed(n))
    def test_forked_child(self):
        n=port()
        with self.assertRaisesRegex(QAError,'exited'):
            with OwnedServer(argv(n,'fork'),n,timeout=2):self.fail()
        self.assertTrue(closed(n))
    def test_ignore_term(self):
        n=port()
        with OwnedServer(argv(n,'ignore-term'),n,grace=.1) as s:self.assertEqual(s.run([sys.executable,'-c','pass']),0)
        self.assertTrue(closed(n))
    def test_test_error_exit(self):
        n=port()
        with OwnedServer(argv(n),n) as s:self.assertEqual(s.run([sys.executable,'-c','raise SystemExit(7)']),7)
        self.assertTrue(closed(n))
    def test_timeout(self):
        n=port()
        with self.assertRaisesRegex(QAError,'timed out'):
            with OwnedServer(argv(n),n) as s:s.run([sys.executable,'-c','import time;time.sleep(10)'],timeout=.15)
        self.assertTrue(closed(n))
    def test_server_dies_midtest(self):
        n=port()
        with self.assertRaisesRegex(QAError,'exited'):
            with OwnedServer(argv(n,'die'),n) as s:s.run([sys.executable,'-c','import time;time.sleep(2)'])
        self.assertTrue(closed(n))
    def test_owned_warmup(self):
        n=port();start=time.monotonic()
        with OwnedServer(argv(n,'warming'),n,timeout=2) as s:
            self.assertGreaterEqual(time.monotonic()-start,.30);self.assertEqual(s.run([sys.executable,'-c','pass']),0)
        self.assertTrue(closed(n))
    def test_no_shell_or_remote(self):
        for a,n,h,path in [('echo bad',port(),'127.0.0.1','/ok'),([],port(),'127.0.0.1','/ok'),(['echo'],1,'127.0.0.1','/ok'),(['echo'],port(),'0.0.0.0','/ok'),(['echo'],port(),'example.com','/ok'),(['echo'],port(),'127.0.0.1','//bad')]:
            with self.assertRaises(ValueError):OwnedServer(a,n,host=h,health_path=path)
if __name__=='__main__':unittest.main(verbosity=2)
