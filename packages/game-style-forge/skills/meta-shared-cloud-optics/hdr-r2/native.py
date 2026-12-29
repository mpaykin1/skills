from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,hashlib,json,io,numpy as np
from PIL import Image
P=Path(__file__).resolve().parent;O=P/'native';O.mkdir(exist_ok=True)
R=[]
for label,w,h,mobile in [('land',480,320,False),('port',320,480,True)]:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
  errs=[];net=[]
  page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  page.on('request',lambda r:net.append(r.url) if r.url.startswith(('http:','https:')) else None)
  def setup(path):
   page.goto(path.as_uri(),wait_until='domcontentloaded',timeout=90000)
   page.wait_for_function("window.__tideline && document.getElementById('loading').classList.contains('done')",timeout=90000)
   page.evaluate("""()=>{let d=__tideline; Object.assign(d.flags,{metaPaused:true,metaKeepQuality:true,metaDeterministic:true,metaFixedTime:42});d.set({autopilot:false,time:19.7,clouds:.38,rain:0,wind:1.2,waveHeight:.34,foam:.14,exposure:1.2});d.settle();d.look(1,5,-11,9,2.2,-30)}""")
  def cap(name,expr):
   ret=page.evaluate(expr); png=base64.b64decode(ret.pop('png').split(',')[1]);(O/f'{label}-{name}.png').write_bytes(png);ret['sha']=hashlib.sha256(png).hexdigest();print(label,name,ret,flush=True)
   return np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype('int16'),ret
  setup(P.parent/'tide-open-repair/Tide2.html')
  old,oldr=cap('source',"()=>{let d=__tideline;d.tick();return {png:d.metaPNG(),state:d.metaState()}}")
  setup(P/'Tide3.html')
  def c(name,enabled,bloom,grade,reflect=True,t=42):
   return cap(name,f"""()=>{{let d=__tideline;d.flags.metaFixedTime={t};d.hdrMode({str(enabled).lower()},{str(bloom).lower()},{grade});d.hdrReflect({str(reflect).lower()});let a=d.hdrState(); d.tick();let state=d.hdrState();return {{png:d.metaPNG(),state,mirrorDelta:state.mirrorPassCount-a.mirrorPassCount,refractionDelta:state.refractionPassCount-a.refractionPassCount,gl:d.metaState().gl}}}}""")
  direct,dr=c('off',False,False,0)
  ton,tn=c('tone',True,False,0)
  bloom,bl=c('bloom',True,True,0)
  grade,gr=c('grade',True,True,.8)
  black,bk=c('no-reflection',True,True,.8,False)
  reon,re=c('reon',True,True,.8)
  moved,mo=c('moved',True,True,.8,True,49)
  ret,rr=c('return',False,False,0)
  delta=lambda x,y:dict(changed=int((abs(x-y).max(2)>0).sum()),significant=int((abs(x-y).max(2)>=3).sum()),max=int(abs(x-y).max()),mae=float(abs(x-y).mean()))
  result=dict(orientation=label,sourceOff=delta(old,direct),exactReturn=bool(np.array_equal(ret,direct)),exactReon=bool(np.array_equal(grade,reon)),tone=delta(direct,ton),bloom=delta(ton,bloom),grade=delta(bloom,grade),reflection=delta(black,grade),movement=delta(grade,moved),state=gr,errors=errs,network=net,boot=page.evaluate("document.documentElement.dataset.tideBoot"))
  print('RESULT',json.dumps(result),flush=True);R.append(result);(O/'receipt.json').write_text(json.dumps(R,indent=2));b.close()
