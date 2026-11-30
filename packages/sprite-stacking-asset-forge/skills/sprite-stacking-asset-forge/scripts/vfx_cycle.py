import argparse,json,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,map_coordinates
import cv2
W,H=320,480; C=(230,222,195); RED=(223,60,70)
rng=np.random.default_rng(271126);r=rng.random((3200,7));phi=r[:,0]*2*np.pi; yy,xx=np.mgrid[0:H,0:W]; grain=rng.random((H,W));noise=gaussian_filter(grain,5);noise=(noise-noise.min())/(noise.max()-noise.min())
def ease(t):return t*t*(3-2*t)
def points(x,y,a,col=C):
 a=np.clip(a,0,255).astype('uint8');x=np.rint(x).astype(int);y=np.rint(y).astype(int);m=(x>=0)&(x<W)&(y>=0)&(y<H)&(a>0);ar=np.zeros((H,W,4),np.uint8);np.maximum.at(ar[:,:,3],(y[m],x[m]),a[m]);ar[:,:,:3]=col;ar[ar[:,:,3]==0,:3]=0;return Image.fromarray(ar,'RGBA')
def field(a):
 ar=np.zeros((H,W,4),np.uint8);ar[:,:,3]=np.clip(a,0,255).astype('uint8');ar[:,:,:3]=C;ar[ar[:,:,3]==0,:3]=0;return Image.fromarray(ar,'RGBA')
def make(a,c,i,n):
 u=i/n;p=(r[:,1]+u)%1
 if a=='FX-02':
  if c=='charge':x=55+np.cos(phi)*(3+25*ease(u))*r[:,1];y=216+np.sin(phi)*(3+25*ease(u))*r[:,1];al=(70+185*r[:,2])*ease(u)
  elif c=='pulse':x=55+220*u+(r[:,1]-.5)*(24+30*u);y=216+np.sin(phi)*r[:,2]*7;al=100+155*r[:,3]
  else:
   t=.05+.65*u if c=='impact' else .70+.7*u;x=275+np.cos(phi)*r[:,1]*75*t;y=216+np.sin(phi)*r[:,2]*84*t+20*t*t;al=(60+195*r[:,3])*(1-.55*u if c=='impact' else .45*(1-u)**2)
  return points(x,y,al,RED)
 if a=='FX-03':
  t={'impulse':.06+.17*u,'scatter':.23+.47*u,'cloud':.70+.62*u,'fade':1.32+.85*u}[c];rad=(14+100*t)*np.sqrt(r[:,1]);x=160+np.cos(phi)*rad;y=274+np.sin(phi)*rad*.75+17*t*t-29*t;al=(20+230*r[:,2]**2)*np.exp(-.7*t)*(1 if c!='fade' else (1-u)**2);den=np.exp(-(((xx-160)/(9+42*t))**2+((yy-274+15*t)/(10+37*t))**2))*(.15+.85*noise);return Image.alpha_composite(field(170*den*(grain<den)*(1-u if c=='fade' else 1)),points(x,y,al))
 if a in ('FX-04','FX-05','FX-07'):
  if a=='FX-04':
   y=418-p*312;x=160+np.sin(phi)*r[:,2]*(12+61*p)+20*np.sin(p*6+phi*.15)*p;al=(35+90*r[:,3])*np.sin(np.pi*p)**.7
   if c=='birth':al*=ease(u);y=418-312*p*ease(u)
   if c=='fade':al*=(1-u)**2;y-=u*50
  elif a=='FX-05':
   y=403-p*(50+145*r[:,2]);x=160+np.sin(phi+4*p)*r[:,3]*(43*(1-p)+5)+12*np.sin(9*p+2*np.pi*u)*p;al=(45+210*r[:,4])*(1-p)**.65
   if c=='flash':al*=ease(u)
   if c=='fade':al*=(1-u)**2
  else:
   y=72+p*360;x=157+np.sin(phi)*r[:,2]*(4+16*p)+30*p*p;al=(30+190*r[:,3])*(1-.3*p)
   if c=='start':al*=ease(u)
   if c=='stop':al*=(1-u)**2
  return points(x,y,al)
 if a=='FX-12':
  z={'appear':ease(u),'pulse':.8+.2*math.sin(2*math.pi*u),'impulse':1-.6*u,'vanish':1-ease(u)}[c];im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
  for x in (99,221):d.line((x,35,x,336),fill=(*C,int(165*z)),width=1)
  for k in range(3):
   rr=24+k*17+(7*u if c=='impulse' else 2*math.sin(2*math.pi*u));d.ellipse((160-rr,336-rr*.28,160+rr,336+rr*.28),outline=(*C,int((215-k*45)*z)),width=1)
  return Image.alpha_composite(im,points(160+np.cos(phi)*r[:,2]*19,336+np.sin(phi)*r[:,3]*7,(90+100*r[:,4])*z*(r[:,1]>.8)))
 if a in ('SKY-02','SKY-04'):
  ph=2*np.pi*u;cx=160+22*math.sin(ph);cy=192+5*math.cos(ph);den=np.zeros((H,W))
  for j,(dx,dy,rx,ry) in enumerate([(-86,10,55,35),(-42,-9,64,42),(8,-28,68,63),(65,2,62,39),(105,16,43,27)]):
   if a=='SKY-04':ry*=1.6;dy-=12
   q=((xx-cx-dx-4*math.sin(ph+j))/rx)**2+((yy-cy-dy-4*math.cos(ph+j))/ry)**2;den=np.maximum(den,np.exp(-q*1.6))
  nn=map_coordinates(noise,[np.clip(yy+4*math.sin(ph),0,H-1),np.clip(xx+8*math.cos(ph),0,W-1)],order=1);den=np.clip((den-.13)*1.6,0,1)*(.4+.6*nn);z=1 if c=='drift' else (.62+.38*math.cos(ph) if c=='pulse' else (ease(u) if c=='light' else 1-ease(u)));return field((grain<den)*den*(90+130*z))
 raise ValueError(a)
