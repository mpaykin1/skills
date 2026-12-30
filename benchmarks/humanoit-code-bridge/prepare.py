"""Download the two exact public upstream dependencies, without install scripts."""
import base64,hashlib,io,pathlib,tarfile,urllib.request
base=pathlib.Path(__file__).resolve().parent
pins=[('three','https://registry.npmjs.org/three/-/three-0.181.2.tgz','k/CjiZ80bYss6Qs7/ex1TBlPD11whT9oKfT8oTGiHa34W4JRd1NiH/Tr1DbHWQ2/vMUypxksLnF2CfmlmM5XFQ=='),('meshoptimizer','https://registry.npmjs.org/meshoptimizer/-/meshoptimizer-0.25.0.tgz','ewwuAo3ujPZ7T3Y2oTkEoLlXvNOqnr0cjyAxfv5djXJqwD9QlxDDO0qGtsqB4Z9QUVvhruKXg9q/xfK9I5S1xQ==')]
for pkg,url,want in pins:
 with urllib.request.urlopen(url,timeout=60) as r:buf=r.read(20_000_001)
 assert len(buf)<=20_000_000 and base64.b64encode(hashlib.sha512(buf).digest()).decode()==want
 with tarfile.open(fileobj=io.BytesIO(buf),mode='r:gz') as t:
  for m in t:
   n=m.name.removeprefix('package/')
   if not m.isfile() or not (n in ('package.json','LICENSE','LICENSE.md') or (pkg=='three' and n.startswith('build/') and n.endswith('.js') and not n.endswith('.min.js')) or (pkg=='meshoptimizer' and n.endswith(('.js','.mjs','.cjs')))):continue
   target=base/'node_modules'/pkg/n;assert target.resolve().is_relative_to((base/'node_modules'/pkg).resolve());target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(t.extractfile(m).read())
 print(pkg,'pin verified')
