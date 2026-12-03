import sys
from pathlib import Path
# Reuse the exact original NPC-01 idle generator bootstrap, not NPC-02 art.
P=Path(sys.argv[1]);exec((P.parent/'build_idle.py').read_text().split('STRIDE=.66;STANCE=1.;N=12;')[0])
N=24; S=64; LAYERS=48; frames=[]; origins=[]; poses=[]; contacts=[]
def R(a):
 c,s=math.cos(a),math.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def sm(x):return x*x*(3-2*x)
def rot(m,a):
 r=R(a)
 for part in ('b','d'):setattr(m,part,[(r@p,r@q,r@z,c) for p,q,z,c in getattr(m,part)])
 m.layers=[(lo,hi,[(float((r@np.array([x,0,z]))[0]),float((r@np.array([x,0,z]))[2])) for x,z in poly]) for lo,hi,poly in m.layers]
base=[np.array([s*.104,.069,s*.035]) for s in (-1,1)]
for i in range(N+1):
 step=min(3,i//6);u=(i-step*6)/6;a=sm(u);yaw=(step+a)*math.pi/4;active=step%2;last=[0.,0.]
 for k in range(step):last[k%2]=(1+k//2)*math.pi/2
 goal=(1+step//2)*math.pi/2
 m=upperbody(0);move(m,np.array([0.,-.09,0.]));hip=.75;rec=[]
 for k,s in enumerate((-1,1)):
  swing=k==active;old=R(last[k])@base[k];new=R(goal)@base[k];world=old*(1-a)+new*a if swing else old.copy();lift=.055*math.sin(math.pi*u)**2 if swing else 0.;world[1]=.069+lift
  footYaw=last[k]+(goal-last[k])*a if swing else last[k]
  want=R(-yaw)@world;h=np.array([s*.102,hip,0.]);knee,ank=ik(h,want,.39,.40)
  assert np.linalg.norm(ank-want)<1e-6, (i,k)
  limb(m,h,knee,[(0,.107,.105),(.28,.105,.10),(.70,.077,.074),(1,.065,.064)],.39);limb(m,knee,ank,[(0,.069,.064),(.4,.073,.069),(.84,.050,.050),(1,.049,.048)],.42)
  st=len(m.d);boot(m,ank,s,lift);rr=R(footYaw-yaw)
  for j in range(st,len(m.d)):
   p,q,z,c=m.d[j];m.d[j]=(ank+rr@(p-ank),ank+rr@(q-ank),ank+rr@(z-ank),c)
  rec.append({'side':s,'stance':lift<1e-8,'worldAnkle':world.tolist(),'sole':lift,'yaw':footYaw})
 assert any(x['stance'] for x in rec)
 rot(m,yaw);contacts.append({'frame':i,'yaw':yaw,'feet':rec});poses.append(m)
verts=np.array([v for m in poses for tri in m.b+m.d for v in tri[:3]]);mn=verts.min(0)-.008;mx=verts.max(0)+.008;dy=(mx[1]-mn[1])/LAYERS
for i,m in enumerate(poses):
 slab=M('NPC-01');sheet=Image.new('RGBA',(S*8,S*6))
 for j in range(LAYERS):
  y=mn[1]+(j+.5)*dy;im=Image.new('RGBA',(S,S));dr=ImageDraw.Draw(im)
  for lo,hi,poly in m.layers:
   if lo<=y<hi:
    dr.polygon([((x-mn[0])/(mx[0]-mn[0])*(S-1),(z-mn[2])/(mx[2]-mn[2])*(S-1)) for x,z in poly],fill=tuple(col(.60).astype(int))+(255,));slab.prism(poly,mn[1]+j*dy,mn[1]+(j+1)*dy,.60)
  sheet.paste(im,(j%8*S,j//8*S))
 sheet.save(OUT/f'{i:02d}_stack.png');m.slice_mesh=slab.b;im,o,_=render(m,angle=-math.pi/2,elev=.07,scale=92);frames.append(im);origins.append(o);m.glb(m.b+m.d,OUT/f'{i:02d}_full.glb')
clip=pack(frames,origins,92);clip.update(fps=30,loop=False,stride=0)
for j,p in enumerate(clip['pages']):
 im=Image.open(io.BytesIO(base64.b64decode(p.split(',',1)[1]))).convert('RGBA');buf=io.BytesIO();im.save(buf,format='WEBP',lossless=True,quality=100,method=6,exact=True);raw=buf.getvalue();assert Image.open(io.BytesIO(raw)).convert('RGBA').tobytes()==im.tobytes();(OUT/f'atlas-{j:02d}.webp').write_bytes(raw);clip['pages'][j]='data:image/webp;base64,'+base64.b64encode(raw).decode()
(OUT/'turn.json').write_text(json.dumps(clip,separators=(',',':')))
(OUT/'contacts.json').write_text(json.dumps({'source':'NPC-01 original generator, four-step world-foot-anchored pivot','frames':contacts,'grid':{'bounds':[mn.tolist(),mx.tolist()],'slice_count':LAYERS,'grid':[S,S]}},indent=2))
print('generated',len(frames),clip['w'],clip['h'],flush=True)
