from pathlib import Path
import json,re,sys,ctypes as C,os,numpy as np,hashlib
from PIL import Image
P0=Path(__file__).resolve().parent;U0=P0/'upstream'
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
# Use actual EGL/GLES native pbuffer; same proven R10 compile entry.
source=(P0/'egl-prefix.py').read_text().replace('(0x3057,1,0x3056,1,0x3038)','(0x3057,124,0x3056,124,0x3038)')
exec(source)
A=124
def shaderprog(v,f):
 sh=[]
 for typ,src in [(0x8B31,v),(0x8B30,f)]:
  h=create(typ);u=C.c_char_p(src.encode());shader(h,1,C.byref(u),None);compile(h);st=I();query(h,0x8B81,C.byref(st));ln=I();query(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));log(h,len(msg),None,msg);assert st.value,msg.value;sh.append(h)
 h=createP();[attach(h,z) for z in sh];link(h);st=I();queryP(h,0x8B82,C.byref(st));ln=I();queryP(h,0x8B84,C.byref(ln));msg=C.create_string_buffer(max(1,ln.value));logP(h,len(msg),None,msg);assert st.value,msg.value;return h
def mm(f,n):
 j=json.loads((U0/f).read_text());return next(x['shader_model'] for x in j.get('nodes',[j]) if x.get('name')==n)
