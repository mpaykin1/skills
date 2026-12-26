"""Actual native old/new protected nonwood face corner positions, normal and UV audit."""
import bpy,os,numpy as np,json
from pathlib import Path
names=['chapel','cottage','gatehouse','workshop','twin-tower','raised-gallery','corner-inn','ruined-abbey'];D={}
for name in names:
 o=next(x for x in bpy.data.objects['ASSET '+name].children_recursive if x.type=='MESH');m=o.data;out={};c=m.color_attributes.get('Color');assert c
 for p in m.polygons:
  k=m.materials[p.material_index].name.removeprefix('T weather ').removeprefix('S weather ').removeprefix('R weather ').removeprefix('Q weather ').split('.')[0]
  if k=='wood':continue
  a=[]
  for vi,li in zip(p.vertices,p.loop_indices):a.append([*m.vertices[vi].co,*m.corner_normals[li].vector,*m.uv_layers.active.data[li].uv,*c.data[li].color_srgb])
  out.setdefault(k,[]).append(a)
 for k,v in out.items():D[name+'|'+k]=np.array(v,dtype=np.float32)
np.savez_compressed('native-protected-'+os.environ['T_MODE']+'.npz',**D);print(os.environ['T_MODE'],len(D),sum(x.shape[0] for x in D.values()))
