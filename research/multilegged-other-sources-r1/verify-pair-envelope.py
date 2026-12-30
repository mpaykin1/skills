"""Release gate for user's one/two-creature HTML preference; payload checks separate."""
import pathlib,re,json,hashlib,sys
out=[]
for file in sys.argv[1:]:
 p=pathlib.Path(file);raw=p.read_bytes();html=raw.decode('utf8')
 ids=re.findall(r'<button\s+[^>]*data-count="([^"]+)"',html)
 if not 1<=len(set(ids))<=2 or len(ids)!=len(set(ids)):raise SystemExit(f'HOLD {p.name}: {ids}; maximum 2 selectable models')
 if len(raw)>5*1024*1024:raise SystemExit(f'HOLD {p.name}: exceeds target mobile 5 MiB, split or further optimize without quality regression')
 out.append({'file':p.name,'selectableModels':ids,'size':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
print(json.dumps(out,indent=2))
