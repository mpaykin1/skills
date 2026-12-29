#!/usr/bin/env python3
import os, ctypes as C, ctypes.util, re,json,sys,hashlib
from pathlib import Path
os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
os.environ['EGL_PLATFORM']='surfaceless'
src=Path(sys.argv[1]).read_text()
E=C.CDLL(ctypes.util.find_library('EGL'));G=C.CDLL(ctypes.util.find_library('GLESv2'))
I=C.c_int;U=C.c_uint;P=C.c_void_p;B=C.c_char_p;A=lambda *x:(I*len(x))(*x)
def ef(n,rt,args):
 f=getattr(E,n);f.argtypes=args;f.restype=rt;return f
def gf(n,rt,args):
 f=getattr(G,n);f.argtypes=args;f.restype=rt;return f
display=ef('eglGetDisplay',P,[P])(None);assert display
maj=I();minor=I();assert ef('eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)])(display,C.byref(maj),C.byref(minor))
assert ef('eglBindAPI',U,[U])(0x30A0)
cfg=P();n=I();a=A(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)
assert ef('eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])(display,a,C.byref(cfg),1,C.byref(n)) and n.value>0
surface=ef('eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(display,cfg,A(0x3057,32,0x3056,32,0x3038));assert surface
ctx=ef('eglCreateContext',P,[P,P,P,C.POINTER(I)])(display,cfg,None,A(0x3098,3,0x3038));assert ctx
assert ef('eglMakeCurrent',U,[P,P,P,P])(display,surface,surface,ctx)
create=gf('glCreateShader',U,[U]);source=gf('glShaderSource',None,[U,I,C.POINTER(B),P]);compile=gf('glCompileShader',None,[U]);get=gf('glGetShaderiv',None,[U,U,C.POINTER(I)]);info=gf('glGetShaderInfoLog',None,[U,I,P,P]);shaders=[];logs=[]
parts=re.search(r'const particlesP=gl\?program\(`(.*?)`,`(.*?)`\):null;',src,re.S);assert parts
for name,typ,part in [('particlesVS',0x8B31,parts[1]),('particlesFS',0x8B30,parts[2])]:
 text=part.replace('\\n','\n');s=create(typ);p=B(text.encode());source(s,1,C.byref(p),None);compile(s);ok=I();get(s,0x8B81,C.byref(ok));msg=C.create_string_buffer(8192);info(s,len(msg),None,msg);logs.append({'stage':name,'compiled':bool(ok.value),'log':msg.value.decode(),'sourceSHA256':hashlib.sha256(text.encode()).hexdigest()})
 assert ok.value,msg.value
 shaders.append(s)
p=gf('glCreateProgram',U,[])()
for s in shaders:gf('glAttachShader',None,[U,U])(p,s)
gf('glLinkProgram',None,[U])(p);ok=I();gf('glGetProgramiv',None,[U,U,C.POINTER(I)])(p,0x8B82,C.byref(ok));assert ok.value
uniform=gf('glGetUniformLocation',I,[U,B]);names=['time','vp','artParticleEnabled','particleViewport']
loc={name:uniform(p,name.encode()) for name in names};assert all(v>=0 for v in loc.values()),loc
renderer=gf('glGetString',B,[U])(0x1F01).decode();ver=gf('glGetString',B,[U])(0x1F02).decode()
range_=(C.c_float*2)();gf('glGetFloatv',None,[U,C.POINTER(C.c_float)])(0x846D,range_);assert range_[1]>=19.
print(json.dumps({'aliasedPointSizeRange':list(range_),'scope':'standalone Mesa software ES3 shader compile/link only; no browser gameplay','renderer':renderer,'version':ver,'shaders':logs,'linked':True,'activeUniformLocations':loc},indent=2))

