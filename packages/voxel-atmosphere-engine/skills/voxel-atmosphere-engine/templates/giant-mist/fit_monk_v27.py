from pathlib import Path
import json, cv2, numpy as np, math
from compare_subject import measure,summarize,maskof
p=Path(__file__).parent
r=json.loads((p/'monk_ref_descriptor.json').read_text())
seq=[measure(cv2.imread(str(p/f)),(220,665,310,795)) for f in ['v26_monk_0.png','v26_monk_1_5.png','v26_monk_3.png']]
c=summarize(seq); bbox=np.median([v['bbox'] for v in seq],axis=0)
def bounds(m):
    out=[]
    for row in m:
        x=np.flatnonzero(row)
        out.append([x[0],x[-1]+1] if len(x) else [15.5,16.5])
    return np.asarray(out,float)
a,b=bounds(maskof(r['mask'])),bounds(maskof(c['mask']))
# Same measured projected dimensions. Fit left and right edges separately in pixel space.
da=(a-b)*bbox[2]/32
da=cv2.GaussianBlur(da,(1,5),.9)
da=np.clip(da,-2.5,2.5)
# Inverse camera projection: x_cam = ((screenX - W/2) / f) * depth.
eye=np.array([0,2.5,34.]); look=np.array([.15,10.,-5.])
forward=(look-eye);forward/=np.linalg.norm(forward)
right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward)
f=920/(2*math.tan(math.radians(44)/2))
x,z=.60,-12.
ground=.22*math.sin(x*.31+z*.18)+.16*math.cos(z*.49)+.08*math.sin(x*1.28+z*.84)+max(0,abs(x)-7)*.085-.22
origin=np.array([x,ground,z]);scale=1.33
mesh=json.loads((p/'monk_mesh_v26.json').read_text())
v=np.asarray(mesh['position'],dtype=float).reshape(-1,3)
q=v*scale+origin-eye
depth=q@forward
sx=256+f*(q@right)/depth;sy=460-f*(q@up)/depth
row=np.clip((sy-bbox[1])/bbox[3]*64-.5,0,63)
l=np.interp(row,np.arange(64),b[:,0])*bbox[2]/32+bbox[0]
rr=np.interp(row,np.arange(64),b[:,1])*bbox[2]/32+bbox[0]
w=np.clip((sx-l)/np.maximum(rr-l,1),0,1)
delta=(1-w)*np.interp(row,np.arange(64),da[:,0])+w*np.interp(row,np.arange(64),da[:,1])
# Keep original 3D depth and closed topology, smoothly limit changes near invisible ends.
taper=np.clip(v[:,1]/.16,0,1)
v+=((delta*depth/f/scale*taper)[:,None])*right
mesh['position']=v.ravel().tolist()
(p/'monk_mesh_v27.json').write_text(json.dumps(mesh,separators=(',',':')),encoding='utf-8')
s=(p/'scene_v26.js').read_text(encoding='utf-8').replace('monk_mesh_v26.json','monk_mesh_v27.json')
(p/'scene_v27.js').write_text(s,encoding='utf-8')
s=(p/'pack_html_v26.py').read_text(encoding='utf-8').replace('bundle_v26.js','bundle_v27.js').replace('GiantMist_v26.html','GiantMist_v27.html')
(p/'pack_html_v27.py').write_text(s,encoding='utf-8')
print('Reprojected mesh',len(v),'vertices, max displacement',float(np.max(np.abs(delta))),'px')
