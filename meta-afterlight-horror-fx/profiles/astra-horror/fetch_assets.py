import urllib.request,json,hashlib,concurrent.futures,pathlib
P=pathlib.Path
tasks=[]
for name in ['Lantern_01','WoodenChair_01','WoodenTable_02']:
 p=P('source')/(name+'.json')
 if not p.exists():
  req=urllib.request.Request('https://api.polyhaven.com/files/'+name,headers={'User-Agent':'META/1.0'})
  p.write_bytes(urllib.request.urlopen(req,timeout=30).read())
 d=json.load(open(p))['gltf']['1k']['gltf']
 b=P('assets')/name
 tasks.append((b/(name+'.gltf'),d))
 for path,v in d['include'].items():tasks.append((b/path,v))
for name in ['damaged_plaster','old_wood_floor','wood_table_worn','dark_paneled_wood']:
 p=P('source')/(name+'.json')
 if not p.exists():
  req=urllib.request.Request('https://api.polyhaven.com/files/'+name,headers={'User-Agent':'META/1.0'})
  p.write_bytes(urllib.request.urlopen(req,timeout=30).read())
 d=json.load(open(p))
 for key in ['diff','nor_gl','rough']:
  match=next((x for x in d if x.lower()==key or (key=='diff' and x.lower()=='diffuse')),None)
  if match and '1k' in d[match]:
   v=d[match]['1k'].get('jpg') or d[match]['1k'].get('png');tasks.append((P('assets')/name/(key+'.'+('jpg' if 'jpg' in d[match]['1k'] else 'png')),v))
def get(t):
 p,v=t;p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists() and hashlib.md5(p.read_bytes()).hexdigest()==v['md5']:return {'path':str(p),'url':v['url'],'md5':v['md5'],'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size}
 r=urllib.request.Request(v['url'],headers={'User-Agent':'META-asset-research/1.0'})
 with urllib.request.urlopen(r,timeout=45) as f:b=f.read()
 assert hashlib.md5(b).hexdigest()==v['md5'],p
 p.write_bytes(b);print(p,len(b),flush=True)
 return {'path':str(p),'url':v['url'],'md5':v['md5'],'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as e:result=list(e.map(get,tasks))
json.dump({'license':'CC0','terms':'https://polyhaven.com/license','files':result},open('source/provenance.json','w'),indent=2)
