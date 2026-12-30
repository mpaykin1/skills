from pathlib import Path
import urllib.request,json,hashlib,concurrent.futures
pin='c3b7430d145ebedb7248e0b92a86780d14c8c211'
root=Path(__file__).resolve().parent; api=f'https://api.github.com/repos/anomalyco/blood/git/trees/{pin}?recursive=1'
d=json.loads(urllib.request.urlopen(api,timeout=35).read());assert not d.get('truncated')
rows=[p for p in d['tree'] if p['type']=='blob' and p['path'].startswith('pkg/image/') and p['path'].endswith('.blood') and '_tests.blood' not in p['path'] and '/fixtures/' not in p['path'] and '/cabi/' not in p['path']]
rows+=[p for p in d['tree'] if p['path']=='LICENSE']
rows+=[p for p in d['tree'] if p['type']=='blob' and p['path'].startswith('pkg/verify/') and (p['path'].endswith('.blood') or p['path'].endswith('README.md')) and '_tests.blood' not in p['path']]
def f(p):
 s=p['path'];dest=(root/'vendor/verify'/s.removeprefix('pkg/verify/')) if s.startswith('pkg/verify/') else root/'pinned'/s;dest.parent.mkdir(parents=True,exist_ok=True)
 raw=dest.read_bytes() if dest.exists() else urllib.request.urlopen(f'https://raw.githubusercontent.com/anomalyco/blood/{pin}/{s}',timeout=45).read()
 assert len(raw)==p['size'] and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\x00'+raw).hexdigest()==p['sha'],s
 if not dest.exists():dest.write_bytes(raw)
 return dict(path=s,bytes=len(raw),git_blob=p['sha'],sha256=hashlib.sha256(raw).hexdigest())
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: receipts=list(pool.map(f,rows))
(root/'upstream-provenance.json').write_text(json.dumps({'commit':pin,'source_only':receipts},indent=2)+'\n')
print(len(receipts),sum(p['bytes'] for p in receipts))
