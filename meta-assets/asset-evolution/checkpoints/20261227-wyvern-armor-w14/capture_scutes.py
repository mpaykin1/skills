import sys,pathlib,json,math,struct,time,inspect
import numpy as np
import bpy
root=pathlib.Path(__file__).resolve().parent
sys.path[:0]=[str(root/'upstream/studio'),str(root/'upstream/studio/wyvern')]
from _shared.skinning import Figure,Surface
from form import ADULT_SCALE,body
from skull import skull
from wings import wing,rudder
from legs import leg
from wyvern_profile import PROFILES,TOPOLOGIES,append_crest,transform
records=[];extras=[]
import form, skull as skull_module, wings, legs, wyvern_profile
original_scute=form.scute
def capture_scute(surface,p,back,out,half,bone,tint,chip=0,tall=.16):
 if surface.name!='Osteoderms': return original_scute(surface,p,back,out,half,bone,tint,chip,tall)
 start=len(surface.points)
 records.append({'start':start,'p':list(p),'back':list(back),'out':list(out),'half':half,'tint':list(tint),'chip':chip,'tall':tall})
 result=original_scute(surface,p,back,out,half,bone,tint,chip,tall)
 assert len(surface.points)==start+44
 return result
for module in [form,skull_module,wings,legs,wyvern_profile]:
 if hasattr(module,'scute'):module.scute=capture_scute
oldgrid=Surface.grid
def capture_grid(self,m,n,sample,**kw):
 if self.name!='Osteoderms':return oldgrid(self,m,n,sample,**kw)
 frame=inspect.currentframe().f_back;d=frame.f_locals;kind=frame.f_code.co_name
 start=len(self.points)
 if sample.__name__=='lamella':
  r={'kind':'lamella','y':d['y'],'size':d['size'],'seed':d['seed'],'w':d['w']}
 elif kind=='sweep' and sample.__name__=='point':
  assert not callable(d['tint'])
  r={'kind':'sweep','path':[list(x) for x in d['points']],'widths':list(d['widths']),'ref':list(d['ref']),'tint':list(d['tint']),'ratio':d['ratio'],'flutes':d['flutes'],'uvScale':d['uv_scale'],'length':d['length']}
 else:raise ValueError(('unrecognized source scute grid',kind,sample.__name__,m,n))
 x=oldgrid(self,m,n,sample,**kw)
 count=len(self.points)-start
 assert count==(m+1)*(n if kw.get('closed') else n+1)
 extras.append({'start':start,'m':m,'n':n,'closed':bool(kw.get('closed')),'flip':bool(kw.get('flip')),'caps':bool(kw.get('caps')),'wrap':kw.get('wrap',0),**r})
 return x
Surface.grid=capture_grid
for name in ('ironback','needlewing','crownback','reedclaw'):
 t=time.monotonic();records.clear();extras.clear()
 bpy.ops.wm.read_factory_settings(use_empty=True)
 p=PROFILES[name];digits,crest=TOPOLOGIES.get(name,(None,'none'))
 d=Figure('Vesper-'+name)
 d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
 body(d);skull(d)
 for s in [-1,1]:wing(d,s);leg(d,s,digits)
 rudder(d);append_crest(d,crest,125)
 assert records and len(records)*44<=len(d.scales.points)
 positions=np.array([tuple(ADULT_SCALE*transform(v,p)) for v in d.scales.points],np.float32)
 # Blender→glTF Y-up coordinate convention. Preserve independent original reference.
 pos=positions[:,[0,2,1]].copy();pos[:,2]*=-1
 out=root/'capture';out.mkdir(exist_ok=True);pos.tofile(out/(name+'.source.f32'))
 np.array(d.scales.uv,np.float32).tofile(out/(name+'.uv.f32')); np.array(d.scales.colors,np.float32).tofile(out/(name+'.color.f32'))
 (out/(name+'.json')).write_text(json.dumps({'name':name,'profile':p,'scale':ADULT_SCALE,'sourceVertices':len(pos),'records':records,'extras':extras},separators=(',',':')))
 print('CAPTURE',name,len(pos),len(records),'extras',len(extras),'seconds',time.monotonic()-t,flush=True)
