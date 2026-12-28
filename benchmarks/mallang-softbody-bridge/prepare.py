"""Fetch exact meshoptimizer 0.25.0 code and compile selected source shader scalar excerpts."""
import base64,hashlib,io,pathlib,tarfile,urllib.request,subprocess
P=pathlib.Path(__file__).resolve().parent
url='https://registry.npmjs.org/meshoptimizer/-/meshoptimizer-0.25.0.tgz'
with urllib.request.urlopen(url,timeout=60) as r:buf=r.read(2_000_000)
assert base64.b64encode(hashlib.sha512(buf).digest()).decode()=='ewwuAo3ujPZ7T3Y2oTkEoLlXvNOqnr0cjyAxfv5djXJqwD9QlxDDO0qGtsqB4Z9QUVvhruKXg9q/xfK9I5S1xQ=='
d=P/'node_modules/meshoptimizer';d.mkdir(parents=True,exist_ok=True)
with tarfile.open(fileobj=io.BytesIO(buf),mode='r:gz') as t:
 for f in t:
  if f.name in ('package/package.json','package/meshopt_decoder.module.js','package/LICENSE.md'):
   (d/f.name.split('/')[-1]).write_bytes(t.extractfile(f).read())
subprocess.run(['g++','-O2','-shared','-fPIC',str(P/'source-kernel.cpp'),'-o',str(P/'source-kernel.so')],check=True)
