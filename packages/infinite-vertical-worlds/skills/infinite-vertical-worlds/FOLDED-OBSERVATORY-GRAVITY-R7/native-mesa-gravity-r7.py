"""Independent native Mesa GLES3 render of the exact world-core geometry & production shader. No browser or proprietary assets."""
import os
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1');os.environ.setdefault('LP_NUM_THREADS','2')
import ctypes as C,ctypes.util,math,json,hashlib,time
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent;W0=844;H0=844
E=C.CDLL(ctypes.util.find_library('EGL') or 'libEGL.so.1');G=C.CDLL(ctypes.util.find_library('GLESv2') or 'libGLESv2.so.2');I=C.c_int;U=C.c_uint;F=C.c_float;P=C.c_void_p;B=C.c_ubyte;S=C.c_char_p

def fn(lib,n,rest,args):
 f=getattr(lib,n);f.restype=rest;f.argtypes=args;return f
getDisplay=fn(E,'eglGetDisplay',P,[P]);init=fn(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]);choose=fn(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]);bind=fn(E,'eglBindAPI',U,[U]);createSurf=fn(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]);createCtx=fn(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)]);current=fn(E,'eglMakeCurrent',U,[P,P,P,P]);eglerr=fn(E,'eglGetError',U,[])
d=getDisplay(None);maj=I();mi=I();assert d and init(d,C.byref(maj),C.byref(mi)),hex(eglerr());conf=P();n=I();attrs=(I*17)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038,0,0);assert choose(d,attrs,C.byref(conf),1,C.byref(n)) and n.value;assert bind(0x30A0);surf=createSurf(d,conf,(I*5)(0x3057,W0,0x3056,H0,0x3038));ctx=createCtx(d,conf,None,(I*3)(0x3098,3,0x3038));assert surf and ctx and current(d,surf,surf,ctx),hex(eglerr())
def gl(n,rest,args):return fn(G,'gl'+n,rest,args)
gs=gl('GetString',S,[U]);geterr=gl('GetError',U,[]);info={k:gs(v).decode() for k,v in [('vendor',0x1F00),('renderer',0x1F01),('version',0x1F02),('glsl',0x8B8C)]};print(info,flush=True)
createShader=gl('CreateShader',U,[U]);shaderSource=gl('ShaderSource',None,[U,I,C.POINTER(S),C.POINTER(I)]);compileShader=gl('CompileShader',None,[U]);shaderiv=gl('GetShaderiv',None,[U,U,C.POINTER(I)]);shaderLog=gl('GetShaderInfoLog',None,[U,I,C.POINTER(I),S]);createProgram=gl('CreateProgram',U,[]);attach=gl('AttachShader',None,[U,U]);link=gl('LinkProgram',None,[U]);progiv=gl('GetProgramiv',None,[U,U,C.POINTER(I)]);proglog=gl('GetProgramInfoLog',None,[U,I,C.POINTER(I),S]);use=gl('UseProgram',None,[U])
def shader(src,kind):
 s=createShader(kind);b=('#version 300 es\n'+src).encode();q=S(b);l=I(len(b));shaderSource(s,1,C.byref(q),C.byref(l));compileShader(s);ok=I();shaderiv(s,0x8B81,C.byref(ok));
 if not ok.value:
  b=C.create_string_buffer(8192);shaderLog(s,8192,None,b);raise RuntimeError(b.value.decode())
 return s
def program(v,f):
 p=createProgram();attach(p,shader(v,0x8B31));attach(p,shader(f,0x8B30));link(p);ok=I();progiv(p,0x8B82,C.byref(ok))
 if not ok.value:
  b=C.create_string_buffer(8192);proglog(p,8192,None,b);raise RuntimeError(b.value.decode())
 return p
