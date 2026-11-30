"""Blender 4.5 LTS CPU worker. Authorized .blend with authored Rigify actions.
One invocation per clip. Never edits or saves source. Exports SCENE GLB and
true 3D emissive tube cross-sections around evaluated semantic edges.
The body is the GLB depth geometry, not the emissive tube volume.
"""
import argparse, hashlib, importlib.util, json, math, pathlib, struct, sys, zlib
import numpy as np


def png(path, rgba):
    h,w,_=rgba.shape
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data)&0xffffffff)
    raw=b''.join(b'\0'+r.tobytes() for r in rgba)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(raw,6))+chunk(b'IEND',b''))


def xyz(v):
    return [float(v[0]),float(v[2]),float(-v[1])]


def slice_rgba(edges, y, xs,zs,radius,palette=None):
    # Exact distances to finite 3D segments, not a repeated 2D projection.
    p=np.stack(np.meshgrid(xs,zs,indexing='xy'),axis=-1)
    shape=p.shape[:2]; pts=np.empty((*shape,3),dtype=np.float32)
    pts[...,0]=p[...,0]; pts[...,1]=y; pts[...,2]=p[...,1]
    alpha=np.zeros(shape,np.float32); rgb=np.zeros((*shape,3),np.float32)
    for e in edges:
        a=np.array(e['a'],np.float32); b=np.array(e['b'],np.float32)
        if y<min(a[1],b[1])-radius or y>max(a[1],b[1])+radius: continue
        d=b-a; u=np.clip(np.sum((pts-a)*d,axis=-1)/max(float(d@d),1e-12),0,1)
        dist=np.linalg.norm(pts-a-u[...,None]*d,axis=-1)
        weight=np.maximum(0,1-dist/radius)**2*e['strength']
        arc=e['arc0']+(e['arc1']-e['arc0'])*u
        color=np.stack([np.interp(arc,[0,.55,1],[255,219,121]),np.interp(arc,[0,.55,1],[208,105,84]),np.interp(arc,[0,.55,1],[129,155,192])],axis=-1)
        if palette is not None:
            from dawn_color import arc_srgb8
            color=arc_srgb8(arc,palette)
        rgb=np.where((weight>alpha)[...,None],color,rgb); alpha=np.maximum(alpha,weight)
    return np.concatenate([np.clip(rgb,0,255).astype(np.uint8),np.rint(np.clip(alpha,0,1)*255).astype(np.uint8)[...,None]],axis=-1)


