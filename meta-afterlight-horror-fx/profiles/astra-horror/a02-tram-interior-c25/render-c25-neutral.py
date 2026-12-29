"""Actual neutral Mesa GLES3 audit of qualified source-derived families."""
import os
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
import ctypes as C,ctypes.util,math,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
E=C.CDLL(ctypes.util.find_library('EGL') or 'libEGL.so.1');G=C.CDLL(ctypes.util.find_library('GLESv2') or 'libGLESv2.so.2')
I=C.c_int;U=C.c_uint;F=C.c_float;P=C.c_void_p;B=C.c_ubyte;S=C.c_char_p
def fn(lib,n,rest,args):
 f=getattr(lib,n);f.restype=rest;f.argtypes=args;return f
getDisplay=fn(E,'eglGetDisplay',P,[P]);init=fn(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)])
choose=fn(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])
bind=fn(E,'eglBindAPI',U,[U]);createSurf=fn(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])
createCtx=fn(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)]);current=fn(E,'eglMakeCurrent',U,[P,P,P,P])
eglerr=fn(E,'eglGetError',U,[])
W,H=512,384;d=getDisplay(None);maj=I();minr=I()
if not d or not init(d,C.byref(maj),C.byref(minr)):raise RuntimeError(f'EGL init {eglerr():x}')
conf=P();n=I();attrs=(I*17)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038,0,0)
assert choose(d,attrs,C.byref(conf),1,C.byref(n)) and n.value
assert bind(0x30A0)
surf=createSurf(d,conf,(I*5)(0x3057,W,0x3056,H,0x3038));ctx=createCtx(d,conf,None,(I*3)(0x3098,3,0x3038))
assert surf and ctx and current(d,surf,surf,ctx),hex(eglerr())
def gl(n,rest,args):return fn(G,'gl'+n,rest,args)
gs=gl('GetString',S,[U]);geterr=gl('GetError',U,[])
info={'vendor':gs(0x1F00).decode(),'renderer':gs(0x1F01).decode(),'version':gs(0x1F02).decode(),'glsl':gs(0x8B8C).decode()}
assert 'llvmpipe' in info['renderer'].lower(),info
print(info,flush=True)
createShader=gl('CreateShader',U,[U]);shaderSource=gl('ShaderSource',None,[U,I,C.POINTER(S),C.POINTER(I)])
compileShader=gl('CompileShader',None,[U]);shaderiv=gl('GetShaderiv',None,[U,U,C.POINTER(I)]);shaderLog=gl('GetShaderInfoLog',None,[U,I,C.POINTER(I),S])
createProgram=gl('CreateProgram',U,[]);attach=gl('AttachShader',None,[U,U]);link=gl('LinkProgram',None,[U]);progiv=gl('GetProgramiv',None,[U,U,C.POINTER(I)]);proglog=gl('GetProgramInfoLog',None,[U,I,C.POINTER(I),S]);use=gl('UseProgram',None,[U])
def shader(src,kind):
 s=createShader(kind);b=('#version 300 es\n'+src).encode();q=S(b);l=I(len(b));shaderSource(s,1,C.byref(q),C.byref(l));compileShader(s);r=I();shaderiv(s,0x8B81,C.byref(r))
 if not r.value:
  b=C.create_string_buffer(8192);shaderLog(s,8192,None,b);raise RuntimeError(b.value.decode())
 return s
def program(v,f):
 p=createProgram();attach(p,shader(v,0x8B31));attach(p,shader(f,0x8B30));link(p);r=I();progiv(p,0x8B82,C.byref(r))
 if not r.value:
  b=C.create_string_buffer(8192);proglog(p,8192,None,b);raise RuntimeError(b.value.decode())
 return p
