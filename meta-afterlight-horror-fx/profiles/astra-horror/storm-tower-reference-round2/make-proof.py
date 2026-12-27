from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import numpy as np,json,hashlib
from scipy.ndimage import uniform_filter
def ssim(x,y,channel_axis=2,data_range=255):
 a=x.astype(np.float64);b=y.astype(np.float64);k=(7,7,1);q=49/48;mu=uniform_filter(a,k);mv=uniform_filter(b,k);va=q*(uniform_filter(a*a,k)-mu*mu);vb=q*(uniform_filter(b*b,k)-mv*mv);cov=q*(uniform_filter(a*b,k)-mu*mv);c1=(.01*data_range)**2;c2=(.03*data_range)**2;score=((2*mu*mv+c1)*(2*cov+c2))/((mu*mu+mv*mv+c1)*(va+vb+c2));return score[3:-3,3:-3,:].mean()
def img(p):return Image.open(p).convert('RGB')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def cmp(a,b):
 x=np.asarray(img(a));y=np.asarray(img(b));return {'ssim':float(ssim(x,y,channel_axis=2,data_range=255)), 'mae':float(np.abs(x.astype(float)-y.astype(float)).mean()),'maxRGBDelta':int(np.abs(x.astype(np.int16)-y.astype(np.int16)).max())}
pairs=[]
for i in range(7):pairs.append({'frame':i,**cmp(f'compact-frame-{i}.png',f'hq-frame-{i}.png')})
pairs.append({'frame':'portrait',**cmp('compact-portrait.png','hq-portrait.png')})
proof=json.load(open('proof.json'));r=proof['runs'][0];R=proof['runs'][1]
a=np.asarray(img('compact-frame-0.png'),dtype=np.int16);b=np.asarray(img('compact-frame-1.png'),dtype=np.int16);d=np.max(np.abs(a-b),axis=2)
out={'pairs':pairs,'minSSIM':min(q['ssim'] for q in pairs),'maxMAE':max(q['mae'] for q in pairs),'surfaceGeometryHashes':[r['state']['geometryHash'],R['state']['geometryHash']],'geometryExactCornerProof':r['state']['exactCompact'],'nativeAnimationDifference':{'pixelsChangedAtLeast3':int((d>=3).sum()),'totalPixels':int(d.size),'maxRGBDelta':int(d.max())},'plateCount':sum(x['plates'] for x in r['state']['plateStats']),'nonManifoldEdges':sum(x['nonManifoldEdges'] for x in r['state']['plateStats']),'mainScope':'Actual offline WebGL Chromium/SwiftShader canvas readback; not physical iPhone FPS or owner-approved art'}
Path('pixel-proof.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))
# Actual native frames only. Include baseline comparison and three real close views, not private owner art.
W,H=1600,1470;im=Image.new('RGB',(W,H),(17,22,27));dr=ImageDraw.Draw(im)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',26);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
def paste(p,x,y,w,h=None):
 a=img(p);h=h or round(w*a.height/a.width);a=a.resize((w,h),Image.Resampling.LANCZOS);im.paste(a,(x,y))
def label(t,x,y):dr.text((x,y),t,font=small,fill=(214,225,231))
dr.text((18,12),'A05 • STORM TOWER   |   ACTUAL NATIVE WEBGL — ROUND 2',font=font,fill=(238,244,247))
label('Rejected round 1 — actual frame',18,59);label('Round 2 — actual scene, local amber on brass',812,59)
paste('../storm-tower-reference/compact-frame-0.png',18,84,770,445);paste('compact-frame-0.png',812,84,770,445)
label('New route — actual close stair view',18,552);label('Real isolated brass flywheel',545,552);label('Real isolated stained glass',1072,552)
paste('compact-frame-3.png',18,576,510,296);paste('inspect-1-2.png',545,576,510,296);paste('inspect-2-0.png',1072,576,510,296)
label('Actual gallery / ocean aperture',18,895);label('Actual portrait, 390 × 844',900,895)
paste('compact-frame-5.png',18,920,844,490);paste('compact-portrait.png',900,920,245,530)
label('Native portrait touch:',1178,924);label('Actual orbit drag',1178,950);paste('portrait-inspect-drag.png',1178,975,160,346)
label('Actual pinch zoom',1368,950);paste('portrait-inspect-pinch.png',1368,975,160,346)
im.save('Storm-Tower-R2-Native-Proof.jpg',quality=94)
