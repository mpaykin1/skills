"""Run in Blender background. Compare imported GLB skeletal world-space poses."""
import bpy, sys, argparse, math, json
from mathutils import Vector
def capture(file, contacts, fps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=file)
    scene=bpy.context.scene
    arms=[o for o in scene.objects if o.type=="ARMATURE"]
    if len(arms)!=1: raise ValueError("Exactly one armature required")
    arm=arms[0]; names=sorted(b.name for b in arm.pose.bones)
    if not set(contacts)<=set(names): raise ValueError("Missing contact bones")
    ad=arm.animation_data
    if not ad: raise ValueError("No animation")
    actions=list(bpy.data.actions)
    if not actions or len({a.name for a in actions})!=len(actions): raise ValueError("Missing or ambiguous clips")
    for tr in ad.nla_tracks: tr.mute=True
    result={}
    rate=scene.render.fps/scene.render.fps_base
    for action in actions:
        ad.action=action
        start,end=map(float,action.frame_range)
        duration=(end-start)/rate
        if duration<0 or duration>600: raise ValueError("Unsupported clip duration")
        count=max(1,math.ceil(duration*fps))
        frames=[]
        for i in range(count+1):
            f=start+(end-start)*i/count
            scene.frame_set(math.floor(f),subframe=f-math.floor(f))
            ev=arm.evaluated_get(bpy.context.evaluated_depsgraph_get())
            poses={}
            for n in names:
                bone=ev.pose.bones[n]; m=ev.matrix_world@bone.matrix
                poses[n]=[list(m.translation),list(m.to_quaternion()),list(m.to_scale()),list(ev.matrix_world@bone.tail)]
            frames.append(poses)
        result[action.name]=(duration,frames)
    return result
def main():
    p=argparse.ArgumentParser()
    p.add_argument("source");p.add_argument("candidate");p.add_argument("--contacts",nargs="+",required=True)
    p.add_argument("--fps",type=int,default=120);p.add_argument("--position",type=float,default=.0001);p.add_argument("--angle",type=float,default=.001)
    a=p.parse_args(sys.argv[sys.argv.index("--")+1:])
    if not 1<=a.fps<=240 or not 0<a.position<=.001 or not 0<a.angle<=.01: p.error("Invalid sampling budget")
    x=capture(a.source,a.contacts,a.fps);y=capture(a.candidate,a.contacts,a.fps)
    if x.keys()!=y.keys(): raise ValueError("Clip mismatch")
    maxima={"position":0,"angle":0,"contact":0,"scale":0}
    for name,(duration,frames) in x.items():
        d,other=y[name]
        if abs(duration-d)>1e-7 or len(frames)!=len(other): raise ValueError("Timeline mismatch")
        for f,g in zip(frames,other):
            if f.keys()!=g.keys(): raise ValueError("Bone mismatch")
            for n,(pos,q,s,tail) in f.items():
                pp,qq,ss,tt=g[n]
                delta=max(math.dist(pos,pp),math.dist(tail,tt))
                angle=2*math.acos(min(1,abs(sum(i*j for i,j in zip(q,qq)))))
                maxima["position"]=max(maxima["position"],delta)
                maxima["angle"]=max(maxima["angle"],angle)
                maxima["scale"]=max(maxima["scale"],math.dist(s,ss))
                if n in a.contacts: maxima["contact"]=max(maxima["contact"],delta)
    if maxima["position"]>a.position or maxima["angle"]>a.angle or maxima["scale"]>a.position: raise RuntimeError(str(maxima))
    print(json.dumps({"status":"sampled_pose_parity","clips":len(x),"fps":a.fps,"maxima":maxima,"publication":"requires solid-motion-guard and visual approval"}))
if __name__=="__main__": main()
