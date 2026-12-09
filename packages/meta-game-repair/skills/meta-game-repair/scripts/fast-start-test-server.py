from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote,urlsplit
import gzip,io,sys
class Handler(SimpleHTTPRequestHandler):
 def send_head(self):
  loc=Path(self.translate_path(self.path))
  if loc.is_dir():loc=loc/'index.html'
  if loc.is_file() and loc.suffix in ('.js','.mjs','.html','.json','.svg') and 'gzip' in self.headers.get('Accept-Encoding',''):
   b=cache.get(loc)
   if b is None:
    b=gzip.compress(loc.read_bytes(),compresslevel=6);cache[loc]=b
   self.send_response(200);self.send_header('Content-Type',self.guess_type(loc));self.send_header('Content-Encoding','gzip')
   self.send_header('Vary','Accept-Encoding');self.send_header('Content-Length',str(len(b)));self.end_headers()
   return io.BytesIO(b)
  return super().send_head()
cache={}
ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),Handler).serve_forever()
