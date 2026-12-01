#!/usr/bin/env python3
"""CPU parameterized UFO pilot: shared lathe profile, stack hull, GLB detail meshes."""
import argparse,json,math
from pathlib import Path
import numpy as np
from PIL import Image
import trimesh

# Z-up master profile, ordered bottom to top: radius at every z.
PROFILE=np.array([[-.22,.27],[-.19,.52],[-.12,.83],[-.055,1.00],[.02,1.05],[.075,1.0],[.13,.76],[.18,.38]])
CREAM=[194,184,151,255]; DARK=[65,62,54,255]
# glTF Y-up: (x,y,z) -> (x,z,-y)
AXIS=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]])
def lathe(profile,colors,n=96):
    coords=np.vstack(([profile[0,0],0],profile,[profile[-1,0],0]))
    m=trimesh.creation.revolve(coords[:,[1,0]],sections=n)
    m.visual.face_colors=np.tile(colors,(len(m.faces),1));return m

def detail_scene():
    s=trimesh.Scene()
    def add(name,m,color,pos=None):
        m.visual.face_colors=np.tile(color,(len(m.faces),1))
        if pos is not None:m.apply_translation(pos)
        s.add_geometry(m,node_name=name,geom_name=name)
    # These components touch or sit outside hull, not a second copy of it.
    add('dome',lathe(np.array([[.18,.38],[.23,.34],[.31,.29],[.38,.21],[.42,.04]]),CREAM),[176,171,149,255])
    add('emitter',lathe(np.array([[-.34,.085],[-.30,.13],[-.22,.22]]),DARK),DARK)
    for i in range(12):
        t=i*math.tau/12
        add(f'port_{i:02}',trimesh.creation.icosphere(subdivisions=2,radius=.045),[238,220,174,255],(.98*math.cos(t),.98*math.sin(t),.065))
    return s

def export(scene,path):
    scene=scene.copy();scene.apply_transform(AXIS);path.write_bytes(scene.export(file_type='glb'))

def build(out):
    out=Path(out);out.mkdir(parents=True,exist_ok=False); layers=out/'hull';layers.mkdir()
    n=160; nz=48; extent=2.24; dz=.018; dx=extent/n
    # Fixed symmetric full grid; slice centers expressed in master coordinates.
    zz=(np.arange(nz)+.5-nz/2)*dz; xy=(np.arange(n)+.5-n/2)*dx
    x,y=np.meshgrid(xy,xy[::-1]); radius=np.hypot(x,y); theta=np.arctan2(y,x)
    rng=np.random.default_rng(20261127);grain=rng.normal(0,4,(n,n)); paths=[]
    for k,z in enumerate(zz):
        a=np.zeros((n,n,4),np.uint8)
        if PROFILE[0,0]<=z<=PROFILE[-1,0]:
            r=np.interp(z,PROFILE[:,0],PROFILE[:,1]); mask=radius<=r
            # Fixed local etched material, dark rings and subtle panel seams.
            tone=np.clip(177+grain+9*np.sin(radius*88)+5*np.sin(theta*48+radius*11),80,222)
            edge=(r-radius)<.023; seam=(np.abs(np.sin(theta*12))<.035)&(radius>.36)
            tone=np.where(edge,207,tone);tone=np.where(seam,tone*.62,tone)
            a[...,0]=np.where(mask,tone,0);a[...,1]=np.where(mask,tone*.96,0);a[...,2]=np.where(mask,tone*.80,0);a[...,3]=mask*255
        p=f'{k:03}.png';Image.fromarray(a).save(layers/p);paths.append(p)
    (layers/'stack.json').write_text(json.dumps(dict(layers=paths,spacing=[dx,dx,dz],pivot=[0,0,0],size=256),indent=2))
    detail=detail_scene();export(detail,out/'details.glb');full=detail.copy();full.add_geometry(lathe(PROFILE,CREAM),node_name='hull',geom_name='hull');export(full,out/'full.glb')
    timeline=[dict(t=i/16,translation=[0,0,.045*math.sin(math.tau*i/16)],rotation_euler=[.025*math.sin(math.tau*i/16),.02*math.cos(math.tau*i/16),0]) for i in range(16)]
    (out/'hybrid.json').write_text(json.dumps(dict(asset_id='UFO-01',status='prototype_partial',source='procedural profile, proposed hidden surfaces',axes='master Z-up; glb Y-up',master_to_gltf=AXIS.tolist(),pivot=[0,0,0],lod={'near':{'mesh':'full.glb'},'mid':{'stack':'hull/stack.json','mesh':'details.glb'}},clips={'hover':{'fps':16,'loop':True,'transform_space':'master','frames':timeline}},missing='remaining planned actions; runtime lighting, material and LOD review'),indent=2))
    print(out)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('command',choices=['ufo-prototype']);p.add_argument('output');a=p.parse_args();build(a.output)
