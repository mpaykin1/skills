"""Parametric silhouette deformation of caller-authorized detailed source surfaces.
No geometry/landmark values or source-derived parameters are bundled. The operator
supplies anatomical control regions. Every generated surface retains vertex
correspondence, mesh connectivity and UV; validity still requires triangle QA.
"""
from dataclasses import dataclass
import numpy as np
from scipy.interpolate import PchipInterpolator

class ShapeWarp:
 def __init__(self,height_input,height_output,front_depth_scale,lateral_scale,regions):
  """Positions in a caller-provided right-handed canonical front/height/lateral frame.
  The three control curves share the supplied normalized-height knots. Each region
  has a center, positive radii, diagonal scale and optional translation; locations
  are chosen on the actual source surface. Regions are smooth, never replacement primitives.
  """
  x=np.asarray(height_input,'float64');h=np.asarray(height_output,'float64');f=np.asarray(front_depth_scale,'float64');s=np.asarray(lateral_scale,'float64')
  if len(x)<3 or not (len(x)==len(h)==len(f)==len(s)) or np.any(np.diff(x)<=0) or np.any(np.diff(h)<=0) or min(f.min(),s.min())<=0:raise ValueError('Invalid monotone height or positive thickness controls')
  self.h=PchipInterpolator(x,h,extrapolate=True);self.front=PchipInterpolator(x,f,extrapolate=True);self.side=PchipInterpolator(x,s,extrapolate=True)
  self.regions=[]
  for r in regions:
   c=np.array(r['center'],'float64');rad=np.array(r['radii'],'float64');diag=np.array(r['scale'],'float64');d=np.array(r.get('shift',[0,0,0]),'float64')
   if c.shape!=(3,) or rad.shape!=(3,) or diag.shape!=(3,) or np.any(rad<=0) or np.any(diag<=0):raise ValueError('Invalid fitted local region')
   self.regions.append((c,rad,diag,d))
 def __call__(self,points):
  p=np.asarray(points,'float64')
  if p.ndim!=2 or p.shape[1]!=3:raise ValueError('Expected N×3 points')
  q=np.stack((p[:,0]*self.front(p[:,1]),self.h(p[:,1]),p[:,2]*self.side(p[:,1])),axis=1)
  # Regions use source coordinates so one update does not move another's anatomical trigger.
  for c,r,diag,d in self.regions:
   v=p-c;alpha=np.exp(-.5*np.sum((v/r)**2,axis=1));q+=alpha[:,None]*(v*(diag-1)+d)
  return q
 def derivative(self,points):
  p=np.asarray(points,'float64');j=np.zeros((len(p),3,3));y=p[:,1]
  j[:,0,0]=self.front(y);j[:,0,1]=p[:,0]*self.front.derivative()(y);j[:,1,1]=self.h.derivative()(y);j[:,2,1]=p[:,2]*self.side.derivative()(y);j[:,2,2]=self.side(y)
  for c,r,diag,d in self.regions:
   v=p-c;w=np.exp(-.5*np.sum((v/r)**2,axis=1));m=v*(diag-1)+d;grad=-v/(r*r);j+=w[:,None,None]*(m[:,:,None]*grad[:,None,:]+np.diag(diag-1)[None])
  return j
 def transform_normals(self,p,n):
  J=self.derivative(p);det=np.linalg.det(J)
  if not np.isfinite(det).all() or np.min(det)<=0:raise ValueError('Warp folds or invalid local differential')
  M=np.linalg.inv(J).transpose(0,2,1);normal=(M@np.asarray(n,'float64')[:,:,None])[:,:,0];ln=np.linalg.norm(normal,axis=1)
  if np.any(ln<=0):raise ValueError('Degenerate transformed normal')
  return normal/ln[:,None],det

def silhouette_metrics(a,b,normalized_height_axis=1):
 a=np.asarray(a,'float64');b=np.asarray(b,'float64')
 if a.shape!=b.shape:raise ValueError('Form must preserve source vertex correspondence')
 h=max(np.ptp(a[:,normalized_height_axis]),1e-12);delta=np.linalg.norm(a-b,axis=1)/h
 return {'normalizedHeightMaxDisplacement':float(delta.max()),'normalizedHeightMedianDisplacement':float(np.median(delta)),'verticesMovedOverOnePercent':float(np.mean(delta>.01)),'oldBounds':(a.max(0)-a.min(0)).tolist(),'newBounds':(b.max(0)-b.min(0)).tolist()}
