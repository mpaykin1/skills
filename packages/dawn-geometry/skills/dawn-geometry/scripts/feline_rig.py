"""Blender CPU: generate genuine Rigify cat controls or retarget measured paw targets as a draft."""
import argparse, hashlib, json, math, pathlib, sys
from feline_capture import PAWS, sha, need

def main():
    import bpy
    from mathutils import Vector
    p=argparse.ArgumentParser();p.add_argument('mode',choices=['metarig','retarget']);p.add_argument('config',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);c=json.loads(a.config.read_text());need(not a.out.exists() and a.out.suffix=='.blend','new blend only');need(bpy.app.version[:2]==(4,5),'reviewed Blender 4.5 required')
    if a.mode=='metarig':
        need(c['rigify_install_reviewed'] is True,'reviewed Rigify required');need(not any(o.type=='ARMATURE' for o in bpy.context.scene.objects),'use isolated empty scene');op=bpy.ops.object.armature_cat_metarig_add;need(op.poll(),'official cat metarig unavailable');need('FINISHED' in op(),'cat metarig failed');rig=bpy.context.object;need(rig.type=='ARMATURE','no generated metarig');rig['dawn_feline_draft']=True
    else:
        src=pathlib.Path(bpy.data.filepath);need(sha(src)==c['source_sha256'] and c['rig_reviewed'] is True and c['targets_reviewed'] is True,'approved rig/targets required');target=pathlib.Path(c['targets_file']);need(sha(target)==c['targets_sha256'],'targets mismatch');d=json.loads(target.read_text());need(d['schema']=='dawn-feline-targets-v1' and d['assetId']==c['assetId'] and d['axes']=='blender-z-up-metres','capture identity');rig=bpy.data.objects[c['rig']];need(rig.type=='ARMATURE' and any(b.name.startswith('DEF-') for b in rig.data.bones),'generated Rigify required');scene=bpy.context.scene;need(abs(scene.render.fps/scene.render.fps_base-d['fps'])<1e-6 and abs(scene.unit_settings.scale_length-1)<1e-6,'fps and meter scale');ad=rig.animation_data_create();need(not any(not t.mute for t in ad.nla_tracks) and not ad.use_tweak_mode,'isolate NLA');need(not bpy.data.actions.get(c['action']),'new action only');mp=c['controls'];need(set(mp)=={'pelvis',*(f'{p}_paw' for p in PAWS)} and len(set(mp.values()))==5,'four paw IK controls and pelvis required');
        for b in mp.values():
            pb=rig.pose.bones[b];need(not pb.bone.use_deform and not b.startswith(('DEF-','ORG-','MCH-')) and not any(pb.lock_location),'approved unlocked non-deform IK controls')
        s=float(c['capture_to_character_scale']);need(math.isfinite(s) and .5<=s<=2 and c['root_mode'] in ('world','in_place'),'scale/root mode');scene.frame_set(c['reference_frame']);bpy.context.view_layer.update();base={k:(rig.matrix_world@rig.pose.bones[b].head).copy() for k,b in mp.items()};first=d['frames'][0]['targets'];loc={k:rig.pose.bones[b].location.copy() for k,b in mp.items()};ad.action=None;action=bpy.data.actions.new(c['action']);ad.action=action
        def dep(k):
            n=0;b=rig.pose.bones[mp[k]]
            while b.parent:n+=1;b=b.parent
            return n
        start=c['start_frame'];need(type(start)==int,'start frame');inv=rig.matrix_world.inverted();need(len(d['frames'])>=12,'complete capture')
        for i,f in enumerate(d['frames']):
            need(f['frame']==i and abs(f['t']-i/d['fps'])<1e-6,'timeline mismatch');scene.frame_set(start+i);root=Vector(f['targets']['pelvis'])-Vector(first['pelvis']);root.z=0
            for k in sorted(mp,key=dep):
                pb=rig.pose.bones[mp[k]];pb.location=loc[k];bpy.context.view_layer.update();delta=Vector(f['targets'][k])-Vector(first[k]);goal=base[k]+(delta-(root if c['root_mode']=='in_place' else Vector((0,0,0))))*s;mat=pb.matrix.copy();mat.translation=inv@goal;pb.matrix=mat;bpy.context.view_layer.update();need((rig.matrix_world@pb.head-goal).length<=.015,'IK goal not attained: '+k);pb.keyframe_insert(data_path='location',frame=start+i,group=pb.name)
        scene.frame_start=start;scene.frame_end=start+len(d['frames'])-1;rig['dawn_feline_draft']=True;rig['dawn_feline_capture_sha256']=sha(target)
    bpy.ops.wm.save_as_mainfile(filepath=str(a.out.resolve()));print('DRAFT ONLY: review mesh fit, rotations, spine, scapulae, tail, four paw contacts and NLA before export')
if __name__=='__main__':main()
