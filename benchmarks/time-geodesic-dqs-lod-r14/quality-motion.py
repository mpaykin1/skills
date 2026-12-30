from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
def structural_similarity(a,b,**kwargs):
 a=a.astype(float);b=b.astype(float);g=lambda x:gaussian_filter(x,sigma=(1.5,1.5,0),truncate=3.5)
 u=g(a);v=g(b);aa=g(a*a)-u*u;bb=g(b*b)-v*v;ab=g(a*b)-u*v
 return np.mean(((2*u*v+6.5025)*(2*ab+58.5225))/((u*u+v*v+6.5025)*(aa+bb+58.5225)))

import io,base64,json,time,numpy as np
P=Path.cwd();out=P/'quality';out.mkdir(exist_ok=True)
r={'hq':[],'motion':[],'errors':[],'http':[]}
def launch_page(b,file):
 c=b.new_context(offline=True,viewport={'width':768,'height':480});p=c.new_page();p.on('pageerror',lambda e:r['errors'].append(str(e)));p.on('request',lambda q:r['http'].append(q.url) if q.url.startswith(('http:','https:')) else None)
 p.goto((P/file).as_uri(),wait_until='commit');p.wait_for_function('()=>{if(window.__cityFailure)throw Error(window.__cityFailure);return window.__metaBootReady&&window.__cityFrames>0}',timeout=200000);return c,p
def shot(p,n,phase,digits=True):
 f=p.evaluate('__cityFrames');p.evaluate('([phase,digits])=>{let q=__cityQA;q.pause(true);q.seek(4);q.setHands(true);q.setHandRig(true);q.setHandDigits(digits);q.setHandPhases(...phase);q.step()}',[phase,digits]);p.wait_for_function('f=>__cityFrames>f',arg=f,timeout=120000);s=p.evaluate('__actualHandsProof');assert s['draws']==10 and all(z['ok']for z in s['evidence']);assert p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')==0
 a=Image.open(io.BytesIO(base64.b64decode(p.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]')))).convert('RGB');a.save(out/(n+'.png'));return a
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c,p=launch_page(b,'Time14HQ.html')
 for n,phase in [('neutral',[0,0]),('left-full',[1,0]),('right-full',[0,1])]:
  a=shot(p,'hq-'+n,phase);z=np.array(a);q=np.array(Image.open(P/'quick'/(n+'.png')).convert('RGB'));box=(slice(230,480),slice(75,700));d=np.abs(z.astype(np.int16)-q.astype(np.int16));ssim=structural_similarity(z[box],q[box],channel_axis=2,data_range=255);roi=(slice(240,360),slice(130,620));x={'name':n,'full_ssim':float(structural_similarity(z,q,channel_axis=2,data_range=255)),'hand_roi_ssim':float(ssim),'finger_roi_ssim':float(structural_similarity(z[roi],q[roi],channel_axis=2,data_range=255)),'pixels3':int((d.max(2)>=3).sum()),'mae':float(d.mean())};r['hq'].append(x);print(x,flush=True)
 c.close();c,p=launch_page(b,'Time14.html')
 rows=[[],[]];phases=[0,.2,.4,.6,.8,1]
 for side in [0,1]:
  crop=(125,220,300,385) if side==0 else (455,235,630,400)
  for j,t in enumerate(phases):
   a=shot(p,f'gesture-{side}-{j}',[t,0]if side==0 else[0,t]);rows[side].append(a.crop(crop).resize((420,396),Image.Resampling.LANCZOS));r['motion'].append({'side':side,'phase':t})
 c.close();b.close()
frames=[]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
for k in list(range(6))+[5,5]+list(range(4,-1,-1)):
 a=Image.new('RGB',(840,430),(15,20,25));a.paste(rows[0][k],(0,34));a.paste(rows[1][k],(420,34));d=ImageDraw.Draw(a);d.text((12,6),'LEFT — GRIP',font=font,fill='#a7f3ff');d.text((432,6),'RIGHT — PINCH',font=font,fill='#ffb3ad');frames.append(a)
frames[0].save(P/'Gloves14.gif',save_all=True,append_images=frames[1:],duration=160,loop=0,optimize=True,disposal=2)
(out/'receipt.json').write_text(json.dumps(r,indent=2));print('done',r['errors'],r['http'],flush=True);assert not r['errors'] and not r['http']