getAttr=gl('GetAttribLocation',I,[U,S]);getUni=gl('GetUniformLocation',I,[U,S]);uni1=gl('Uniform1f',None,[I,F]);uni1i=gl('Uniform1i',None,[I,I]);uni2=gl('Uniform2f',None,[I,F,F]);uniM=gl('UniformMatrix4fv',None,[I,I,B,C.POINTER(F)])
genVA=gl('GenVertexArrays',None,[I,C.POINTER(U)]);bindVA=gl('BindVertexArray',None,[U]);genBuf=gl('GenBuffers',None,[I,C.POINTER(U)]);bindBuf=gl('BindBuffer',None,[U,U]);buffer=gl('BufferData',None,[U,C.c_ssize_t,P,U]);enableAttr=gl('EnableVertexAttribArray',None,[U]);attrib=gl('VertexAttribPointer',None,[U,I,U,B,I,P]);divisor=gl('VertexAttribDivisor',None,[U,U]);drawInst=gl('DrawElementsInstanced',None,[U,I,U,P,I]);drawArr=gl('DrawArrays',None,[U,I,I])
viewport=gl('Viewport',None,[I,I,I,I]);clearColor=gl('ClearColor',None,[F,F,F,F]);clearDepth=gl('ClearDepthf',None,[F]);clear=gl('Clear',None,[U]);enable=gl('Enable',None,[U]);disable=gl('Disable',None,[U]);depthMask=gl('DepthMask',None,[B]);blendFunc=gl('BlendFunc',None,[U,U]);read=gl('ReadPixels',None,[I,I,I,I,U,U,P]);finish=gl('Finish',None,[])
genTex=gl('GenTextures',None,[I,C.POINTER(U)]);bindTex=gl('BindTexture',None,[U,U]);texPar=gl('TexParameteri',None,[U,U,I]);texImage=gl('TexImage2D',None,[U,I,I,I,I,I,U,U,P]);activeTex=gl('ActiveTexture',None,[U])
genFB=gl('GenFramebuffers',None,[I,C.POINTER(U)]);bindFB=gl('BindFramebuffer',None,[U,U]);attachTex=gl('FramebufferTexture2D',None,[U,U,U,U,I]);fbStatus=gl('CheckFramebufferStatus',U,[U])
def buf():b=U();genBuf(1,C.byref(b));return b.value
def va():b=U();genVA(1,C.byref(b));return b.value
def tex():b=U();genTex(1,C.byref(b));return b.value
vs="""precision highp float;layout(location=0)in vec3 position;layout(location=1)in vec3 normal;uniform mat4 vp;out vec3 N;out vec3 P;void main(){N=normal;P=position;gl_Position=vp*vec4(position,1.);}"""
fs="""precision highp float;in vec3 N,P;out vec4 outColor;void main(){vec3 n=normalize(N),L=normalize(vec3(-.35,.60,.65));float kd=max(0.,dot(n,L));float kf=max(0.,dot(n,normalize(vec3(.10,-.4,-.9))));float c=.25+.50*kd+.18*kf;outColor=vec4(vec3(c),1.);}"""
gp=program(vs,fs);use(gp);uni3=gl('Uniform3fv',None,[I,I,C.POINTER(F)]);drawElem=gl('DrawElements',None,[U,I,U,P]);genMip=gl('GenerateMipmap',None,[U]);pixelStore=gl('PixelStorei',None,[U,I]);deleteBuffers=gl('DeleteBuffers',None,[I,C.POINTER(U)]);deleteVA=gl('DeleteVertexArrays',None,[I,C.POINTER(U)])
def f1(n,v):uni1(getUni(gp,n.encode()),v)
def i1(n,v):uni1i(getUni(gp,n.encode()),v)
def m4(n,v):a=np.asarray(v,np.float32).reshape(16);uniM(getUni(gp,n.encode()),1,0,a.ctypes.data_as(C.POINTER(F)))
def v3(n,v):a=np.asarray(v,np.float32);uni3(getUni(gp,n.encode()),1,a.ctypes.data_as(C.POINTER(F)))
def texture(path):
 im=np.ascontiguousarray(np.array(Image.open(path).convert('RGB'),np.uint8));t=tex();bindTex(0x0DE1,t);pixelStore(0x0CF5,1);texImage(0x0DE1,0,0x1907,im.shape[1],im.shape[0],0,0x1907,0x1401,P(im.ctypes.data));texPar(0x0DE1,0x2801,0x2703);texPar(0x0DE1,0x2800,0x2601);texPar(0x0DE1,0x2802,0x2901);texPar(0x0DE1,0x2803,0x2901);genMip(0x0DE1);return t
