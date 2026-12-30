import ctypes as C, os, sys
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
P=C.c_void_p;I=C.c_int;U=C.c_uint
def bind(lib,name,restype,argtypes):
 f=getattr(lib,name);f.restype=restype;f.argtypes=argtypes;return f
get=bind(E,'eglGetDisplay',P,[P]);init=bind(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]);api=bind(E,'eglBindAPI',U,[U]);choose=bind(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]);surf=bind(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]);ctx=bind(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)]);make=bind(E,'eglMakeCurrent',U,[P,P,P,P])
d=get(None);a,b=I(),I();assert init(d,C.byref(a),C.byref(b));assert api(0x30A0)
attrs=(I*13)(0x3033,1,0x3040,0x0040,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038);cfg=P();n=I();assert choose(d,attrs,C.byref(cfg),1,C.byref(n)) and n.value
s=surf(d,cfg,(I*5)(0x3057,1,0x3056,1,0x3038));c=ctx(d,cfg,None,(I*3)(0x3098,3,0x3038));assert make(d,s,s,c)
create=bind(G,'glCreateShader',U,[U]);shader=bind(G,'glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)]);compile=bind(G,'glCompileShader',None,[U]);query=bind(G,'glGetShaderiv',None,[U,U,C.POINTER(I)]);log=bind(G,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p]);createP=bind(G,'glCreateProgram',U,[]);attach=bind(G,'glAttachShader',None,[U,U]);link=bind(G,'glLinkProgram',None,[U]);queryP=bind(G,'glGetProgramiv',None,[U,U,C.POINTER(I)]);logP=bind(G,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])
text=Path(sys.argv[1]).read_text()
def extract(name):
 q=text.index('const '+name+'=`')+len('const '+name+'=`');return text[q:text.index('`',q)]
v='#version 300 es\n'+extract('GVS');f='#version 300 es\n'+extract('GFS').replace('${MATERIAL_GLSL}',extract('MATERIAL_GLSL')).replace('${GI_GLSL}',extract('GI_GLSL'))
assert '${' not in v+f
Path('R19GI-extracted.vert').write_text(v);Path('R19GI-extracted.frag').write_text(f)
sh=[];compileOk=True
for typ,src in [(0x8B31,v),(0x8B30,f)]:
 h=create(typ);u=C.c_char_p(src.encode());shader(h,1,C.byref(u),None);compile(h);st=I();query(h,0x8B81,C.byref(st));ln=I();query(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));log(h,len(msg),None,msg);print('COMPILE',typ,st.value,msg.value.decode(),flush=True);sh.append(h);compileOk=compileOk and bool(st.value)
h=createP();[attach(h,z) for z in sh];link(h);st=I();queryP(h,0x8B82,C.byref(st));ln=I();queryP(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));logP(h,len(msg),None,msg);print('LINK',st.value,msg.value.decode())
sys.exit(0 if st.value and compileOk else 1)
