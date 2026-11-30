import argparse,hashlib,base64,io,json,re,math,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
p0=argparse.ArgumentParser();p0.add_argument('volume',type=Path);p0.add_argument('cinematic',type=Path);p0.add_argument('anatomy',type=Path);p0.add_argument('output',type=Path);p0.add_argument('--work',type=Path,required=True);job=p0.parse_args();job.work.mkdir(parents=True,exist_ok=True);assert not job.output.exists();assert hashlib.sha256(job.anatomy.read_bytes()).hexdigest()=='ad51fef594f10958d32ef276642fbc805b2fedcf14ebd74040ba899a4379a7ea'
prior=Path(__file__).with_name('repose.py');prefix=prior.read_text().split('new={};joints={};feet={};')[0];saved=sys.argv;sys.argv=[str(prior),str(job.volume),str(job.cinematic),str(job.work/'unused.html'),'--work',str(job.work)];exec(prefix,globals());sys.argv=saved
s=job.anatomy.read_text();b=scripts(s);rects=json.loads(b['pose-rects']);md=json.loads(re.search(r'const contactData=(.*?);',s).group(1));assert len(rects)==len(md['feet'])==120
new={};groups={};joints2={};feet2={}
def add(q,c,j):
 f=120+len(new);new[f]=[render(q,c,d*math.pi/4) for d in range(8)];joints2[f]=j;pair=[]
 for side in [-1,1]:
  z=q[(q[:,0]*side>.035)&(q[:,0]*side<.23)&(q[:,1]<.55)&(np.abs(q[:,2])<.65)];mi=z[:,1].min();ss=z[z[:,1]<mi+.045];pair.append([float(ss[:,0].mean()),float(max(0,mi-.0084)),float(ss[:,2].mean())])
 feet2[f]=pair;print('pose',f,flush=True);return f
# Full poses independently sampled in compression-time and actual ground displacement.
curve=PchipInterpolator([0,.45,1],np.array([(.77,.15),(.64,.25),(.78,.04)]),axis=0)
for u in np.linspace(0,1,6):
 pel,lean=curve(u);row=[]
 for travel in np.linspace(0,.32,9):row.append(add(*solve(0,float(pel),[[.12,.20-travel],[.12,.13-travel]],float(lean))))
 groups.setdefault('adaptive',[]).append(row)
pageid=max(int(k.split('-')[1]) for k in b if k.startswith('packed-'))+1;start=pageid;pages=[];page=Image.new('RGBA',(2048,2048));x=y=rowh=0
for f,ims in new.items():
 rr=[]
 for im in ims:
  bb=im.getbbox();im=im.crop(bb);w,h=im.size
  if x+w+2>2048:x=0;y+=rowh+2;rowh=0
  if y+h+2>2048:pages.append(page.crop((0,0,2048,y)));page=Image.new('RGBA',(2048,2048));pageid+=1;x=y=rowh=0
  page.paste(im,(x,y));rr.append([pageid,x,y,w,h,bb[0]-32,bb[1]-24]);x+=w+2;rowh=max(rowh,h)
 assert f==len(rects);rects.append(rr);md['feet'].append(np.round(feet2[f],5).tolist())
pages.append(page.crop((0,0,2048,y+rowh+2)))
for i,im in enumerate(pages,start):
 buf=io.BytesIO();im.save(buf,format='WEBP',quality=89,alpha_quality=100,method=3);s=s.replace('<script id="pose-rects"',f'<script id="packed-{i}" type="text/plain">data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}</script><script id="pose-rects"',1)
s=s.replace(b['pose-rects'],json.dumps(rects,separators=(',',':')),1);s=re.sub(r'const contactData=(.*?);',lambda _:'const contactData='+json.dumps(md,separators=(',',':'))+';\nconst adaptiveFrames='+json.dumps(groups,separators=(',',':'))+';',s,count=1)
def rep(old,new):
 global s
 assert s.count(old)==1,old;s=s.replace(old,new,1)
rep("j.landV=velocity.slice();j.landClip=Math.hypot(...velocity)<.1?'land':Math.hypot(...velocity)>2.8?'landRun':'landWalk';idx=motionFrames[j.landClip][0];", "j.landV=velocity.slice();j.landStart=p.slice();j.landYaw=yaw;idx=adaptiveFrames.adaptive[0][0];")
rep("const lf=motionFrames[j.landClip];idx=lf[Math.min(lf.length-1,Math.floor(u*lf.length))];", "const travel=(p[0]-j.landStart[0])*Math.sin(j.landYaw)+(p[1]-j.landStart[1])*Math.cos(j.landYaw);idx=adaptiveFrames.adaptive[Math.min(5,Math.round(u*5))][Math.max(0,Math.min(8,Math.round(travel/.04)))];")
rep("footContact(idx,(next==='walk'||next==='run')&&Math.hypot(...velocity)>.3);", "footContact(idx,((next==='walk'||next==='run')&&Math.hypot(...velocity)>.3)||jumpMotion?.stage==='land');")
rep("Array.from({length:15},(_,i)=>'packed-'+i)",f"Array.from({{length:{start+len(pages)}}},(_,i)=>'packed-'+i)")
rep('gaitProxy:contactData.metrics,momentumMetrics:contactData.momentumMetrics',"landingSoles:contactData.feet[idx],landingAdaptive:jumpMotion?.stage==='land'")
s=s.replace('ASH VEIL — Motion Continuity CPU','ASH VEIL — Adaptive Landing CPU').replace('MOTION · CPU','CONTACT · CPU').replace('A S H / 1 0','A S H / 1 1')
for k,v in b.items():
 if k!='pose-rects':assert scripts(s).get(k)==v,k
for f,j in joints2.items():
 for h,k,an in np.asarray(j):assert abs(np.linalg.norm(k-h)-L1)<1e-8 and abs(np.linalg.norm(an-k)-L2)<1e-8
job.output.write_text(s);print('DONE',len(rects),len(new),job.output.stat().st_size,flush=True)
