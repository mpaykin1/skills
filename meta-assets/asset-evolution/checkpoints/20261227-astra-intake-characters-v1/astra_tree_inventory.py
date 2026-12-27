import urllib.request, urllib.error, json, pathlib, concurrent.futures, re, sys, time
import argparse
ap=argparse.ArgumentParser(description='Resume an Astra repository tree inventory; never imports assets')
ap.add_argument('prior',type=pathlib.Path);ap.add_argument('fresh',type=pathlib.Path);ap.add_argument('output',type=pathlib.Path);ap.add_argument('--limit',type=int,default=25);args=ap.parse_args()
S=args.prior
prior=json.loads(S.read_text()); old={x['id']:x for x in prior['entries']}; fresh=json.load(open(args.fresh)); entries=[]
for x in fresh['games']:
 e={k:x[k] for k in ('id','title','maker','page_url','source_url','category_hints')}
 if x['id'] in old and old[x['id']]['source_url']==x['source_url']:e.update(old[x['id']])
 else:e['status']='discovered'
 entries.append(e)
byrepo={}
for e in entries:
 if e['status'] in ('discovered','unresolved','partial_tree'):byrepo.setdefault(e['source_url'].lower(),[]).append(e)
def priority(item):
 u,es=item
 return (0 if any(x['id'] in old for x in es) else 1,0 if re.search(r'last-light|war-of-light|vesper|whale|bird|tiny-god|crownfall|last-train|fog-of-kings|thimblekeep|hundeskoven|envy|mars-by-friday',u,re.I) else 1)
def inspect(item):
 u,es=item; repo=es[0]['source_url'].split('github.com/',1)[1].strip('/')
 try:
  req=urllib.request.Request('https://api.github.com/repos/'+repo+'/git/trees/HEAD?recursive=1',headers={'User-Agent':'META-Asset-Inventory','Accept':'application/vnd.github+json'})
  with urllib.request.urlopen(req,timeout=18) as r: d=json.load(r);remain=r.headers.get('X-RateLimit-Remaining')
  paths=[t['path'] for t in d['tree'] if t['type']=='blob']
  models=[p for p in paths if re.search(r'\.(?:glb|gltf|fbx|obj|blend|dae|stl|ply|vrm|usd[azc]?|3ds|md5mesh|vox|mesh|abc)$',p,re.I)]
  model_code=[p for p in paths if re.search(r'(?:monster|creature|beast|wyvern|dragon|zombie|demon|boss|alien|gorilla|kaiju|animal|insect|spider|enemy|enemies|mutant|avatar|character|humanoid|rider|rig|skeleton|npc|mob|model|mesh)',p,re.I) and re.search(r'\.(?:js|mjs|ts|tsx|jsx|py|gd|cs|cpp|h|json|tres|tscn)$',p,re.I) and not re.search(r'(?:node_modules|vendor|dist|package-lock|\.min\.)',p,re.I)]
  licenses=[p for p in paths if re.search(r'(?:^|/)(?:LICENSE|LICENCE|COPYING|CREDITS|ATTRIBUTION|NOTICE|THIRD_PARTY)(?:[-_.][^/]*)?$',p,re.I)]
  # Keep source trees as observed, not licence admissions.
  return u,dict(status='source_inventory_only' if not d.get('truncated') else 'partial_tree',tree_sha=d['sha'],truncated=d.get('truncated',False),models=models,model_code=model_code,licenses=licenses,asset_license_status='not_verified_by_inventory',inventory_mode='recursive_git_tree_HEAD',blob_sizes={x['path']:x.get('size') for x in d['tree'] if x['path'] in models}),remain
 except Exception as ex:return u,{'status':'unresolved','error':str(ex),'asset_license_status':'not_verified_by_inventory'},None
items=sorted(byrepo.items(),key=priority)[:args.limit];print('queue',len(items),'total',len(byrepo),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
 for u,data,remaining in ex.map(inspect,items):
  for e in byrepo[u]:e.update(data)
  print(data['status'],u,'models',len(data.get('models',[])),'code',len(data.get('model_code',[])),'rate',remaining,flush=True)
out={'source':fresh['endpoint'],'scope':'open-source tag','catalog_complete':fresh['complete'],'source_entries':len(entries),'inspected_entries':sum(x['status']=='source_inventory_only' for x in entries),'note':'Repository trees are structural inventory only, not asset-level licence clearance; procedural code and embedded meshes may be missed. No assets imported by inventory. Earlier tree records retained and not refreshed this pass.','entries':entries}
args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2));print('TOTAL',out['source_entries'],out['inspected_entries'],flush=True)
