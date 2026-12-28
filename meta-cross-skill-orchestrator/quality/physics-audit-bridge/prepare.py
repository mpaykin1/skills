"""Fetch two pinned public npm distributions; verify full tar integrity, extract only permitted exact code and license."""
import base64,hashlib,io, pathlib,tarfile,urllib.request
P=pathlib.Path(__file__).resolve().parent
spec={
 "rapier":("https://registry.npmjs.org/@dimforge/rapier3d-compat/-/rapier3d-compat-0.21.0.tgz","tCl1HPGwOhn5aCQbgqWbOH+Nx/5fnr3IPAnzQuR7zIhC/raqi2yxC6LhvZqjdI2El5hQgY5RDAwDrAjAi2FdPA==", "package/dist/rapier.mjs","02dc6a4e2fffc013bab08fbb44fa68f501d8303615e9afe4c7d89ad4eedda0d0","RAPIER-LICENSE"),
 "jolt":("https://registry.npmjs.org/jolt-physics/-/jolt-physics-1.1.2.tgz","rkwIYyagu1O7Kl4LbeUcfoYDKAHXcBl6KuJEXjGLcPWTrWO81sCB5IOMnMkiIjpgr+HnVqcAySAKnYlVW5mKXg==","package/dist/jolt-physics.wasm-compat.js","c2555fa7fdc09ab079f8cdbe6faf8f2a2fea0c7fa8d078fc486101aea6e06b7e","JOLT-LICENSE")}
d=P/'vendor';d.mkdir(exist_ok=True)
for name,(url,integrity,member,digest,license_name) in spec.items():
 with urllib.request.urlopen(url,timeout=60) as response:
  data=response.read(20_000_001)
 if len(data)>20_000_000 or base64.b64encode(hashlib.sha512(data).digest()).decode()!=integrity:
  raise RuntimeError(f"{name}: package integrity failed")
 with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as tar:
  payload=tar.extractfile(member).read()
  if hashlib.sha256(payload).hexdigest()!=digest:raise RuntimeError("runtime mismatch")
  (d/(name+'.mjs')).write_bytes(payload)
  (d/license_name).write_bytes(tar.extractfile('package/LICENSE').read())
 print(name,"pin verified")
