"""Headless Mesa GLES3 instanced family-patch A/B; synthetic fixture, not full PBR/native scene."""
import os,json,ctypes as C,hashlib
from pathlib import Path
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
here=Path(__file__).resolve().parent;p=json.loads((here/'gles-fixture-generated.json').read_text())
egl=C.CDLL('libEGL.so.1');gl=C.CDLL('libGLESv2.so.2');I=C.c_int;U=C.c_uint;P=C.c_void_p;F=C.c_float
def bind(lib,name,ret,*args):
 f=getattr(lib,name);f.restype=ret;f.argtypes=args;return f
getDisplay=bind(egl,'eglGetDisplay',P,P);init=bind(egl,'eglInitialize',I,P,C.POINTER(I),C.POINTER(I));choose=bind(egl,'eglChooseConfig',I,P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I));bindAPI=bind(egl,'eglBindAPI',I,U)
surface=bind(egl,'eglCreatePbufferSurface',P,P,P,C.POINTER(I));context=bind(egl,'eglCreateContext',P,P,P,P,C.POINTER(I));make=bind(egl,'eglMakeCurrent',I,P,P,P,P)
d=getDisplay(None);a,b=I(),I();assert init(d,C.byref(a),C.byref(b)) and bindAPI(0x30A0)
spec=(I*15)(0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3033,1,0x3040,0x40,0x3038)
conf=P();n=I();assert choose(d,spec,C.byref(conf),1,C.byref(n)) and n.value
W,H=192,192;s=surface(d,conf,(I*5)(0x3057,W,0x3056,H,0x3038));c=context(d,conf,None,(I*3)(0x3098,3,0x3038));assert s and c and make(d,s,s,c)
getString=bind(gl,'glGetString',C.c_char_p,U);getError=bind(gl,'glGetError',U)
createShader=bind(gl,'glCreateShader',U,U);shaderSource=bind(gl,'glShaderSource',None,U,I,C.POINTER(C.c_char_p),C.POINTER(I));compileShader=bind(gl,'glCompileShader',None,U);getShaderiv=bind(gl,'glGetShaderiv',None,U,U,C.POINTER(I));getShaderLog=bind(gl,'glGetShaderInfoLog',None,U,I,C.POINTER(I),C.c_char_p)
createProgram=bind(gl,'glCreateProgram',U);attach=bind(gl,'glAttachShader',None,U,U);link=bind(gl,'glLinkProgram',None,U);getProgramiv=bind(gl,'glGetProgramiv',None,U,U,C.POINTER(I));getProgramLog=bind(gl,'glGetProgramInfoLog',None,U,I,C.POINTER(I),C.c_char_p)
use=bind(gl,'glUseProgram',None,U);attrib=bind(gl,'glGetAttribLocation',I,U,C.c_char_p);uniform=bind(gl,'glGetUniformLocation',I,U,C.c_char_p);u3=bind(gl,'glUniform3fv',None,I,I,C.POINTER(F))
genBuffer=bind(gl,'glGenBuffers',None,I,C.POINTER(U));bindBuffer=bind(gl,'glBindBuffer',None,U,U);bufferData=bind(gl,'glBufferData',None,U,C.c_ssize_t,P,U);enableAttrib=bind(gl,'glEnableVertexAttribArray',None,U);disableAttrib=bind(gl,'glDisableVertexAttribArray',None,U);attribPointer=bind(gl,'glVertexAttribPointer',None,U,I,U,C.c_ubyte,I,P);divisor=bind(gl,'glVertexAttribDivisor',None,U,U);deleteBuffer=bind(gl,'glDeleteBuffers',None,I,C.POINTER(U))
viewport=bind(gl,'glViewport',None,I,I,I,I);clearColor=bind(gl,'glClearColor',None,F,F,F,F);clear=bind(gl,'glClear',None,U);clearDepth=bind(gl,'glClearDepthf',None,F);enable=bind(gl,'glEnable',None,U);depthFunc=bind(gl,'glDepthFunc',None,U);draw=bind(gl,'glDrawElementsInstanced',None,U,I,U,P,I);read=bind(gl,'glReadPixels',None,I,I,I,I,U,U,P);finish=bind(gl,'glFinish',None)
def shader(kind,src):
 sh=createShader(kind);b=src.encode();q=C.c_char_p(b);ln=I(len(b));shaderSource(sh,1,C.byref(q),C.byref(ln));compileShader(sh);ok=I();getShaderiv(sh,0x8B81,C.byref(ok))
 if not ok.value:
  buf=C.create_string_buffer(8192);getShaderLog(sh,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 return sh
def program(v,f):
 pr=createProgram();attach(pr,shader(0x8B31,v));attach(pr,shader(0x8B30,f));link(pr);ok=I();getProgramiv(pr,0x8B82,C.byref(ok))
 if not ok.value:
  buf=C.create_string_buffer(8192);getProgramLog(pr,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 return pr
programs={k:program(o['vertex'],o['fragment']) for k,o in p['shaders'].items()}
def part(pr,obj,count):
 if count==0:return
 use(pr);bufs=[];used=[]
 def buf(data,typ,target=0x8892):
  a=(typ*len(data))(*data);b=U();genBuffer(1,C.byref(b));bindBuffer(target,b);bufferData(target,C.sizeof(a),C.cast(a,P),0x88E4);bufs.append(b);return b
 def attr(key,data,size,per_instance=0):
  at=attrib(pr,key.encode())
  if at<0:return
  buf(data,F);enableAttrib(at);attribPointer(at,size,0x1406,0,0,None);divisor(at,per_instance);used.append(at)
 def set3(key,value):
  at=uniform(pr,key.encode())
  if at>=0:u3(at,1,(F*3)(*value))
 for k,x in obj['attrs'].items():attr(k,x['array'],x['size'],1 if k=='metaFamily' else 0)
 at=attrib(pr,b'instanceMatrix');assert at>=0;buf(obj['matrix'],F)
 for i in range(4):enableAttrib(at+i);attribPointer(at+i,4,0x1406,0,64,P(i*16));divisor(at+i,1);used.append(at+i)
 attr('instanceColor',obj['color'],3,1);set3('baseColor',obj['baseColor'])
 if 'familyColors' in obj:
  set3('metaFamilyColor1',obj['familyColors'][0]);set3('metaFamilyColor2',obj['familyColors'][1])
 buf(obj['index'],C.c_ushort,0x8893);draw(4,len(obj['index']),0x1403,None,count);finish()
 for x in used:divisor(x,0);disableAttrib(x)
 for b in bufs:deleteBuffer(1,C.byref(b))
 assert getError()==0
def raster(q,merged):
 viewport(0,0,W,H);clearColor(0,0,0,1);clearDepth(1);clear(0x4000|0x0100);enable(0x0B71);depthFunc(0x0203)
 if merged:part(programs['merged'],p['merged'],p['counts'][q])
 else:
  for f in range(3):part(programs['baseline'],p['source'][f],p['familyCounts'][q][f])
 a=(C.c_ubyte*(W*H*4))();read(0,0,W,H,0x1908,0x1401,a);return bytes(a)
results=[]
for q in ['0.08','0.5','1']:
 a=raster(q,False);b=raster(q,True);again=raster(q,True);changed=sum(a[i:i+4]!=b[i:i+4] for i in range(0,len(a),4));visible=sum(any(a[i:i+3]) for i in range(0,len(a),4))
 assert visible>0 and changed==0 and again==b,(q,visible,changed)
 results.append({'prefix':float(q),'instances':p['counts'][q],'baselineDraws':sum(x>0 for x in p['familyCounts'][q]),'mergedDraws':1,'visiblePixels':visible,'changedPixels':changed,'repeatExact':True,'pixelSHA256':hashlib.sha256(a).hexdigest()})
receipt={'threeRevision':p['revision'],'renderer':getString(0x1F01).decode(),'version':getString(0x1F02).decode(),'resolution':[W,H],'results':results,'scope':'actual GLES3 instanced shape/normal/color patch + Three shader chunks with synthetic geometry; minimal shader, not full standard PBR/native scene/device FPS'}
(here/('gles-r'+p['revision']+'-receipt.json')).write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
