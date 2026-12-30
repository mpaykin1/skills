from pathlib import Path
import numpy as np,json,hashlib
from PIL import Image
from scipy.ndimage import gaussian_filter
r=Path(__file__).parent
names=['neutral','rear','profile','near','idle_stand','bell_pull','talk','lean_out_look','punch_ticket','push_turntable','near-ticket']
def composited(p):
 a=np.array(Image.open(p).convert('RGBA'),dtype=np.float64)/255.;x=a[:,:,3:];return a[:,:,:3]*x+(1-x)*.125,a[:,:,3]>.5
def calc(a,b,am,bm):
 union=am|bm; intersection=am&bm; yy,xx=np.where(union); y0,y1=max(0,yy.min()-8),min(am.shape[0],yy.max()+9);x0,x1=max(0,xx.min()-8),min(am.shape[1],xx.max()+9);a=a[y0:y1,x0:x1];b=b[y0:y1,x0:x1]
 ma=gaussian_filter(a,(1.5,1.5,0));mb=gaussian_filter(b,(1.5,1.5,0));v1=np.maximum(0,gaussian_filter(a*a,(1.5,1.5,0))-ma*ma);v2=np.maximum(0,gaussian_filter(b*b,(1.5,1.5,0))-mb*mb);cov=gaussian_filter(a*b,(1.5,1.5,0))-ma*mb;s=((2*ma*mb+.01**2)*(2*cov+.03**2))/((ma*ma+mb*mb+.01**2)*(v1+v2+.03**2));iu=union[y0:y1,x0:x1];inside=intersection[y0:y1,x0:x1]
 return {'alphaIoU':float(intersection.sum()/union.sum()),'maskHQ':int(am.sum()),'maskLOD':int(bm.sum()),'rgbMaeUnion255':float(np.abs(a-b)[iu].mean()*255),'rgbSsimROI':float(s.mean()),'rgbSsimUnion':float(s[iu].mean()),'rgbMaeIntersection255':float(np.abs(a-b)[inside].mean()*255)}
report={};refs=json.loads((r/'HQ-cpu-frames-r2'/'receipt.json').read_text())
for tag in ['LOD1','LOD2']:
 rr=[];poses=json.loads((r/(tag+'-cpu-frames-r2')/'receipt.json').read_text())
 for n,p,q in zip(names,refs,poses):
  assert n==p['name']==q['name'] and p['clip']==q['clip'] and p['seconds']==q['seconds'];x,am=composited(r/'HQ-cpu-frames-r2'/(n+'.png'));y,bm=composited(r/(tag+'-cpu-frames-r2')/(n+'.png'));m=calc(x,y,am,bm);m['name']=n;m['clip']=p['clip'];m['seconds']=p['seconds'];m['maxPoseMatrixDelta']=max(abs(a-b) for k in p['bones'] for a,b in zip(p['bones'][k],q['bones'][k]));m['HQsha256']=hashlib.sha256((r/'HQ-cpu-frames-r2'/(n+'.png')).read_bytes()).hexdigest();m['LODsha256']=hashlib.sha256((r/(tag+'-cpu-frames-r2')/(n+'.png')).read_bytes()).hexdigest();rr.append(m)
 report[tag]=rr
 print(tag,'min IoU',min(x['alphaIoU'] for x in rr),'max RGB MAE', max(x['rgbMaeUnion255'] for x in rr),'min SSIM',min(x['rgbSsimROI'] for x in rr), 'max pose matrix diff', max(x['maxPoseMatrixDelta'] for x in rr))
 for x in rr:print(x['name'],round(x['alphaIoU'],4),round(x['rgbSsimROI'],4),round(x['rgbMaeUnion255'],2))
with (r/'cpu-render-compare.json').open('x') as f:json.dump(report,f,indent=2)
# visual contact sheet, composited on constant neutral, explicitly CPU Cycles diagnostic; no UI / author screenshot claim
sheet=Image.new('RGB',(3*384,2*408),(32,32,32));from PIL import ImageDraw
D=ImageDraw.Draw(sheet)
for x,tag in enumerate(['HQ','LOD1','LOD2']):
 for y,pose in enumerate(['near','punch_ticket']):
  im=Image.open(r/(tag+'-cpu-frames-r2')/(pose+'.png')).convert('RGBA'); im.thumbnail((384,384));a=Image.new('RGBA',im.size,(32,32,32,255));a.alpha_composite(im);sheet.paste(a.convert('RGB'),(x*384+(384-im.width)//2,y*408+24));D.text((x*384+10,y*408+6),tag+' / '+pose,fill='white')
with (r/'Lou-CPU-comparison.png').open('xb') as f:sheet.save(f,format='PNG')
