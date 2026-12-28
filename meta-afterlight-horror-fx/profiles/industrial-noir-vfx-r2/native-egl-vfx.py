"""Actual Mesa GLES3 render of the exact production shader using synthetic calibration anchors only."""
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
W,H=320,240;d=getDisplay(None);maj=I();minr=I()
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
q=json.load(open('native-cases.json'));p=program(q['vertex'],q['fragment'])
getAttr=gl('GetAttribLocation',I,[U,S]);getUni=gl('GetUniformLocation',I,[U,S]);uni1=gl('Uniform1f',None,[I,F]);uni1i=gl('Uniform1i',None,[I,I]);uni2=gl('Uniform2f',None,[I,F,F]);uniM=gl('UniformMatrix4fv',None,[I,I,B,C.POINTER(F)])
genVA=gl('GenVertexArrays',None,[I,C.POINTER(U)]);bindVA=gl('BindVertexArray',None,[U]);genBuf=gl('GenBuffers',None,[I,C.POINTER(U)]);bindBuf=gl('BindBuffer',None,[U,U]);buffer=gl('BufferData',None,[U,C.c_ssize_t,P,U]);enableAttr=gl('EnableVertexAttribArray',None,[U]);attrib=gl('VertexAttribPointer',None,[U,I,U,B,I,P]);divisor=gl('VertexAttribDivisor',None,[U,U]);drawInst=gl('DrawElementsInstanced',None,[U,I,U,P,I]);drawArr=gl('DrawArrays',None,[U,I,I])
viewport=gl('Viewport',None,[I,I,I,I]);clearColor=gl('ClearColor',None,[F,F,F,F]);clearDepth=gl('ClearDepthf',None,[F]);clear=gl('Clear',None,[U]);enable=gl('Enable',None,[U]);disable=gl('Disable',None,[U]);depthMask=gl('DepthMask',None,[B]);blendFunc=gl('BlendFunc',None,[U,U]);read=gl('ReadPixels',None,[I,I,I,I,U,U,P]);finish=gl('Finish',None,[])
genTex=gl('GenTextures',None,[I,C.POINTER(U)]);bindTex=gl('BindTexture',None,[U,U]);texPar=gl('TexParameteri',None,[U,U,I]);texImage=gl('TexImage2D',None,[U,I,I,I,I,I,U,U,P]);activeTex=gl('ActiveTexture',None,[U])
genFB=gl('GenFramebuffers',None,[I,C.POINTER(U)]);bindFB=gl('BindFramebuffer',None,[U,U]);attachTex=gl('FramebufferTexture2D',None,[U,U,U,U,I]);fbStatus=gl('CheckFramebufferStatus',U,[U])
def buf():b=U();genBuf(1,C.byref(b));return b.value
def va():b=U();genVA(1,C.byref(b));return b.value
def tex():b=U();genTex(1,C.byref(b));return b.value
V=va();bindVA(V);buffers={}
def attribute(prog,name,size,data,div=0):
 a=np.ascontiguousarray(data,np.float32);loc=getAttr(prog,name.encode())
 if loc<0:raise RuntimeError(f'optimized-out attribute {name}')
 b=buffers.get(name)
 if b is None:b=buffers[name]=buf()
 bindBuf(0x8892,b);buffer(0x8892,a.nbytes,P(a.ctypes.data),0x88E8);enableAttr(loc);attrib(loc,size,0x1406,0,0,None);divisor(loc,div)
