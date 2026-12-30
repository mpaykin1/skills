from pathlib import Path
from scipy.spatial.transform import Rotation as R
import numpy as np,json,hashlib
P=Path.cwd();D=P.parent/'time-engine-gauntlet/source-kit/sources';x=json.loads((D/'poses.json').read_text());targets=[]
for name in ['Grip','Pinch Flat']:
 arr=[]
 for d in ['Little','Ring','Middle','Index','Thumb']:
  bones=['Metacarpal','Proximal','Distal'] if d=='Thumb' else ['Proximal','Intermediate','Distal']
  a=[]
  for b in bones:
   k=f'Armature/Skeleton3D:{d}_{b}_L';q=(R.from_quat(x['Default pose'][k]).inv()*R.from_quat(x[name][k])).as_rotvec()*180/np.pi
   a.append(q.tolist())
  arr.append(a)
 targets.append(arr)
r={'source':'GodotVR/godot-xr-tools','commit':'6fc5361db295c12b5e51ee5b9fee09751a4458e7','source_poses':['Default pose','Grip','Pinch Flat'],'pose_assets_sha':{n:hashlib.sha256((D/'official-poses'/f'{n}.res').read_bytes()).hexdigest() for n in ['Default pose','Grip','Pinch Flat']},'rotation_vector_degrees':targets,'mapping':'Relative local quaternion Default^-1*target, dominant signed donor flex Z mapped to each source glove local hinge. Not full quaternion transfer; wrist authored separately.'}
(P/'donor-receipt.json').write_text(json.dumps(r,indent=2))
(P/'xr-donor.mjs').write_text('export const XR_TARGETS='+json.dumps(targets,separators=(',',':'))+';\n')
