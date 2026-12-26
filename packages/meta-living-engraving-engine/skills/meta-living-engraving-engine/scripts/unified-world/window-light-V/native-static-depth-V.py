"""Actual static exterior visibility from native prior approved geometry, per aperture ray."""
import bpy,json,math,hashlib,numpy as np,gzip,base64,os
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get();high=os.environ.get('V_DEPTH_HIGH')=='1';src=json.load(open('primary-V-high-extra.json' if high else 'primary-V-light.json'))
def cv(p):return Vector((p[0],-p[2],p[1]))
result={};proof=[];allraw=bytearray()
for family,rs in src.items():
 o=next(x for x in bpy.data.objects['ASSET '+family].children_recursive if x.type=='MESH'and not x.name.startswith('U '));scale=o.matrix_world.to_scale().x;range_=max(2.8,min(9,scale*2.4));result[family]={}
 for r in rs:
  O=o.matrix_world@cv(r['origin']);C=o.matrix_world@cv(r['center']);N=(o.matrix_world.to_3x3()@cv(r['normal'])).normalized();U=(o.matrix_world.to_3x3()@cv([r['normal'][2],0,-r['normal'][0]])).normalized();Y=(o.matrix_world.to_3x3()@Vector((0,0,1))).normalized();w=r['w']*scale;h=r['h']*scale
  data=np.full((24,24),65535,np.uint16);objects={};hits=0;nearest=range_;farthest=0
  for y in range(24):
   for x in range(24):
    P=C+U*((x+.5)/24*2-1)*w+Y*((y+.5)/24*2-1)*h;D=P-O;d=D.length;D.normalize()
    if d+.012>=range_:continue
    hit,loc,n,i,obj,m=s.ray_cast(dg,P+D*.012,D,distance=range_-d-.012)
    if hit and obj and obj.type=='MESH':
     length=(loc-O).length;data[y,x]=int(max(0,min(65535,round(length/range_*65535))));hits+=1;nearest=min(nearest,length);farthest=max(farthest,length);objects[obj.name]=objects.get(obj.name,0)+1
  raw=data.astype('>u2').tobytes();allraw.extend(raw);key=str(r['id']);result[family][key]=base64.b64encode(raw).decode();proof.append({'family':family,'id':r['id'],'actual_rays':576,'actual_receivers':hits,'objects':objects,'range':range_,'min_hit':nearest if hits else None,'max_hit':farthest if hits else None,'source':list(O),'raw_sha256':hashlib.sha256(raw).hexdigest()})
Path('static-depth-V-high.json' if high else 'static-depth-V.json').write_text(json.dumps(result,separators=(',',':')));Path('static-depth-V-high-proof.json' if high else 'static-depth-V-proof.json').write_text(json.dumps({'records':proof,'all_raw_sha256':hashlib.sha256(allraw).hexdigest(),'actual_total_rays':sum(x['actual_rays']for x in proof),'actual_receiver_hits':sum(x['actual_receivers']for x in proof),'bytes':len(allraw),'static_approximate_webgl_lod_and_foliage':True},indent=2));print('STATIC REAL RAYS',len(proof),sum(x['actual_rays']for x in proof),sum(x['actual_receivers']for x in proof),len(allraw))
