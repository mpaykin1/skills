import argparse,hashlib,base64,io,json,re,math,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
p0=argparse.ArgumentParser();p0.add_argument('volume',type=Path);p0.add_argument('cinematic',type=Path);p0.add_argument('anatomy',type=Path);p0.add_argument('output',type=Path);p0.add_argument('--work',type=Path,required=True);job=p0.parse_args();job.work.mkdir(parents=True,exist_ok=True);assert not job.output.exists();assert hashlib.sha256(job.anatomy.read_bytes()).hexdigest()=='3b9d6c572f1e6ace88014952e3b4db2011e09f067f9d4254e4e5ca2e247035d3'
prior=Path(__file__).with_name('repose.py');prefix=prior.read_text().split('new={};joints={};feet={};')[0];saved=sys.argv;sys.argv=[str(prior),str(job.volume),str(job.cinematic),str(job.work/'unused.html'),'--work',str(job.work)];exec(prefix,globals());sys.argv=saved
s=job.anatomy.read_text();b=scripts(s);rects=json.loads(b['pose-rects']);md=json.loads(re.search(r'const contactData=(.*?);',s).group(1));assert len(rects)==len(md['feet'])==66
new={};groups={};joints2={};feet2={}
def add(q,c,j):
 f=66+len(new);new[f]=[render(q,c,d*math.pi/4) for d in range(8)];joints2[f]=j;pair=[]
 for side in [-1,1]:
  z=q[(q[:,0]*side>.035)&(q[:,0]*side<.23)&(q[:,1]<.55)&(np.abs(q[:,2])<.65)];mi=z[:,1].min();ss=z[z[:,1]<mi+.045];pair.append([float(ss[:,0].mean()),float(max(0,mi-.0084)),float(ss[:,2].mean())])
 feet2[f]=pair;print('pose',f,flush=True);return f
r=[]
for k in range(12):
 r.append(20+k);t=(k+.5)/12;ank=[];stance=.385
 for u in [t,(t+.5)%1]:
  if u<stance:z=.245-.49*u/stance;lift=0.
  else:w=(u-stance)/(1-stance);z=-.245+.49*sm(w);lift=.25*math.sin(math.pi*w)**.85
  ank.append([.12+lift,z])
 r.append(add(*solve(20+k,.77+(.035 if all(a[0]>.145 for a in ank) else -.028*math.sin(2*math.pi*(t%0.5)/.5)),ank,.14)))
groups['run']=r
for name,values in [('prep',[(.79,.04),(.65,.23),(.79,.12)]),('land',[(.78,.12),(.64,.25),(.79,.04)])]:
 curve=PchipInterpolator([0,.5,1],np.array(values),axis=0);out=[]
 for k in range(6):
  pel,lean=curve(k/5);out.append(add(*solve(0,float(pel),[[.12,.055],[.12,-.055]],float(lean))))
 groups[name]=out
# Dedicated forward landing: same ground contact targets counter the single deceleration path.
for name,speed in [('landWalk',2.25),('landRun',3.35)]:
 curve=PchipInterpolator([0,.45,1],np.array([(.77,.15),(.64,.25),(.78,.04)]),axis=0);out=[]
 for k in range(8):
  u=k/7;pel,lean=curve(u);travel=speed*.19*(u-.5*u*u);out.append(add(*solve(0,float(pel),[[.12,.20-travel],[.12,.13-travel]],float(lean))))
 groups[name]=out
curve=PchipInterpolator(np.linspace(0,1,5),np.array(J[3:8]),axis=0);out=[]
for k in range(14):
 pel,ay,az,by,bz,lean=curve(k/13);out.append(add(*solve(44,float(pel),[[ay,az],[by,bz]],float(lean))))
groups['flight']=out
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
s=s.replace(b['pose-rects'],json.dumps(rects,separators=(',',':')),1);s=re.sub(r'const contactData=(.*?);',lambda _:'const contactData='+json.dumps(md,separators=(',',':'))+';\nconst motionFrames='+json.dumps(groups,separators=(',',':'))+';',s,count=1)
def rep(old,new):
 global s
 assert s.count(old)==1,old;s=s.replace(old,new,1)
