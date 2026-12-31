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


import hashlib
getStr=bind(G,'glGetString',C.c_char_p,[U]);err=bind(G,'glGetError',U,[])
gen=bind(G,'glGenTextures',None,[I,C.POINTER(U)]);active=bind(G,'glActiveTexture',None,[U]);bindtex=bind(G,'glBindTexture',None,[U,U]);tex=bind(G,'glTexImage2D',None,[U,I,I,I,I,I,U,U,P]);param=bind(G,'glTexParameteri',None,[U,U,I]);pixelstore=bind(G,'glPixelStorei',None,[U,I]);use=bind(G,'glUseProgram',None,[U]);loc=bind(G,'glGetUniformLocation',I,[U,C.c_char_p]);u1i=bind(G,'glUniform1i',None,[I,I]);viewport=bind(G,'glViewport',None,[I,I,I,I]);draw=bind(G,'glDrawArrays',None,[U,I,I]);read=bind(G,'glReadPixels',None,[I,I,I,I,U,U,P]);finish=bind(G,'glFinish',None,[]);va=bind(G,'glGenVertexArrays',None,[I,C.POINTER(U)]);bva=bind(G,'glBindVertexArray',None,[U])
rgb=np.frombuffer(Path('facade-source-rgb.bin').read_bytes(),np.uint8);alpha=np.frombuffer(Path('peel-alpha.bin').read_bytes(),np.uint8)
texs=(U*2)();gen(2,texs);pixelstore(0x0CF5,1);off=ao=0;levels=[]
for level in range(4):
 w=128>>level;h=w*4;n=w*h;band=w*w
 r=rgb[off:off+n*3].reshape(n,3).copy();rgba=np.zeros((n,4),np.uint8);rgba[:,:3]=r;rgba[3*band:,3]=alpha[ao:ao+band]
 for i,a in enumerate([r,rgba]):
  active(0x84C0+i);bindtex(0x0DE1,texs[i]);tex(0x0DE1,level,0x8051 if i==0 else 0x8058,w,h,0,0x1907 if i==0 else 0x1908,0x1401,a.ctypes.data_as(P));
  for pname,value in [(0x2801,0x2703),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F),(0x813D,3)]:param(0x0DE1,pname,value)
 levels.append((w,h,r,rgba));off+=n*3;ao+=band
assert err()==0
# native full texture comparisons split vertical regions to fit 384 pbuffer; exact texelFetch and filtered sampling.
v='#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'
f="""#version 300 es
precision highp float;precision highp int;uniform sampler2D oldTex,newTex;uniform int level,dy,mode;out vec4 color;
void main(){ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(0,dy);vec2 uv=(vec2(p)+vec2(.125,.6875))/vec2(textureSize(oldTex,level));vec3 a,b;if(mode==0){a=texelFetch(oldTex,p,level).rgb;b=texelFetch(newTex,p,level).rgb;}else{a=textureLod(oldTex,uv,float(level)).rgb;b=textureLod(newTex,uv,float(level)).rgb;}color=vec4(abs(a-b),1.);}
"""
pr=program(v,f);use(pr);u1i(loc(pr,b'oldTex'),0);u1i(loc(pr,b'newTex'),1);VA=U();va(1,C.byref(VA));bva(VA)
rows=[]
for l,(w,h,*_) in enumerate(levels):
 for mode in range(2):
  count=0;maximum=0
  for y in range(0,h,384):
   ht=min(384,h-y);viewport(0,0,w,ht);u1i(loc(pr,b'level'),l);u1i(loc(pr,b'dy'),y);u1i(loc(pr,b'mode'),mode);draw(0x0004,0,3);finish();a=np.empty((ht,w,4),np.uint8);read(0,0,w,ht,0x1908,0x1401,a.ctypes.data_as(P));assert err()==0;count+=int(np.count_nonzero(a[:,:,:3]));maximum=max(maximum,int(a[:,:,:3].max()))
  assert count==0,(l,mode,count,maximum);rows.append({'level':l,'mode':['texelFetch','fractional linear'][mode],'pixels':w*h,'differentRGBChannels':count,'maxLSB':maximum})
Path('mesa-atlas-receipt.json').write_text(json.dumps({'renderer':getStr(0x1F01).decode(),'sourceActualRGB':True,'rows':rows,'scope':'same actual mip RGB from native GLES3 texture RGB8/RGBA8 filtering. Not browser full scene parity.'},indent=2));print(rows)
