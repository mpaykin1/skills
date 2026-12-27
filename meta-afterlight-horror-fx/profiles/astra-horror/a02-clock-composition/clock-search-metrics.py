import json,numpy as np
from PIL import Image
from pathlib import Path
p=Path('.');P=json.load(open('clock-plan.json'));raw=json.load(open('clock-search-native.json'));f=json.load(open('frozen-art-contract-r12.json'));ref=np.array(next(v['reference']for v in f['landmarks']if v['id']=='clock'));kref=np.array(next(v['reference']for v in f['landmarks']if v['id']=='kiosk'))
def mask(f):return np.asarray(Image.open(f).convert('RGB'))
def bbox(m):
 yy,xx=np.where(m);H,W=m.shape;return np.array([xx.min()/W,yy.min()/H,(xx.max()+1)/W,(yy.max()+1)/H])
def box_overlap(a,b):
 return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def area(b):return (b[2]-b[0])*(b[3]-b[1])
def row(sem,clock,kiosk):
 s=mask(sem);c=(s[:,:,2]>180)&(s[:,:,0]<50)&(s[:,:,1]<50);v=(s[:,:,1]>180)&(s[:,:,0]<50)&(s[:,:,2]<50)
 ci=mask(clock).max(2)>180;ki=mask(kiosk).max(2)>180;b=bbox(c)
 return {'clockVisiblePixels':int(c.sum()),'clockBBox':b.tolist(),'clockBBoxMAE':float(abs(b-ref).mean()),'clockIsolatedPixels':int(ci.sum()),'clockLeftBorderPixels':int(ci[:,0].sum()),'clockBottomBorderPixels':int(ci[-1].sum()),'kioskVisiblePixels':int(v.sum()),'kioskIsolatedPixels':int(ki.sum()),'kioskVisibleFraction':float(v.sum()/ki.sum()),'isolatedOverlapPixels':int((ci&ki).sum()),'isolatedOverlapRatioOfKiosk':float((ci&ki).sum()/ki.sum())}
rows={}
for k in ['base']+[str(i)for i in range(len(P['selected']))]:
 v=row('search-'+k+'-semantic.png','search-'+k+'-clock.png','search-'+k+'-kiosk.png');v['projection']=P['baseProjection']if k=='base'else P['selected'][int(k)]['projection'];rows[k]=v
assert raw['frames']['base-semantic']==raw['frames']['base-semantic-restore'] and not raw['errors'] and not raw['external']
out={'scope':'actual native isolated/visible geometry masks (solid only) and frozen reference clock bounding box; reference bbox overlap descriptive approximate only, no pixel art parity','frozenClockReferenceBBox':ref.tolist(),'frozenKioskReferenceBBox':kref.tolist(),'referenceRectOverlapRatio':box_overlap(ref,kref)/area(kref),'tried':P['tried'],'shortlistTested':len(P['tested']),'validActual':len(P['selected']),'selected':'0','selectionReason':'#0 strongly improves crop/bbox and kiosk visibility but retains more credible dial ellipse than #3/#8. #5 bbox marginally better but does not improve kiosk visibility and crown still right. #0 initial actual narrow test 0 surface hits. Production stricter source validation separate.','rows':rows,'baseRestoreExact':True}
json.dump(out,open('clock-search-metrics.json','w'),indent=2);print(json.dumps({'base':rows['base'],'selected':rows['0']},indent=2))