rep("function gaitFrame(clip,phase){const b=contactData.bounds[clip];", "function gaitFrame(clip,phase){if(clip==='run')return motionFrames.run[Math.min(23,Math.floor(phase*24))];const b=contactData.bounds[clip];")
rep("yaw=Math.atan2(dir[0],dir[1]);jumpMotion={stage:'prep',t:0,dir,speed,queued:false,start:p.slice()};", "yaw=Math.atan2(dir[0],dir[1]);jumpMotion={stage:'prep',t:0,dir,speed,approach:Math.hypot(...velocity)>.2,queued:false,start:p.slice()};")
rep("airHeight=0;idx=44+Math.min(2,Math.floor(j.t/PHYS.prep*3));accelerate(j.dir.map(v=>v*j.speed*.65),PHYS.accel,dt);moveVelocity(dt);", "airHeight=0;if(j.approach){next=groundStep({x:j.dir[0],z:j.dir[1],moving:true,fast:j.speed>3},dt);}else{velocity=[0,0];idx=motionFrames.prep[Math.min(5,Math.floor(j.t/PHYS.prep*6))];}")
rep("else idx=47+Math.min(4,Math.floor(t/FLIGHT*5));", "else idx=motionFrames.flight[Math.min(13,Math.floor(t/FLIGHT*14))];")
rep("next='jump';idx=52;}","next='jump';j.landV=velocity.slice();j.landClip=Math.hypot(...velocity)<.1?'land':Math.hypot(...velocity)>2.8?'landRun':'landWalk';idx=motionFrames[j.landClip][0];}")
rep("airHeight=0;next=groundStep(input,dt);if(j.t<PHYS.land*.72||next==='idle'){next='jump';idx=j.t<PHYS.land*.55?52:53;}","airHeight=0;const u=clamp(j.t/PHYS.land,0,1),v=clamp((j.t-dt)/PHYS.land,0,1),ds=PHYS.land*((u-.5*u*u)-(v-.5*v*v));const wanted=j.landV.map(x=>x*ds),moved=moveWorld(...wanted);for(let i=0;i<2;i++)if(Math.abs(moved[i]-wanted[i])>1e-6)j.landV[i]=0;velocity=j.landV.map(x=>x*(1-u));next='jump';const lf=motionFrames[j.landClip];idx=lf[Math.min(lf.length-1,Math.floor(u*lf.length))];")
rep("j.stage='flight';j.t=0;velocity=j.dir.map(v=>v*j.speed);", "j.stage='flight';j.t=0;yaw=Math.atan2(j.dir[0],j.dir[1]);velocity=j.dir.map(v=>v*j.speed);")
rep("Array.from({length:11},(_,i)=>'packed-'+i)",f"Array.from({{length:{start+len(pages)}}},(_,i)=>'packed-'+i)")
s=s.replace('ASH VEIL — Anatomy CPU','ASH VEIL — Motion Continuity CPU').replace('ANATOMY · CPU','MOTION · CPU').replace('A S H / 0 9','A S H / 1 0')
for k,v in b.items():
 if k!='pose-rects':assert scripts(s).get(k)==v,k
for f,j in joints2.items():
 for h,k,an in np.asarray(j):assert abs(np.linalg.norm(k-h)-L1)<1e-8 and abs(np.linalg.norm(an-k)-L2)<1e-8
sheet=Image.new('RGBA',(14*120,4*120),(18,21,28,255))
for row,fs in enumerate([groups['run'][1::2],groups['prep'],groups['flight'],groups['land']]):
 for col,f in enumerate(fs):sheet.alpha_composite(new[f][2].resize((120,116)),(col*120,row*120))
sheet.save(job.work/'poses.png');job.output.write_text(s);print('DONE',len(rects),len(new),job.output.stat().st_size,groups,flush=True)
