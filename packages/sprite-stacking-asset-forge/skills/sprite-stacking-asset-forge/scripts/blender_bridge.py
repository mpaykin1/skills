#!/usr/bin/env python3
"""Blender 4.5 LTS background bridge for an approved authored scene.
Run with Blender, not system Python. No automatic skinning or pose invention.
"""
import argparse, hashlib, json, math, pathlib, struct, sys
from fractions import Fraction
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def require(ok, message):
    if not ok:
        raise ValueError(message)


def safe_id(s):
    require(isinstance(s,str) and s not in ('','.','..') and all(c in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_.-' for c in s),'unsafe id')
    return s


def write(p, data):
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf8')


def digest(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda:f.read(1048576),b''): h.update(chunk)
    return h.hexdigest()


def inspect_glb(path, duration):
    with path.open('rb') as f:
        magic,version,total=struct.unpack('<4sII',f.read(12))
        require(magic==b'glTF' and version==2 and total==path.stat().st_size,'invalid GLB header')
        size,kind=struct.unpack('<I4s',f.read(8))
        require(kind==b'JSON','missing GLB JSON')
        doc=json.loads(f.read(size))
    times=[]
    for animation in doc.get('animations',[]):
        for sampler in animation.get('samplers',[]):
            ac=doc['accessors'][sampler['input']]
            require('min' in ac and 'max' in ac,'animation time bounds missing')
            times.append((ac['min'][0],ac['max'][0]))
    require(times and abs(min(t[0] for t in times))<.002 and abs(max(t[1] for t in times)-duration)<.002,'GLB timeline mismatch; fix authored endpoint or export settings')
    return len(doc['animations'])


def flat_color(mat):
    # This deliberately restricted baker accepts only opaque, constant material
    # colors, never textured or procedural PBR assets. Linear -> sRGB.
    require(mat is not None and not mat.use_nodes,'flat bake requires explicit non-node material; use a texture-aware baker otherwise')
    rgba=np.asarray(mat.diffuse_color,float)
    require(rgba[3]>=.999 and np.isfinite(rgba).all(),'opaque material required')
    c=np.clip(rgba[:3],0,1)
    return np.rint(np.r_[np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055),1]*255).astype(np.uint8)


def sample_mesh(obj,dg,flat=False):
    ev=obj.evaluated_get(dg); mesh=ev.to_mesh()
    try:
        mesh.calc_loop_triangles()
        v=np.array([tuple(ev.matrix_world@p.co) for p in mesh.vertices],dtype=np.float64)
        t=np.array([tuple(p.vertices) for p in mesh.loop_triangles],dtype=np.int32)
        require(v.ndim==2 and t.ndim==2 and len(t)>0 and np.isfinite(v).all(),f'empty or invalid evaluated mesh: {obj.name}')
        color=np.empty((0,4),np.uint8)
        if flat:
            # Closed triangle manifold required for ray parity; reject open surfaces.
            edges=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),axis=1)
            _,counts=np.unique(edges,axis=0,return_counts=True)
            require(np.all(counts==2),f'nonclosed stack mesh: {obj.name}')
            color=np.array([flat_color(mesh.materials[p.material_index]) for p in mesh.loop_triangles],dtype=np.uint8)
        return v,t,color
    finally: ev.to_mesh_clear()


def flat_volume(parts,lo,spacing,shape):
    nz,ny,nx=shape; dx,dy,dz=spacing; hi=lo+np.array([nx,ny,nz])*spacing
    # voxel centers; row 0 corresponds to +Y. World-aligned fixed volume.
    out=np.zeros((nz,ny,nx,4),np.uint8); xs=lo[0]+(np.arange(nx)+.5)*dx
    eps=min(spacing)*1e-5
    for name,(v,t,colors) in parts.items():
        require(np.all(v>=lo-1e-7) and np.all(v<=hi+1e-7),f'pose outside common bounds: {name}')
        bvh=BVHTree.FromPolygons(v.tolist(),t.tolist(),all_triangles=True)
        for iz in range(nz):
            z=lo[2]+(iz+.5)*dz
            for iy in range(ny):
                y=lo[1]+(ny-iy-.5)*dy
                x=lo[0]-dx; hits=[]
                # Use deterministic tiny transverse offset to avoid exact shared edges.
                for _ in range(len(t)+1):
                    hit,normal,index,dist=bvh.ray_cast(Vector((x,y+eps*.137,z+eps*.271)),Vector((1,0,0)),float(hi[0]+dx-x))
                    if hit is None: break
                    hits.append((float(hit.x),index)); x=float(hit.x)+eps
                    if x>=hi[0]+dx: break
                else: raise ValueError('ray traversal did not converge')
                require(len(hits)%2==0,f'ambiguous ray parity: {name}; repair source or use another baker')
                for (a,ia),(b,ib) in zip(hits[::2],hits[1::2]):
                    m=(xs>=a)&(xs<b)
                    if not m.any(): continue
                    require(not np.any(out[iz,iy,m,3]),'overlapping stack parts: require disjoint authoring or union baker')
                    idx=np.flatnonzero(m); left=xs[idx]-a<=b-xs[idx]
                    out[iz,iy,idx[left]]=colors[ia];out[iz,iy,idx[~left]]=colors[ib]
    require(np.any(out[...,3]),'empty baked pose')
    return out


