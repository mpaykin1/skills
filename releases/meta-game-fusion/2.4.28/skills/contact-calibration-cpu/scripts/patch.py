"""Ash Veil contact calibration from actual embedded volume and image payloads. No sprite deformation."""
import argparse, base64, gzip, hashlib, io, json, re
from pathlib import Path
import numpy as np
from scipy.optimize import minimize
from PIL import Image

def scripts(t): return dict(re.findall(r'<script id="([^"]+)"[^>]*>(.*?)</script>',t,re.S))
def check(ok,msg):
 if not ok: raise ValueError(msg)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('cpu',type=Path);ap.add_argument('volume',type=Path);ap.add_argument('out',type=Path);a=ap.parse_args();check(not a.out.exists(),'new output required');s=a.cpu.read_text();orig=s;src=scripts(a.volume.read_text());cpu=scripts(s);check('ASH VEIL — Forward Motion CPU' in s,'unsupported input');check(all(src.get(k)==v for k,v in cpu.items()),'image payload mismatch between editions');m=json.loads(src['meta']);check(m['dims']==[88,152,72] and list(m['clips'])==['idle','walk','run','attack','jump'],'unexpected original volume');nx,ny,nz=m['dims'];n=nx*ny*nz;raw=gzip.decompress(base64.b64decode(src['voldata']));check(len(raw)==54*n*5,'volume size');x,y,z=[np.linspace(lo,hi,num,endpoint=False)+(hi-lo)/num/2 for lo,hi,num in zip(m['lo'],m['hi'],m['dims'])];feet=[]
 for poses in m['clips'].values():
  for p in poses:
   alpha=np.frombuffer(raw,dtype=np.uint8,count=n*4,offset=p['offset']).reshape(nz,ny,nx,4)[...,3]>128;pair=[]
   for sign in [-1,1]:
    q=np.argwhere(alpha & (x[None,None,:]*sign>0));check(q.size>0,'missing half');floor=q[:,1].min();sel=q[q[:,1]<=floor+3];pair.append([float(x[sel[:,2]].mean()),float(y[floor]-(y[1]-y[0])/2),float(z[sel[:,0]].mean())])
   feet.append(pair)
 feet=np.array(feet);strides=json.loads(re.search(r'const strideLengths=(.*?);',s).group(1));schedules={};metrics={}
 for clip,off in [('walk',8),('run',20)]:
  f=feet[off:off+12];g=np.roll(f,-1,axis=0);dz=g[:,:,2]-f[:,:,2];contacts=(f[:,:,1]<.025)&(g[:,:,1]<.025);check(np.all(contacts.any(axis=1)),'unresolved contact interval');L=strides[clip];uniform=np.ones(12)*L/12
  def metric(d):return np.sqrt(np.mean(((d[:,None]+dz)[contacts])**2))
  def loss(d):return np.sum(((d[:,None]+dz)[contacts])**2)+.10*np.sum((d-uniform)**2)
  res=minimize(loss,uniform,method='SLSQP',bounds=[(.045*L,.145*L)]*12,constraints=[{'type':'eq','fun':lambda d:np.sum(d)-L}],options={'ftol':1e-12,'maxiter':200});check(res.success,'optimizer failed');d=res.x;bounds=np.r_[0,np.cumsum(d/L)];bounds[-1]=1.;schedules[clip]=np.round(bounds,7).tolist();metrics[clip]={'before':float(metric(uniform)),'after':float(metric(d)),'reduction_pct':float(100*(1-metric(d)/metric(uniform)))}
 # Use measured projected sole rows, not guessed projection scale. Same camera-independent baseline at every angle.
 rects=json.loads(cpu['pose-rects']);atlases=[Image.open(io.BytesIO(base64.b64decode(cpu[f'packed-{i}'].split(',',1)[1]))) for i in range(8)];bottom=[]
 for f in range(44,54):
  row=[]
  for k,x0,y0,w,h,dx,dy in rects[f]:
   mask=np.array(atlases[k].crop((x0,y0,x0+w,y0+h)).convert('RGBA'))[...,3]>128;row.append(int(dy+np.where(mask)[0].max()))
  bottom.append(row)
 corrections=[[bottom[0][v]-row[v] for v in range(8)] for row in bottom];check(max(map(max,corrections))>40 and min(map(min,corrections))>=0,'unexpected baked jump');data={'feet':np.round(feet,5).tolist(),'bounds':schedules,'jumpPixels':corrections,'metrics':metrics,'source_sha256':hashlib.sha256(a.volume.read_bytes()).hexdigest()};
 print(json.dumps({'gait_proxy':metrics,'baked_lift_max_m':float(feet[44:54,:,1].max()-feet[44,:,1].min()),'jumpPixels':corrections},indent=2));
 def once(old,new):
  nonlocal s
  check(s.count(old)==1,'patch marker mismatch '+old[:60]);s=s.replace(old,new,1)
 once('ASH VEIL — Forward Motion CPU','ASH VEIL — Ground Truth CPU');once('A S H / 0 5','A S H / 0 6');once('FORWARD MOTION · CPU','GROUND TRUTH · CPU')
 marker='function movementInput()';i=s.index(marker);s=s[:i]+'const contactData='+json.dumps(data,separators=(',',':'))+';\n'+s[i:]
 once('let velocity=[0,0],jumpMotion=null','let footEvents=[],supportMask=0,velocity=[0,0],jumpMotion=null')
 once('function startAction(s){','''function accelerate(target,rate,dt){const d=target.map((v,i)=>v-velocity[i]),n=Math.hypot(...d),k=n>0?Math.min(1,rate*dt/n):0;velocity=velocity.map((v,i)=>v+d[i]*k);}
function moveVelocity(dt){const requested=velocity.map(v=>v*dt),m=moveWorld(...requested);for(let i=0;i<2;i++)if(Math.abs(m[i]-requested[i])>1e-6)velocity[i]=0;return m;}
function gaitFrame(clip,phase){const b=contactData.bounds[clip];let f=0;while(f<11&&phase>=b[f+1])f++;return clips[clip][0]+f;}
function footWorld(f,side){const a=contactData.feet[f][side],c=Math.cos(yaw),sn=Math.sin(yaw);return [p[0]+c*a[0]+sn*a[2],0,p[1]-sn*a[0]+c*a[2]];}
function footContact(frame,enabled){let mask=0;if(enabled){for(let i=0;i<2;i++){if(contactData.feet[frame][i][1]<.025){mask|=1<<i;if(!(supportMask&(1<<i))){footEvents.push({pos:footWorld(frame,i),time:clock});if(footEvents.length>12)footEvents.shift();}}}}supportMask=mask;}
function startAction(s){''')
 once('jumpSerial++;velocity=[0,0];','jumpSerial++;')
 once('airHeight=0;idx=44;','airHeight=0;idx=44;accelerate(j.dir.map(v=>v*j.speed*.65),PHYS.accel,dt);moveVelocity(dt);')
 once('landingOrigin=p.slice();landSerial++;airAt=-1;velocity=[0,0];next=\'jump\';idx=52;','landingOrigin=p.slice();landSerial++;airAt=-1;next=\'jump\';idx=53;')
 once("}else{airHeight=0;idx=j.t<PHYS.land*.5?52:53;if(j.t>=PHYS.land){act='';jumpMotion=null;}}", "}else{airHeight=0;idx=53;const speed=input.fast?PHYS.run:PHYS.walk;accelerate([input.x*speed,input.z*speed],input.moving?PHYS.accel:PHYS.brake,dt);moveVelocity(dt);if(j.t>=PHYS.land){act='';jumpMotion=null;}}")
 once('idx=off+Math.min(len-1,Math.floor(gait*len));','idx=gaitFrame(next,gait);')
 once("if(next!==state){state=next;", "footContact(idx,(next==='walk'||next==='run')&&Math.hypot(...velocity)>.3);if(next!==state){state=next;")
 once('dy=py+(r[6]-296)*sc;', 'dy=py+(r[6]-296+(f>=44?contactData.jumpPixels[f-44][d]:0))*sc;')
 # Contact points originate from real voxel data. Keep single physical ground and original pose bytes.
 once(' drawPose(idx,dir,body[0],body[1],sc,1);', ''' if(airHeight<.025&&(state==='walk'||state==='run')){g.save();for(let i=0;i<2;i++){if(contactData.feet[idx][i][1]>=.025)continue;let a=proj(footWorld(idx,i));g.save();g.translate(a[0],a[1]);g.scale(1,.36);let r=13*sc,sh=g.createRadialGradient(0,0,0,0,0,r);sh.addColorStop(0,'rgba(0,0,0,.72)');sh.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sh;g.fillRect(-r,-r,r*2,r*2);g.restore();}g.restore();}
 drawPose(idx,dir,body[0],body[1],sc,1);''')
 once(' haze(dt,true);',''' // Rain-water contact rings only on observed low sole transitions.
 g.save();for(let e of footEvents){let t=clock-e.time;if(t<0||t>.36)continue;let a=proj(e.pos),r=(2+36*t)*sc;g.strokeStyle=`rgba(155,190,209,${.30*(1-t/.36)})`;g.lineWidth=Math.max(.5,sc*.55);g.beginPath();g.ellipse(a[0],a[1],r,r*.24,0,0,Math.PI*2);g.stroke();}g.restore();haze(dt,true);''')
 once('simTime,gait,strideLengths};','simTime,gait,strideLengths,bakedJumpCorrectionPx:idx>=44?contactData.jumpPixels[idx-44][0]:0,contactMask:supportMask,gaitProxy:contactData.metrics};')
 check(scripts(orig)==scripts(s),'embedded art changed');a.out.write_text(s);print(a.out,a.out.stat().st_size)
if __name__=='__main__':main()
