"""Actual selected R19 pavement source, original final maps and identical candidate field via Mesa GLES3. Isolated material diagnostic, not whole game."""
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


field=Path('material-field.glsl').read_text()
vs2='''precision highp float;layout(location=0)in vec3 position;layout(location=1)in vec3 normal;layout(location=2)in vec2 uv;layout(location=3)in vec3 color;uniform mat4 vp;out vec3 P,N,C0;out vec2 UV;void main(){P=position;N=normal;UV=uv;C0=color;gl_Position=vp*vec4(position,1.);}'''
fs2='''precision highp float;precision highp sampler2D;in vec3 P,N,C0;in vec2 UV;uniform sampler2D map,normalMap,orm;uniform float mode,debugField;uniform vec3 lightDirection,eye;out vec4 outColor;
'''+field+'''
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 mapNormal(vec3 n){
 vec3 q0=dFdx(P),q1=dFdy(P);vec2 st0=dFdx(UV),st1=dFdy(UV);
 vec3 q1p=cross(q1,n),q0p=cross(n,q0);
 vec3 t=q1p*st0.x+q0p*st1.x,b=q1p*st0.y+q0p*st1.y;
 float d=max(dot(t,t),dot(b,b));vec3 nn=texture(normalMap,UV).xyz*2.-1.;nn.xy*=.46;
 if(d<1e-10)return n;return normalize(mat3(t*inversesqrt(d),b*inversesqrt(d),n)*nn);
}
void main(){
 vec3 color=texture(map,UV).rgb*C0;float rough=texture(orm,UV).g;
 vec3 n=mapNormal(normalize(N));vec4 f=vec4(1.,0.,0.,0.);
 if(mode>.5){f=metaPaveField(P);color*=f.x;rough=clamp(rough+f.z,.24,.96);
   vec3 dx=dFdx(P),dy=dFdy(P),r1=cross(dy,n),r2=cross(n,dx);
   float det=dot(dx,r1);vec3 gr=sign(det)*(dFdx(f.y)*r1+dFdy(f.y)*r2);
   if(abs(det)>1.e-11&&f.w>.001)n=normalize(abs(det)*n-gr);
 }
 if(debugField>.5){outColor=vec4(clamp((f.x-.4)/1.6,0.,1.),clamp(.5+f.y*100.,0.,1.),clamp(.5+f.z*2.,0.,1.),1.);return;}
 // Same physical response for both routes; no painted light. Isolated neutral
 // illumination diagnostic, not complete game SOL/water/transmission render.
 vec3 l=normalize(lightDirection),v=normalize(eye-P),h=normalize(l+v);float nl=max(dot(n,l),.0),nv=max(dot(n,v),.001),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 float a=max(.04,rough*rough),a2=a*a,d=a2/(3.14159265*pow(max(.001,nh*nh*(a2-1.)+1.),2.));
 float k=(rough+1.)*(rough+1.)/8.,g=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k);
 float fres=.04+.96*pow(1.-vh,5.);float spec=d*g*fres/(4.*max(.01,nl)*nv);
 vec3 result=color*.32+2.0*nl*(color/3.14159265+vec3(spec));
 outColor=vec4(pow(aces(result),vec3(.45454545)),1.);
}'''
gp=program(vs2,fs2);use(gp)
def raw_texture(path,srgb=False):
 a=np.fromfile(path,np.uint8).reshape(512,512,4);t=tex();bindTex(0x0DE1,t);pixelStore(0x0CF5,1)
 texImage(0x0DE1,0,0x8C43 if srgb else 0x8058,512,512,0,0x1908,0x1401,P(a.ctypes.data))
 texPar(0x0DE1,0x2801,0x2703);texPar(0x0DE1,0x2800,0x2601);texPar(0x0DE1,0x2802,0x2901);texPar(0x0DE1,0x2803,0x2901);genMip(0x0DE1);return t
for i,k in enumerate(['map','normalMap','roughnessMap']):
 activeTex(0x84C0+i);t=raw_texture('actual-paving-'+k+'.rgba',i==0);bindTex(0x0DE1,t);i1(['map','normalMap','orm'][i],i)
