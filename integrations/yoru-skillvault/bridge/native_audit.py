"""Execute unmodified licensed Yoru reference-modeling helpers in headless Blender.
Only the supplied civilian street lamp assets. The reference masks come from exact
authorized source GLB at fixed camera coordinates; no claim of match to an external game."""
import bpy, json, sys, hashlib, math
from pathlib import Path
from mathutils import Matrix, Vector
import numpy as np
args=sys.argv[sys.argv.index('--')+1:]
master, candidate, receipt, output=map(Path,args[:4])
output.mkdir(parents=True,exist_ok=True)
vendors=Path(__file__).resolve().parent/'vendor'
for n in ('silhouette_metrics.py','mesh_report.py','silhouette_iou.py'):
 exec(compile((vendors/n).read_bytes(),str(vendors/n),'exec'),globals())
spec=json.loads(receipt.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=str(p.resolve()))
 names=[o.name for o in bpy.context.scene.objects if o.type=='MESH'];assert names
 return names
def info(names):
 pts=np.asarray([list(bpy.data.objects[n].matrix_world@v.co) for n in names for v in bpy.data.objects[n].data.vertices])
 assert np.isfinite(pts).all()
 b=np.array(spec['bounds_m']); # glTF -> Blender: x,-z,y
 lo=np.array([b[0,0],-b[1,2],b[0,1]]);hi=np.array([b[1,0],-b[0,2],b[1,1]])
 # upstream APIs run on real mesh in native Blender
 assert len(names)==1,'one imported logical model required'
 o=names[0];r=dim_gate(o,float(hi[0]-lo[0]),float(hi[2]-lo[2]),tol=.005)
 r['depth_pass']=bool(abs(np.ptp(pts[:,1])-(hi[1]-lo[1]))<=.005*(hi[1]-lo[1]))
 r['base_pass']=bool(abs(pts[:,2].min()-lo[2])<1e-5)
 return {'dim_gate':r,'mesh_report':mesh_report(o),'extent':([float(x) for x in pts.min(0)],[float(x) for x in pts.max(0)])}
def img_mask(path,w,h,pix=None):
 im=bpy.data.images.new('META_mask',width=w,height=h,alpha=True)
 if pix is None: pix=np.ones((h,w,4),np.float32)
 im.pixels.foreach_set(pix.ravel());im.filepath_raw=str(path.resolve());im.file_format='PNG';im.save();bpy.data.images.remove(im)
def view(name,ex,ey,n,w,h,width,center,mask):
 im=bpy.data.images.load(str(mask.resolve()),check_existing=False)
 e=bpy.data.objects.new('REF_'+name,None);bpy.context.scene.collection.objects.link(e)
 e.empty_display_type='IMAGE';e.data=im;e.empty_display_size=width
 R=Matrix((Vector(ex),Vector(ey),Vector(n))).transposed().to_4x4()
 e.matrix_world=Matrix.Translation(Vector(center))@R;bpy.context.view_layer.update()
 return e
def compare(names,views,mode):
 ans={}
 for v in views:
  name,ex,ey,n,w,h,width,center=v;mask=output/(name+'-mask.png')
  if mode=='reference':
   img_mask(mask,w,h)
  e=view(name,ex,ey,n,w,h,width,center,mask)
  out=output/(mode+'-'+name+'.png');diff=output/(mode+'-'+name+'-diff.png')
  r=silhouette_iou(names,str(mask.resolve()),e.name,str(out.resolve()),str(diff.resolve()))
  if mode=='reference':
   img=bpy.data.images.load(str(out.resolve()),check_existing=False)
   a=np.array(img.pixels[:],np.float32).reshape(h,w,4);p=np.ones_like(a);p[:,:,:3]=np.where(a[:,:,3:4]>.5,0.,1.)
   bpy.data.images.remove(img)
   bpy.data.objects.remove(e,do_unlink=True)
   e=None
   for cached in list(bpy.data.images):
    if cached.filepath and Path(bpy.path.abspath(cached.filepath)).resolve()==mask.resolve():bpy.data.images.remove(cached)
   img_mask(mask,w,h,p)
  else:ans[name]=r
  if e:bpy.data.objects.remove(e,do_unlink=True)
 return ans
names=load(master);original=info(names)
if len(args)>4 and args[4]=='preflight':
 r=original['dim_gate'];assert r['passed'] and r['depth_pass'] and r['base_pass']
 assert original['mesh_report']['loose_verts']==0
 (output/'source-preflight.json').write_text(json.dumps({'source_sha256':sha(master),'source':original,'scope':'native dimensional/topology evidence only'},indent=2));print('YORU_SOURCE_PREFLIGHT',output);raise SystemExit(0)
lo,hi=np.array(original['extent']);center=(lo+hi)*.5;width=max(hi[0]-lo[0],hi[1]-lo[1],(hi[2]-lo[2])*.5)*1.18;topwidth=max(hi[0]-lo[0],hi[1]-lo[1])*1.5
views=[
 ('front',(1,0,0),(0,0,1),(0,-1,0),256,512,width,center),
 ('side',(0,1,0),(0,0,1),(1,0,0),256,512,width,center),
 ('top',(1,0,0),(0,1,0),(0,0,1),256,256,topwidth,center),
]
compare(names,views,'reference')
names=load(candidate);before=info(names);post=compare(names,views,'decoded')
# Negative fixture, actual incorrect transform, corrected on same object.
o=bpy.data.objects[names[0]];initial=o.scale.copy();o.scale.x*=1.18;bpy.context.view_layer.update()
bad=info(names);bad_views=compare(names,views,'negative')
o.scale=initial;bpy.context.view_layer.update()
fixed=info(names);fixed_views=compare(names,views,'restored')
assert original['dim_gate']['passed'] and before['dim_gate']['passed'] and before['dim_gate']['depth_pass'] and before['dim_gate']['base_pass']
assert before['mesh_report']==original['mesh_report']
assert all(v['iou']==1 for v in post.values()),post
assert not bad['dim_gate']['passed'] and any(v['iou']<.90 for v in bad_views.values()),bad_views
assert fixed['dim_gate']['passed'] and all(v['iou']==1 for v in fixed_views.values()),fixed_views
out={'native':'Blender '+bpy.app.version_string+' Workbench; unmodified Yoru dim_gate, mesh_report, silhouette_iou','source_sha256':sha(master),'candidate_sha256':sha(candidate),'source':original,'decoded':before,'decoded_views':post,'negative_transform':bad,'negative_views':bad_views,'restored':fixed,'restored_views':fixed_views,'scope':'exact source fidelity only, not full artistic or scene acceptance'}
(output/'native-proof.json').write_text(json.dumps(out,indent=2,default=lambda p: p.tolist()))
print('YORU_NATIVE_PASS',output)
