"""Native Tailfin MIT Sail and rudder parametric source capture. No exported target used to build source oracle."""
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
def capture(self,m,n,sample,**kw):
    if self.name!='Sail':return original(self,m,n,sample,**kw)
    caller=inspect.currentframe().f_back;d=caller.f_locals;kind=caller.f_code.co_name;start=len(self.points)
    result=original(self,m,n,sample,**kw)
    if kind=='membrane':
        extra={'index':d['index'],'side':d['sign'],'cut':d['cut']};kind='membrane'
    elif kind=='rudder':extra={'side':d['side']};kind='rudder'
    else:raise ValueError('unexpected native source grid '+kind)
    count=len(self.points)-start;assert count==(m+1)*(n+1)
    records.append({'start':start,'kind':kind,'m':m,'n':n,'closed':bool(kw.get('closed')),'flip':bool(kw.get('flip')),'caps':bool(kw.get('caps')),**extra})
    return result
Surface.grid=capture
for name in ['ironback','needlewing','crownback','reedclaw']:
    start=time.monotonic();records.clear();bpy.ops.wm.read_factory_settings(use_empty=True)
    d=Figure('SourceSail-'+name);p=PROFILES[name];digits,crest=TOPOLOGIES.get(name,(None,'none'))
    d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
    body(d);skull(d)
    for side in [-1,1]:wing(d,side);leg(d,side,digits)
    rudder(d);append_crest(d,crest,125)
    s=d.membrane;pos=np.array([tuple(ADULT_SCALE*transform(v,p)) for v in s.points],np.float32)[:,[0,2,1]].copy();pos[:,2]*=-1
    out=root/'capture';pos.tofile(out/(name+'.source.f32'));np.array(s.uv,np.float32).tofile(out/(name+'.uv.f32'));np.array(s.colors,np.float32).tofile(out/(name+'.color.f32'))
    names=list(d.joints);weights=np.zeros((len(pos),len(names)),np.uint16)
    for bone,groups in s.groups.items():
        k=names.index(bone)
        for q,ids in groups.items():weights[ids,k]=q
    weights.tofile(out/(name+'.weights.u16'))
    (out/(name+'.json')).write_text(json.dumps({'name':name,'profile':p,'scale':ADULT_SCALE,'sourceVertices':len(pos),'records':records,'sourceBoneNames':names},separators=(',',':')))
    print('SOURCE',name,len(pos),len(records),len(names),'seconds',round(time.monotonic()-start,2),flush=True)
