"""Actual native geometry/normal and reflected-lamp diagnostic; CPU approximation of normalized lobe shapes, no source edit or art acceptance."""
from pathlib import Path
import json,zlib,hashlib
import numpy as np
from scipy.ndimage import distance_transform_edt,uniform_filter
P=Path(__file__).resolve().parent;R2=P.parent/'a02-r18-sol-clock-roof-water-r2-cpu'
sha=lambda a:hashlib.sha256(a).hexdigest()
class Proof:
 def __init__(self,D):
  D=Path(D);self.p=json.loads((D/'native-proof.json').read_text());raw=(D/'native-rgba.bin').read_bytes();assert sha(raw)==self.p['archiveSHA256'];self.A=[]
  for r in self.p['records']:
   a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
   if r['base'] is not None:a^=self.A[r['base']]
   assert sha(a.tobytes())==r['rgbaSHA256'];self.A.append(a)
 def get(self,n):return self.A[self.p['frames'][n]['record']][:,:,:3].astype(np.float64)
B=Proof(R2/'proof-r2-water-coverage');N=Proof(R2/'proof-r2-matched-sources');A=Proof(P/'proof-r3-multipane-scout')
assert np.array_equal(A.get('area-off'),N.get('hero')) and np.array_equal(A.get('lamp-off'),N.get('reflection-lamp-off'))
normal=N.get('water-source-mask');black,white=B.get('black-on'),B.get('white-on');coverage=np.max(white-black,2)>0
# Exact rendered normals are only directly decodable for full marker coverage, not mixed edge pixels.
pure=(np.min(white-black,axis=2)==255)&(normal[:,:,1]>205)&(normal[:,:,1]>normal[:,:,0]+55)&(normal[:,:,1]>normal[:,:,2]+55)
h,w=coverage.shape;normal=normal/127.5-1.;normal/=np.maximum(1e-12,np.linalg.norm(normal,axis=2,keepdims=True))
C=np.array(A.p['camera']['position']);yaw,pitch=A.p['camera']['angles'];fov=A.p['camera']['fov']*np.pi/180
F=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)]);R=np.cross(F,[0.,1.,0.]);R/=np.linalg.norm(R);U=np.cross(R,F)
xx,yy=np.meshgrid((2*(np.arange(w)+.5)/w-1),(1-2*(np.arange(h)+.5)/h));t=np.tan(fov*.5)
rays=F[None,None,:]+xx[:,:,None]*t*(w/h)*R+yy[:,:,None]*t*U;rays/=np.linalg.norm(rays,axis=2,keepdims=True)
level=.225;raydown=rays[:,:,1]<-1e-6;safe=np.where(raydown,rays[:,:,1],-1);T=(level-C[1])/safe;pos=C+T[:,:,None]*rays;pure&=raydown
V=-rays
# Source geometry first: virtual emitter reflected through the actual nominal water plane;
# not a screen ROI tuning coordinate. Actual water support tests occlusion at projected points.
distToWater=distance_transform_edt(~coverage)
def project(P):
 q=P-C;z=q@F
 return ((q@R)/(z*t*(w/h))+1)*w*.5,(1-(q@U)/(z*t))*h*.5
area=A.p['areaReceipt'];sources=area['clusters'];points=[]
for s in sources:
 L=np.array(s['point']);virtual=L.copy();virtual[1]=2*level-L[1];alpha=(level-C[1])/(virtual[1]-C[1]);P0=C+alpha*(virtual-C);x,y=project(P0);i,j=int(np.floor(x)),int(np.floor(y))
 bounded=0<=i<w and 0<=j<h
 points.append({'medoidPane':s['medoidPane'],'weight':s['weight'],'worldEmitter':L.tolist(),'nominalMirrorPoint':P0.tolist(),'pixel':[float(x),float(y)],'insideViewport':bounded,'observedVisibleWaterAtPixel':bool(coverage[j,i])if bounded else None,'distanceToVisibleWaterPixels':float(distToWater[j,i])if bounded else None})
