import numpy as np,json,re,gzip,base64,io,math,hashlib,argparse
from pathlib import Path
from scipy.ndimage import maximum_filter
from PIL import Image
import cv2
ap=argparse.ArgumentParser();ap.add_argument('volume',type=Path);ap.add_argument('cpu',type=Path);ap.add_argument('output',type=Path);ap.add_argument('--work',type=Path,required=True);args=ap.parse_args();P=args.work;P.mkdir(parents=True,exist_ok=True);src=args.volume;html=args.cpu;assert not args.output.exists(),'preserve existing output'
def scripts(s):return dict(re.findall(r'<script id="([^"]+)"[^>]*>(.*?)</script>',s,re.S))
assert hashlib.sha256(src.read_bytes()).hexdigest()=='e0d2b0af3b39cb47fedd663862a6074887504eb38d29a9d5f3e4640d5ccb8be8', 'unsupported volume source';assert hashlib.sha256(html.read_bytes()).hexdigest()=='b9baf3dfb931830c31303f54c0f9751b291cd469abe1c4d8ee347b001736c441', 'unsupported CPU source';a=scripts(src.read_text());s=html.read_text();b=scripts(s);m=json.loads(a['meta']);nx,ny,nz=m['dims'];n=nx*ny*nz;raw=gzip.decompress(base64.b64decode(a['voldata']));axes=[np.linspace(lo,hi,k,endpoint=False)+(hi-lo)/k/2 for lo,hi,k in zip(m['lo'],m['hi'],m['dims'])];poses=sum(m['clips'].values(),[])
def cloud(i):
 v=np.frombuffer(raw,np.uint8,count=n*4,offset=poses[i]['offset']).reshape(nz,ny,nx,4);iz,iy,ix=np.where(v[...,3]>128);return np.stack([axes[0][ix],axes[1][iy],axes[2][iz]],axis=1),v[iz,iy,ix].copy()
H0=np.array([.13,.84,0.]);K0=np.array([.13,.45,.005]);A0=np.array([.13,.12,.005]);L1=np.linalg.norm(K0-H0);L2=np.linalg.norm(A0-K0)
def ik(h,a):
 d=a-h;l=np.linalg.norm(d);assert abs(L1-L2)<l<L1+L2;u=d/l;q=(L1**2-L2**2+l*l)/(2*l);v=np.array([0.,0.,1.]);v-=u*np.dot(u,v);v/=np.linalg.norm(v);return h+q*u+math.sqrt(max(0,L1**2-q*q))*v
def rot(p,o,t,d0,d1):
 b=math.atan2(d1[2],d1[1])-math.atan2(d0[2],d0[1]);c=math.cos(b);sn=math.sin(b);q=p-o;out=q.copy();out[:,1]=c*q[:,1]-sn*q[:,2];out[:,2]=sn*q[:,1]+c*q[:,2];return out+t
