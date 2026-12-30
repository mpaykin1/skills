from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,base64,hashlib,io,shutil,subprocess,os
from PIL import Image
import numpy as np
P=Path.cwd();R={};images={}
angles={'front':[[1.8,2.45,13],[0,4.1,-.4]],'right':[[23,9,-6],[0,5,-6]],'back':[[-1,8,-36],[0,5,-7]],'left':[[-24,8,-7],[0,5,-7]],'canopy':[[.01,36,-8],[0,4,-8]],'under':[[.8,.65,3],[.15,7,-1]],'bark':[[-3.9,2.13,3.45],[-5.4,2.65,1.1]],'far':[[1.8,4.7,23],[0,4.4,-2]]}
camera={'eye':[1.8,2.45,13],'aim':[0,5.35,-.4],'fov':54};roi={'left':.29,'right':.71,'top':.25,'bottom':.61};phase=2.125
def cap(pg,name,view,isolated=None,mask=False):
 d=pg.evaluate("""a=>{let f=violetForest;f.diagnostics(0);f.isolate(a[2]===null?undefined:a[2]);f.mask(a[3]);f.look(a[0],a[1]);f.draw(a[4]);return {png:document.querySelector('canvas').toDataURL('image/png').split(',')[1],gl:f.renderer.getContext().getError(),lod:f.vineGroups.filter(g=>g.buffer.index===g.far).length}}""",view+[isolated,mask,phase])
 assert d['gl']==0
 raw=base64.b64decode(d.pop('png'));(P/(name+'.png')).write_bytes(raw);images[name]=np.array(Image.open(io.BytesIO(raw)).convert('RGB'));return {'sha':hashlib.sha256(raw).hexdigest(),'lod':d['lod']}
def stats(a,b):
 p,q=images[a],images[b];d=np.abs(p.astype(np.int16)-q.astype(np.int16)).max(2);x=p[:,:,0]>127;y=q[:,:,0]>127;u=np.count_nonzero(x|y)
 return {'exact':int(np.count_nonzero(d==0)),'total':int(d.size),'meanMaxChannelDelta':float(d.mean()),'max':int(d.max()),'iou':float(np.count_nonzero(x&y)/u) if u else None}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for tag,file,isHQ in [('R2HQ','original/Violet-Forest-HQ.html',True),('R3HQ','VioletForestHQ3.html',True),('R2Compact','original/Violet-Forest-Compact.html',False),('R3Compact','VioletForest3.html',False)]:
  pg=b.new_page(viewport={'width':864,'height':576},device_scale_factor=1);err=[];http=[];pg.on('pageerror',lambda x:err.append(str(x)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
  pg.goto((P/file).as_uri()+'?probe&seed=45173');pg.wait_for_function('window.violetForest&&window.violetForest.frames>0',timeout=95000);res={}
  res['measure']=pg.evaluate('('+Path('measure-original.js').read_text()+')()')
  res['views']={}
  for v in (list(angles) if isHQ else ['front','under','bark','far']):res['views'][v]=cap(pg,tag+'-'+v,angles[v])
  for v in ['front','far']:res['views']['arch-'+v]=cap(pg,tag+'-arch-'+v,angles[v],'arch',True)
  if isHQ:
   # exact prior isolated forest topology and depth/moss criteria
   pg.evaluate('violetForest.mask(false)');a=pg.evaluate('('+Path('audit-original.js').read_text()+')',{'camera':camera,'roi':roi})
   depth={k:a[k] for k in ['depthCounts','spread','width','height']};depth['layerSHA']=[hashlib.sha256(base64.b64decode(s)).hexdigest() for s in a['layers']]
   depth['moss']=[]
   for q in a['macro']:
    v={k:x for k,x in q.items() if k not in ['beauty','maps','moss']};v['imageSHA']={k:hashlib.sha256(base64.b64decode(q[k])).hexdigest() for k in ['beauty','maps','moss']};depth['moss'].append(v)
   res['depthMoss']=depth
   if tag=='R3HQ':
    res['treeMaskSHA']=[]
    for i in range(12):
     c,r=pg.evaluate("id=>{let o=violetForest.world.grove[id].mesh;o.geometry.computeBoundingBox();let b=o.geometry.boundingBox;return [b.getCenter(new THREE.Vector3()).toArray(),b.getSize(new THREE.Vector3()).length()]}",i)
     res['treeMaskSHA'].append(cap(pg,tag+f'-tree-{i+1}',[[c[0],c[1]+r*.16,c[2]+r*.95],c],i,True)['sha'])
    center=[-5.4,5.4,1];res['sixTreeViews']=[]
    for i,off in enumerate([[0,2,16],[16,2,0],[0,2,-16],[-16,2,0],[0,17,.01],[0,-17,.01]]):
     res['sixTreeViews'].append(cap(pg,tag+f'-tree0-side-{i+1}',[[center[k]+off[k] for k in range(3)],center],0,False)['sha'])
   # Exact 120-frame native leaf-only motion sequence from old audit.cjs, same phases and shader.
   pg.evaluate('violetForest.mask(false)')
   motion=pg.evaluate(Path('motion-original.js').read_text())
   q=P/('flow-'+tag);(q/'evidence').mkdir(parents=True,exist_ok=True)
   (q/'evidence'/'leaf-frames.gray').write_bytes(b''.join(base64.b64decode(x) for x in motion['frames']))
   (q/'evidence'/'leaf-sampling.json').write_text(json.dumps({'w':motion['w'],'h':motion['h'],'fps':24,'frames':len(motion['frames']),'tips':motion['tips']}))
   shutil.copy(P/'original'/'flow.py',q/'flow.py')
   res['flowNativeFrames']=len(motion['frames'])
  res['errors']=err;res['http']=http;assert not err and not http;R[tag]=res;pg.close();print(tag,'measure',res['measure']['openEdges'],res['measure']['degenerate'],res['measure']['rootContact'],'depth',res.get('depthMoss',{}).get('depthCounts'),flush=True);(P/'strict-receipt.json').write_text(json.dumps(R,indent=2))
 b.close()
for tag in ['R2HQ','R3HQ']:
 q=P/('flow-'+tag);env=dict(os.environ);env['PYTHONPATH']='/tmp/violet-flow-cv'+(os.pathsep+env['PYTHONPATH'] if env.get('PYTHONPATH') else '')
 z=subprocess.run(['python',str(q/'flow.py')],env=env,capture_output=True,text=True)
 (q/'flow.log').write_text(z.stdout+z.stderr)
 R[tag]['flowExit']=z.returncode
 if z.returncode==0:R[tag]['flow']=json.loads((q/'evidence'/'flow.json').read_text())
R['parity']={}
for base in ['R2','R3']:
 R['parity'][base]={v:stats(base+'HQ-'+v,base+'Compact-'+v) for v in ['front','under','bark','far','arch-front','arch-far']}
R['parity']['R2vsR3HQ']={v:stats('R2HQ-'+v,'R3HQ-'+v) for v in angles}
R['parity']['R2vsR3Compact']={v:stats('R2Compact-'+v,'R3Compact-'+v) for v in ['front','under','bark','far','arch-front','arch-far']}
(P/'strict-receipt.json').write_text(json.dumps(R,indent=2))
