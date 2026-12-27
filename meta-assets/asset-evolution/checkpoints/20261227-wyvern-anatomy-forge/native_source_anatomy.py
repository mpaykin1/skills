"""Run the original MIT source anatomical grammar directly in Blender.
Source build is bind geometry only; reuse an existing compatible approved rig/clip for animation.
Exec: blender -b -t 2 --python native_source_anatomy.py [-- ironback /absolute/output.glb].
If no export args, run all four independent source profiles and record source topology.
"""
import sys,pathlib,json,hashlib
import bpy
from collections import Counter
root=pathlib.Path(__file__).resolve().parent
sys.path[:0]=[str(root/'upstream/studio'),str(root/'upstream/studio/wyvern')]
from _shared.skinning import Figure,Surface
from form import ADULT_SCALE,body
from skull import skull
from wings import wing,rudder
from legs import leg
from wyvern_profile import PROFILES,TOPOLOGIES,append_crest,transform
import form,skull as skull_mod,legs,wings,wyvern_profile
original=form.horn
capture=[]
def record_horn(drake,points,widths,bone,*args,**kw):
    m,n=kw.get('steps',9),kw.get('sides',7);role=None
    if isinstance(bone,str):
        if (m,n)==(11,11) and bone in ('Skull','Mandible'):role='tooth'
        elif (m,n)==(16,12) and (bone.startswith('Claws') or bone.startswith('Digit')):role='claw'
    a=len(drake.horn.points)
    v=original(drake,points,widths,bone,*args,**kw)
    if role:capture.append({'role':role,'bone':bone,'vertices':len(drake.horn.points)-a,'rings':m+1,'sides':n})
    return v
for module in [form,skull_mod,legs,wings,wyvern_profile]:
    if hasattr(module,'horn'):module.horn=record_horn
def build(name):
    bpy.ops.wm.read_factory_settings(use_empty=True);capture.clear();p=PROFILES[name]
    digits,crest=TOPOLOGIES.get(name,(None,'none'));d=Figure('Anatomy-'+name)
    d.hide=d.surface('Hide',.6);d.scales=d.surface('Osteoderms',.56,0,True);d.horn=d.surface('Horn',.51,0);d.membrane=d.surface('Sail',.58,0,True);d.eye=d.surface('Iris',.21,0,True);d.wet=d.surface('Cornea',.173)
    def sizes():return {s.name:(len(s.points),len(s.faces)) for s in d.surfaces}
    def stage(prev):return {k:[v[0]-prev[k][0],v[1]-prev[k][1]] for k,v in sizes().items()}
    empty=sizes();body(d);stages={'body-tail':stage(empty)}
    b=sizes();skull(d);stages['head-jaw-eye']=stage(b)
    for side in (-1,1):
        wing(d,side);b=sizes();leg(d,side,digits);stages['paw-L' if side<0 else 'paw-R']=stage(b)
    b=sizes();rudder(d);stages['tail-sail']=stage(b);append_crest(d,crest,125)
    for s in d.surfaces:
        s.points=[tuple(ADULT_SCALE*transform(v,p)) for v in s.points]
        cover=set()
        for bone,weights in s.groups.items():
            assert bone in d.joints
            for ids in weights.values():cover.update(ids)
        assert len(cover)==len(s.points)
    for bone,(v,parent) in list(d.joints.items()):d.joints[bone]=(ADULT_SCALE*transform(v,p),parent)
    counts=Counter(c['role'] for c in capture)
    assert counts['tooth']==72 and counts['claw']=={'ironback':8,'needlewing':8,'crownback':10,'reedclaw':6}[name]
    assert all(k in d.joints for k in ['EyeL','EyeR','Skull','Mandible','ClawsL','ClawsR']+['Tail'+str(i) for i in range(14)])
    return d,{'name':name,'sourceCommit':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','license':'MIT','forwardDigitsEach':digits or 3,'opposingDigitEach':1,'counts':dict(counts),'surfaces':sizes(),'anatomyStageVerticesFaces':stages,'rigBones':len(d.joints),'namedTailBones':14,'allVerticesWeighted':True,'eyesOriginalGeometry':len(d.eye.points),'actualTeethAndClawSweeps':list(capture),'scope':'native source bind geometry; no new motion claim'}
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if args:
    name,output=args;d,proof=build(name);rig=d.build()
    bpy.ops.export_scene.gltf(filepath=output,export_format='GLB',export_apply=False,export_all_vertex_colors=False,export_vertex_color='ACTIVE')
    print('EXPORTED',output,json.dumps(proof))
else:
    receipts=[]
    for name in ['ironback','needlewing','crownback','reedclaw']:
        d,proof=build(name);receipts.append(proof);print('SOURCE',name,proof['counts'],proof['rigBones'],proof['eyesOriginalGeometry'],flush=True)
    (root/'native-source-proof.json').write_text(json.dumps(receipts,indent=2))