def sm(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def sword(q,i):
 z=poses[i];v=np.array(z['tip'])-np.array(z['base']);p=q-np.array(z['base']);t=np.clip((p@v)/np.dot(v,v),0,1);return np.linalg.norm(p-t[:,None]*v,axis=1)<.055
rest,rc=cloud(0);mask=(rest[:,1]<.84)&(~sword(rest,0));lq=rest[mask];lc=rc[mask]
# Reconstruct the exact separate source sword SDF (blade taper, grip, guard) as dense 3-D samples.
def blade_cloud(i):
 z=poses[i];a=np.array(z['base']);b=np.array(z['tip']);h=np.array(z['hand']);d=b-a;d/=np.linalg.norm(d);side=np.cross(d,[0.,0.,1.]);side/=np.linalg.norm(side);normal=np.cross(d,side);mid=(a+b)*.5;pts=[];colors=[]
 for t in np.linspace(-.465,.465,145):
  width=.032*(1-.62*sm((t-.20)/.27));xs=np.linspace(-width,width,9);ys=np.linspace(-.009,.009,4);u,v=np.meshgrid(xs,ys);pts.append(mid+t*d+u.ravel()[:,None]*side+v.ravel()[:,None]*normal);tone=np.clip((1-np.abs(u.ravel())/max(width,1e-5))*.25+.75,0,1);colors.append(np.column_stack([tone*168,tone*193,tone*214,np.full(len(tone),255)]).astype(np.uint8))
 for aa,bb,r,col in [(h-d*.11,a,.025,[65,42,25,255]),(a-side*.085,a+side*.085,.014,[157,112,45,255])]:
  d2=bb-aa;d2/=np.linalg.norm(d2);e=np.cross(d2,[0,0,1.]);e/=np.linalg.norm(e);f=np.cross(d2,e);theta=np.arange(12)*2*np.pi/12;off=r*(np.cos(theta)[:,None]*e+np.sin(theta)[:,None]*f);pp=(np.linspace(aa,bb,32)[:,None,:]+off[None,:,:]).reshape(-1,3);pts.append(pp);colors.append(np.tile(col,(len(pp),1)).astype(np.uint8))
 return np.concatenate(pts),np.concatenate(colors)
def repose(i,pel,ank,lean):
 q,c=cloud(i);upper=(q[:,1]>=.84)|sword(q,i);uq=q[upper];uc=c[upper];center=np.array([0.,.84,0.]);target=np.array([0.,pel,0.]);
 def trunk(p):return rot(p,center,target,[0,1,0],[0,math.cos(lean),math.sin(lean)])
 arr=[];js=[]
 for side,an in zip([-1,1],ank):
  h0=H0.copy();k0=K0.copy();a0=A0.copy();h0[0]*=side;k0[0]*=side;a0[0]*=side;h=np.array([side*.13,pel,0.]);an=np.array([side*.13,*an]);k=ik(h,an);js.append([h.tolist(),k.tolist(),an.tolist()]);th=rot(lq,h0,h,k0-h0,k-h);sh=rot(lq,k0,k,a0-k0,an-k);ft=lq-a0+an
  f=sm((lq[:,1]-.12)/.08)[:,None];leg=ft*(1-f)+sh*f;f=sm((lq[:,1]-.38)/.14)[:,None];leg=leg*(1-f)+th*f;f=sm((lq[:,1]-.64)/.20)[:,None];arr.append(leg*(1-f)+trunk(lq)*f)
 blend=sm((lq[:,0]+.055)/.11)[:,None];sq,sc=blade_cloud(i);return np.concatenate([arr[0]*(1-blend)+arr[1]*blend,trunk(uq),trunk(sq)]),np.concatenate([lc,uc,sc]),js

def solve(i,pel,ank,lean):
 pel=min(pel,min(a[0]+math.sqrt((L1+L2-.008)**2-a[1]**2) for a in ank));return repose(i,pel,ank,lean)
def run(k):
 t=k/12;ank=[];stance=.385
 for u in [t,(t+.5)%1]:
  if u<stance:z=.245-.49*u/stance;lift=0.
  else:w=(u-stance)/(1-stance);z=-.245+.49*sm(w);lift=.25*math.sin(math.pi*w)**.85
  ank.append([.12+lift,z])
 return solve(20+k,.77+(.035 if all(a[0]>.145 for a in ank) else -.028*math.sin(2*math.pi*(t%0.5)/.5)),ank,.14)
J=[(.79,.12,.02,.12,-.02,.04),(.67,.12,.08,.12,-.08,.22),(.75,.12,.12,.12,-.12,.14),(.81,.22,.25,.30,-.18,.14),(.83,.32,.28,.37,-.22,.10),(.83,.39,.20,.43,-.15,.04),(.81,.29,.27,.33,-.24,.08),(.77,.18,.15,.20,-.10,.13),(.64,.12,.12,.12,-.12,.25),(.76,.12,.04,.12,-.04,.10)]
def jump(k,attack=None):
 pel,ay,az,by,bz,lean=J[k];return solve(([0,20,21,44,44,44,44,20,21,0][k]) if attack is None else 32+attack,pel,[[ay,az],[by,bz]],lean)
def render(q,c,ang):
 cs,sn=math.cos(ang),math.sin(ang);u=q[:,0]*cs-q[:,2]*sn;depth=q[:,0]*sn+q[:,2]*cs;x=np.rint(352+u*220).astype(np.int32);y=np.rint(640-q[:,1]*220).astype(np.int32);valid=(x>=3)&(x<701)&(y>=3)&(y<677);inds=np.where(valid)[0][np.argsort(depth[valid])];rank=np.zeros((680,704),np.int32);rank[y[inds],x[inds]]=np.arange(1,len(inds)+1,dtype=np.int32);rank=maximum_filter(rank,size=(5,6));out=np.zeros((680,704,4),np.uint8);mask=rank>0;out[mask]=c[inds[rank[mask]-1]];out[...,3]=np.where(mask,255,0);im=np.array(Image.fromarray(out).resize((352,340),Image.Resampling.LANCZOS));rgb=im[:,:,:3].copy();smooth=cv2.bilateralFilter(rgb,5,24,2);inside=im[:,:,3]>230;im[inside,:3]=np.rint(.32*rgb[inside]+.68*smooth[inside]).astype(np.uint8);return Image.fromarray(im)
new={};joints={};feet={};frames=list(range(20,32))+list(range(44,66))
for f in frames:
 q,c,j=run(f-20) if f<32 else jump(f-44) if f<54 else jump(3+min(4,(f-54)*5//12),f-54);joints[f]=j;pair=[]
 for side in [-1,1]:
  z=q[(q[:,0]*side>.035)&(q[:,0]*side<.23)&(q[:,1]<.55)&(np.abs(q[:,2])<.65)];mi=z[:,1].min();ss=z[z[:,1]<mi+.045];pair.append([float(ss[:,0].mean()),float(max(0,mi-.0084)),float(ss[:,2].mean())])
 feet[f]=pair
 for d in range(8):new[f,d]=render(q,c,d*math.pi/4)
 print('pose',f,flush=True)
sheet=Image.new('RGBA',(12*144,3*153),(18,21,28,255))
for row,fs in enumerate([range(20,32),range(44,54),range(54,66)]):
 for col,f in enumerate(fs):sheet.alpha_composite(new[f,2].resize((144,153)),(col*144,row*153))
sheet.save(P/'poses-new.png');(P/'joints.json').write_text(json.dumps({'joints':joints,'feet':feet,'source_sha256':hashlib.sha256(src.read_bytes()).hexdigest()}))
rects=json.loads(b['pose-rects']);rects.extend([None]*12);pages=[];page=Image.new('RGBA',(2048,2048));x=y=rowh=0;pageid=8
for f in frames:
 rr=[]
 for d in range(8):
  im=new[f,d];bb=im.getbbox();im=im.crop(bb);w,h=im.size
  if x+w+2>2048:x=0;y+=rowh+2;rowh=0
  if y+h+2>2048:pages.append(page.crop((0,0,2048,min(2048,y))));page=Image.new('RGBA',(2048,2048));pageid+=1;x=y=rowh=0
  page.paste(im,(x,y));rr.append([pageid,x,y,w,h,bb[0]-32,bb[1]-24]);x+=w+2;rowh=max(rowh,h)
 rects[f]=rr
pages.append(page.crop((0,0,2048,min(2048,y+rowh+2))))
for i,im in enumerate(pages,8):
 buf=io.BytesIO();im.save(buf,format='WEBP',quality=89,alpha_quality=100,method=3);payload='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode();s=s.replace('<script id="pose-rects"',f'<script id="packed-{i}" type="text/plain">{payload}</script><script id="pose-rects"',1)
s=s.replace(b['pose-rects'],json.dumps(rects,separators=(',',':')),1);pat=r'const contactData=(.*?);';md=json.loads(re.search(pat,s).group(1));md['feet'].extend([None]*12)
for f,v in feet.items():md['feet'][f]=np.round(v,5).tolist()
md['jumpPixels']=[[0]*8 for _ in range(10)];md['bounds']['run']=np.linspace(0,1,13).tolist();md['anatomy']={'runFlightFrames':sum(all(v[1]>.025 for v in feet[f]) for f in range(20,32)),'sourceRunFlightFrames':0,'jointLengths':[float(L1),float(L2)]};s=re.sub(pat,lambda _:'const contactData='+json.dumps(md,separators=(',',':'))+';',s,count=1)
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b,1)
rep('airHeight=0;idx=44;accelerate','airHeight=0;idx=44+Math.min(2,Math.floor(j.t/PHYS.prep*3));accelerate');rep('idx=32+Math.min(11,Math.floor((clock-airAt)/airDuration*12));','idx=54+Math.min(11,Math.floor((clock-airAt)/airDuration*12));');rep('else idx=45+Math.min(6,Math.floor(t/FLIGHT*7));','else idx=47+Math.min(4,Math.floor(t/FLIGHT*5));');rep("next='jump';idx=53;}\n  }else","next='jump';idx=52;}\n  }else");rep("else{airHeight=0;next=groundStep(input,dt);if(next==='idle'){next='jump';idx=53;}if(j.t>=PHYS.land)","else{airHeight=0;next=groundStep(input,dt);if(j.t<PHYS.land*.72||next==='idle'){next='jump';idx=j.t<PHYS.land*.55?52:53;}if(j.t>=PHYS.land)")
s=s.replace('prep:.10,land:.13','prep:.18,land:.19',1).replace('(f>=44?contactData.jumpPixels[f-44][d]:0)','(f>=44&&f<54?contactData.jumpPixels[f-44][d]:0)').replace('idx>=44?contactData.jumpPixels[idx-44][0]:0','idx>=44&&idx<54?contactData.jumpPixels[idx-44][0]:0').replace('lit.width=256;lit.height=256','lit.width=352;lit.height=340').replace('lg.clearRect(0,0,256,256)','lg.clearRect(0,0,352,340)').replace("Array.from({length:8},(_,i)=>'packed-'+i)",f"Array.from({{length:{8+len(pages)}}},(_,i)=>'packed-'+i)").replace('ASH VEIL — Cinematic CPU','ASH VEIL — Anatomy CPU').replace('CINEMATIC · CPU','ANATOMY · CPU').replace('A S H / 0 8','A S H / 0 9')
for k,v in b.items():
 if k!='pose-rects':assert scripts(s).get(k)==v,k
out=args.output;out.write_text(s);print('DONE',out.stat().st_size,md['anatomy'],len(pages),flush=True)
