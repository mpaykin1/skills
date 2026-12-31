"""Actual GLES3 source material module and actual R2 triangle geometry.
Standalone controlled optics proof, not a replacement for integrated Three native."""
import ctypes as C,os,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image

os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2');P=C.c_void_p;I=C.c_int;U=C.c_uint;F=C.c_float
def bind(lib,name,restype,argtypes):
 f=getattr(lib,name);f.restype=restype;f.argtypes=argtypes;return f
get=bind(E,'eglGetDisplay',P,[P]);init=bind(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]);api=bind(E,'eglBindAPI',U,[U]);choose=bind(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]);surf=bind(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]);ctx=bind(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)]);make=bind(E,'eglMakeCurrent',U,[P,P,P,P]);d=get(None);a,b=I(),I();assert init(d,C.byref(a),C.byref(b));assert api(0x30A0)
attrs=(I*15)(0x3033,1,0x3040,0x0040,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038);cfg=P();num=I();assert choose(d,attrs,C.byref(cfg),1,C.byref(num)) and num.value
S=surf(d,cfg,(I*5)(0x3057,384,0x3056,384,0x3038));X=ctx(d,cfg,None,(I*3)(0x3098,3,0x3038));assert make(d,S,S,X)
create=bind(G,'glCreateShader',U,[U]);shader=bind(G,'glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)]);compile=bind(G,'glCompileShader',None,[U]);query=bind(G,'glGetShaderiv',None,[U,U,C.POINTER(I)]);log=bind(G,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p]);createP=bind(G,'glCreateProgram',U,[]);attach=bind(G,'glAttachShader',None,[U,U]);link=bind(G,'glLinkProgram',None,[U]);queryP=bind(G,'glGetProgramiv',None,[U,U,C.POINTER(I)]);logP=bind(G,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])
def program(v,f):
 h=[]
 for typ,src in [(0x8B31,v),(0x8B30,f)]:
  s=create(typ);u=C.c_char_p(src.encode());shader(s,1,C.byref(u),None);compile(s);st=I();query(s,0x8B81,C.byref(st));ln=I();query(s,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));log(s,len(msg),None,msg);assert st.value,msg.value.decode();h.append(s)
 p=createP();[attach(p,s) for s in h];link(p);st=I();queryP(p,0x8B82,C.byref(st));ln=I();queryP(p,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));logP(p,len(msg),None,msg);assert st.value,msg.value.decode();return p

import re
getStr=bind(G,'glGetString',C.c_char_p,[U]);error=bind(G,'glGetError',U,[])
rows=[]
for name in ['runtime-min.js','runtime-R24.js']:
 source=Path(name).read_text()
 def template(n):
  return re.search(r'(?<![\w$])'+re.escape(n)+r'=`([^`]+)`',source)[1]
 vs=template('x1');fs=template('g2')
 for k in ['L1','$0']: fs=fs.replace('${'+k+'}',template(k))
 assert '${' not in fs
 pr=program('#version 300 es\n'+vs,'#version 300 es\n'+fs)
 rows.append({'runtime':name,'vertexSHA':hashlib.sha256(vs.encode()).hexdigest(),'fragmentSHA':hashlib.sha256(fs.encode()).hexdigest(),'linked':bool(pr),'glError':error()})
 print(rows[-1])
Path('mesa-compile-receipt.json').write_text(json.dumps({'renderer':getStr(0x1F01).decode(),'version':getStr(0x1F02).decode(),'actualSourceShaders':rows},indent=2))