q=json.loads((root/'native-world-data.json').read_text());ss=q['shaders'];base='precision highp float;\n#define USE_INSTANCING\nin vec3 position;in vec3 normal;in mat4 instanceMatrix;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;\n';v=base+ss['worldVert'].replace('attribute ','in ').replace('varying ','out ')
def frag(s,cam=False):return 'precision highp float;out vec4 fragColor;'+('uniform vec3 cameraPosition;' if cam else '')+s.replace('varying ','in ').replace('texture2D(','texture(').replace('gl_FragColor','fragColor')
colp=program(v,frag(ss['colorFrag'],True));normp=program(v,frag(ss['normalFrag']));postp=program('precision highp float;in vec3 position;in vec2 uv;'+ss['postVert'].replace('varying ','out '),frag(ss['postFrag']));print('3 exact shader variants compile/link',flush=True)
getAttr=gl('GetAttribLocation',I,[U,S]);getUni=gl('GetUniformLocation',I,[U,S]);uni1=gl('Uniform1f',None,[I,F]);uni1i=gl('Uniform1i',None,[I,I]);uni2=gl('Uniform2f',None,[I,F,F]);uni3=gl('Uniform3f',None,[I,F,F,F]);uniM=gl('UniformMatrix4fv',None,[I,I,B,C.POINTER(F)]);genVA=gl('GenVertexArrays',None,[I,C.POINTER(U)]);bindVA=gl('BindVertexArray',None,[U]);genBuf=gl('GenBuffers',None,[I,C.POINTER(U)]);bindBuf=gl('BindBuffer',None,[U,U]);buffer=gl('BufferData',None,[U,C.c_ssize_t,P,U]);enableAttr=gl('EnableVertexAttribArray',None,[U]);attrib=gl('VertexAttribPointer',None,[U,I,U,B,I,P]);divisor=gl('VertexAttribDivisor',None,[U,U]);drawInst=gl('DrawArraysInstanced',None,[U,I,I,I]);drawArr=gl('DrawArrays',None,[U,I,I]);viewport=gl('Viewport',None,[I,I,I,I]);clearColor=gl('ClearColor',None,[F,F,F,F]);clearDepth=gl('ClearDepthf',None,[F]);clear=gl('Clear',None,[U]);enable=gl('Enable',None,[U]);disable=gl('Disable',None,[U]);depthMask=gl('DepthMask',None,[B]);read=gl('ReadPixels',None,[I,I,I,I,U,U,P]);finish=gl('Finish',None,[])
genTex=gl('GenTextures',None,[I,C.POINTER(U)]);bindTex=gl('BindTexture',None,[U,U]);texPar=gl('TexParameteri',None,[U,U,I]);texImage=gl('TexImage2D',None,[U,I,I,I,I,I,U,U,P]);activeTex=gl('ActiveTexture',None,[U]);genFB=gl('GenFramebuffers',None,[I,C.POINTER(U)]);bindFB=gl('BindFramebuffer',None,[U,U]);attachTex=gl('FramebufferTexture2D',None,[U,U,U,U,I]);fbStatus=gl('CheckFramebufferStatus',U,[U]);delTex=gl('DeleteTextures',None,[I,C.POINTER(U)]);delFB=gl('DeleteFramebuffers',None,[I,C.POINTER(U)])
def new(kind):b=U();kind(1,C.byref(b));return b.value
def upload(data):b=new(genBuf);bindBuf(0x8892,b);x=np.ascontiguousarray(data,np.float32);buffer(0x8892,x.nbytes,P(x.ctypes.data),0x88E4);return b
verts={'static':np.fromfile(root/'static-vertices.bin',np.float32),'rotor':np.fromfile(root/'rotor-vertices.bin',np.float32)};vbuf={k:upload(v) for k,v in verts.items()};matBuffer=new(genBuf);vao={}
for pr in [colp,normp]:
 for key,b in vbuf.items():
  va=new(genVA);bindVA(va);bindBuf(0x8892,b)
  for name,size,off in [('position',3,0),('normal',3,3),('aTint',3,6),('aShade',2,9),('aMetal',1,11)]:
   l=getAttr(pr,name.encode());
   if l<0:continue
   enableAttr(l);attrib(l,size,0x1406,0,48,P(off*4));divisor(l,0)
  loc=getAttr(pr,b'instanceMatrix');bindBuf(0x8892,matBuffer)
  for i in range(4):enableAttr(loc+i);attrib(loc+i,4,0x1406,0,64,P(i*16));divisor(loc+i,1)
  vao[(pr,key)]=va
