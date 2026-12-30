from pathlib import Path
import json,re,ctypes as C,os,numpy as np,hashlib,zlib
from PIL import Image
P0=Path(__file__).resolve().parent;UP=P0/'upstream';A=124
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
source=(P0/'egl-prefix.py').read_text().replace('(0x3057,1,0x3056,1,0x3038)','(0x3057,124,0x3056,124,0x3038)')
exec(source)
def model(n):return json.loads((UP/n).read_text())['shader_model']
def shaderprog(v,f):
 sh=[]
 for typ,src in [(0x8B31,v),(0x8B30,f)]:
  h=create(typ);u=C.c_char_p(src.encode());shader(h,1,C.byref(u),None);compile(h);st=I();query(h,0x8B81,C.byref(st));ln=I();query(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));log(h,len(msg),None,msg);assert st.value,msg.value;sh.append(h)
 h=createP();[attach(h,z) for z in sh];link(h);st=I();queryP(h,0x8B82,C.byref(st));assert st.value;return h
vert='#version 300 es\nout vec2 uv;void main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=v;gl_Position=vec4(v*2.-1.,0,1);}'
head='#version 300 es\nprecision highp float;in vec2 uv;layout(location=0)out vec4 outColor;uniform sampler2D src;uniform sampler2D original;'
graph=json.loads((UP/'occlusion.mmg').read_text());bn=next(x for x in graph['nodes'] if x.get('name')=='blend');gn=next(x for x in graph['nodes'] if x.get('name')=='_2')
b=model('blend.mmg');assert b['parameters'][0]['values'][bn['parameters']['blend_type']]['value']=='difference'
difference=re.search(r'vec3 blend_difference\([\s\S]+?\n\}', '\n'.join(b['global'])).group()
assert gn['shader_model']['outputs'][0]['f']=='pow($in($uv), $g)' and gn['parameters']['g']==1.5
cn=next(x for x in graph['nodes'] if x.get('name')=='colorize')['parameters']['gradient']; assert [v['r'] for v in cn['points']]==[1,0]
# Exact Gaussian source template, adapted node size/sigma for local texture footprint.
def blur(axis):
 s='\n'.join(model('gaussian_blur_'+axis+'.mmg')['instance'])
 s=s.replace('$(name)_fct','mm_blur').replace('$size','124.0').replace('$sigma','6.0').replace('$amount(uv)','1.0').replace('$in(', 'sourceAt(')
 assert '$' not in s
 return head+'\nvec4 sourceAt(vec2 p){return texture(src,p);}\n'+s+'\nvoid main(){outColor=mm_blur(uv);}'
ao=head+'\n'+difference+'\nvoid main(){float H=texture(original,uv).r;float B=texture(src,uv).r;float d=blend_difference(uv,vec3(H),vec3(B),1.).r;float a=pow(1.-d,1.5);outColor=vec4(a,a,a,1.);}'
for name,s in [('blur-x.frag',blur('x')),('blur-y.frag',blur('y')),('occlusion.frag',ao),('bake.vert',vert)]: (P0/name).write_text(s)
px,py,pao=[shaderprog(vert,s) for s in [blur('x'),blur('y'),ao]]
use=bind(G,'glUseProgram',None,[U]);loc=bind(G,'glGetUniformLocation',I,[U,C.c_char_p]);u1i=bind(G,'glUniform1i',None,[I,I]);viewport=bind(G,'glViewport',None,[I,I,I,I]);draw=bind(G,'glDrawArrays',None,[U,I,I]);read=bind(G,'glReadPixels',None,[I,I,I,I,U,U,P]);error=bind(G,'glGetError',U,[]);getstr=bind(G,'glGetString',C.c_char_p,[U]);gent=bind(G,'glGenTextures',None,[I,C.POINTER(U)]);bint=bind(G,'glBindTexture',None,[U,U]);teximg=bind(G,'glTexImage2D',None,[U,I,I,I,I,I,U,U,P]);texpar=bind(G,'glTexParameteri',None,[U,U,I]);act=bind(G,'glActiveTexture',None,[U]);genvao=bind(G,'glGenVertexArrays',None,[I,C.POINTER(U)]);bindvao=bind(G,'glBindVertexArray',None,[U]);vao=U();genvao(1,C.byref(vao));bindvao(vao);viewport(0,0,A,A)
tex=(U*2)();gent(2,tex)
def upload(id,unit,data):
 act(0x84c0+unit);bint(0xde1,tex[id]);texpar(0xde1,0x2801,0x2600);texpar(0xde1,0x2800,0x2600);texpar(0xde1,0x2802,0x2901);texpar(0xde1,0x2803,0x2901);teximg(0xde1,0,0x8058,A,A,0,0x1908,0x1401,data.ctypes.data_as(P));assert error()==0
