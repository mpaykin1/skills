"""Physical top surface of the same junction fragment. The real triangle orientation, footprint and support, not a painted highlight. This test cannot establish its apparent brightness or artistic parity."""
import gzip,json,numpy as np
from pathlib import Path as P
from PIL import Image,ImageDraw
p=P(__file__).resolve().parent; prior=p.parent/'a02-astra-ground-g12'
def load(f):return json.loads(gzip.decompress(f.read_bytes()))
def get(q):return next(a for a in q if a['name'].endswith('dislodged-track-seat • channel 0'))
rv=json.loads((p/'frozen-photo-microregions.json').read_text());ROI=rv['referencePolygons']['C28_focal_metal_channel'];m=Image.new('1',(828,481));ImageDraw.Draw(m).polygon([tuple(k)for k in ROI],fill=1);R=np.array(m);W,H=m.size;eye=np.array([.2,1.48,8.45]);yaw=-.055;pit=.034;fwd=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),-np.cos(yaw)*np.cos(pit)]);right=np.array([np.cos(yaw),0,np.sin(yaw)]);up=np.cross(right,fwd);f=H*.5/np.tan(np.radians(57)*.5);L=np.array([9.,24.,-24.]);L/=np.linalg.norm(L)
def proj(x):
 z=x-eye;d=z@fwd;return np.column_stack([W*.5+(z@right)*f/d,H*.5-(z@up)*f/d])
def clip(v):
 out=[];a=v[-1]
 for b in v:
  if (a[1]>.225)!=(b[1]>.225):out.append(a+(b-a)*((.225-a[1])/(b[1]-a[1])))
  if b[1]>.225:out.append(b)
  a=b
 return np.array(out)
def met(d):
 x=get(load(d/'bank-self.input.gz'));v=np.array(x['p']);tris=v[np.array(x['ix']).reshape(-1,3)];vol=sum(z[0]@np.cross(z[1],z[2])for z in tris)/6;sign=1 if vol>0 else -1;A=upA=projL=0.;s=Image.new('1',(W,H));M=ImageDraw.Draw(s)
 for t in tris:
  arr=clip(t)
  if len(arr)<3:continue
  norm=np.cross(t[1]-t[0],t[2]-t[0]);mag=np.linalg.norm(norm)
  if mag<1e-14:continue
  norm*=sign/mag; ar=.5*sum(np.linalg.norm(np.cross(arr[i]-arr[0],arr[i+1]-arr[0]))for i in range(1,len(arr)-1));A+=ar;projL+=ar*max(float(norm@L),0)
  if norm[1]>=.70:
   upA+=ar;M.polygon(list(map(tuple,proj(arr))),fill=1)
 ca=np.array(s);return dict(volumeM3=abs(vol),areaOfAllFacesAboveFloodM2=A,upFacingEmergentM2=upA,upFacingEmergentRatio=upA/A,incidentCosineAreaFromActualMoonDirectionM2=projL,projectedUpwardFacePixelsUpperBound=int(ca.sum()),upwardSurfaceInReferenceRegionUpperBound=int((ca&R).sum()),referenceRegionPixels=int(R.sum()))
src=[met(d)for d in [prior,p]];out={'scope':'Source-only, geometrically clipped at water Y=0.225 m. Upper-face criterion normal.y >=0.70. No other-object occlusion or materials. Does not assert the photograph or final emitted shader intensity.','prior_G13':src[0],'G14':src[1]};(p/'actual-channel-cap-geometry.json').write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