quad=np.array([-1,-1,0,0,0,1,-1,0,1,0,1,1,0,1,1,-1,-1,0,0,0,1,1,0,1,1,-1,1,0,0,1],np.float32);qb=upload(quad);qv=new(genVA);bindVA(qv);bindBuf(0x8892,qb)
for name,size,offset in [('position',3,0),('uv',2,3)]:l=getAttr(postp,name.encode());enableAttr(l);attrib(l,size,0x1406,0,20,P(offset*4));divisor(l,0)
def matrix(p,n,m):x=np.ascontiguousarray(m,np.float32);uniM(getUni(p,n.encode()),1,0,x.ctypes.data_as(C.POINTER(F)))
identity=np.eye(4,dtype=np.float32).ravel();
def tex(w,h,depth=False):
 t=new(genTex);bindTex(0x0DE1,t);texImage(0x0DE1,0,0x81A6 if depth else 0x8058,w,h,0,0x1902 if depth else 0x1908,0x1405 if depth else 0x1401,None)
 for a,b in [(0x2801,0x2600),(0x2800,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:texPar(0x0DE1,a,b)
 return t
def fbo(w,h):
 f=new(genFB);c=tex(w,h);d=tex(w,h,True);bindFB(0x8D40,f);attachTex(0x8D40,0x8CE0,0x0DE1,c,0);attachTex(0x8D40,0x8D00,0x0DE1,d,0);assert fbStatus(0x8D40)==0x8CD5
 return f,c,d
def drawWorld(pr,target,c):
 bindFB(0x8D40,target);viewport(0,0,c['width'],c['height']);depthMask(1);clearDepth(1.);clearColor(0,0,0,1);clear(0x4100);enable(0x0B71);enable(0x0B44);use(pr);matrix(pr,'modelMatrix',identity);matrix(pr,'viewMatrix',c['view']);matrix(pr,'projectionMatrix',c['projection']);uni3(getUni(pr,b'cameraPosition'),*c['position'])
 for k,m in [('static',c['staticMatrices']),('rotor',c['rotorMatrices'])]:
  bindVA(vao[(pr,k)]);bindBuf(0x8892,matBuffer);x=np.ascontiguousarray(m,np.float32);buffer(0x8892,x.nbytes,P(x.ctypes.data),0x88E8);drawInst(0x0004,0,len(verts[k])//12,len(m))
 finish()
def render(c):
 w,h=c['width'],c['height'];fc,ct,cd=fbo(w,h);fn,nt,nd=fbo(w,h);drawWorld(colp,fc,c);drawWorld(normp,fn,c);bindFB(0x8D40,0);viewport(0,0,w,h);disable(0x0B71);disable(0x0B44);depthMask(0);clearColor(0,0,0,1);clear(0x4000);use(postp);bindVA(qv)
 for i,(name,tx) in enumerate([('tColor',ct),('tNormal',nt),('tDepth',nd)]):activeTex(0x84C0+i);bindTex(0x0DE1,tx);uni1i(getUni(postp,name.encode()),i)
 uni2(getUni(postp,b'uResolution'),w,h);uni2(getUni(postp,b'uNearFar'),.06,104);uni1(getUni(postp,b'uEdges'),c['edge']);matrix(postp,'uInvProjection',c['invProjection']);matrix(postp,'uCameraWorld',c['camWorld']);drawArr(0x0004,0,6);finish();x=np.empty((h,w,4),np.uint8);read(0,0,w,h,0x1908,0x1401,P(x.ctypes.data));e=geterr();assert e==0,hex(e)
 for t in [ct,cd,nt,nd]:delTex(1,C.byref(U(t)))
 for f in [fc,fn]:delFB(1,C.byref(U(f)))
 return x[::-1].copy()
out=root/'native-mesa-gravity-r7';out.mkdir(exist_ok=False);pix={};rows=[]
for c in q['cases']:
 t=time.monotonic();a=render(c);pix[c['name']]=a;fn=out/(c['name']+'.png');Image.fromarray(a,'RGBA').save(fn);r={'name':c['name'],'width':c['width'],'height':c['height'],'timeSeconds':time.monotonic()-t,'visibleTiles':c['cells'],'trianglesPerGeometryPass':c['triangles'],'rgbStd':float(a[:,:,:3].std()),'sha256':hashlib.sha256(fn.read_bytes()).hexdigest(),'GLerror':0};rows.append(r);print(r,flush=True)
def diff(a,b):
 a=a[:,:,:3].astype(np.int16);b=b[:,:,:3].astype(np.int16);d=np.abs(a-b);return {'changed':int((np.max(d,axis=2)>0).sum()),'changedRGB3':int((np.max(d,axis=2)>=3).sum()),'meanAbs':float(d.mean()),'maxAbs':int(d.max()),'pixels':int(d.shape[0]*d.shape[1])}
r={'renderer':info,'scope':'same original R4 architecture and production shader, actual fixed-step physical gravity camera states and exact source runtime quaternion view, independent Mesa GLES3 wrapper','compiledPrograms':3,'frames':rows,'wallChange':diff(pix['gravity-start'],pix['gravity-wall-supported']),'reverseChange':diff(pix['gravity-wall-supported'],pix['gravity-floor-supported']),'actualSourceTargetRays':[{k:c.get(k) for k in ['name','mode','tick','wallRay','terraceRay']} for c in q['cases']]};(out/'receipt.json').open('x').write(json.dumps(r,indent=2));print(json.dumps({k:v for k,v in r.items() if k!='frames'},indent=2),flush=True)
