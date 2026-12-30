#!/usr/bin/env python3
"""Real native transport guards on a synthetic source, both compile modes.
No owner input or third-party assets."""
import base64,gzip,hashlib,os,pathlib,subprocess,sys,tempfile
root=pathlib.Path(__file__).resolve().parent
build=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "build").resolve()
with tempfile.TemporaryDirectory(prefix="microprofile-guard-") as tmp:
 p=pathlib.Path(tmp)
 # Valid canonical level9 gzip; deterministic synthetic input only.
 b=b''.join((f"test-row-{i:06d}-data-".encode()+hashlib.sha256(str(i).encode()).hexdigest().encode()+b'\n') for i in range(1600))
 gz=bytearray(gzip.compress(b,9,mtime=0));gz[9]=3; gz=bytes(gz)
 # gzip bitstream may differ between host Python and native zlib. Fail closed.
 for n,data in [("raw.bin",b),("gzip.bin",gz),("base64.txt",base64.b64encode(gz))]: (p/n).write_bytes(data)
 for mode in ("off","on"):
  prefix=[sys.executable,str(root/"offline-run.py"),str(build/f"profile-{mode}")]
  args=[str(p/n) for n in ("raw.bin","gzip.bin","base64.txt")]+["10","-"]
  own=subprocess.run([*prefix,*args],capture_output=True,text=True)
  if own.returncode!=0 or "exact=1" not in own.stdout:raise SystemExit("synthetic exact guard failed: "+own.stderr)
  for i in (1,2):
   q=pathlib.Path(args[i]);clean=q.read_bytes();bad=bytearray(clean);bad[100]^=1;q.write_bytes(bad)
   neg=subprocess.run([*prefix,*args],capture_output=True,text=True)
   q.write_bytes(clean)
   if neg.returncode!=2 or "FAIL: exact" not in neg.stderr:raise SystemExit("corrupted expected source passed")
 print("PASS 2 actual native positive modes; 4 corrupt gzip/base64 negatives")
