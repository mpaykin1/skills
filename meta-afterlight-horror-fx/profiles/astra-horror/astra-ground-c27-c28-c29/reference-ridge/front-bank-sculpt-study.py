"""Use the photographed PHOTO only as screen-scale/art guidance, not as rendered overlay. Probe physically thicker source masonry chunks and open scrap, retain real sole and plan."""
from pathlib import Path as P
import json
q=P(__file__).resolve().parent;exec((q/'project-reference-anchors.py').read_text().split('chan=next(')[0]);records={t['id']:t for t in json.loads((q/'supported-cpu-proof.json').read_text())['records']};case=list(r);out={}
A=photo('C27_fallen_block');B=photo('C28_focal_metal_channel');nrs=[3,4,5,6,7,13,0];ST=dict()
for i in nrs:
 obj=next(k for k in case if k['kind']=='ground' and k['name'].split('/')[-1].strip().endswith(' '+str(i)));c=records[obj['name'][9:]];v=np.array(obj['p']);ix=np.array(obj['ix']).reshape(-1,3);xz=v[:,[0,2]];base=c['y']+(xz-np.array(c['centreOfMass']))@np.array(c['slope']);heights=v[:,1]-base;sz=np.ptp(xz,axis=0);roi=B if i==0 else A;allP=[]
 for factor in ([1.,1.12,1.24,1.36]if i==0 else [1.,1.35,1.65,1.9,2.15,2.45,2.75]):
  vv=v.copy();vv[:,1]=base+heights*factor;w=mask();ab=mask()
  for tr in vv[ix]:
   draw3(w,tr);cutp=cut(tr)
   if len(cutp)>=3:draw3(ab,np.asarray(cutp))
  U,F=np.asarray(w),np.asarray(ab);coords=np.column_stack(np.where(F))[:,::-1]
  allP.append({'k':factor,'height':float(vv[:,1].max()-base.mean()),'widthDepth':sz.round(3).tolist(),'heroAreaAboveWater':int(F.sum()),'inRegion':int((F&roi).sum()),'outside':int((F&~roi).sum()),'centre':np.round(coords.mean(0),1).tolist() if len(coords)else None})
 ST[i]=allP
(q/'front-bank-physical-scout.json').write_text(json.dumps(ST,indent=2));print('\n'.join(str((n,[(w['k'],round(w['height'],2),w['inRegion'],w['heroAreaAboveWater'])for w in z])) for n,z in ST.items()))
