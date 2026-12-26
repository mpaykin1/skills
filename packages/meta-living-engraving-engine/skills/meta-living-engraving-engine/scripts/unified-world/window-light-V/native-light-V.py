"""Actual native source-lamp illumination and geometry-preserving shadow pass."""
import bpy,json,hashlib,math,struct,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
s=bpy.context.scene;source=json.load(open('primary-V-light.json'))
names=list(source)
houses={k:next(o for o in bpy.data.objects['ASSET '+k].children_recursive if o.type=='MESH' and not o.name.startswith('U '))for k in names}
def array(cls,attr,n,dtype):
 a=np.empty(n,dtype);cls.foreach_get(attr,a);return a
def mesh_signature(obs):
 h=hashlib.sha256();vcount=fcount=uvcount=ccount=gcount=0
 for o in sorted(obs,key=lambda x:x.name):
  if o.type!='MESH':continue
  m=o.data;h.update(o.name.encode());h.update(struct.pack('<16f',*[x for row in o.matrix_world for x in row]));vcount+=len(m.vertices);fcount+=len(m.polygons);h.update(array(m.vertices,'co',len(m.vertices)*3,np.float32).tobytes());h.update(array(m.loops,'vertex_index',len(m.loops),np.int32).tobytes());h.update(array(m.polygons,'loop_total',len(m.polygons),np.int32).tobytes());h.update(array(m.polygons,'material_index',len(m.polygons),np.int32).tobytes())
  for l in m.uv_layers:
   h.update(l.name.encode());h.update(array(l.data,'uv',len(l.data)*2,np.float32).tobytes());uvcount+=len(l.data)*2
  for l in m.color_attributes:
   if l.data_type=='BYTE_COLOR':h.update(array(l.data,'color_srgb',len(l.data)*4,np.float32).tobytes());ccount+=len(l.data)*4
   elif l.data_type=='FLOAT_COLOR':h.update(array(l.data,'color',len(l.data)*4,np.float32).tobytes());ccount+=len(l.data)*4
  g=m.attributes.get('woodGrain')
  if g and g.data_type=='FLOAT_VECTOR':h.update(array(g.data,'vector',len(g.data)*3,np.float32).tobytes());gcount+=len(g.data)*3
 return {'sha256':h.hexdigest(),'vertices':vcount,'faces':fcount,'uv_components':uvcount,'color_components':ccount,'grain_components':gcount}
def light_signature(obs):
 return {o.name:{'world':[[float(x)for x in row]for row in o.matrix_world],'type':o.data.type,'energy':o.data.energy,'color':list(o.data.color),'shadow_soft_size':getattr(o.data,'shadow_soft_size',None),'size':getattr(o.data,'size',None),'hide_render':o.hide_render}for o in obs if o.type=='LIGHT'}
old=list(s.objects);before=mesh_signature(old);old_lights=light_signature(old);print('OLD',before,'lights',len(old_lights),flush=True)
def cv(p):return Vector((p[0],-p[2],p[1]))
def bvh(o):
 v=[o.matrix_world@x.co for x in o.data.vertices];f=[tuple(x.vertices)for x in o.data.polygons];return BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=.000001)