def rgba(x):
 r=np.empty((A,A,4),np.uint8);r[:,:,:3]=x[:,:,None];r[:,:,3]=255;return r
def run(p):
 use(p);u1i(loc(p,b'src'),0)
 if p==pao:u1i(loc(p,b'original'),1)
 draw(4,0,3);a=np.empty((A,A,4),np.uint8);read(0,0,A,A,0x1908,0x1401,a.ctypes.data_as(P));assert error()==0;return a
weights=np.exp(-.5*(np.arange(-50,51,dtype=np.float64)/6.)**2);weights/=weights.sum()
def cpublur(h,axis):
 return np.rint(sum(np.roll(h,-k,axis=axis)*w for k,w in zip(range(-50,51),weights))).clip(0,255).astype(np.uint8)
def check(h):
 upload(0,0,rgba(h));upload(1,1,rgba(h));x=run(px);upload(0,0,x);y=run(py);upload(0,0,y);q=run(pao)[:,:,0]
 xx=cpublur(h,1);yy=cpublur(xx,0);ref=np.rint(np.power(1-np.maximum(yy.astype(float)-h,0)/255,1.5)*255).astype(np.uint8)
 e=np.abs(q.astype(int)-ref.astype(int));assert e.max()<=2
 return q,{'min':int(q.min()),'max':int(q.max()),'mean':float(q.mean()),'nonflat':int((q<255).sum()),'maxLsb':int(e.max()),'maeLsb':float(e.mean())}
h0=np.frombuffer((P0.parent/'neon-city-r11-facades/facade-relief.rgba').read_bytes(),np.uint8).reshape(512,128,4)
ao_tiles=[];receipts=[]
for i in range(4):
 h=h0[i*128+2:i*128+126,2:126,3].copy();q,m=check(h);ao_tiles.append(q);receipts.append({'band':i,**m});Image.fromarray(q).save(P0/f'ao-band{i}.png')
flat,fr=check(np.full((A,A),100,np.uint8));assert (flat==255).all()
cavity=np.full((A,A),180,np.uint8);cavity[60:64,60:64]=70
q,cr=check(cavity);assert q[61,61]<220 and q[0,0]==255
# exact wrap gutters for all mips like original. Only new alpha stream, no RGB change.
levels=[];raw=[]
for l in range(4):
 w=128>>l;pad=2 if l==0 else 1;inside=w-2*pad
 a=np.concatenate([np.pad(np.array(Image.fromarray(t).resize((inside,inside),Image.Resampling.BOX)) if l else t,((pad,pad),(pad,pad)),mode='wrap') for t in ao_tiles])
 assert a.shape==(4*w,w)
 for i in range(4):
  t=a[i*w:(i+1)*w,:];assert np.array_equal(t,np.pad(t[pad:-pad,pad:-pad],((pad,pad),(pad,pad)),mode='wrap'))
 raw.append(a.tobytes());levels.append({'l':l,'w':w,'h':4*w,'bytes':a.size,'crc32':zlib.crc32(a),'sha256':hashlib.sha256(a).hexdigest()})
raw=b''.join(raw);(P0/'cavity-ao.bin').write_bytes(raw)
r={'sourceGraph':'Material Maker MIT exact templates + graph parameter adaptation','renderer':getstr(0x1f01).decode(),'sigma':6,'fourOriginalBands':receipts,'flat':fr,'cavity':cr,'cavityCenter':int(q[61,61]),'farFlat':int(q[0,0]),'alphaLevels':levels,'alphaBytes':len(raw),'alphaSha256':hashlib.sha256(raw).hexdigest(),'alphaCrc32':zlib.crc32(raw),'rgbChannelsChanged':False}
(P0/'bake-receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
