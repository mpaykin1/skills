import ctypes as C, os, sys, json, time, hashlib
from pathlib import Path
import numpy as np
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGL.so.1')
P=C.c_void_p;I=C.c_int;U=C.c_uint;F=C.c_float
def bind(lib,name,restype,argtypes):
 f=getattr(lib,name);f.restype=restype;f.argtypes=argtypes;return f
get=bind(E,'eglGetDisplay',P,[P]);init=bind(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]);api=bind(E,'eglBindAPI',U,[U]);choose=bind(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]);surf=bind(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]);ctx=bind(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)]);make=bind(E,'eglMakeCurrent',U,[P,P,P,P])
d=get(None);a,b=I(),I();assert init(d,C.byref(a),C.byref(b));assert api(0x30A2)
attrs=(I*13)(0x3033,1,0x3040,0x0008,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038);cfg=P();n=I();assert choose(d,attrs,C.byref(cfg),1,C.byref(n)) and n.value
s=surf(d,cfg,(I*5)(0x3057,1,0x3056,1,0x3038));c=ctx(d,cfg,None,(I*7)(0x3098,4,0x30FB,3,0x30FD,1,0x3038));assert c and make(d,s,s,c)
def g(name,r,args): return bind(G,'gl'+name,r,args)
getstr=g('GetString',C.c_char_p,[U]);err=g('GetError',U,[])
print(getstr(0x1F02),getstr(0x1F01),flush=True)
create=g('CreateShader',U,[U]);shader=g('ShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)]);compile=g('CompileShader',None,[U]);query=g('GetShaderiv',None,[U,U,C.POINTER(I)]);log=g('GetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p]);createP=g('CreateProgram',U,[]);attach=g('AttachShader',None,[U,U]);link=g('LinkProgram',None,[U]);queryP=g('GetProgramiv',None,[U,U,C.POINTER(I)]);logP=g('GetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])
def program(path):
 h=create(0x91B9);u=C.c_char_p(Path(path).read_bytes());shader(h,1,C.byref(u),None);compile(h);st=I();query(h,0x8B81,C.byref(st));ln=I();query(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));log(h,len(msg),None,msg);assert st.value,msg.value
 p=createP();attach(p,h);link(p);queryP(p,0x8B82,C.byref(st));queryP(p,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));logP(p,len(msg),None,msg);assert st.value,msg.value;return p
pr0=program('upstream/aniso_mipmapbase.comp');pr1=program('upstream/aniso_mipmapvolume.comp')
gen=g('GenTextures',None,[I,C.POINTER(U)]);delete=g('DeleteTextures',None,[I,C.POINTER(U)]);active=g('ActiveTexture',None,[U]);bt=g('BindTexture',None,[U,U]);ti=g('TexImage3D',None,[U,I,I,I,I,I,I,U,U,P]);tp=g('TexParameteri',None,[U,U,I]);pix=g('PixelStorei',None,[U,I]);bindImage=g('BindImageTexture',None,[U,U,I,C.c_ubyte,I,U,U]);use=g('UseProgram',None,[U]);loc=g('GetUniformLocation',I,[U,C.c_char_p]);u1=g('Uniform1i',None,[I,I]);u3=g('Uniform3f',None,[I,F,F,F]);dispatch=g('DispatchCompute',None,[U,U,U]);bar=g('MemoryBarrier',None,[U]);gettex=g('GetTexImage',None,[U,I,U,U,P]);finish=g('Finish',None,[])
T=0x806F;RGBA=0x1908;BYTE=0x1401;RGBA8=0x8058
def tex(n,arr=None):
 t=U();gen(1,C.byref(t));bt(T,t);tp(T,0x2801,0x2600);tp(T,0x2800,0x2600);tp(T,0x813D,0);ptr=arr.ctypes.data if arr is not None else None;ti(T,0,RGBA8,n,n,n,0,RGBA,BYTE,ptr);assert not err();return t.value
