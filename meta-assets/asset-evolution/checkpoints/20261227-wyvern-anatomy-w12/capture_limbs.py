"""Native pinned Tailfin Hide grids: source body/skull + source limbs, lids and sweeps.
Capture original source parameters only, alongside independent native oracle arrays."""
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
original=Surface.grid;records=[]
def rows(xs):return [list(x) for x in xs]
def capture(self,m,n,sample,**kw):
    if self.name!='Hide':return original(self,m,n,sample,**kw)
    caller=inspect.currentframe().f_back;d=caller.f_locals;name=caller.f_code.co_name
    kind=None;extra={}
    if sample.__name__=='scales' and (m,n)==(158,44):kind='body'
    elif sample.__name__=='point' and (m,n)==(193,148):kind='upper'
    elif sample.__name__=='point' and (m,n)==(76,80):kind='lower'
    elif name=='limb' and sample.__name__=='muscle':
        kind='limb';extra={'landmarks':[[list(p),w,h] for p,w,h in d['landmarks']],'ref':list(d['ref']),'length':d['length']}
    elif name=='sweep' and sample.__name__=='point':
        kind='sweep';assert not callable(d['tint']), 'unexpected callable Hide tint';extra={'path':rows(d['points']),'widths':list(d['widths']),'ref':list(d['ref']),'tint':list(d['tint']),'ratio':d['ratio'],'flutes':d['flutes'],'uvScale':d['uv_scale'],'length':d['length']}
    elif sample.__name__=='lid' and name=='sight':kind='lid';extra={'side':d['side'],'sign':d['sign']}
    start=len(self.points);result=original(self,m,n,sample,**kw);count=len(self.points)-start
    if kind:
        assert count==(m+1)*(n if kw.get('closed') else n+1)
        records.append({'start':start,'kind':kind,'m':m,'n':n,'closed':bool(kw.get('closed')),'flip':bool(kw.get('flip')),'caps':bool(kw.get('caps')),'wrap':kw.get('wrap',0),**extra})
    else: print('UNRECOGNIZED',name,sample.__name__,m,n,'count',count,flush=True)
    return result
Surface.grid=capture
for name in ['ironback','needlewing','crownback','reedclaw']:
    start=time.monotonic();records.clear();bpy.ops.wm.read_factory_settings(use_empty=True)
    d=Figure('SourceHide-'+name);p=PROFILES[name];digits,crest=TOPOLOGIES.get(name,(None,'none'))
    d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
    body(d);skull(d)
    for side in [-1,1]:wing(d,side);leg(d,side,digits)
    rudder(d);append_crest(d,crest,125)
    pos=np.array([tuple(ADULT_SCALE*transform(v,p)) for v in d.hide.points],np.float32)[:,[0,2,1]].copy();pos[:,2]*=-1
    out=root/'capture';pos.tofile(out/(name+'.source.f32'));np.array(d.hide.uv,np.float32).tofile(out/(name+'.uv.f32'));np.array(d.hide.colors,np.float32).tofile(out/(name+'.color.f32'))
    (out/(name+'.json')).write_text(json.dumps({'name':name,'profile':p,'scale':ADULT_SCALE,'sourceVertices':len(pos),'records':records},separators=(',',':')))
    print('SOURCE',name,len(pos),{k:sum(r['kind']==k for r in records) for k in set(x['kind'] for x in records)},'seconds',round(time.monotonic()-start,2),flush=True)
