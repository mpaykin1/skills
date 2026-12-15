from pathlib import Path
import numpy as np,json,math,base64,collections
D=Path(__file__).parent
data=np.fromfile(D/'atlas-fleet-baseline.f32',np.float32).reshape(-1,3,7);N=len(data)
info=json.loads((D/'atlas-fleet-mask.json').read_text());closed=json.loads((D/'atlas-fleet-closed.json').read_text());assert info['N']==11808
mask=np.zeros(N,dtype=np.uint8);solid=np.zeros(N,dtype=bool)
for a,n in info['runs']:mask[a:a+n]=1
for ob in closed:
 lo,hi=ob['start'],ob['end'];extent=np.ptp(data[lo:hi,:,:3].reshape(-1,3),axis=0)
 # Keep thin slivers and plates double-sided; depth precision near a thin pane can cause a tie.
 if extent.min()>.11:solid[lo:hi]=True
centers=np.array([[-.62,-.18,1],[-.62,.33,1],[-.22,-.49,1],[-1.27,-.66,1],[-1.35,.12,1],[-.75,-1.10,1]],np.float64)
centers/=np.linalg.norm(centers,axis=1)[:,None]
pts=data[:,:,:3].astype(np.float64);norm=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0]);norm/=np.maximum(np.linalg.norm(norm,axis=1)[:,None],1e-10)
plane=np.sum(pts[:,0]*norm,axis=1);theta=np.deg2rad(23);co=np.cos(theta);si=np.sin(theta)
for i,center in enumerate(centers):
 dot=np.clip(norm@center,-1,1);upper=np.where(dot>=co,1,dot*co+np.sqrt(1-dot*dot)*si)
 # For all eye directions in this cone and distance >= 64, n⋅eye - n⋅vertex is strictly negative.
 back=solid & (upper<-.12) & (64*upper<plane-.15)
 mask[back] |= np.uint8(1<<(i+1))
# Tiny bounded LZ stream for the per-triangle rejection bits; no async decoder, no external data.
def pack(raw):
 dic=collections.defaultdict(lambda:collections.deque(maxlen=160));out=bytearray();lits=bytearray();i=0
 def flush():
  nonlocal lits
  while lits:
   k=min(128,len(lits));out.append(k-1);out.extend(lits[:k]);del lits[:k]
 def save(j):
  if j+2<len(raw):dic[raw[j:j+3]].append(j)
 while i<len(raw):
  key=raw[i:i+3];m=0;at=0
  for j in reversed(dic.get(key,())):
   if i-j>65535:break
   n=3
   while n<130 and i+n<len(raw) and raw[i+n]==raw[j+n]:n+=1
   if n>m:m,at=n,j
   if n==130:break
  if m>=4:
   flush();d=i-at;out.extend([128+(m-3),d&255,d>>8]);[save(k) for k in range(i,i+m)];i+=m
  else:
   lits.append(raw[i]);save(i);i+=1
   if len(lits)==128:flush()
 flush();return out
z=pack(mask.tobytes());enc=base64.b64encode(z).decode();counts=[int(((mask&1)==0).sum())]+[int(((mask&(1|(1<<(i+1))))==0).sum()) for i in range(len(centers))]
temp=(D/'atlas-fleet-template.js').read_text()
s=temp.replace('MASK_CODE',enc).replace('CONE_CENTERS',json.dumps(centers.round(9).tolist(),separators=(',',':'))).replace('TRI_COUNT_ARRAY',json.dumps(counts))
(D/'atlas-fleet.mjs').write_text(s);print({'N':N,'maskBytes':len(z),'counts':counts,'indexBytes':sum(counts)*6,'moduleBytes':len(s.encode())})
