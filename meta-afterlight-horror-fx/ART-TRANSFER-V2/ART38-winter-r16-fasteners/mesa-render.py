import ctypes as C, os, sys
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
P=C.c_void_p;I=C.c_int;U=C.c_uint
def bind(lib,name,restype,argtypes):
 f=getattr(lib,name);f.restype=restype;f.argtypes=argtypes;return f
get=bind(E,'eglGetDisplay',P,[P]);init=bind(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)]);api=bind(E,'eglBindAPI',U,[U]);choose=bind(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)]);surf=bind(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)]);ctx=bind(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)]);make=bind(E,'eglMakeCurrent',U,[P,P,P,P])
d=get(None);a,b=I(),I();assert init(d,C.byref(a),C.byref(b));assert api(0x30A0)
attrs=(I*15)(0x3033,1,0x3040,0x0040,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038);cfg=P();n=I();assert choose(d,attrs,C.byref(cfg),1,C.byref(n)) and n.value
s=surf(d,cfg,(I*5)(0x3057,512,0x3056,512,0x3038));c=ctx(d,cfg,None,(I*3)(0x3098,3,0x3038));assert make(d,s,s,c)
create=bind(G,'glCreateShader',U,[U]);shader=bind(G,'glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)]);compile=bind(G,'glCompileShader',None,[U]);query=bind(G,'glGetShaderiv',None,[U,U,C.POINTER(I)]);log=bind(G,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p]);createP=bind(G,'glCreateProgram',U,[]);attach=bind(G,'glAttachShader',None,[U,U]);link=bind(G,'glLinkProgram',None,[U]);queryP=bind(G,'glGetProgramiv',None,[U,U,C.POINTER(I)]);logP=bind(G,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])
text=Path(sys.argv[1]).read_text();p=text.index('function createWinterAssetRenderer');q=text.index('const V=`',p)+len('const V=`');v=text[q:text.index('`',q)];q=text.index('const F=`',p)+len('const F=`');f=text[q:text.index('`',q)];q=text.index('const lightGLSL=`',p)+len('const lightGLSL=`');f+=text[q:text.index('`',q)];q=text.index('`+lightGLSL+`',p)+len('`+lightGLSL+`');f+=text[q:text.index('`',q)]
Path('R14-extracted.vert').write_text(v);Path('R14-extracted.frag').write_text(f)
sh=[];compileOk=True
for typ,src in [(0x8B31,v),(0x8B30,f)]:
 h=create(typ);u=C.c_char_p(src.encode());shader(h,1,C.byref(u),None);compile(h);st=I();query(h,0x8B81,C.byref(st));ln=I();query(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));log(h,len(msg),None,msg);print('COMPILE',typ,st.value,msg.value.decode(),flush=True);sh.append(h);compileOk=compileOk and bool(st.value)
h=createP();[attach(h,z) for z in sh];link(h);st=I();queryP(h,0x8B82,C.byref(st));ln=I();queryP(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));logP(h,len(msg),None,msg);print('LINK',st.value,msg.value.decode())
import json,zlib,base64,hashlib,numpy as np
from PIL import Image
assert st.value and compileOk
F=C.c_float
use=bind(G,'glUseProgram',None,[U]);loc=bind(G,'glGetUniformLocation',I,[U,C.c_char_p]);u1i=bind(G,'glUniform1i',None,[I,I]);u1f=bind(G,'glUniform1f',None,[I,F]);u3f=bind(G,'glUniform3f',None,[I,F,F,F]);u3fv=bind(G,'glUniform3fv',None,[I,I,C.POINTER(F)]);um4=bind(G,'glUniformMatrix4fv',None,[I,I,C.c_ubyte,C.POINTER(F)])
genVA=bind(G,'glGenVertexArrays',None,[I,C.POINTER(U)]);bindVA=bind(G,'glBindVertexArray',None,[U]);genB=bind(G,'glGenBuffers',None,[I,C.POINTER(U)]);bindB=bind(G,'glBindBuffer',None,[U,U]);buffer=bind(G,'glBufferData',None,[U,C.c_ssize_t,P,U]);enableA=bind(G,'glEnableVertexAttribArray',None,[U]);attrib=bind(G,'glVertexAttribPointer',None,[U,I,U,C.c_ubyte,I,P]);a3f=bind(G,'glVertexAttrib3f',None,[U,F,F,F]);a4f=bind(G,'glVertexAttrib4f',None,[U,F,F,F,F]);a1f=bind(G,'glVertexAttrib1f',None,[U,F])
viewport=bind(G,'glViewport',None,[I,I,I,I]);clearC=bind(G,'glClearColor',None,[F,F,F,F]);clear=bind(G,'glClear',None,[U]);enable=bind(G,'glEnable',None,[U]);disable=bind(G,'glDisable',None,[U]);depthMask=bind(G,'glDepthMask',None,[C.c_ubyte]);blend=bind(G,'glBlendFunc',None,[U,U]);draw=bind(G,'glDrawElements',None,[U,I,U,P]);read=bind(G,'glReadPixels',None,[I,I,I,I,U,U,P]);error=bind(G,'glGetError',U,[]);getStr=bind(G,'glGetString',C.c_char_p,[U]);finish=bind(G,'glFinish',None,[])
use(h);viewport(0,0,512,512);enable(0x0B71);clearC(.063,.080,.111,1)
L={x:loc(h,x.encode()) for x in ['vp','sourceAnchor','treeHeight','time','eye','cageMask','patinaMode','fastenerMode','lampCount','lamps[0]']};assert all(v>=0 for v in L.values())
def mat(eye,target):
 e=np.array(eye);z=e-np.array(target);z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x)
 view=np.eye(4);view[:3,:3]=np.array([x,y,z]);view[:3,3]=-view[:3,:3]@e
 f=1/np.tan(np.deg2rad(38)/2);near=.03;far=8
 p=np.zeros((4,4));p[0,0]=p[1,1]=f;p[2,2]=(far+near)/(near-far);p[2,3]=2*far*near/(near-far);p[3,2]=-1
 return np.ascontiguousarray((p@view).T,dtype=np.float32)
