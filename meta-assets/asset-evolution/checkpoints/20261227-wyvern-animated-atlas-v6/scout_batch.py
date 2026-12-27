"""Read-only public GitHub metadata: no build, no candidate license inference."""
import json,subprocess,pathlib,concurrent.futures,re,sys
root=pathlib.Path(sys.argv[1]).resolve();rows=json.loads(pathlib.Path(sys.argv[2]).read_text())
def scout(row):
 title,url=row;name=url.split('/')[-1];p=root/name
 try:
  if not p.exists():
   r=subprocess.run(['git','clone','--depth','1','--filter=blob:none','--no-checkout',url,str(p)],capture_output=True,text=True,timeout=75)
   if r.returncode:return {'title':title,'url':url,'error':r.stderr[-220:]}
  def git(*args):return subprocess.check_output(['git','-C',str(p),*args],text=True,timeout=45)
  rev=git('rev-parse','HEAD').strip();items=git('ls-tree','-r','--name-only','HEAD').splitlines()
  licences=[x for x in items if re.search(r'(^|/)(license|licence|copying|credits|attribution|notice)(\.|$)',x,re.I)]
  model=[x for x in items if re.search(r'\.(glb|gltf|fbx|blend|obj|dae|vrm|usd|usdz|bvh)$',x,re.I)]
  docs={}
  for f in licences[:12]:
   try:docs[f]=git('show','HEAD:'+f)[:16000]
   except:pass
  for f in ['README.md','README','readme.md']:
   if f in items:
    try:docs[f]=git('show','HEAD:'+f)[:30000]
    except:pass
    break
  return {'title':title,'url':url,'sha':rev,'models':model,'license_paths':licences,'docs':docs,'asset_admission':'unverified'}
 except Exception as e:return {'title':title,'url':url,'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 out=list(pool.map(scout,rows))
pathlib.Path(sys.argv[3]).write_text(json.dumps(out,indent=2))
for a in out:print(a['title'],a.get('sha'),len(a.get('models',[])),a.get('license_paths'),a.get('error'))
