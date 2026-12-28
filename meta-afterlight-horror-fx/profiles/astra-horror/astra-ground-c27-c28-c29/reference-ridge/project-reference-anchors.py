from pathlib import Path as P
import numpy as np,gzip,json,math
from PIL import Image,ImageDraw
p=P(__file__).resolve().parent;r=json.loads(gzip.decompress((p/'bank-self.input.gz').read_bytes()));regions=json.loads((p/'frozen-photo-microregions.json').read_text())['referencePolygons'];W,H=828,481;cyaw=-.055;pit=.034;eye=np.array([.2,1.48,8.45]);f=np.array([math.sin(cyaw)*math.cos(pit),math.sin(pit),-math.cos(cyaw)*math.cos(pit)]);right=np.array([math.cos(cyaw),0,math.sin(cyaw)]);up=np.cross(right,f);focus=H/2/math.tan(math.radians(57)/2)
def project(P):
 v=P-eye;d=v@f;return np.column_stack([W/2+(v@right)/d*focus,H/2-(v@up)/d*focus])
def mask():
 return Image.new('1',(W,H))
def photo(k):
 m=mask();ImageDraw.Draw(m).polygon([tuple(x)for x in regions[k]],fill=1);return np.array(m)
def draw3(im,points):
 q=project(points);ImageDraw.Draw(im).polygon([tuple(v)for v in q],fill=1)
def cut(tr,value=.225):
 poly=[];last=tr[-1]
 for z in tr:
  if (last[1]>value)!=(z[1]>value):poly.append(last+(z-last)*((value-last[1])/(z[1]-last[1])))
  if z[1]>value:poly.append(z)
  last=z
 return poly
chan=next(q for q in r if q['name'].endswith('dislodged-track-seat • channel 0'));stones=[q for q in r if q['kind']=='ground' and ('fallstone' in q['name'] or 'flag' in q['name'])];out={}
for tag,parts,manual in [('focalMetal',[chan],'C28_focal_metal_channel'),('largeBankOnly',stones,'C27_fallen_block')]:
 whole=mask();wetTop=mask();source=photo(manual);ids=[]
 for q in parts:
  v=np.array(q['p']);V=project(v);bb=[*V.min(0),*V.max(0)];ix=np.array(q['ix']).reshape(-1,3);full=mask();tip=mask()
  if not ((v-eye)@f>.06).all():continue
  if bb[2]<0 or bb[0]>=W or bb[3]<0 or bb[1]>=H:continue
  for tr in v[ix]:
   draw3(full,tr);clip=cut(tr)
   if len(clip)>=3:draw3(tip,np.array(clip))
  m,t=np.asarray(full),np.asarray(tip);ids.append({'name':q['name'],'nativeProjectedXYAtPhotoSize':[round(float(e),2)for e in bb],'visibleIfNoOtherObjects':int(m.sum()),'maxProjectedAreaAboveWater':int(t.sum()),'localSourceMaskHits':int((m&source).sum()),'localSourceMaskAboveWater':int((t&source).sum())});whole.paste(1,mask=full);wetTop.paste(1,mask=tip)
 x,t=np.asarray(whole),np.asarray(wetTop);out[tag]={'refManualPixels':int(source.sum()),'sourceHits':int((x&source).sum()),'sourceHitsAboveWater':int((t&source).sum()),'roughIoU':float((x&source).sum()/(x|source).sum()),'bestPieces':sorted(ids,key=lambda d:-d['localSourceMaskHits'])[:6]}
(p/'true-world-reference-anchors.json').write_text(json.dumps({'method':'Actual final triangles projected through frozen 57° native hero camera onto 828x481 photo; surface clipping at water y=.225; all overlaps are UPPER BOUNDS before other-object visibility, rain, refraction or reflections; reference polygons approximate and not PASS thresholds.',**out},indent=2));print(json.dumps(out)[:2800])
