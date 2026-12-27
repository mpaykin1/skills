"""Capture source-authentic three Hide grids (body, maxilla, mandible) from pinned MIT source.
Retain original source positions/UV/colors as independent numerical oracle."""
import sys,pathlib,json,time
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
def capture(self,m,n,sample,**kw):
    if self.name=='Hide':
        kind=None
        if sample.__name__=='scales' and (m,n)==(158,44):kind='body'
        elif sample.__name__=='point' and (m,n)==(193,148):kind='upper'
        elif sample.__name__=='point' and (m,n)==(76,80):kind='lower'
        if kind:
            start=len(self.points)
            result=original(self,m,n,sample,**kw)
            count=len(self.points)-start
            assert count==(m+1)*(n if kw.get('closed') else n+1)
            records.append({'start':start,'kind':kind,'m':m,'n':n,'closed':bool(kw.get('closed')),'flip':bool(kw.get('flip')),'caps':bool(kw.get('caps'))})
            return result
    return original(self,m,n,sample,**kw)
Surface.grid=capture
for name in ['ironback','needlewing','crownback','reedclaw']:
    start=time.monotonic();records.clear();bpy.ops.wm.read_factory_settings(use_empty=True)
    d=Figure('SourceHide-'+name);p=PROFILES[name];digits,crest=TOPOLOGIES.get(name,(None,'none'))
    d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
    body(d);skull(d)
    for side in [-1,1]:wing(d,side);leg(d,side,digits)
    rudder(d);append_crest(d,crest,125)
    assert [r['kind'] for r in records]==['body','upper','lower']
    positions=np.array([tuple(ADULT_SCALE*transform(v,p)) for v in d.hide.points],np.float32)
    pos=positions[:,[0,2,1]].copy();pos[:,2]*=-1
    out=root/'capture';pos.tofile(out/(name+'.source.f32'));np.array(d.hide.uv,np.float32).tofile(out/(name+'.uv.f32'));np.array(d.hide.colors,np.float32).tofile(out/(name+'.color.f32'))
    (out/(name+'.json')).write_text(json.dumps({'name':name,'profile':p,'scale':ADULT_SCALE,'sourceVertices':len(pos),'records':records},separators=(',',':')))
    print('SOURCE',name,len(pos),records,'seconds',round(time.monotonic()-start,2),flush=True)
