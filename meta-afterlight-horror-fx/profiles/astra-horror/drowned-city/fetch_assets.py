import urllib.request,json,hashlib,concurrent.futures,pathlib
P=pathlib.Path; tasks=[]
for name in ['rock_wall_02','concrete_floor_02','rusty_metal_04','damaged_plaster']:
 p=P('source')/(name+'.json')
 if not p.exists():p.write_bytes(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/'+name,headers={'User-Agent':'META/1.0'}),timeout=30).read())
 d=json.loads(p.read_text())
 for key in ['diff','nor_gl','rough']+(['metal'] if name=='rusty_metal_04' else []):
  match=next((x for x in d if x.lower()==key or (key=='diff' and x.lower()=='diffuse')),None)
  assert match and '1k' in d[match],(name,key)
  v=d[match]['1k'].get('jpg') or d[match]['1k'].get('png');tasks.append((P('assets')/name/(key+'.jpg'),v))
def get(t):
 p,v=t;p.parent.mkdir(parents=True,exist_ok=True)
 if not p.exists() or hashlib.md5(p.read_bytes()).hexdigest()!=v['md5']:
  if p.parent.name=='damaged_plaster':
   old=P('../astra-horror-first')/p
   if old.exists() and hashlib.md5(old.read_bytes()).hexdigest()==v['md5']:p.write_bytes(old.read_bytes())
  if not p.exists() or hashlib.md5(p.read_bytes()).hexdigest()!=v['md5']:
   req=urllib.request.Request(v['url'],headers={'User-Agent':'META/1.0'});b=urllib.request.urlopen(req,timeout=45).read();assert hashlib.md5(b).hexdigest()==v['md5'];p.write_bytes(b)
 b=p.read_bytes();assert hashlib.md5(b).hexdigest()==v['md5']
 print(p,len(b),flush=True);return {'path':str(p),'url':v['url'],'md5':v['md5'],'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as e:result=list(e.map(get,tasks))
P('source/provenance.json').write_text(json.dumps({'license':'CC0','terms':'https://polyhaven.com/license','files':result},indent=2))