# Camera-visible material remains original Principled transmission; physical direct-light shadow ray through thin glass approximated straight untinted/tinted pass.
glass=bpy.data.materials['U shared windowGlass'];nodes=glass.node_tree.nodes;links=glass.node_tree.links;out=nodes.get('Material Output');prev=out.inputs['Surface'].links[0].from_socket;path=nodes.new('ShaderNodeLightPath');tr=nodes.new('ShaderNodeBsdfTransparent');tr.inputs['Color'].default_value=(.84,.81,.76,1);mix=nodes.new('ShaderNodeMixShader');links.new(path.outputs['Is Shadow Ray'],mix.inputs[0]);links.new(prev,mix.inputs[1]);links.new(tr.outputs['BSDF'],mix.inputs[2]);links.new(mix.outputs[0],out.inputs['Surface'])
new=[];native_checks=[];receivers=[];dg=bpy.context.evaluated_depsgraph_get()
for name,o in houses.items():
 pane=bpy.data.objects['U '+name+' windowGlass'];opaque=[o]+[bpy.data.objects['U '+name+' '+k]for k in ['windowCurtain','windowReveal','windowInterior']]
 glass_b=bvh(pane);block=[bvh(a)for a in opaque];scale=o.matrix_world.to_scale().x
 for r in source[name]:
  if not r['clear']:continue
  O=o.matrix_world@cv(r['origin']);C=o.matrix_world@cv(r['center']);N=(o.matrix_world.to_3x3()@cv(r['normal'])).normalized();U=(o.matrix_world.to_3x3()@cv([r['normal'][2],0,-r['normal'][0]])).normalized();Y=(o.matrix_world.to_3x3()@Vector((0,0,1))).normalized()
  surface_verified=False
  if r.get('sourceKind')=='emissive rear wall':
   sf=r['sourceFace'];wa=bpy.data.objects['U '+name+' windowInterior'];poly=wa.data.polygons[sf['partStart']+sf['face']];assert len(poly.vertices)==3;point=sum((wa.data.vertices[vi].co*sf['barycentric'][j]for j,vi in enumerate(poly.vertices)),Vector((0,0,0)));assert (point-cv(sf['surface'])).length<2e-6,(name,r['id'],'actual source face');sourcepoint=wa.matrix_world@point;assert (O-sourcepoint-N*.003*scale).length<3e-6;(surface_verified:=True)
  width=r['w']*scale;height=r['h']*scale;radius=max(2.8,min(9,scale*2.4));clip=0;mismatches=[];conservative=[];clear=0;opaque_block=0
  for y in range(1,24,4):
   for x in range(1,24,4):
    P=C+U*((x+.5)/24*2-1)*width+Y*((y+.5)/24*2-1)*height;D=P-O;dist=D.length;D.normalize()
    g,_,_,_=glass_b.ray_cast(O,D,dist-.00001)
    hits=[b.ray_cast(O,D,dist-.00001)[0]for b in block]
    passes=g is not None and all(q is None for q in hits);expected=r['mask'][y*24+x]>0;clip+=1;clear+=passes;opaque_block+=g is not None and not passes
    if passes and not expected and y*24+x in r.get('edgeSafety',[]):conservative.append([x,y])
    elif passes!=expected:mismatches.append({'xy':[x,y],'native':passes,'expected':expected,'glass':list(g)if g is not None else None,'hits':[{'name':ob.name,'point':list(q),'dist':(q-O).length}for ob,q in zip(opaque,hits)if q is not None],'origin':list(O),'target':list(P)})
    if passes:
     q,loc,n,idx,obj,m=s.ray_cast(dg,P+D*.018,D,distance=max(.01,radius-dist))
     if q and obj and obj.type=='MESH':
      lam=max(0,n.dot(-D));dd=(loc-O).length
      if lam>.08 and dd<radius:receivers.append({'family':name,'id':r['id'],'material':obj.data.materials[obj.data.polygons[idx].material_index].name if idx<len(obj.data.polygons)and obj.data.materials else 'unknown','point':list(loc),'normal':list(n),'source':list(O),'dir':list(D),'distance':dd,'lambert':lam,'receiver':obj.name,'score':lam*scale*scale/(dd*dd+.18),'texel':[x,y]})
  native_checks.append({'family':name,'id':r['id'],'sparse_rays':clip,'clear':clear,'opaque_block':opaque_block,'mismatches':mismatches,'conservative_edge_blocks':conservative,'source':list(O),'world_scale':scale,'source_kind':r['sourceKind'],'real_emissive_wall_face_verified':surface_verified})
  light=bpy.data.lights.new('V motivated window '+name+' '+str(r['id']),'POINT');light.color=(1,.48,.19);light.energy=8.0*scale*scale;light.shadow_soft_size=max(.006,(.026 if surface_verified else .014)*scale)
  L=bpy.data.objects.new(light.name,light);s.collection.objects.link(L);L.location=O;L['VwindowFamily']=name;L['VwindowIndex']=r['id'];L['VactualSource']=True;new.append(L)
print('NATIVE optical',len(native_checks),sum(x['sparse_rays']for x in native_checks),'mismatch',sum(len(x['mismatches'])for x in native_checks),'receivers',len(receivers),flush=True)
assert len(new)>20 and receivers
# Independent actual native source visibility must agree with browser mask; no mismatch tolerance.
assert all(not x['mismatches']for x in native_checks),[x for x in native_checks if x['mismatches']]
assert mesh_signature(old)==before and light_signature(old)==old_lights
# deterministic receiver choices across true existing surfaces; choose ground if possible and one stone/wood.
receivers.sort(key=lambda r:-r['score'])
def choose(pred,used):
 q=next((r for r in receivers if pred(r)and (r['family'],r['id'])not in used),None);return q
used=set();chosen=[]
for kind,pred in [('stone',lambda r:('chapel' in r['receiver'] or 'cottage' in r['receiver']) and 'stone' in r['material'].lower()),('ground',lambda r:'terrain' in r['receiver'].lower() or 'rock' in r['receiver'].lower()),('forest',lambda r:'tree' in r['receiver'].lower() or 'root' in r['receiver'].lower())]:
 q=choose(pred,used)
 if q:chosen.append((kind,q));used.add((q['family'],q['id']))
if len(chosen)<2:
 for r in receivers:
  if (r['family'],r['id'])not in used:chosen.append(('receiver'+str(len(chosen)),r));used.add((r['family'],r['id']))
  if len(chosen)>=2:break
chosen=chosen[:2]
Path('native-V-proof.json').write_text(json.dumps({'old_mesh_signature':before,'old_mesh_exact':True,'old_lights_count':len(old_lights),'old_lights_exact':True,'new_lights':len(new),'native_optical_checks':native_checks,'actual_receiver_count':len(receivers),'actual_top_receivers':receivers[:30],'render_receivers':dict(chosen),'glass_camera_material_preserved':True,'glass_shadow_ray_straight_transmission':True,'native_original_world_unchanged_except_light_and_glass_shadow_path':True},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Window-Light-V-native.blend').resolve()),compress=True)
# Render separately using render-native-V.py and pinned actual CPU OIDN.
