"""Synthetic loopback test-only server. Optional local authorized source file, never serves directories."""
import argparse,os,signal,sys,time
from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--port',type=int,required=True);p.add_argument('--kind',default='normal',choices=['normal','wrong','exit','fork','ignore-term','die','warming']);p.add_argument('--artifact',type=Path);a=p.parse_args()
if a.kind=='exit':sys.exit(19)
if a.kind=='fork':
    if os.fork()!=0:sys.exit(0) # child stays in parent's owned session
if a.kind=='ignore-term':signal.signal(signal.SIGTERM,signal.SIG_IGN)
warm_until=time.monotonic()+.35
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path=='/__meta_ready':
            self.send_response(503 if a.kind=='warming' and time.monotonic()<warm_until else 200);self.send_header('X-META-QA-Nonce',os.environ.get('META_QA_NONCE','missing') if a.kind!='wrong' else 'stale');body=b'ready'
        elif self.path=='/index.html':
            self.send_response(200);body=a.artifact.read_bytes() if a.artifact else b'<!doctype html><title>owned test</title>'
        else:self.send_response(404);body=b'not found'
        self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def log_message(self,*x):pass
class S(HTTPServer):allow_reuse_address=True
srv=S(('127.0.0.1',a.port),Handler);print(os.getpid(),flush=True)
if a.kind=='die':
    srv.timeout=.03;end=time.monotonic()+.55
    while time.monotonic()<end:srv.handle_request()
else:srv.serve_forever(poll_interval=.05)