def upload(k,data):
 a=np.ascontiguousarray(data,np.float32);b=buf();bindBuf(0x8892,b);buffer(0x8892,a.nbytes,P(a.ctypes.data),0x88E4);enableAttr(k);attrib(k,a.shape[1],0x1406,0,0,None);return b
def view(e,t):
 z=e-t;z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x);return np.array([[*x,-x@e],[*y,-y@e],[*z,-z@e],[0,0,0,1]])
def ortho(w,h,n,f):return np.array([[1/w,0,0,0],[0,1/h,0,0],[0,0,-2/(f-n),-(f+n)/(f-n)],[0,0,0,1]])

j=json.load(open('actual-c25-part-map.json'));allT=np.fromfile('actual-c25-triangles.f64','<f8').reshape(-1,3,3);lookup={x['id']:x for x in j['rows']}
def get(r):return allT[r['start']:r['start']+r['triangles']]
out=[];sheet=Image.new('RGB',(W*2,H*2+40),(24,29,35));draw=ImageDraw.Draw(sheet)
for row,k in enumerate([5,6]):
 c=j['contacts'][k];p=np.array(c['center']);target=p.copy();target[0]=c['face']-(c['side']*.012);target[1]-=.006
 # Neutral camera viewing original actual open source bracket tip and actual beam
 # from the cabin, with local side offset for visibility of axial gap.
 eye=target+np.array([-c['side']*.105,-.13,.185]);vp=ortho(.115,.115*H/W,.001,3.)@view(eye,target)
 near=[r for r in j['rows'] if r['source']=='old' and r['id'] in [c['bracket'],c['beam']] or r['source']=='old' and r['name']=='structural curved roof bow' and k==6]
 for mode in [False,True]:
  rows=near+([lookup['new-'+str(k)]] if mode else [])
  tri=np.concatenate([get(r) for r in rows]);n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);n=n/np.maximum(1e-15,np.linalg.norm(n,axis=1))[:,None];N=np.repeat(n,3,axis=0).astype(np.float32);P0=tri.reshape(-1,3).astype(np.float32)
  vao=va();bindVA(vao);bufs=[upload(0,P0),upload(1,N)];use(gp);m4('vp',vp.T);viewport(0,0,W,H);clearColor(.09,.11,.13,1);clearDepth(1.);enable(0x0B71);depthMask(1);clear(0x4100);drawArr(0x0004,0,len(P0));finish()
  a=np.empty((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,P(a.ctypes.data));a=a[::-1].copy();err=geterr();assert err==0
  name=f'neutral-mount-{k}-'+('on' if mode else 'off')+'.png';Image.fromarray(a).save(name);sheet.paste(Image.fromarray(a).convert('RGB'),(int(mode)*W,row*(H+20)+20));draw.text((int(mode)*W+8,row*(H+20)+4),('roof bow fit' if k==6 else 'ordinary fit')+' | '+('new supported socket' if mode else 'original unsupported tube'),fill=(235,235,235))
  out.append({'part':k,'mode':mode,'actualTriangles':len(tri),'glError':err,'pixelSHA256':hashlib.sha256(a.tobytes()).hexdigest()})
  bindVA(0);u=(U*len(bufs))(*bufs);deleteBuffers(len(bufs),u);deleteVA(1,C.byref(U(vao)))
sheet.save('private-C25-actual-neutral-contact-sheet.png')
metrics=[]
for k in [5,6]:
 a=np.array(Image.open(f'neutral-mount-{k}-off.png'),np.int16);b=np.array(Image.open(f'neutral-mount-{k}-on.png'),np.int16);d=np.max(abs(a-b),axis=-1);metrics.append({'part':k,'changedRGBge3':int((d>=3).sum()),'maxRGBDelta':int(d.max())})
Path('actual-c25-neutral-cpu-proof.json').write_text(json.dumps({'scope':'actual transformed local source bracket/beam and center roof bow triangle neutral CPU render, isolated diagnostic, not actual complete game/browser or owner art parity','renderer':info,'frames':out,'diffs':metrics},indent=2));print(metrics)
