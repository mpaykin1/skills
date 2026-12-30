from pathlib import Path
import numpy as np,ast,hashlib,struct,json,zlib
p=Path('seg-1-vessels.bin.raw').read_bytes();magic,t,n=struct.unpack_from('<III',p);assert magic==959534679 and len(p)==12+7*t+2*n
at=12;kind=p[at:at+t];at+=t
def plane(k):
 global at
 s=np.frombuffer(p[at:at+2*k],np.uint8).reshape(2,k);at+=2*k
 return s[0].astype(np.uint16)|(s[1].astype(np.uint16)<<8)
ref=plane(t);coord=plane(n);dep=plane(t);rad=plane(t);assert at==len(p)
def u(b):b=int(b);return (b>>1)^-(b&1)
i=0;ax=ay=y=0;rows=[]
for j in range(t):
 k=kind[j];r=int(ref[j]);assert k in (0,1) and 0<=r<=j
 if r:a,b,c=rows[j-r][3:6]
 else:a=ax+u(coord[i]);b=ay+u(coord[i+1]);c=y;i+=2
 ax=a+u(coord[i]);ay=b+u(coord[i+1]);i+=2;y=c+u(dep[j]);predict=28507 if k else min(32767,((36864+45*y)*32767+51200)//102400);w=predict+u(rad[j]);rows.append([k,a,b,ax,ay,y,w])
assert i==n
target=np.array(rows,dtype=np.int32);data=b''.join(struct.pack('<Bhhhhhh',*x)for x in rows);Path('vessels-original-records.bin').write_bytes(data)
# Use the actual MIT source AST, substitute recording trace, not geometry generation.
tree=ast.parse(Path('upstream/membrane.py').read_text());node=next(x for x in tree.body if isinstance(x,ast.FunctionDef) and x.name=='vessels');exec(compile(ast.Module(body=[node],type_ignores=[]),'exact-upstream','exec'))
class Field:
 def __init__(self,seed):self.size=896;self.rng=np.random.default_rng(seed);self.x=np.zeros((1,),np.float32)
record=[];image=None
def trace(im,a,b,r,w):
 global image
 if image is None:image=im
 k=0 if im is image else 1
 record.append([k,*np.rint(np.r_[a,b]*16).astype(int),round(r*1024),round(w*32767)])
recipe=json.load(open('meta.json'))['packed']['recipes'];counts=[];states=[];allrows=[]
for x in recipe['panels']:
 f=Field(x['seed']);image=None;record=[]
 assert f.rng.bit_generator.state['state']==dict(zip(['state','inc'],map(int,recipe['initial'][str(x['seed'])])))
 vessels(f)
 allrows+=record;counts.append(len(record));st=f.rng.bit_generator.state;states.append(st)
 print(x['seed'],len(record),x['segments'],st['state'],st['has_uint32'],st['uinteger'])
out=np.array(allrows,dtype=np.int32);print('shapes',target.shape,out.shape)
if target.shape==out.shape:
 d=out-target;print('equal',np.all(d==0),np.count_nonzero(d),np.max(abs(d)),[(i,np.count_nonzero(d[:,i]))for i in range(7)])
 print('first bad',np.argwhere(d!=0)[:10]);print('range',d.min(),d.max())
Path('vessels-source-records.bin').write_bytes(b''.join(struct.pack('<Bhhhhhh',*x)for x in allrows))
report={'sourceCommit':'833b2d31615fd254de7145fd4ff31af7df27b03f','sourceGitBlob':'c95c6d5deb59b4324c7e680f4c8c4d55974c09b3','sourceSegments':len(out),'priorSegments':len(target),'exact':bool(target.shape==out.shape and np.all(out==target)),'sourceCounts':counts,'sourceEndStates':states,'priorSHA':hashlib.sha256(data).hexdigest(),'crc':zlib.crc32(data),'numpy':np.__version__}
Path('vessel-source-audit.json').write_text(json.dumps(report,indent=2,default=lambda x:int(x)))
