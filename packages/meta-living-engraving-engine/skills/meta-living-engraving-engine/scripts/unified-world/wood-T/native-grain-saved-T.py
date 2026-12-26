"""Independent saved native actual wood corners, source-triangle order and grain vectors."""
import bpy,json,gzip,numpy as np,os
from pathlib import Path
from collections import defaultdict,deque
mode=os.environ['T_MODE'];D={};summary=[]
for f in sorted(Path('native-data').glob('*.json.gz')):
 name=f.name.split('.')[0];d=json.loads(gzip.decompress(f.read_bytes()));src=d['base' if mode=='old' else 'new']['wood'];P=np.asarray(src['p'],np.float32).reshape(-1,3)[:,[0,2,1]];P[:,1]*=-1;I=np.asarray(src['i'] if src['i'] is not None else list(range(len(P)))).reshape(-1,3);T=P[I];o=next(x for x in bpy.data.objects['ASSET '+name].children_recursive if x.type=='MESH');m=o.data;c=m.color_attributes.get('Color');assert c and c.data_type=='BYTE_COLOR' and c.domain=='CORNER';g=m.attributes.get('woodGrain') if mode=='new' else None
 if mode=='new':assert g and g.domain=='CORNER' and g.data_type=='FLOAT_VECTOR'
 def key(v):return tuple(sorted(tuple(x) for x in np.rint(np.asarray(v,dtype=np.float64)*1e5).astype(np.int64)))
 polys=[p for p in m.polygons if m.materials[p.material_index].name.removeprefix('T weather ').split('.')[0]=='wood'];assert len(polys)==len(T);mp=defaultdict(deque)
 for p in polys:mp[key([m.vertices[i].co for i in p.vertices])].append(p)
 rows=[];grainError=0.;posError=0.
 for j,tt in enumerate(T):
  p=mp[key(tt)].popleft();op=np.array([m.vertices[i].co for i in p.vertices],dtype=np.float32);a=[]
  for k,v in enumerate(tt):
   ix=int(np.argmin(np.linalg.norm(op-v,axis=1)));li=p.loop_indices[ix];posError=max(posError,float(np.max(np.abs(op[ix]-v))));row=[*op[ix],*m.corner_normals[li].vector,*m.uv_layers.active.data[li].uv,*c.data[li].color_srgb]
   if g:
    G=np.asarray(src['grain'],np.float32).reshape(-1,3)[I[j,k]];actual=np.asarray(g.data[li].vector,np.float32);grainError=max(grainError,float(np.max(np.abs(G-actual))));row.extend(actual)
   a.append(row)
  rows.append(a)
 assert posError==0 and grainError==0,(name,posError,grainError);D[name]=np.asarray(rows,np.float32);summary.append({'family':name,'triangles':len(T),'position_error':posError,'grain_corner_vector_error':grainError,'actual_grain_corner_values':len(T)*9 if g else 0})
np.savez_compressed('saved-wood-'+mode+'.npz',**D);Path('saved-wood-'+mode+'.json').write_text(json.dumps(summary,indent=2));print('ACTUAL SAVED WOOD',mode,len(D),sum(x['triangles'] for x in summary),flush=True)
