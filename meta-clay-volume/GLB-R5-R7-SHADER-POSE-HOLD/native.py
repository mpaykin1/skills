from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,base64,hashlib,io,time,numpy as np
from PIL import Image
p=P.cwd();out=p/'native';out.mkdir(exist_ok=True);pre=json.load(open('preregister.json'));sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'diagnostic.html').read_bytes())==pre['candidateSHA']
r={'status':'RUNNING','preregSHA':sha((p/'preregister.json').read_bytes()),'runs':[]}
cases=[('idle',0,'full',-.26,1,1),('idle',12,'helm',-.26,1,1),('walk',12,'full',.55,1,1),('walk',24,'hands',-.4,1,1),('guard',24,'full',.55,1,1),('guard',36,'shield',-.45,1,1),('salute',24,'full',.25,1,1),('salute',36,'helm',.2,1,1),('idle',12,'helm',-.26,0,1),('idle',12,'helm',-.26,1,0)]
def save():(out/'receipt.json').write_text(json.dumps(r,indent=2))
def raw(a):return base64.b64decode(a['png'].split(',')[1])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,wh in [('landscape',(640,360)),('portrait',(360,640))]:
  c=b.new_context(offline=True,viewport={'width':wh[0],'height':wh[1]},has_touch=mode=='portrait');q=c.new_page();errors=[];http=[];q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda e:http.append(e.url) if e.url.startswith(('http:','https:')) else None);t=time.monotonic();q.goto((p/'diagnostic.html').resolve().as_uri(),wait_until='commit',timeout=90000);q.wait_for_function('()=>{if(window.__clayFailure)throw Error(window.__clayFailure);return window.__clayReady}',timeout=120000)
  receipt={'mode':mode,'cold':time.monotonic()-t,'errors':errors,'http':http,'materialReceipt':q.evaluate('__clayQA.restore'),'cases':[]};r['runs'].append(receipt);save()
  for i,(act,k,focus,orbit,pr,fi) in enumerate(cases):
   packet=q.evaluate('([a,k,f,o,p,x])=>[__clayQA.draw("source",a,k,f,o,.10,p,x),__clayQA.draw("imported",a,k,f,o,.10,p,x),__clayQA.draw("source",a,k,f,o,.10,p,x)]',[act,k,focus,orbit,pr,fi])
   a,b2,c2=map(raw,packet);aa=np.array(Image.open(io.BytesIO(a))).astype('i2');bb=np.array(Image.open(io.BytesIO(b2))).astype('i2');d=np.max(np.abs(aa[:,:,:3]-bb[:,:,:3]),2);diff=np.abs(aa[:,:,:3]-bb[:,:,:3]);row={'act':act,'frame':k,'focus':focus,'print':pr,'finish':fi,'sourceReturnExact':a==c2,'importedExact':a==b2,'changedAny':int((d>0).sum()),'changed3':int((d>=3).sum()),'max':int(d.max()),'mae':float(diff.mean()),'p99':float(np.quantile(diff,.99)),'sourceSHA':sha(a),'importedSHA':sha(b2),'draws':[q['draws'] for q in packet],'triangles':[q['triangles'] for q in packet],'gl':[q['gl'] for q in packet]};receipt['cases'].append(row);save()
   assert row['sourceReturnExact'] and row['gl']==[0,0,0],row;row['drawExact']=len(set(row['draws']))==1 and len(set(row['triangles']))==1
   for n,data in [('source',a),('imported',b2)]: (out/f'{mode}-{i}-{n}.png').write_bytes(data)
   print(mode,i,row['importedExact'],row['changed3'],row['max'],row['mae'],flush=True)
  assert not errors and not http;receipt['status']='SCOPED_PASS' if all(x['importedExact'] and x['drawExact'] for x in receipt['cases']) else 'HOLD';save();c.close()
 b.close()
r['status']='SCOPED_PASS' if all(x['status']=='SCOPED_PASS' for x in r['runs']) else 'HOLD';save();print(r['status'])