pos=np.fromfile('actual-paving-position.f32','<f4').reshape(-1,3)
normal=np.fromfile('actual-paving-normal.f32','<f4').reshape(-1,3)
uv=np.fromfile('actual-paving-uv.f32','<f4').reshape(-1,2)
color=np.fromfile('actual-paving-color.f32','<f4').reshape(-1,3)
idx=np.fromfile('actual-paving-index.u32','<u4')
vao=va();bindVA(vao);bufs=[upload(0,pos),upload(1,normal),upload(2,uv),upload(3,color)];ib=buf();bindBuf(0x8893,ib);buffer(0x8893,idx.nbytes,P(idx.ctypes.data),0x88E4)
assert len(idx)//3==3648 and len(pos)==1976
def take(mode,debug,scale,light,eye,target):
 vp=ortho(scale,scale*H/W,.001,12.)@view(eye,target)
 use(gp);m4('vp',vp.T);v3('eye',eye);v3('lightDirection',light);f1('mode',mode);f1('debugField',debug)
 viewport(0,0,W,H);clearColor(.05,.06,.07,1);clearDepth(1.);enable(0x0B71);depthMask(1);clear(0x4100);drawElem(0x0004,len(idx),0x1405,None);finish()
 a=np.empty((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,P(a.ctypes.data));a=a[::-1].copy();assert geterr()==0
 return a
angles=[np.array([-.6,.65,.35]),np.array([.7,.6,-.4])]
target=np.array([-.17,.04,4.81]);metrics=[];images=[]
for distance,scale,offset in [('macro',.55,[.40,1.45,.63]),('medium',1.85,[1.1,2.5,1.6])]:
 eye=target+np.array(offset)
 for j,L in enumerate(angles):
  a=take(0,0,scale,L,eye,target);b=take(1,0,scale,L,eye,target);re=take(0,0,scale,L,eye,target)
  assert np.array_equal(a,re)
  for m,x in [('off',a),('on',b)]:
   name=f'private-{distance}-light{j}-{m}.png';Image.fromarray(x).save(name);images.append((distance,j,m,name))
  d=np.max(abs(a.astype(np.int16)-b.astype(np.int16)),2);mask=(a[:,:,:3]!=[13,15,18]).any(2)
  l0=a[:,:,:3].astype(float)@np.array([.2126,.7152,.0722])/255;l1=b[:,:,:3].astype(float)@np.array([.2126,.7152,.0722])/255
  # Native diagnostic luminance only; not frozen owner ROI.
  def edges(l): gx,gy=np.gradient(l);return float(np.mean((np.hypot(gx,gy)>.045)[mask]))
  metrics.append({'distance':distance,'light':j,'changedRGBge3':int((d>=3).sum()),'changedPixels':int((d>0).sum()),'meanLumaOff':float(l0[mask].mean()),'meanLumaOn':float(l1[mask].mean()),'edgesOff':edges(l0),'edgesOn':edges(l1),'maxDelta':int(d.max()),'exactOffReturn':True})
 fieldFrame=take(1,1,scale,angles[0],eye,target)
 Image.fromarray(fieldFrame).save('private-'+distance+'-field.png')
 # Exclude off-mesh background. RGBA debug encodes relative albedo,height,roughness.
 mask=(fieldFrame[:,:,:3]!=[13,15,18]).any(2)
 raw=fieldFrame[mask,:3]/255.
 factors=.4+raw[:,0]*1.6;heights=(raw[:,1]-.5)/100.;rough=(raw[:,2]-.5)/2.
 metrics.append({'distance':distance,'actualFieldPixels':int(mask.sum()),'albedoFactorP10P50P90':np.percentile(factors,[10,50,90]).tolist(),'meanAlbedoFactor':float(np.mean(factors)),'heightMP01P99':np.percentile(heights,[1,99]).tolist(),'roughnessDeltaP10P90':np.percentile(rough,[10,90]).tolist()})
sheet=Image.new('RGB',(W*2,H*2+44),(24,29,35));dr=ImageDraw.Draw(sheet)
for i,j in enumerate([0,1]):
 for k,m in enumerate(['off','on']):
  p=Path(f'private-macro-light{j}-{m}.png');sheet.paste(Image.open(p).convert('RGB'),(k*W,i*(H+22)+22));dr.text((k*W+8,i*(H+22)+4),f'Actual original source | light {j+1} | '+m,fill=(240,240,240))
sheet.save('private-actual-material-montage.png')
receipt={'scope':'actual original R19 closed slab source triangles, final exact procedural maps and same added GLSL field rendered in isolated neutral Mesa GLES3 physical-light diagnostic; NOT complete game, actual water transmission, owner art or visual parity','renderer':info,'triangles':int(len(idx)/3),'vertices':len(pos),'results':metrics}
Path('actual-paving-neutral-mesa-proof.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt,indent=2))
