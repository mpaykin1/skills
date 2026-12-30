import bpy,numpy as np,json,hashlib,os,math,sys
from pathlib import Path
P=Path(__file__).resolve().parent;S=Path(sys.argv[sys.argv.index('--')+1]).resolve()
M=json.loads((S/'manifest.json').read_text());sha=lambda a:hashlib.sha256(a).hexdigest();rows=[]
for rec in M[:8]:
 i=rec['i'];p=np.frombuffer((S/f'{i}.p').read_bytes(),'<f4').reshape(-1,3);idx=np.frombuffer((S/f'{i}.i').read_bytes(),'<u4').reshape(-1,3)
 assert len(p)==rec['verts'] and len(idx)==rec['triangles'] and sha(p.tobytes())==rec['positionsSHA'] and sha(idx.tobytes())==rec['indicesSHA']
 # Source world positions, exact topology; Blender native normal computation on authored mesh.
 mesh=bpy.data.meshes.new('source-facade-'+str(i));mesh.from_pydata(p.tolist(),[],idx.tolist());mesh.update()
 pos=np.empty(p.size,np.float32);mesh.vertices.foreach_get('co',pos);assert np.array_equal(pos.reshape(-1,3),p)
 tri=np.empty(idx.size,np.int32);mesh.polygons.foreach_get('vertices',tri);assert np.array_equal(tri.reshape(-1,3),idx)
 normals=np.empty(p.size,np.float32);mesh.vertices.foreach_get('normal',normals);ny=normals.reshape(-1,3)[:,1].astype(float)
 x,y,z=p.T.astype(float);seed=i*3.79+1.3;a=.5+.5*np.sin(x*.38+np.sin(z*.23+seed)*2.4+y*.18);b=.5+.5*np.sin(x*.71+z*.42+np.cos(y*.31+seed)*2.0);c=.5+.5*np.sin(x*1.9+z*.72+y*.58+seed)
 low=np.exp(-np.maximum(0,y)*.1);ledge=np.maximum(0,ny);wall=1-np.minimum(1,np.abs(ny));cl=lambda v:np.clip(v,0,1)
 masks=np.stack([cl((a*.68+b*.32-.31)*1.55)*wall,cl((b*.65+a*.35-.40)*1.65)*(.3+.7*low)*(.35+.65*ledge),cl((a*.38+c*.62-.45)*1.75)*(.5+.5*wall),cl((b*.48+c*.52-.37)*1.65)*(.45+.55*ledge)],axis=1)
 # Native Blender color_srgb storage is explicitly byte-encoded, not assumed linear.
 q=np.rint(masks*255).astype(np.uint8);attr=mesh.color_attributes.new(name='META_WEATHER_MASK',type='BYTE_COLOR',domain='POINT')
 attr.data.foreach_set('color_srgb',(q.astype(np.float32)/255).ravel())
 read=np.empty(q.size,np.float32);attr.data.foreach_get('color_srgb',read)
 back=np.rint(read.reshape(-1,4)*255).astype(np.uint8);assert np.array_equal(q,back)
 rows.append({'district':i,'verts':len(p),'triangles':len(idx),'geometry_exact':True,'attribute':'POINT/BYTE_COLOR/color_srgb','max_raw_byte_error':0,'mask_positive':[int((q[:,j]>12).sum())for j in range(4)],'mask_sha':sha(q.tobytes())})
 (P/'blender-paint-receipt.json').write_text(json.dumps({'blender':bpy.app.version_string,'rows':rows,'scope':'Independent native authoring prototype on original world geometry; Blender-computed normals, not claimed equal to runtime source-normal mask.'},indent=2))
 bpy.data.meshes.remove(mesh)
 print('PASS',i,len(p),len(idx),flush=True)
