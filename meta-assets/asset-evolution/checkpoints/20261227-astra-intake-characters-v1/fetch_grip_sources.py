"""Retrieve the explicitly CC BY 4.0 Grip School character files, pinned by manifest."""
import argparse,concurrent.futures,hashlib,json,pathlib,urllib.request
p=argparse.ArgumentParser();p.add_argument('manifest',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
m=json.loads(a.manifest.read_text());assert m['source']=='https://github.com/snowmaker/grip-school'
revision=m['revision'];assert len(revision)==40 and all(c in '0123456789abcdef' for c in revision)
def get(x):
 dest=a.output/pathlib.Path(x['local_path']);assert dest.resolve().is_relative_to(a.output.resolve())
 if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest()==x['sha256']:return
 url=f"https://raw.githubusercontent.com/snowmaker/grip-school/{revision}/{x['path']}"
 with urllib.request.urlopen(url,timeout=60) as r:b=r.read()
 assert len(b)==x['bytes'] and hashlib.sha256(b).hexdigest()==x['sha256'],x['path']
 dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:list(ex.map(get,m['files']))
a.output.mkdir(parents=True,exist_ok=True);(a.output/'manifest.json').write_text(json.dumps(m,indent=2))
print('Verified',len(m['files']),'files')
