#!/usr/bin/env python3
"""Extract exact gzip/base64 data from an explicitly authorized local input.
Never executes HTML. Never publishes input, derived payload or hashes."""
import base64,gzip,hashlib,json,pathlib,re,sys
if len(sys.argv)!=3: raise SystemExit("usage: prepare-payload.py AUTHORIZED_HTML PRIVATE_OUTPUT_DIR")
src=pathlib.Path(sys.argv[1]);d=pathlib.Path(sys.argv[2])
b=src.read_bytes()
if len(b)>64*1024*1024: raise SystemExit("input too large")
pat=re.compile(rb'const packed="([A-Za-z0-9+/=]+)"')
m=list(pat.finditer(b))
if len(m)!=1: raise SystemExit("require exactly one supported packed transport string")
bs=m[0].group(1); gz=base64.b64decode(bs,validate=True)
if base64.b64encode(gz)!=bs: raise SystemExit("noncanonical base64")
if len(gz)<18 or gz[:10]!=bytes.fromhex("1f8b0800000000000203"):raise SystemExit("unsupported gzip header; HOLD instead of patching source")
# Bound decode according to C++ route limit; result is still exact original.
import io
with gzip.GzipFile(fileobj=io.BytesIO(gz)) as f:
 raw=f.read(64*1024*1024+1)
if not raw or len(raw)>=64*1024*1024:raise SystemExit("raw input limit")
d.mkdir(parents=True,exist_ok=False)
for name,data in [("raw.bin",raw),("gzip.bin",gz),("base64.txt",bs)]:
 (d/name).write_bytes(data)
(d/"private-input-receipt.json").write_text(json.dumps({"source_sha256":hashlib.sha256(b).hexdigest(),"files":{n:{"bytes":len(v),"sha256":hashlib.sha256(v).hexdigest()} for n,v in [("raw.bin",raw),("gzip.bin",gz),("base64.txt",bs)]}},indent=2))