def main():
    import bpy
    ap=argparse.ArgumentParser(); ap.add_argument('--config',required=True); ap.add_argument('--out',required=True); ap.add_argument('--nla-module',required=True); ap.add_argument('--validator-package'); ap.add_argument('--node'); ap.add_argument('--strict-validation',action='store_true')
    a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]); cfg=json.loads(pathlib.Path(a.config).read_text()); out=pathlib.Path(a.out)
    if out.exists(): raise ValueError('output must be new')
    palette=None
    if 'color_profile' in cfg:
        sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
        from dawn_color import load
        palette=load(cfg['color_profile']['file'],cfg['color_profile']['sha256'])
    src=pathlib.Path(bpy.data.filepath); sha=hashlib.sha256(src.read_bytes()).hexdigest()
    if sha!=cfg['source_sha256']: raise ValueError('source hash mismatch')
    module=pathlib.Path(a.nla_module); msha=hashlib.sha256(module.read_bytes()).hexdigest()
    if msha!=cfg['nla_module_sha256']: raise ValueError('NLA composer hash mismatch')
    sp=importlib.util.spec_from_file_location('approved_nla',module); nla=importlib.util.module_from_spec(sp); sp.loader.exec_module(nla)
    rig=bpy.data.objects[cfg['rig']]; scene=bpy.context.scene; spec=cfg['clip']; start,end=spec['start'],spec['end']; loop=bool(spec.get('loop',False))
    if rig.type!='ARMATURE' or not rig.animation_data: raise ValueError('authored rig required')
    if not 1<=end-start<=600: raise ValueError('clip range')
    meshes={name:bpy.data.objects[name] for name in cfg['meshes']}
    for obj in meshes.values():
        if obj.type!='MESH' or not any(m.type=='ARMATURE' and m.object==rig for m in obj.modifiers): raise ValueError('mesh not bound to chosen rig')
    radius=float(cfg.get('radius',.025)); nz=int(cfg.get('slices',32)); tile=int(cfg.get('tile',64)); page_size=1024; stride=tile+4
    if not 0<radius<=.2 or not 8<=nz<=64 or not 32<=tile<=128 or (end-start+1)*nz*tile*tile>80_000_000: raise ValueError('volume budget exceeded')
    sem=cfg['edges']; seen=set()
    if not sem or len(sem)>512: raise ValueError('semantic edge budget')
    for e in sem:
        o=meshes[e['mesh']]; i,j=e['vertices']; key=(o.name,*sorted([i,j]));
        if key in seen or i==j or min(i,j)<0 or max(i,j)>=len(o.data.vertices): raise ValueError('invalid semantic vertex pair')
        seen.add(key)
        if not 0<float(e.get('strength',1))<=1: raise ValueError('invalid strength')
    fps=scene.render.fps/scene.render.fps_base; duration=(end-start)/fps
    if not 0<fps<=120: raise ValueError('fps')
    feline=None; feline_samples=[]; physical=None; physical_samples=[]; physical_audit=None; kinematics=None; kinematic_audit=None
    if cfg.get("feline"):
        if "mocap" in cfg: raise ValueError("human mocap cannot drive feline rig")
        if abs(scene.unit_settings.scale_length-1)>1e-6: raise ValueError("feline meter-scale scene required")
        sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
        from feline_gate import bind, check
        feline=bind(cfg["feline"],sha,cfg["assetId"],rig,spec,fps)
        if not cfg.get("feline_mujoco"): raise ValueError("new feline export requires MuJoCo audit recipe")
        from feline_mujoco import recipe, evaluate
        physical=recipe(cfg["feline_mujoco"],feline,rig)
        if not cfg.get("feline_pinocchio"): raise ValueError("new feline export requires Pinocchio audit recipe")
        import feline_pinocchio as fk
        kinematics=fk.recipe(cfg["feline_pinocchio"],feline,physical)
    mocap=None
    if 'mocap' in cfg:
        sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
        from dawn_mocap import validate_bound
        mocap=validate_bound(cfg['mocap'],sha,cfg['assetId'],cfg['rig'],spec,fps)
    old_range=(scene.frame_start,scene.frame_end); old_frame=scene.frame_current; old_mute=[(t,t.mute) for t in rig.animation_data.nla_tracks]; cleanup=None
    frames=[]; all_points=[]; refiner=None; depth=None
    try:
        for t,_ in old_mute: t.mute=True
        cleanup=nla.compose(rig,spec)
        scene.frame_start=start; scene.frame_end=end
        if cfg.get('subdivision'):
            sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
            from dawn_subdiv import Refiner
            refiner=Refiner(cfg['subdivision'],meshes,end-start+1)
        for f in range(start,end+1):
            scene.frame_set(f); dg=bpy.context.evaluated_depsgraph_get(); posed={}
            if feline:
                er=rig.evaluated_get(dg); feline_samples.append({k:list(er.matrix_world @ er.pose.bones[b].head) for k,b in feline["paw_bones"].items()})
                physical_samples.append({k:list(er.matrix_world @ er.pose.bones[b].head) for k,b in physical["marker_bones"].items()})
            for name,obj in meshes.items():
                ev=obj.evaluated_get(dg); me=ev.to_mesh()
                try:
                    if len(me.vertices)!=len(obj.data.vertices) or [tuple(p.vertices) for p in me.polygons]!=[tuple(p.vertices) for p in obj.data.polygons]: raise ValueError('topology changed; semantic index not safe')
                    posed[name]=[xyz(ev.matrix_world@v.co) for v in me.vertices]
                finally: ev.to_mesh_clear()
            edges=[]
            for e in sem:
                i,j=e['vertices']; p,q=posed[e['mesh']][i],posed[e['mesh']][j]
                edges.append(dict(a=p,b=q,strength=float(e.get('strength',1)),arc0=float(e.get('arc0',0)),arc1=float(e.get('arc1',1))))
                all_points.extend([p,q])
            if refiner:
                edges=refiner.sample(sem,posed,xyz)
                if len(edges)>4096: raise ValueError('refined edge budget exceeded')
                all_points.extend(p for e in edges for p in (e['a'],e['b']))
            frames.append(dict(t=(f-start)/fps,edges=edges,slices=[]))
        if feline:
            check(feline,feline_samples)
            physical_audit=evaluate(physical,feline,physical_samples)
            kinematic_audit=fk.evaluate(kinematics,feline,physical_samples)
        # Export all evaluated constraints/NLA in one scene animation, not independent layers.
        out.mkdir(parents=True); scene.frame_set(start)
        if refiner:
            depth=refiner.write(out); refiner.close()
        bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True)
        for obj in meshes.values(): obj.select_set(True)
        bpy.context.view_layer.objects.active=rig
        result=bpy.ops.export_scene.gltf(filepath=str(out/'model.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='SCENE',export_frame_range=True,export_frame_step=1,export_force_sampling=True,export_def_bones=True,export_optimize_animation_size=False,export_yup=True,export_anim_slide_to_zero=True)
        if 'FINISHED' not in result or not (out/'model.glb').is_file(): raise RuntimeError('GLB export failed')
    finally:
        if refiner: refiner.close()
        if cleanup: cleanup()
        for t,mute in old_mute:t.mute=mute
        scene.frame_start,scene.frame_end=old_range; scene.frame_set(old_frame)
    # Validate the actual export before any complete manifest is written.
    sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
    from dawn_validate import validate, compact
    gltf_validation=compact(validate(out/'model.glb',a.validator_package,a.node,a.strict_validation))
    bounds=np.array(all_points); lo=bounds.min(axis=0)-radius; hi=bounds.max(axis=0)+radius
    # Prevent anisotropic undersampling silently hiding tubes.
    if max((hi[0]-lo[0])/tile,(hi[2]-lo[2])/tile,(hi[1]-lo[1])/nz)>radius: raise ValueError('increase tile/slices or explicitly author wider emissive volume')
    xs=lo[0]+(np.arange(tile)+.5)*(hi[0]-lo[0])/tile; zs=lo[2]+(np.arange(tile)+.5)*(hi[2]-lo[2])/tile; ys=lo[1]+(np.arange(nz)+.5)*(hi[1]-lo[1])/nz
    pages=[]; page=np.zeros((page_size,page_size,4),np.uint8); per=page_size//stride; count=0
    def flush():
        name=f'slices-{len(pages)}.png'; png(out/name,page); pages.append(dict(file=name,width=page_size,height=page_size)); page.fill(0)
    for frame in frames:
        for y in ys:
            im=slice_rgba(frame['edges'],float(y),xs,zs,radius,palette)
            if not im[...,3].any(): continue
            slot=count%(per*per)
            if count and not slot: flush()
            x=(slot%per)*stride+2; z=(slot//per)*stride+2
            page[z:z+tile,x:x+tile]=im
            frame['slices'].append(dict(y=float(y),page=len(pages),rect=[x,z,tile,tile],xzBounds=[float(lo[0]),float(lo[2]),float(hi[0]),float(hi[2])]))
            count+=1
        if not frame['slices']: raise ValueError('empty emissive frame')
    if count:flush()
    events=[]
    for event in spec.get('events',[]):
        f=event['frame'];
        if not start<=f<=end:raise ValueError('event outside clip')
        events.append({**event,'t':(f-start)/fps})
    # End frame remains for GLB endpoint; looping runtime excludes t==duration.
    manifest=dict(version=1,assetId=cfg['assetId'],source_sha256=sha,layer_recipe_sha256=hashlib.sha256(json.dumps(spec,sort_keys=True,separators=(',',':')).encode()).hexdigest(),nla_module_sha256=msha,units='meters',up='Y',axes='right-handed',pivot=[0,0,0],bounds=dict(min=lo.tolist(),max=hi.tolist()),mesh='model.glb',atlasPages=pages,volumeKind='semantic-edge-emissive-tubes',clips=[dict(name=spec['name'],fps=fps,duration=duration,loop=loop,frames=frames,events=events)])
    manifest['gltfValidation']=gltf_validation
    if depth: manifest['depthPoses']=depth
    if mocap: manifest['mocap']=mocap
    if feline:
        manifest['feline']=check(feline,feline_samples)
        manifest['feline']['physicsAudit']=physical_audit
        manifest['feline']['kinematicAudit']=kinematic_audit
    if palette is not None:
        manifest['colorProfileSha256']=cfg['color_profile']['sha256']
        manifest['atlasColorSpace']='srgb'
    (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':main()
