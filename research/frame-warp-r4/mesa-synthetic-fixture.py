"""Actual OpenGL ES 3 software native execution of the exact R3/R4 GLSL reduction, no browser.
QA readback is synchronous 1x1 only, not production WebGL PBO performance proof."""
import ctypes as C, os, json, pathlib as P, re, hashlib, time, numpy as np
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1');os.environ.setdefault('GALLIUM_DRIVER','llvmpipe')
root=P.Path(__file__).resolve().parent;out=P.Path.cwd();sha=lambda b:hashlib.sha256(b).hexdigest();j=lambda f:json.loads(f.read_bytes());I=C.c_int;U=C.c_uint;V=C.c_void_p;B=C.c_ubyte;S=C.c_char_p
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
def fn(lib,n,r,*a):
 f=getattr(lib,n);f.restype=r;f.argtypes=list(a);return f
getDisplay=fn(E,'eglGetDisplay',V,V);initialize=fn(E,'eglInitialize',U,V,C.POINTER(I),C.POINTER(I));choose=fn(E,'eglChooseConfig',U,V,C.POINTER(I),C.POINTER(V),I,C.POINTER(I));bindAPI=fn(E,'eglBindAPI',U,U);makePbuffer=fn(E,'eglCreatePbufferSurface',V,V,V,C.POINTER(I));makeContext=fn(E,'eglCreateContext',V,V,V,V,C.POINTER(I));current=fn(E,'eglMakeCurrent',U,V,V,V,V);egerr=fn(E,'eglGetError',U);destroyContext=fn(E,'eglDestroyContext',U,V,V);destroySurface=fn(E,'eglDestroySurface',U,V,V);terminate=fn(E,'eglTerminate',U,V)
d=getDisplay(None);major=I();minor=I();assert initialize(d,C.byref(major),C.byref(minor)),('EGL init',hex(egerr()));assert bindAPI(0x30A0);attrs=(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038);cfg=V();num=I();assert choose(d,attrs,C.byref(cfg),1,C.byref(num)) and num.value>0,('config',hex(egerr()));pbuf=makePbuffer(d,cfg,(I*5)(0x3057,1,0x3056,1,0x3038));ctx=makeContext(d,cfg,None,(I*3)(0x3098,3,0x3038));assert pbuf and ctx and current(d,pbuf,pbuf,ctx),('context',hex(egerr()))
getString=fn(G,'glGetString',S,U);getInt=fn(G,'glGetIntegerv',None,U,C.POINTER(I));err=fn(G,'glGetError',U);info={k:getString(v).decode() for k,v in [('vendor',0x1F00),('renderer',0x1F01),('version',0x1F02),('glsl',0x8B8C)]};assert 'OpenGL ES 3.' in info['version'] and ('llvmpipe' in info['renderer'].lower() or 'softpipe' in info['renderer'].lower()),info;maxTex=I();getInt(0x0D33,C.byref(maxTex));info.update({'maxTextureSize':maxTex.value,'egl':[major.value,minor.value]});print('Mesa actual',info,flush=True)
createShader=fn(G,'glCreateShader',U,U);shaderSource=fn(G,'glShaderSource',None,U,I,C.POINTER(S),C.POINTER(I));compileShader=fn(G,'glCompileShader',None,U);shaderiv=fn(G,'glGetShaderiv',None,U,U,C.POINTER(I));shaderlog=fn(G,'glGetShaderInfoLog',None,U,I,C.POINTER(I),V);createProgram=fn(G,'glCreateProgram',U);attach=fn(G,'glAttachShader',None,U,U);link=fn(G,'glLinkProgram',None,U);programiv=fn(G,'glGetProgramiv',None,U,U,C.POINTER(I));programlog=fn(G,'glGetProgramInfoLog',None,U,I,C.POINTER(I),V);deleteShader=fn(G,'glDeleteShader',None,U);deleteProgram=fn(G,'glDeleteProgram',None,U);use=fn(G,'glUseProgram',None,U);uniformLoc=fn(G,'glGetUniformLocation',I,U,S);uni1=fn(G,'glUniform1i',None,I,I);uni2=fn(G,'glUniform2i',None,I,I,I)
genTex=fn(G,'glGenTextures',None,I,C.POINTER(U));delTex=fn(G,'glDeleteTextures',None,I,C.POINTER(U));bindTex=fn(G,'glBindTexture',None,U,U);texImage=fn(G,'glTexImage2D',None,U,I,I,I,I,I,U,U,V);texParam=fn(G,'glTexParameteri',None,U,U,I);activeTex=fn(G,'glActiveTexture',None,U);genFB=fn(G,'glGenFramebuffers',None,I,C.POINTER(U));delFB=fn(G,'glDeleteFramebuffers',None,I,C.POINTER(U));bindFB=fn(G,'glBindFramebuffer',None,U,U);attachTex=fn(G,'glFramebufferTexture2D',None,U,U,U,U,I);checkFB=fn(G,'glCheckFramebufferStatus',U,U)
genVAO=fn(G,'glGenVertexArrays',None,I,C.POINTER(U));bindVAO=fn(G,'glBindVertexArray',None,U);delVAO=fn(G,'glDeleteVertexArrays',None,I,C.POINTER(U));disable=fn(G,'glDisable',None,U);mask=fn(G,'glColorMask',None,B,B,B,B);viewport=fn(G,'glViewport',None,I,I,I,I);draw=fn(G,'glDrawArrays',None,U,I,I);read=fn(G,'glReadPixels',None,I,I,I,I,U,U,V);finish=fn(G,'glFinish',None)
def check(label):
 x=err();assert x==0,(label,hex(x))
