import bpy,json,hashlib,struct,gzip,numpy as np
from pathlib import Path
s=bpy.context.scene
# independent exact byte readback of new scene, original meshes remain untouched.
def array(cls,attr,n,dtype):
 a=np.empty(n,dtype);cls.foreach_get(attr,a);return a
exec('def signature(obs):'+Path('native-window-U.py').read_text().split('def signature(obs):')[1].split('old=list(s.objects)')[0])
proof=json.load(open('native-U-proof.json'));old=[x for x in s.objects if not x.name.startswith('U ')];assert signature(old)==proof['before']
new=[x for x in s.objects if x.name.startswith('U ')];assert len(new)==proof['new_objects'];total=0;checks=[]
for o in new:
 assert o.type=='MESH' and o.parent and o.data.color_attributes['UColor'].data_type=='FLOAT_COLOR'
 assert o.data.uv_layers['UVMap'];total+=len(o.data.polygons)
 assert len(o.data.materials)==1 and o.data.materials[0].name.startswith('U shared')
 _,family,key=o.name.split(' ',2);d=json.loads(gzip.decompress(Path('native-data/'+family+'.json.gz').read_bytes()))['geometry'][key];p=np.asarray(d['p'],np.float32).reshape(-1,3);p=np.stack([p[:,0],-p[:,2],p[:,1]],axis=-1);i=np.asarray(d['i'],np.int32);uv=np.asarray(d['uv'],np.float32).reshape(-1,2);col=np.asarray(d['c'],np.float32).reshape(-1,3);assert np.array_equal(array(o.data.vertices,'co',len(p)*3,np.float32),p.ravel());assert np.array_equal(array(o.data.loops,'vertex_index',len(i),np.int32),i);assert np.array_equal(array(o.data.uv_layers['UVMap'].data,'uv',len(i)*2,np.float32),uv[i].ravel());rgba=np.column_stack((col[i],np.ones(len(i),np.float32)));assert np.array_equal(array(o.data.color_attributes['UColor'].data,'color',len(i)*4,np.float32),rgba.ravel());checks.append({'name':o.name,'faces':len(o.data.polygons),'vertices':len(o.data.vertices),'uv_corners':len(o.data.uv_layers['UVMap'].data),'color_corners':len(o.data.color_attributes['UColor'].data),'positions_indices_uv_color_exact':True})
assert total==sum(v['triangles']for v in proof['houses'].values())
Path('native-U-saved-proof.json').write_text(json.dumps({'protected_exact':True,'before_hash':proof['before'],'new_objects':len(new),'new_triangles':total,'shared_materials':len(set(o.data.materials[0].name for o in new)),'checks':checks},indent=2));print('SAVED READBACK',total,len(new))