# Actual current isolated lamp contribution, as rendered; no reconstructed image.
actual=A.get('area-on')-A.get('lamp-off');luminance=np.array([.2126,.7152,.0722]);actualLum=actual@luminance
# Resolved local slope variability (3x3 screen footprint) as a diagnostic proxy,
# not an assertion of subpixel roughness; convolution evaluated independently.
slope=-normal[:,:,[0,2]]/np.maximum(.25,normal[:,:,1,None]);weight=uniform_filter(pure.astype(float),size=3,mode='constant')
mom=lambda a: uniform_filter(a*pure,size=3,mode='constant')/np.maximum(1e-12,weight)
mx,mz=mom(slope[:,:,0]),mom(slope[:,:,1])
cxx=np.maximum(0,mom(slope[:,:,0]**2)-mx*mx);czz=np.maximum(0,mom(slope[:,:,1]**2)-mz*mz);cxz=mom(slope[:,:,0]*slope[:,:,1])-mx*mz
# Equal-integral tangent plane comparison: normalized Gaussian baseline, physically
# motivated heavy-tail distribution, and local measured normal variance convolution.
# It omits actual per-pane visibility/phase noise/Fresnel and is not a rendered BRDF.
sx,sy=.084,.270;kbase=np.zeros((h,w));kggx=np.zeros_like(kbase);kvar=np.zeros_like(kbase)
misX=np.full((h,w),np.inf);misY=misX.copy();best=np.full((h,w),np.inf)
for s in sources:
 L=np.array(s['point']);W=float(s['weight']);ld=L[None,None,:]-pos;d2=np.maximum(.16,np.sum(ld*ld,2));ll=ld/np.maximum(1e-12,np.linalg.norm(ld,axis=2,keepdims=True))
 H=ll+V;H/=np.maximum(1e-12,np.linalg.norm(H,axis=2,keepdims=True));ndh=np.clip(np.sum(normal*H,2),0,1)
 tangent=H-normal*ndh[:,:,None];along=ld[:,:,[0,2]];along/=np.maximum(1e-12,np.linalg.norm(along,axis=2,keepdims=True));cross=np.stack([-along[:,:,1],along[:,:,0]],2)
 lx=np.sum(tangent[:,:,[0,2]]*cross,2);ly=np.sum(tangent[:,:,[0,2]]*along,2);q2=(lx/sx)**2+(ly/sy)**2
 better=q2<best;misX=np.where(better,np.abs(lx),misX);misY=np.where(better,np.abs(ly),misY);best=np.minimum(best,q2)
 fac=W*ndh**5/(1+.18*d2)
 kbase+=fac*np.exp(-.5*q2)
 kggx+=fac/((1+.5*q2)**2) # same peak and 2*pi*sx*sy tangent integral
 # Independent Gaussian convolution of base lobe by resolved local normal covariance.
 ax,az=cross[:,:,0],cross[:,:,1];bx,bz=along[:,:,0],along[:,:,1]
 vx=cxx*ax*ax+2*cxz*ax*az+czz*az*az;vy=cxx*bx*bx+2*cxz*bx*bz+czz*bz*bz;cov=cxx*ax*bx+cxz*(ax*bz+az*bx)+czz*az*bz
 vx=sx*sx+np.maximum(0,vx);vy=sy*sy+np.maximum(0,vy);det=np.maximum(1e-14,vx*vy-cov*cov)
 q=(vy*lx*lx-2*cov*lx*ly+vx*ly*ly)/det
 kvar+=fac*(sx*sy/np.sqrt(det))*np.exp(-.5*np.maximum(0,q))
# Purely mathematical tangent-plane integral, same baseline energy; not an
# assertion of full hemispheric GGX BRDF energy in the actual rendered scene.
r=np.linspace(0,100,200001);gauss=2*np.pi*np.trapz(np.exp(-.5*r*r)*r,r)*sx*sy;heavy=2*np.pi*np.trapz(r/(1+.5*r*r)**2,r)*sx*sy
prior=json.loads((R2/'R18-WATER-R2-MATCHED-GOLD.json').read_text());scopes={'allVisibleExactNormal':pure}
for n,(x,y,z,v)in prior['zones'].items():
 m=np.zeros((h,w),bool);m[int(y*h):int(v*h),int(x*w):int(z*w)]=True;scopes[n]=pure&m