SPECS={'FX-02':[('charge',12,20,0),('pulse',6,24,0),('impact',8,24,0),('fade',10,20,0)],'FX-03':[('impulse',4,24,0),('scatter',10,24,0),('cloud',16,16,0),('fade',12,16,0)],'FX-04':[('birth',12,16,0),('rise',32,16,1),('fade',24,12,0)],'FX-05':[('flash',6,24,0),('burn',24,20,1),('fade',16,16,0)],'FX-07':[('start',8,20,0),('flow',20,20,1),('stop',12,20,0)],'FX-12':[('appear',8,24,0),('pulse',16,16,1),('impulse',4,24,0),('vanish',8,24,0)],'SKY-02':[('drift',32,12,1)],'SKY-04':[('drift',48,12,1),('pulse',24,16,1),('light',6,24,0),('fade',12,20,0)]}
def main():
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);a=p.parse_args();root=a.root;root.mkdir(parents=True,exist_ok=True);mp=root/'assets.json';m=json.loads(mp.read_text()) if mp.exists() else {'assets':{}};m['status']='candidate_only'
 for aid,clips in SPECS.items():
  if aid in m['assets']:raise ValueError('existing asset')
  for cid,n,fps,loop in clips:
   d=root/aid/cid;d.mkdir(parents=True,exist_ok=False);ims=[];dur=[round((i+1)*1000/fps)-round(i*1000/fps) for i in range(n)]
   for i in range(n):
    im=make(aid,cid,i,n);im.save(d/f'{i:03}.png',compress_level=4);ims.append(im)
   # Explicitly preserve individual frames as primary source; never require APNG encoder to keep identical hold frames.
   dif=[cv2.absdiff(np.asarray(x)[:,:,3],np.asarray(y)[:,:,3]).mean() for x,y in zip(ims,ims[1:])];assert any(x>0 for x in dif)
   (d/'clip.json').write_text(json.dumps(dict(asset_id=aid,clip_id=cid,frame_count=n,fps=fps,duration_s=n/fps,playback='loop' if loop else 'once',rgba_frames=[f'{i:03}.png' for i in range(n)],status='candidate_not_release_approved'),indent=2))
  m['assets'][aid]=[x[0] for x in clips];mp.write_text(json.dumps(m,ensure_ascii=False,indent=2));print(aid,flush=True)
if __name__=='__main__':main()
