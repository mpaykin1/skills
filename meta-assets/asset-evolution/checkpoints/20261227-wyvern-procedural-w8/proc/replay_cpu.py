import sys,pathlib,types,collections,json
from PIL import Image
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent
sys.path[:0]=[str(ROOT/'upstream/studio'),str(ROOT/'upstream/studio/wyvern')]
sys.modules['bpy']=types.ModuleType('bpy')  # only type imports; lower pbr is intercepted, original field functions unchanged.
import _shared.patina as patina,materials,membrane
out=ROOT/'raw';out.mkdir(exist_ok=True)
g=json.loads((ROOT/'../../shared-q98/Ironback-Animated-Atlas.gltf').read_text()); base=ROOT/'../../shared-q98'
recipes={}
def capture(surfaces,label,albedo,height,strength,roughness,**kwargs):
 red=(np.roll(height,1,1)-np.roll(height,-1,1))*strength
 green=(np.roll(height,1,0)-np.roll(height,-1,0))*strength
 if albedo.ndim==2: albedo=albedo[:,:,None]*np.ones(3)
 normal=np.stack((red,green,np.ones_like(height)),axis=-1); normal=normal/np.linalg.norm(normal,axis=2,keepdims=True)*.5+.5
 rough=np.repeat(roughness[:,:,None],3,axis=2)
 for k,x in [('pigment',albedo),('relief',normal),('wear',rough)]:recipes[label+' '+k]=np.clip(x,0,1)
materials.pbr=membrane.pbr=capture
drake=types.SimpleNamespace(hide=1,horn=1,scales=1,membrane=1,leather=1)
materials.pebble(drake);materials.keratin(drake);materials.armor(drake);membrane.wing(drake)
def srgb(a):return np.where(a<=.0031308,12.92*a,1.055*a**(1/2.4)-.055)
rec=[]
for i,im in enumerate(g['images']):
 name=im['name'];src=np.array(Image.open(base/im['uri']).convert('RGB'));a=recipes[name]
 cases=[]
 for flip in [False,True]:
  for gamma in [False,True]:
   for roundpixel in [False,True]:
    b=srgb(a) if gamma else a; b=b[::-1] if flip else b
    b=(np.rint(b*255) if roundpixel else b*255).astype('uint8')
    if name.endswith('wear'): # glTF metallic-roughness export constant red channel and metallic blue
     variants=[b.copy(),b.copy()]
     variants[1][:,:,0]=255;variants[1][:,:,2]=255
    else: variants=[b]
    for vi,b in enumerate(variants):
     d=np.abs(src.astype('int16')-b.astype('int16'));cases.append((float(d.mean()),flip,gamma,roundpixel,vi,int(d.max()),b))
 cases.sort(key=lambda x:x[0]);best=cases[0];print(name,best[:6], 'src means',src.mean((0,1)))
 arr=best[-1]
 Image.fromarray(arr).save(out/(str(i)+'.png'));rec.append({'image':i,'name':name,'MAE':best[0],'flip':best[1],'gamma':best[2],'round':best[3],'packing':best[4],'max':best[5],'size':list(src.shape)})
(ROOT/'replay-receipt.json').write_text(json.dumps(rec,indent=2))
