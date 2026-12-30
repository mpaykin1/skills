"""Native pinned Tailfin eye/Cornea/mouth capture; original source equations only."""
import sys,pathlib,json,time,inspect
import bpy,numpy as np
root=pathlib.Path(__file__).resolve().parent
sys.path[:0]=[str(root/'upstream/studio'),str(root/'upstream/studio/wyvern')]
from _shared.skinning import Figure,Surface
from form import ADULT_SCALE,body
from skull import skull
from wings import wing,rudder
from legs import leg
from wyvern_profile import PROFILES,TOPOLOGIES,append_crest,transform
orig=Surface.grid;records={'Iris':[],'Cornea':[]}
def capture(self,m,n,sample,**kw):
 if self.name not in records:return orig(self,m,n,sample,**kw)
 frame=inspect.currentframe().f_back;d=frame.f_locals;name=frame.f_code.co_name;start=len(self.points)
 if self.name=='Iris' and sample.__name__=='iris':
  q={'kind':'iris','side':d['side']}
 elif name=='lens' and sample.__name__=='point':
  q={'kind':'lens','center':list(d['center']),'axes':[list(x) for x in d['axes']],'radii':list(d['radii']),'tint':list(d['tint'])}
 elif name=='sweep' and sample.__name__=='point':
  assert not callable(d['tint']);q={'kind':'sweep','path':[list(x) for x in d['points']],'widths':list(d['widths']),'ref':list(d['ref']),'tint':list(d['tint']),'ratio':d['ratio'],'flutes':d['flutes'],'uvScale':d['uv_scale'],'length':d['length']}
 elif sample.__name__=='cheek':q={'kind':'cheek','side':d['side']}
 elif sample.__name__=='tongue':q={'kind':'tongue'}
 else:raise ValueError(('unknown source shape',self.name,name,sample.__name__,m,n))
 x=orig(self,m,n,sample,**kw);count=len(self.points)-start
 assert count==(m+1)*(n if kw.get('closed') else n+1)
 records[self.name].append({'start':start,'m':m,'n':n,'closed':bool(kw.get('closed')),'flip':bool(kw.get('flip')),'caps':bool(kw.get('caps')),'wrap':kw.get('wrap',0),**q})
 return x
Surface.grid=capture
for name in ['ironback','needlewing','crownback','reedclaw']:
 t=time.monotonic();records={'Iris':[],'Cornea':[]};bpy.ops.wm.read_factory_settings(use_empty=True)
 d=Figure('SourceEyes-'+name);p=PROFILES[name];digits,crest=TOPOLOGIES.get(name,(None,'none'))
 d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
 body(d);skull(d)
 for side in [-1,1]:wing(d,side);leg(d,side,digits)
 rudder(d);append_crest(d,crest,125)
 for surface in [d.eye,d.wet]:
  k=surface.name;spec={'name':name,'mesh':k,'sourceVertices':len(surface.points),'scale':ADULT_SCALE,'profile':p,'records':records[k]}
  pos=np.array([tuple(ADULT_SCALE*transform(v,p)) for v in surface.points],np.float32)[:,[0,2,1]].copy();pos[:,2]*=-1
  pos.tofile(root/'capture'/f'{name}-{k}.source.f32');np.array(surface.uv,np.float32).tofile(root/'capture'/f'{name}-{k}.uv.f32');np.array(surface.colors,np.float32).tofile(root/'capture'/f'{name}-{k}.colors.f32')
  # source group weight names and quantized weights retain actual source; decoder currently preserves exact exported joints/weights.
  spec['sourceBoneGroups']={bone:{str(w):len(ids) for w,ids in bins.items()} for bone,bins in surface.groups.items()}
  (root/'capture'/f'{name}-{k}.json').write_text(json.dumps(spec,separators=(',',':')))
  print(name,k,len(surface.points),{x:sum(r['kind']==x for r in records[k]) for x in set(r['kind'] for r in records[k])},'seconds',round(time.monotonic()-t,2),flush=True)
