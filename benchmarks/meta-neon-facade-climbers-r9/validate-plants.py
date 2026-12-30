import json,struct,math,collections,numpy as np
from pathlib import Path
from playwright.sync_api import sync_playwright
P=Path.cwd();d=json.load(open('plants.json'));b=Path('plants.bin').read_bytes();charts=json.load(open('charts2.json'));signs=charts['signs'];queries=[];stats=[]
for p in d['plants']:
 name=p['name'];o=np.array(p['origin']);N=np.array(p['normal']);R=np.array(p['right']);basis=np.stack([R,[0,1,0],N],1)
 v=p['mid'];n=v['vertices'];raw=np.frombuffer(b[v['vertexOffset']:v['indexOffset']],dtype=np.uint8).reshape(n,24);local=np.frombuffer(raw[:,:6].copy().tobytes(),dtype='<i2').reshape(n,3)/1000;org=raw[:,18];world=local@basis.T+o
 indices=np.frombuffer(b[v['indexOffset']:v['indexOffset']+v['triangles']*6],dtype='<u2').reshape(-1,3);tri=world[indices];lo=tri.min(1);hi=tri.max(1)
 overlaps=0
 for s in signs:
  if s['source']!=name:continue
  sl,sh=np.array(s['bounds']);overlaps+=int(np.sum(np.all((lo<=sh)&(hi>=sl),axis=1)))
 # Exact sample by plant and each organ; actual source ray from chart x/y.
 groups={}
 for k in [0,1,5,7,8]:
  js=np.flatnonzero(org==k);step=max(1,len(js)//44);inds=js[::step][:46]
  for j in inds:
   x,y,z=local[j];queries.append({'plant':p['i'],'organ':int(k),'local':[float(x),float(y),float(z)],'name':name,'origin':p['origin'],'n':p['normal'],'u':p['right']})
 stats.append({'i':p['i'],'source':name,'signTriangleAABBOverlaps':overlaps,'verts':n,'triangles':v['triangles']})
with sync_playwright() as w:
 br=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=br.new_context(offline=True,viewport={'width':1280,'height':720});page=c.new_page();page.goto((P/'NeonProbeR9.html').as_uri(),wait_until='commit');page.wait_for_function('()=>window.__cityQA&&window.__cityFrames>1',timeout=180000);page.evaluate('__cityQA.pause(true)')
 result=[]
 for i in range(0,len(queries),500):
  out=page.evaluate('''qs=>qs.map(q=>{let [x,y,z]=q.local;let ray=q.origin.map((v,i)=>v+q.u[i]*x+(i===1?y:0)+q.n[i]*.8);let hit=__cityQA.pick(ray,q.n.map(v=>-v));if(!hit||hit.instance!==q.name||hit.distance>1.55)return {plant:q.plant,organ:q.organ,missing:true};return {plant:q.plant,organ:q.organ,gap:z-(.8-hit.distance),hit:hit.instance}})''',queries[i:i+500]);result+=out
 br.close()
for s in stats:
 rs=[r for r in result if r['plant']==s['i']];g=[r['gap'] for r in rs if 'gap'in r];s.update({'sampleCount':len(rs),'missing':sum(r.get('missing',False) for r in rs),'penetration15mm':sum(x<-.015 for x in g),'minGap':min(g,default=None),'maxGap':max(g,default=None),'rootContact':d['plants'][stats.index(s)]['root']})
summary={'plants':stats,'samples':len(result),'missing':sum(r.get('missing',False)for r in result),'penetration15mm':sum(r.get('gap',0)<-.015 for r in result),'signAABBOverlap':sum(s['signTriangleAABBOverlaps']for s in stats)}
Path('support-receipt.json').write_text(json.dumps(summary,indent=2));Path('support-samples.json').write_text(json.dumps(result));print({k:v for k,v in summary.items()if k!='plants'},flush=True)
print([(s['i'],s['missing'],s['penetration15mm'],s['minGap'],s['signTriangleAABBOverlaps'])for s in stats],flush=True)