# Actual upstream functions unchanged, plus our original four weather material height recipes.
vor='\n'.join(mm('voronoi.mmg','voronoi')['global'])
normal=mm('normal_map.mmg','edge_detect_1')
rand=re.search(r'vec2 rand2\(vec2 x\) \{[\s\S]+?\n\}',(U0/'shader_functions.tres').read_text()).group()
vert='#version 300 es\nout vec2 uv;void main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=v;gl_Position=vec4(v*2.-1.,0,1);}'
height='''#version 300 es
precision highp float;in vec2 uv;layout(location=0)out vec4 outColor;uniform int band;
'''+rand+'\n'+vor+'''
float grit(vec2 u){return voronoi(u,vec2(29.),vec2(1.),1.,.94,19.).z;}
void main(){
 vec2 p=uv;vec4 a=voronoi(p,vec2(6.,7.),vec2(1.),1.,.98,17.);
 vec4 b=voronoi(p,vec2(14.,17.),vec2(1.),1.,.91,31.);
 vec4 c=voronoi(p,vec2(25.,25.),vec2(1.),1.,.87,43.);
 float grain=clamp(grit(p),0.,1.),h=0.,mask=0.;
 if(band==0){ // oxide pits and scale flakes
   float island=1.-smoothstep(.07,.26,a.w);float pit=1.-smoothstep(.04,.19,b.z);
   mask=clamp(island*.61+pit*.55,0.,1.);h=.53+.13*grain-.23*pit+.10*smoothstep(.025,.075,a.w);
 }else if(band==1){ // wet lichen clusters and granular moss
   float colony=1.-smoothstep(.20,.63,a.z);float micro=1.-smoothstep(.08,.45,c.z);
   mask=clamp(colony*(.45+.7*micro),0.,1.);h=.28+.47*mask+.14*grain;
 }else if(band==2){ // coherent vertical damp runoff
   vec4 s=voronoi(p,vec2(19.,3.),vec2(1.,.19),1.,.95,53.);
   float streak=1.-smoothstep(.018,.18,s.w);mask=streak*(.65+.35*(1.-a.z));h=.47+.05*grain-.12*mask;
 }else { // spalled concrete, edge fractures and fractured fine plaster
   float crack=1.-smoothstep(.022,.074,a.w);float hair=1.-smoothstep(.016,.047,b.w);
   float spall=smoothstep(.22,.58,a.z)*(1.-smoothstep(.19,.7,b.z));
   mask=clamp(max(crack*.94,hair*.38)+spall*.38,0.,1.);h=.46+.13*grain+.11*spall-.31*crack-.095*hair;
 }
 outColor=vec4(clamp(h,0.,1.),clamp(mask,0.,1.),0.,1.);
}'''
sobel='\n'.join(normal['instance']).replace('$(name)_fct','mmSob').replace('$size','resolution').replace('$in','heightAt')
norm='''#version 300 es
precision highp float;in vec2 uv;layout(location=0)out vec4 outColor;uniform sampler2D src;uniform float resolution;uniform float strength;
float heightAt(vec2 p){return texture(src,p).r;}
'''+ '\n'.join(normal['global'])+'\n'+sobel+'''
void main(){vec2 rm=texture(src,uv).rg;vec3 n=process_normal_opengl(mmSob(uv),strength);outColor=vec4(n.rg,rm.g,rm.r);}
'''
(P0/'height.frag').write_text(height);(P0/'normal.frag').write_text(norm);(P0/'bake.vert').write_text(vert)
vp=shaderprog(vert,height);np0=shaderprog(vert,norm)
use=bind(G,'glUseProgram',None,[U]);loc=bind(G,'glGetUniformLocation',I,[U,C.c_char_p]);u1i=bind(G,'glUniform1i',None,[I,I]);u1f=bind(G,'glUniform1f',None,[I,C.c_float]);viewport=bind(G,'glViewport',None,[I,I,I,I]);draw=bind(G,'glDrawArrays',None,[U,I,I]);read=bind(G,'glReadPixels',None,[I,I,I,I,U,U,P]);error=bind(G,'glGetError',U,[]);getstr=bind(G,'glGetString',C.c_char_p,[U]);gent=bind(G,'glGenTextures',None,[I,C.POINTER(U)]);bint=bind(G,'glBindTexture',None,[U,U]);teximg=bind(G,'glTexImage2D',None,[U,I,I,I,I,I,U,U,P]);texpar=bind(G,'glTexParameteri',None,[U,U,I]);act=bind(G,'glActiveTexture',None,[U]);genvao=bind(G,'glGenVertexArrays',None,[I,C.POINTER(U)]);bindvao=bind(G,'glBindVertexArray',None,[U]);vao=U();genvao(1,C.byref(vao));bindvao(vao)
viewport(0,0,A,A);tex=U();gent(1,C.byref(tex));act(0x84c0);bint(0xde1,tex);texpar(0xde1,0x2801,0x2600);texpar(0xde1,0x2800,0x2600);texpar(0xde1,0x2802,0x2901);texpar(0xde1,0x2803,0x2901)
def grab():
 out=np.empty((A,A,4),np.uint8);read(0,0,A,A,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0;return out
tiles=[];metrics=[]
for b in range(4):
 use(vp);u1i(loc(vp,b'band'),b);draw(4,0,3);h=grab()
 bint(0xde1,tex);teximg(0xde1,0,0x8058,A,A,0,0x1908,0x1401,h.ctypes.data_as(P))
 use(np0);u1i(loc(np0,b'src'),0);u1f(loc(np0,b'resolution'),A);strength=[.46,.45,.35,.62][b];u1f(loc(np0,b'strength'),strength);draw(4,0,3);n=grab();assert np.array_equal(n[:,:,2],h[:,:,1]) and np.array_equal(n[:,:,3],h[:,:,0])
 # Independent signed Sobel check for quantized input. Coordinate y increases in GL.
 H=h[:,:,0].astype(np.float64)/255.;S=lambda x,y:np.roll(np.roll(H,-x,axis=1),-y,axis=0)
 dx=S(1,-1)-S(-1,1)+S(1,1)-S(-1,-1)+2*S(1,0)-2*S(-1,0)
 dy=-S(1,-1)+S(-1,1)+S(1,1)-S(-1,-1)+2*S(0,1)-2*S(0,-1)
 v=np.stack([dx*strength,dy*strength,np.ones_like(H)],axis=2);v/=np.linalg.norm(v,axis=2,keepdims=True);q=np.round((v[:,:,:2]*.5+.5)*255).astype(int);err=np.abs(q-n[:,:,:2].astype(int));assert err.max()<=1,(b,err.max());metrics.append({'band':b,'height_span':[int(H.min()*255),int(H.max()*255)],'mask_span':[int(n[:,:,2].min()),int(n[:,:,2].max())],'normal_max_lsb':int(err.max()),'normal_rms':float(np.sqrt(np.mean(err**2))),'positive_mask':int((n[:,:,2]>32).sum())})
 tile=np.pad(n,((2,2),(2,2),(0,0)),mode='wrap');tiles.append(tile)
 Image.fromarray(n).save(P0/f'relief-band{b}.png')
atlas=np.concatenate(tiles,axis=0);assert atlas.shape==(512,128,4)
(P0/'facade-relief.rgba').write_bytes(atlas.tobytes());Image.fromarray(atlas).save(P0/'atlas.png')
r={'renderer':getstr(0x1f01).decode(),'version':getstr(0x1f02).decode(),'atlas_sha':hashlib.sha256(atlas.tobytes()).hexdigest(),'bytes':atlas.nbytes,'bands':metrics,'source_nodes':{x:hashlib.sha256((U0/x).read_bytes()).hexdigest() for x in ['voronoi.mmg','normal_map.mmg','shader_functions.tres']},'gutter_exact':True}
(P0/'bake-receipt.json').write_text(json.dumps(r,indent=2));print(r)
