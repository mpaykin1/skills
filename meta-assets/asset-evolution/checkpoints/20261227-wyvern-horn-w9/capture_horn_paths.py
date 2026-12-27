import sys,pathlib,json,math,struct,time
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
original_grid=Surface.grid
records=[]
active=None
import _shared.skinning as skinning, form, skull as skull_module, wings, legs
original_sweep=skinning.sweep
def capture_sweep(mesh,path,widths,tint,bone,**kw):
 global active
 if mesh.name!='Horn':return original_sweep(mesh,path,widths,tint,bone,**kw)
 assert active is None
 tvars=dict(zip(tint.__code__.co_freevars,[c.cell_contents for c in tint.__closure__ or []]))
 active={'path':[list(q) for q in path],'widths':list(widths),'ref':list(kw.get('ref',skinning.Z)),'root':list(tvars['root']),'tip':list(tvars['tip']),'bones':bone if isinstance(bone,str) else dict(bone)}
 try:return original_sweep(mesh,path,widths,tint,bone,**kw)
 finally:active=None
for module in [skinning,form,skull_module,wings,legs]:
 if hasattr(module,'sweep'):module.sweep=capture_sweep

def capture(self,m,n,sample,**kw):
 if self.name=='Horn':
  d=dict(zip(sample.__code__.co_freevars,[c.cell_contents for c in sample.__closure__ or []]))
  start=len(self.points)
  if 'rings' in d:
   assert sample.__name__=='point'
   rings=[[list(p),r,list(x),list(y)] for p,r,x,y in d['rings']]
   records.append({'start':start,'m':m,'n':n,'kind':'sweep','rings':rings,'ratio':d['ratio'],'flutes':d['flutes'],'uvScale':d['uv_scale'],'length':d['length'],**active})
  elif sample.__name__=='growth':
   frames=[[list(p),r,list(x),list(z)] for p,r,x,z in d['frames']]
   records.append({'start':start,'m':m,'n':n,'kind':'crown','rings':frames,'side':d['side']})
  else:
   raise RuntimeError('unsupported grid: '+sample.__name__+str(d.keys()))
  out=original_grid(self,m,n,sample,**kw)
  assert len(self.points)-start==(m+1)*n
  return out
 return original_grid(self,m,n,sample,**kw)
Surface.grid=capture
for name in ('ironback','needlewing','crownback','reedclaw'):
 t=time.monotonic();records.clear()
 bpy.ops.wm.read_factory_settings(use_empty=True)
 p=PROFILES[name];digits,crest=TOPOLOGIES.get(name,(None,'none'))
 d=Figure('Vesper-'+name)
 d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
 body(d);skull(d)
 for s in [-1,1]:wing(d,s);leg(d,s,digits)
 rudder(d);append_crest(d,crest,125)
 assert sum((v['m']+1)*v['n'] for v in records)==len(d.horn.points)
 positions=np.array([tuple(ADULT_SCALE*transform(v,p)) for v in d.horn.points],np.float32)
 # Blender→glTF Y-up coordinate convention. Preserve independent original reference.
 pos=positions[:,[0,2,1]].copy();pos[:,2]*=-1
 out=root/'capture-paths';out.mkdir(exist_ok=True);pos.tofile(out/(name+'.source.f32'))
 np.array(d.horn.uv,np.float32).tofile(out/(name+'.uv.f32'))
 (out/(name+'.json')).write_text(json.dumps({'name':name,'profile':p,'scale':ADULT_SCALE,'sourceVertices':len(pos),'records':records},separators=(',',':')))
 print('CAPTURE',name,len(pos),len(records),'seconds',time.monotonic()-t,flush=True)