def quant(a,m):
 v=a[m];return {str(q):float(np.quantile(v,q))for q in (.1,.5,.9,.95,.99)} if v.size else {}
def metrics(m):
 n=int(m.sum());good=m&(np.max(np.abs(actual),2)>=3);lo=float(kbase[m].sum());var=float(kvar[m].sum());ggx=float(kggx[m].sum())
 return {'pixels':n,'actualLampChangedAt3':int(good.sum()),'actualLampPositiveLumaMean':float(np.maximum(actualLum[m],0).mean())if n else None,'observedNormalSlopeX':quant(slope[:,:,0],m),'observedNormalSlopeZ':quant(slope[:,:,1],m),'resolvedSlopeSigmaX':quant(np.sqrt(cxx),m),'resolvedSlopeSigmaZ':quant(np.sqrt(czz),m),'nearestLobeCrossTangentMismatch':quant(misX,m),'nearestLobeAlongTangentMismatch':quant(misY,m),'nearestLobeNormalizedResidualSquared':quant(best,m),'geometryEnvelopeSum':{'baseline':lo,'equalIntegralHeavyTail':ggx,'measuredLocalCovarianceConvolution':var},'geometryEnvelopeRatio':{'heavyTail':ggx/max(1e-12,lo),'covarianceConvolution':var/max(1e-12,lo)},'scope':'actual decoded normals and source/camera geometry, nominal water level; no live visibility, actual directional power atlas, inherited noise or radiometric BRDF, thus diagnostic only'}
out={'scope':'Actual #426 native source geometry and exact #424 normal/coverage reused because R3 areaOFF matches R2 full pixels; static geometry unchanged. CPU physically motivated lobe diagnosis only, no art acceptance/new threshold or runtime edit.','artifact':A.p['diagnostic'],'actualNormalPixels':int(pure.sum()),'actualVisibleCoveragePixels':int(coverage.sum()),'actualIdealMirrorPoints':points,'sourceWeightSum':sum(x['weight']for x in sources),'sourceLobeWidths':[sx,sy],'sourceRoughnessObservation':'Current shader rough = .082+.095 noise + .033(1-contactAtt), plus SDF-edge term; it determines mirror footprint, while the analytic golden local lobe remains fixed .084/.270, independent of roughness. Any change must preserve energy and not bypass actual visibility.',
'equalIntegralMath':{'analyticInfiniteBaseline':2*np.pi*sx*sy,'gaussianNumericalRadius100':gauss,'heavyTailNumericalRadius100':heavy,'heavyTailRelativeFiniteRadiusError':abs(heavy-gauss)/gauss,'note':'heavy tail (1+q²/2)^-2 same integral and peak in tangent plane; full GGX BRDF needs separate hemisphere/Fresnel/visibility derivation, not claimed.'},'scopes':{n:metrics(m)for n,m in scopes.items()},'limitations':['Nominal water plane intersection uncertainty +/-0.01651m, actual depth and normal marker quantization.','R2 marker support/normal reused following exact R3 areaOFF and unchanged geometry source; no new R3 marker passes.','No physical full scene area atlas values recorded in native receipt; approximate unoccluded geometry envelope only; no synthetic image or quantitative art acceptance.','CPU local 3x3 resolved slope covariance is diagnostic proxy, not subpixel roughness estimate.']}
(P/'R18-WATER-R3-SURFACE-SPECULAR-CPU.json').write_text(json.dumps(out,indent=2)+'\n')
print('exact normals/visible',out['actualNormalPixels'],out['actualVisibleCoveragePixels'])
print('nominal mirror points',[(q['medoidPane'],q['pixel'],q['observedVisibleWaterAtPixel'],q['distanceToVisibleWaterPixels'])for q in points])
for n,m in out['scopes'].items():print(n,m['pixels'],m['actualLampChangedAt3'],m['nearestLobeNormalizedResidualSquared']['0.5'],m['geometryEnvelopeRatio'],m['resolvedSlopeSigmaX']['0.5'],m['resolvedSlopeSigmaZ']['0.5'])