attribute(p,'position',3,[-1,-1,0,1,-1,0,1,1,0,-1,1,0])
idx=np.array([0,1,2,0,2,3],np.uint16);ib=buf();bindBuf(0x8893,ib);buffer(0x8893,idx.nbytes,P(idx.ctypes.data),0x88E4)
# Real calibration occluder rendered into an independent depth texture. Not a game/asset model.
fb=U();genFB(1,C.byref(fb));depth=tex();color=tex()
for t,internal,fmt,typ in [(depth,0x81A6,0x1902,0x1405),(color,0x8058,0x1908,0x1401)]:
 bindTex(0x0DE1,t);texImage(0x0DE1,0,internal,W,H,0,fmt,typ,None)
 for a,b in [(0x2801,0x2600),(0x2800,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:texPar(0x0DE1,a,b)
bindFB(0x8D40,fb.value);attachTex(0x8D40,0x8D00,0x0DE1,depth,0);attachTex(0x8D40,0x8CE0,0x0DE1,color,0)
assert fbStatus(0x8D40)==0x8CD5
nfar=(.1,100.);ndc=(nfar[1]+nfar[0])/(nfar[1]-nfar[0])-2*nfar[1]*nfar[0]/((nfar[1]-nfar[0])*5.1)
occ=program(f'precision highp float;in vec3 position;void main(){{gl_Position=vec4(position.xy,{ndc:.8f},1.);}}','precision highp float;out vec4 col;void main(){col=vec4(.03,.035,.04,1.);}')
OV=va();bindVA(OV);data=np.array([-1,-1,0,0,-1,0,0,1,0,-1,-1,0,0,1,0,-1,1,0],np.float32);b=buf();bindBuf(0x8892,b);buffer(0x8892,data.nbytes,P(data.ctypes.data),0x88E4);l=getAttr(occ,b'position');enableAttr(l);attrib(l,3,0x1406,0,0,None)
use(occ);viewport(0,0,W,H);depthMask(1);clearDepth(1.);clearColor(0,0,0,1);clear(0x4100);enable(0x0B71);drawArr(0x0004,0,6);finish();bindFB(0x8D40,0)
def matr(eye):
 # Production camera at explicit eye; source test target forward -Z.
 MV=np.eye(4,dtype=np.float32);MV[:3,3]=-np.asarray(eye);nn,ff=nfar;f=1/math.tan(math.radians(52)/2);A=W/H
 PR=np.array([[f/A,0,0,0],[0,f,0,0],[0,0,(ff+nn)/(nn-ff),2*ff*nn/(nn-ff)],[0,0,-1,0]],np.float32)
 for name,M in [('modelViewMatrix',MV),('projectionMatrix',PR)]:
  v=np.ascontiguousarray(M.T);uniM(getUni(p,name.encode()),1,0,v.ctypes.data_as(C.POINTER(F)))
def render(c,opaque=False):
 bindFB(0x8D40,0);viewport(0,0,W,H);disable(0x0B71);depthMask(0);clearColor(.025,.031,.043,1.);clear(0x4000);enable(0x0BE2);blendFunc(1,0x0303);use(p);bindVA(V)
 for name,key,size in [('aCenter','center',3),('aVelocity','velocity',3),('aVisual','visual',4),('aAux','aux',4),('aTint','tint',3)]:attribute(p,name,size,c[key],1)
 matr(c['eye'])
 for name,val in [('uTime',c['time']),('uUseDepth',int(opaque)),('uQuality',1.),('uOutputSRGB',1.)]:uni1(getUni(p,name.encode()),val)
 uni2(getUni(p,b'uResolution'),W,H);uni2(getUni(p,b'uNearFar'),*nfar);activeTex(0x84C0);bindTex(0x0DE1,depth);uni1i(getUni(p,b'uOpaqueDepth'),0)
 if c['count']:drawInst(0x0004,6,0x1403,None,c['count'])
 finish();x=np.empty((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,P(x.ctypes.data));err=geterr()
 if err:raise RuntimeError(hex(err))
 return x[::-1].copy()
Path('native').mkdir(exist_ok=True);results=[];pictures={};bg=np.array([6,8,11],np.int16)
for c in q['cases']:
 rgb=render(c);fn=f"{c['kind']}-{c['phase']}.png";Image.fromarray(rgb,'RGBA').save(Path('native')/fn);pictures[(c['kind'],c['phase'])]=rgb
 d=np.max(abs(rgb[:,:,:3].astype(np.int16)-bg),axis=2);results.append({'kind':c['kind'],'phase':c['phase'],'particles':c['count'],'visiblePixels':int(np.count_nonzero(d>3)),'sha':hashlib.sha256(rgb.tobytes()).hexdigest(),'GL':0})
 # Actual native depth test uses exact same production shader and real independent opaque depth.
sample=next(c for c in q['cases'] if c['kind']=='rollingFire' and c['phase']=='peak')
a=render(sample,False);b=render(sample,True);Image.fromarray(b,'RGBA').save('native/rollingFire-depth-occluded.png')
diff=np.max(np.abs(a[:,:,:3].astype(int)-b[:,:,:3].astype(int)),axis=2)
left=int(np.count_nonzero(diff[:,:W//2]>3));right=int(np.count_nonzero(diff[:,W//2:]>3))
assert left>10 and right==0,(left,right)
kindnames=list(dict.fromkeys(c['kind'] for c in q['cases']))
temporal=[]
for kind in kindnames:
 p1=pictures[(kind,'early')];p2=pictures[(kind,'peak')];p3=pictures[(kind,'late')]
 def changed(a,b):return int(np.count_nonzero(np.max(abs(a[:,:,:3].astype(int)-b[:,:,:3].astype(int)),axis=2)>3))
 temporal.append({'kind':kind,'earlyToPeakChanged':changed(p1,p2),'peakToLateChanged':changed(p2,p3)})
 assert temporal[-1]['earlyToPeakChanged']>4 and temporal[-1]['peakToLateChanged']>4,temporal[-1]
sheet=Image.new('RGB',(W*3,H*len(kindnames)+24),(12,16,22));dr=ImageDraw.Draw(sheet);dr.text((5,3),'NATIVE MESA GLES3 VFX CALIBRATION - not the Tripo city',fill='white')
for i,k in enumerate(kindnames):
 for j,phase in enumerate(['early','peak','late']):
  im=Image.fromarray(pictures[(k,phase)][:,:,:3]);sheet.paste(im,(j*W,24+i*H));dr.text((j*W+4,24+i*H+4),k+' '+phase,fill=(225,225,225))
sheet.save('native-calibration-contact-sheet.png')
r={'renderer':info,'scope':'actual exact production shader with synthetic world anchors and real opaque depth calibration; not the Tripo district nor browser/physical phone','actualNativeFrames':len(results)+2,'profiles':len(kindnames),'results':results,'temporal':temporal,'depthNegative':{'leftOccludedChangedPixels':left,'rightUnchangedPixels':W//2*H,'rightChangedPixels':right},'compileLink':True,'GL':0}
Path('native-egl-receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps({k:v for k,v in r.items() if k!='results'},indent=2))