def unpack(p):
 raw=zlib.decompress(base64.b64decode(p['blob']));return np.frombuffer(raw[:p['verticesBytes']],np.float32),np.frombuffer(raw[p['verticesBytes']:],np.uint16)
pack=json.loads(Path('source-pack.json').read_text());extra=json.loads(Path('fastener-pack.json').read_text())
def render(id,eye,target,mode,phase):
 m=next(p for p in pack if p['id']==id);V,Ix=unpack(m);opaque=m['opaqueIndices']
 if mode:
  x=next(p for p in extra if p['id']==id);A,B=unpack(x);off=V.size//7;V=np.concatenate([V,A]);Ix=np.concatenate([Ix[:opaque],(B.astype(np.uint32)+off).astype(np.uint16),Ix[opaque:]]);opaque+=B.size
 va=U();genVA(1,C.byref(va));bindVA(va);vb=U();ib=U();genB(1,C.byref(vb));genB(1,C.byref(ib))
 bindB(0x8892,vb);buffer(0x8892,V.nbytes,V.ctypes.data_as(P),0x88E4)
 for i in range(3):enableA(i);attrib(i,1 if i==2 else 3,0x1406,0,28,P([0,12,24][i]))
 bindB(0x8893,ib);buffer(0x8893,Ix.nbytes,Ix.ctypes.data_as(P),0x88E4)
 a3f(3,0,0,0);a4f(4,1,1,1,0);a1f(5,phase)
 u3f(L['sourceAnchor'],0,0,0);u1f(L['treeHeight'],0);u1f(L['time'],0);u3f(L['eye'],*eye);u1i(L['cageMask'],0);u1i(L['patinaMode'],1);u1i(L['fastenerMode'],mode)
 u1i(L['lampCount'],1);a=(F*42)(*([0]*42));u3fv(L['lamps[0]'],14,a)
 vp=mat(eye,target);um4(L['vp'],1,0,vp.ctypes.data_as(C.POINTER(F)))
 disable(0x0BE2);depthMask(1);clear(0x4000|0x0100);draw(0x0004,opaque,0x1403,None)
 if Ix.size>opaque:
  enable(0x0BE2);blend(0x0302,0x0303);depthMask(0);draw(0x0004,Ix.size-opaque,0x1403,P(opaque*2));depthMask(1);disable(0x0BE2)
 finish();rgba=np.empty((512,512,4),np.uint8);read(0,0,512,512,0x1908,0x1401,rgba.ctypes.data_as(P));assert error()==0
 return rgba[::-1].copy()
views=[('tower-cage','top',[.31,.39,.43],[0,.095,0],1),('tower-cage','opposite',[-.26,.37,-.44],[0,.095,0],1),('abyss-work-cage','front',[.38,.38,.48],[-.22,0,0],4),('abyss-work-cage','front-opposite',[.38,-.30,-.46],[-.22,0,0],4)]
rows=[]
for id,name,eye,target,phase in views:
 off=render(id,eye,target,0,phase);on=render(id,eye,target,1,phase);mask=render(id,eye,target,2,phase);off2=render(id,eye,target,0,phase)
 diff=np.any(off!=on,axis=2);mag=np.all(mask[:,:,:3]==[251,3,247],axis=2);# precise mask can include only new visible pixels
 outside=int(np.count_nonzero(diff&~mag));assert np.array_equal(off,off2)
 for label,img in [('off',off),('on',on),('mask',mask)]:Image.fromarray(img).save(id+'-'+name+'-'+label+'.png')
 row={'id':id,'view':name,'changedPixels':int(diff.sum()),'magentaPixels':int(mag.sum()),'changedOutsideMask':outside,'undoExact':True,'gl':0}
 rows.append(row);print(row,flush=True)
assert all(x['magentaPixels']>0 and x['changedPixels']>0 and x['changedOutsideMask']==0 for x in rows)
Path('mesa-receipt.json').write_text(json.dumps({'renderer':getStr(0x1F01).decode(),'version':getStr(0x1F02).decode(),'candidateSha':hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest(),'rows':rows,'scope':'Actual EGL Mesa GLES3 isolated exact donor head mesh with source asset shader, not integrated Winter native scene'},indent=2)+'\n')