def compile(kind,src):
 sh=createShader(kind);b=src.encode();p=S(b);n=I(len(b));shaderSource(sh,1,C.byref(p),C.byref(n));compileShader(sh);ok=I();shaderiv(sh,0x8B81,C.byref(ok));
 if not ok.value:
  buf=C.create_string_buffer(16000);shaderlog(sh,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 return sh
def extract(path):
 s=path.read_text();v=re.search(r'const VERT=`([\s\S]*?)`;',s).group(1);f=re.search(r'const FRAG=`([\s\S]*?)`;',s).group(1);return v,f
def program(path):
 v,f=extract(path);a=compile(0x8B31,v);b=compile(0x8B30,f);p=createProgram();attach(p,a);attach(p,b);link(p);ok=I();programiv(p,0x8B82,C.byref(ok));
 if not ok.value:
  buf=C.create_string_buffer(16000);programlog(p,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 deleteShader(a);deleteShader(b);u={k:uniformLoc(p,k.encode()) for k in ('src','srcSize','firstPass')};assert all(x>=0 for x in u.values());check('compile/link');return p,u,{'moduleSHA':sha(path.read_bytes()),'vertexSHA':sha(v.encode()),'fragmentSHA':sha(f.encode())}
old=program(root/'gpu-mask-r3-reference.mjs');new=program(root/'gpu-mask.mjs');assert old[2]['vertexSHA']==new[2]['vertexSHA'] and old[2]['fragmentSHA']!=new[2]['fragmentSHA'];vao=U();genVAO(1,C.byref(vao));bindVAO(vao.value)
TEX=0x0DE1;FB=0x8D40;ATT=0x8CE0;RGBA=0x1908;UB=0x1401
for cap in [0x0BD0,0x0BE2,0x0C11,0x0B44,0x0B71]:disable(cap)
mask(1,1,1,1);activeTex(0x84C0)
def texture(w,h,data=None):
 t=U();genTex(1,C.byref(t));bindTex(TEX,t.value);texImage(TEX,0,0x8058,w,h,0,RGBA,UB,None if data is None else V(data.ctypes.data));texParam(TEX,0x2801,0x2600);texParam(TEX,0x2800,0x2600);return t.value

def reduce(alpha,w,h,prog,k):
 t0=time.monotonic();a=np.zeros((h,w,4),np.uint8);a[:,:,3]=alpha.reshape(h,w);source=texture(w,h,a);del a;W=(w+k-1)//k;H=(h+k-1)//k;texs=[texture(W,H),texture(W,H)];fbs=[]
 for tex in texs:
  fb=U();genFB(1,C.byref(fb));bindFB(FB,fb.value);attachTex(FB,ATT,TEX,tex,0);assert checkFB(FB)==0x8CD5;fbs.append(fb.value)
 check('allocation');p,u,_=prog;use(p);uni1(u['src'],0);A,B=w,h;first=1;last=source;count=0;levels=[];validReads=0;shaderOutputs=0
 while True:
  x=(A+k-1)//k;y=(B+k-1)//k;slot=count%2;bindFB(FB,fbs[slot]);viewport(0,0,x,y);bindTex(TEX,last);uni2(u['srcSize'],A,B);uni1(u['firstPass'],first);draw(4,0,3);check('reduction stage');validReads+=A*B;shaderOutputs+=x*y;levels.append([x,y]);A,B=x,y;last=texs[slot];count+=1;first=0
  if A==1 and B==1:break
 b=(C.c_ubyte*4)();read(0,0,1,1,RGBA,UB,C.cast(b,V));check('QA 1x1 read');v=list(b);n=v[0]+256*v[1]+65536*v[2];assert v[3]==255 and n<=w*h
 bindFB(FB,0);delFB(2,(U*2)(*fbs));delTex(3,(U*3)(source,*texs));check('cleanup');return {'count':n,'packed':v,'actualDraws':count,'levels':levels,'actualAllocatedScratchBytes':W*H*4*2,'shaderOutputPixels':shaderOutputs,'validTexelFetchesByExactLoopCoverage':validReads,'qaReadbackBytes':4,'glError':0,'softwareWallSeconds':time.monotonic()-t0}
rows=[];rng=np.random.default_rng(0x41C0FFEE)
def run(label,alpha,w,h,kind,expected=None,masksha=None):
 if expected is None:expected=int(np.count_nonzero(alpha!=255))
 assert expected==int(np.count_nonzero(alpha!=255));assert alpha.size==w*h and alpha.dtype==np.uint8 and w<=maxTex.value and h<=maxTex.value;assert masksha is None or sha(alpha.tobytes())==masksha
 a=reduce(alpha,w,h,old,2);b=reduce(alpha,w,h,new,4);assert a['count']==b['count']==expected and a['packed']==b['packed'];r={'label':label,'kind':kind,'viewport':[w,h],'expected':expected,'inputAlphaSHA':sha(alpha.tobytes()),'old':a,'new':b,'exact':True};rows.append(r);return r
try:
 for w,h in [(1,1),(1,17),(17,1),(3,3),(4,4),(5,5),(7,9),(15,17),(17,15),(31,65),(63,65),(257,259),(480,310),(320,480)]:
  a=np.full(w*h,255,np.uint8);run(f'{w}x{h}-all-valid',a,w,h,'synthetic-boundary')
  for i in sorted(set([0,w-1,(h-1)*w,w*h-1,w*h//2])):
   a[i]=254;run(f'{w}x{h}-alpha254-at-{i}',a,w,h,'synthetic-boundary',1);a[i]=255
  a.fill(0);run(f'{w}x{h}-all-invalid',a,w,h,'synthetic-boundary',w*h)
  a=rng.choice(np.array([0,1,128,254,255,255,255],np.uint8),size=w*h);run(f'{w}x{h}-mixed-alpha',a,w,h,'synthetic-mixed')
 maxW,maxH=4095,4097;assert maxW*maxH==0xffffff;assert maxW<=maxTex.value and maxH<=maxTex.value;run('maximum-supported-uint24',np.zeros(maxW*maxH,np.uint8),maxW,maxH,'synthetic-maximum',0xffffff)
 assert all(x['exact'] for x in rows);result={'status':'PASS_ACTUAL_MESA_GLES3_OLD_NEW_EXACT_ALL_MASKS','scope':'Independent public synthetic software GLES3 exact original and candidate GLSL masks, actual 1x1 QA readback only; no owner inputs or runtime/hardware timing claim.','driver':info,'oldShader':old[2],'newShader':new[2],'cases':len(rows),'allExact':True,'rows':rows}
 (out/'mesa-synthetic-receipt.json').write_text(json.dumps(result,indent=2)+'\n');print('GL exact',len(rows),'max',rows[-1]['old']['packed'],rows[-1]['new']['packed'],flush=True)
finally:
 bindVAO(0);delVAO(1,C.byref(vao));deleteProgram(old[0]);deleteProgram(new[0]);current(d,None,None,None);destroyContext(d,ctx);destroySurface(d,pbuf);terminate(d)