def sample(src,n,first):
 # Separate levels to keep image and texture alias-free per dispatch.
 st=[tex(n,a) for a in src];dst=[tex(n//2)for _ in range(6)]
 p=pr0 if first else pr1;use(p)
 for i,t in enumerate(st):active(0x84C0+5+i);bt(T,t)
 for i,t in enumerate(dst):bindImage(i,t,0,1,0,0x88B9,RGBA8)
 m=n//2
 if first:u1(loc(p,b'mipDimension'),m)
 else:u3(loc(p,b'mipDimension'),m,m,m);u1(loc(p,b'mipLevel'),0)
 dispatch((m+7)//8,(m+7)//8,(m+7)//8);bar(0x20|0x8|0x100);finish();assert not err()
 out=[]
 for t in dst:
  bt(T,t);x=np.empty((m,m,m,4),np.uint8);gettex(T,0,RGBA,BYTE,x.ctypes.data);assert not err();out.append(x)
 for t in st+dst:delete(1,C.byref(U(t)))
 return out
# np axis z,y,x, actual GLSL offset order from upstream.
offsets=[(1,1,1),(0,1,1),(1,0,1),(0,0,1),(1,1,0),(0,1,0),(1,0,0),(0,0,0)]
pairs=[[(0,4),(1,5),(2,6),(3,7)],[(4,0),(5,1),(6,2),(7,3)],[(0,2),(1,3),(5,7),(4,6)],[(2,0),(3,1),(7,5),(6,4)],[(0,1),(2,3),(4,5),(6,7)],[(1,0),(3,2),(5,4),(7,6)]]
def ref(src,first):
 out=[]
 for direction,p in enumerate(pairs):
  v=src[0 if first else direction]
  vals=[v[z::2,y::2,x::2].astype(np.int64) for z,y,x in offsets]
  total=sum((vals[i]*255+vals[j]*(255-vals[i][...,3:4]))for i,j in p)
  # UNORM quantization, exact rational rounded to nearest.
  out.append(np.clip((total+510)//1020,0,255).astype(np.uint8))
 return out
def pyramid(arr):
 n=arr.shape[0];assert arr.shape==(n,n,n,4) and n>1 and n&(n-1)==0 and arr.dtype==np.uint8
 prior=[arr];levels=[];stats=[];first=True
 while n>1:
  t=time.monotonic();v=sample(prior,n,first);r=ref(prior,first)
  delta=[np.abs(x.astype(np.int16)-y.astype(np.int16))for x,y in zip(v,r)];assert all(d.max()<=1 for d in delta)
  stats.append({'dim':n//2,'max':max(int(d.max())for d in delta),'different':sum(int(np.count_nonzero(d))for d in delta),'channels':sum(x.size for x in v),'seconds':time.monotonic()-t})
  levels.append(v);prior=v;first=False;n//=2
 return levels,stats
if __name__=='__main__':
 rng=np.random.default_rng(482);a=rng.integers(0,256,(16,16,16,4),dtype=np.uint8);a[:,:,:,:3]=np.minimum(a[:,:,:,:3],a[:,:,:,3:4])
 fixtures=[]
 for name,vol in [('random',a),('clear',np.zeros((8,8,8,4),np.uint8)),('opaque',np.full((8,8,8,4),255,np.uint8))]:
  levels,r=pyramid(vol);fixtures.append({'name':name,'levels':r});print(name,r,flush=True)
  if name!='random':assert all(np.array_equal(x,np.full_like(x,0 if name=='clear' else 255))for l in levels for x in l)
 # Fully occluding black plane and adjacent luminous plane in one mip pair.
 a=np.zeros((8,8,8,4),np.uint8);a[:,:,:,3]=0;a[:,:,2]=[255,64,0,255];a[:,:,3]=[0,0,0,255]
 levels,r=pyramid(a);x=levels[0];front=x[0][:,:,1,:3];rear=x[1][:,:,1,:3];assert not front.any() and rear[:,:,0].min()==255
 avg=a.astype(np.float64).reshape(4,2,4,2,4,2,4).mean((1,3,5));print('black blocker',front.max(),rear.max(),avg[:,:,1,0].mean(),flush=True)
 rec={'version':getstr(0x1F02).decode(),'renderer':getstr(0x1F01).decode(),'shader_hashes':{p:hashlib.sha256(Path(p).read_bytes()).hexdigest()for p in ['upstream/aniso_mipmapbase.comp','upstream/aniso_mipmapvolume.comp']},'fixtures':fixtures,'blocker':{'forwardRed':int(front.max()),'reverseRed':int(rear.max()),'isotropicRedMean':float(avg[:,:,1,0].mean()),'levels':r}}
 Path('native-fixture.json').write_text(json.dumps(rec,indent=2));print('PASS',flush=True)
