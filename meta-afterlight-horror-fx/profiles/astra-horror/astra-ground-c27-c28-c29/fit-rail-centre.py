"""Design study only: keep original camera and 1.44m gauge; estimate a C2 centre-line before rebuilding physical supports. Never an on-screen PASS."""
import numpy as np, json, math
from pathlib import Path
from scipy.interpolate import CubicSpline,PchipInterpolator
from scipy.optimize import least_squares
p=Path(__file__).parent;src=json.loads((p/'reference-rail-trace.json').read_text());ref=np.array([[q['photoRowY'],*q['photoXY']] for q in src['rows']],float);before=np.array([q['actualProjectedXY']for q in src['rows']]);g=json.loads((p/'cpu-proof.json').read_text())['oldGrade']['contactSamples']
zs=np.array([r['z']for r in g][::-1]);ys=np.array([r['head']for r in g][::-1]);z=np.linspace(-12,7.72,1291);height=np.interp(z,zs,ys);orig=lambda t:-.65+2.15*np.sin((8-t)/24*np.pi*.66)+.30*np.sin((8-t)*.16);W,H=828,481;f=.5*490/np.tan(np.radians(57)/2)*H/490;eye=np.array([.2,1.48,8.45]);yaw=-.055;pitch=.034;F=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)]);R=np.array([np.cos(yaw),0,np.sin(yaw)]);U=np.cross(R,F)
def project(v):
 q=v-eye;den=q@F;return np.stack((W/2+f*(q@R)/den,H/2-f*(q@U)/den),1)
kn=np.array([-24,-10,-5.5,-2.5,.6,2.65,4.3,5.75,6.85,8.9,11.0,16]);use=range(3,10)
def geom(params):
 delta=np.zeros(len(kn));delta[list(use)]=params;sp=CubicSpline(kn,delta,bc_type='clamped');xc=orig(z)+sp(z);dx=-(2.15*np.pi*.66/24)*np.cos((8-z)/24*np.pi*.66)-.048*np.cos((8-z)*.16)+sp(z,1);xarr=[]
 for off in [-.72,.72]:
  nx=1/np.sqrt(1+dx*dx);zz=z-off*dx*nx;v=np.stack((xc+off*nx,height,zz),1);im=project(v);order=np.argsort(im[:,1]);xarr.append(np.interp(ref[:,0],im[order,1],im[order,0]))
 return np.array(xarr).T,xc,dx,sp
def fun(params):
 pred,xc,dx,s=geom(params);cur=s(z,2);return np.r_[((pred-ref[:,1:])/4.0).ravel(),cur[::15]*12.,np.maximum(abs(cur[::10])-.10,0)*85,params*.6,s(kn[[2,9]],1)*5]
o=least_squares(fun,np.zeros(len(use)),bounds=(-1.5,1.5),max_nfev=180);pred,xc,dx,sp=geom(o.x);cur=np.gradient(dx,z)/(1+dx*dx)**1.5
def meas(xx):
 d=xx-ref[:,1:];return {'bothRMSEpx':float(np.sqrt(np.mean(d*d))),'centreRMSEpx':float(np.sqrt(np.mean(d.mean(axis=1)**2))),'worstSide':float(abs(d).max())}
# Infer the two plane loci using observed head heights + calibrated camera; no arbitrary grade warp.
inverse=[]
for y,l,r in ref:
 rays=[]
 for x in [l,r]:
  vv=F+((x-W/2)/f)*R+((H/2-y)/f)*U;hh=.225
  for _ in range(4):
   h=(hh-eye[1])/vv[1];pos=eye+h*vv;hh=np.interp(pos[2],zs,ys)
  rays.append(pos)
 inverse.append({'photoRow':int(y),'leftXYZ':rays[0].round(4).tolist(),'rightXYZ':rays[1].round(4).tolist(),'horizontalIntersectionsSeparationMetres':round(np.linalg.norm((rays[1]-rays[0])[[0,2]]),4)})
out={'kind':'DESIGN_ONLY no game geometry or canonical status changed','assumption':'unchanged camera plus old measured track crown elevations interpolated along inherited track, approximate digitized 9 rows; unknown camera/intrinsics/depth of artist photo; no hidden gauge taper','standingGaugeM':1.44,'actualCurrentMesh':meas(before),'designProjection':meas(pred),'sourceHeightApproximationRMSE':meas(geom(np.zeros(len(use)))[0]),'minTurnRadiusStudyM':float(1/max(abs(cur))),'recommendedNewAxisOffsets':[{'z':kn[k],'dx':round(float(o.x[i]),6)}for i,k in enumerate(use)],'fixedDatumStations':kn[[0,1,2,10,11]].tolist(),'rows':[{'y':int(r[0]),'predicted':nd.round(2).tolist(),'target':r[1:].tolist()}for r,nd in zip(ref,pred)],'inverseProjection':inverse,'blockingTests':['rerun exact original terrain sampling on new centre and both rail feet','verify 31 wooden sleepers or explicitly report actual new terrain count','refabricate seats/bolts/shoes and CSG every actual fitting incl. track ends + all tap IDs','check source tram vs moving rails, no contact assumptions','preserve 551-spot route, OFF R16 and current repaired physical reserve']}
(p/'rail-axis-study.json').write_text(json.dumps(out,indent=2));print(json.dumps({k:out[k]for k in ['actualCurrentMesh','designProjection','sourceHeightApproximationRMSE','minTurnRadiusStudyM','recommendedNewAxisOffsets']},indent=2))