def main():
    p=argparse.ArgumentParser();p.add_argument('--manifest',required=True,type=pathlib.Path);p.add_argument('--config',required=True,type=pathlib.Path);p.add_argument('--out',required=True,type=pathlib.Path)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:]); cfg=json.loads(a.config.read_text()); manifest=json.loads(a.manifest.read_text()); aid=safe_id(cfg['asset_id'])
    src=pathlib.Path(bpy.data.filepath); require(src.is_file() and digest(src)==cfg['source_sha256'],'approved source hash mismatch')
    require(bpy.app.version[:2]==(4,5),'use reviewed Blender 4.5 LTS')
    asset=next(x for x in manifest['assets'] if x['id']==aid)
    require(asset['render_method'] in ('hybrid','rgba_stack'),'route VFX/UI separately')
    scene=bpy.context.scene; require(abs(scene.unit_settings.scale_length-1)<1e-8,'author scene in metres, scale_length=1')
    names=cfg['stack_meshes']; details=cfg.get('detail_meshes',[])
    require(names and len(set(names+details))==len(names+details),'disjoint nonempty stack and detail mesh sets required')
    mesh_names={o.name for o in scene.objects if o.type=='MESH' and not o.hide_render}
    require(mesh_names==set(names+details),'use isolated asset scene, explicit renderable meshes only; exclude rig widgets from render')
    meshes={n:bpy.data.objects[n] for n in names+details}
    if cfg.get('rigify_rig'):
        rig=bpy.data.objects[cfg['rigify_rig']]; require(rig.type=='ARMATURE' and any(b.use_deform and b.name.startswith('DEF-') for b in rig.data.bones),'approved Rigify deform rig required')
        require(any(m.type=='ARMATURE' and m.object==rig for o in meshes.values() for m in o.modifiers),'no rig-bound meshes')
    refinement=None
    if cfg.get('opensubdiv') is not None:
        sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
        from opensubdiv_bridge import Refinement
        refinement=Refinement(cfg['opensubdiv'],meshes,scene)
    specs=asset['clips']; ranges=cfg['ranges'];require(set(ranges)=={c['clip_id'] for c in specs},'exact manifest clip coverage required')
    require(specs,'static-only source use existing static path')
    out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
    bake=cfg.get('flat_bake',False)
    spacing=np.asarray(cfg['spacing'],float);lo=np.asarray(cfg['bounds_min'],float);pivot=np.asarray(cfg['pivot_world'],float);shape=tuple(cfg['shape_zyx'])
    require(spacing.shape==lo.shape==pivot.shape==(3,) and np.isfinite([spacing,lo,pivot]).all() and np.all(spacing>0),'invalid grid')
    require(len(shape)==3 and all(type(x)==int and x>0 for x in shape) and math.prod(shape)<=16_777_216,'invalid grid or memory limit')
    if asset['slice_count'] is not None: require(shape[0]==asset['slice_count'],'slice count mismatch')
    if asset['resolution_px'] is not None: require(list(shape[:0:-1])==asset['resolution_px'],'resolution mismatch')
    if asset['slice_step_world'] is not None: require(np.isclose(spacing[2],asset['slice_step_world']),'slice spacing mismatch')
    # GLB origin is world zero. Require common origin to prevent LOD drift.
    require(np.linalg.norm(pivot)<1e-8,'author common pivot at Blender world origin')
    center=lo+np.array(shape[::-1])*spacing/2
    index={}; geometry={'spacing':spacing.tolist(),'pivot':(pivot-center).tolist(),'source':str(src),'source_sha256':cfg['source_sha256'],'clips':{}}
    for c in specs:
        cid=safe_id(c['clip_id']); n=c['frame_count']; fps=c['fps'];require(type(n)==int and n>0 and fps and math.isclose(n/fps,c['duration_s'],abs_tol=.002),'invalid planner timing')
        start=ranges[cid]['start']; require(type(start)==int and start>=0,'integer start required')
        # Frame n is authored loop closure or final hold. It is GLB endpoint,
        # not an extra stack frame. Scene FPS must already match clip FPS.
        require(ranges[cid].get('authored_fps')==fps,'explicit authored fps must match planner; no implicit retiming')
        rate=Fraction(str(fps)).limit_denominator(1000); require(rate.numerator<=32767,'unsupported fps')
        scene.render.fps=rate.numerator; scene.render.fps_base=float(rate.denominator)
        require(start+n<=scene.frame_end,'authored endpoint outside original range')
        clipdir=out/cid;clipdir.mkdir();frames=[]; volumes=[]
        for i in range(n+1):
            scene.frame_set(start+i)
            if refinement: refinement.check_pose(cid,i)
            dg=bpy.context.evaluated_depsgraph_get();parts={k:sample_mesh(o,dg,bake and k in names) for k,o in meshes.items()}
            if i==0: initial={k:(v.copy(),t.copy()) for k,(v,t,col) in parts.items()}
            if i==n and c['playback']=='loop' and ranges[cid].get('in_place',True):
                require(all(v.shape==initial[k][0].shape and np.array_equal(t,initial[k][1]) and np.max(np.abs(v-initial[k][0]))<=1e-4 for k,(v,t,col) in parts.items()),f'{cid}: authored loop endpoint mismatch')
            snap=clipdir/f'pose-{i:04d}.npz'; arrays={}
            for j,(k,(v,t,col)) in enumerate(parts.items()): arrays.update({f'v{j}':v,f't{j}':t})
            np.savez_compressed(snap,**arrays);frames.append(str(snap.relative_to(out)))
            if bake and i<n:
                volume=flat_volume({k:parts[k] for k in names},lo,spacing,shape);f=clipdir/f'volume-{i:04d}.npy';np.save(f,volume,allow_pickle=False);volumes.append(str(f.relative_to(out)))
        if refinement: refinement.enabled(False)  # preserve base skin and action tracks for GLB
        old=(scene.frame_start,scene.frame_end);scene.frame_start=start;scene.frame_end=start+n
        glb=clipdir/'full.glb';scene.frame_set(start)
        try:
            op=bpy.ops.export_scene.gltf;props=op.get_rna_type().properties
            kw=dict(filepath=str(glb),export_format='GLB',export_animations=True,export_animation_mode='SCENE',export_frame_range=True,export_frame_step=1,export_force_sampling=True,export_anim_slide_to_zero=True,export_yup=True,export_optimize_animation_size=False,use_renderable=True)
            require(all(k in props for k in kw),'unsupported glTF exporter; do not silently drop options')
            require('FINISHED' in op(**kw),'GLB export failed'); tracks=inspect_glb(glb,n/fps)
        finally: scene.frame_start,scene.frame_end=old
        index[cid]={'fps':fps,'frame_count':n,'duration_s':c['duration_s'],'events':c['events'],'playback':c['playback'],'full_glb':str(glb.relative_to(out)),'poses':frames,'endpoint_index':n,'animation_count':tracks}
        if bake: geometry['clips'][cid]={'frames':volumes}
    if refinement:
        geometry['subdiv_recipe_sha256']=refinement.recipe_sha256
        write(out/'opensubdiv.json',refinement.metadata())
    if bake: write(out/'geometry.json',geometry)
    write(out/'blender-motion.json',{'asset_id':aid,'source_sha256':cfg['source_sha256'],'blender_version':bpy.app.version_string,'stack_meshes':names,'detail_meshes':details,'mesh_order':list(meshes),'axes':'Blender world Z-up metres; GLB Y-up','clips':index,'flat_bake':bake,'opensubdiv_recipe_sha256':refinement.recipe_sha256 if refinement else None,'status':'exported_pending_visual_and_physics_review'})
    print('Exported; detailed texture baking, detail GLB, runtime parity and approval remain separate gates.')
if __name__=='__main__': main()
