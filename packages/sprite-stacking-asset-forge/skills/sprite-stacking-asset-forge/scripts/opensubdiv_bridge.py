"""Blender 4.5 native OpenSubdiv integration; transient evaluated refinement.
Does not apply modifiers to a rigged mesh or mutate the approved .blend.
"""
import hashlib, json, math
import bpy
import numpy as np


def require(ok, message):
    if not ok: raise ValueError(message)


class Refinement:
    def __init__(self, policy, meshes, scene):
        self.policy = policy
        self.meshes = meshes
        self.scene = scene
        self.mods = {}
        self.frames = []
        self.limit = policy['max_total_triangles']
        self.tolerance = float(policy['max_bounds_shift_m'])
        require(type(self.limit) is int and 0 < self.limit <= 2_000_000, 'invalid triangle budget')
        require(math.isfinite(self.tolerance) and 0 < self.tolerance <= .05, 'invalid bounds tolerance')
        require(policy.get('approved_source') is True, 'approved true 3D source required')
        require(scene.unit_settings.system == 'METRIC' and abs(scene.unit_settings.scale_length-1)<1e-8, 'metre units required')
        plans=policy['meshes']
        require(set(plans)==set(meshes), 'explicit subdivision policy required for every render mesh')
        self.anchors=[o for o in scene.objects if o.type in ('ARMATURE','EMPTY')]
        for name, obj in meshes.items():
            spec=plans[name]; level=spec['levels']; role=spec['role']
            require(type(level) is int and level in (0,1,2), 'levels must be 0–2')
            require(role in ('organic','cloth','smooth_shell','stone','architecture','hard_detail','glass','protected'), 'unknown mesh role')
            require(not obj.library and not obj.data.library and not obj.override_library,'only local editable mesh copies supported')
            require(not any(m.type=='SUBSURF' for m in obj.modifiers), f'{name}: existing subdivision requires separate reviewed path')
            if not level: continue
            require(role!='protected',f'{name}: protected mesh cannot be refined')
            if role in ('architecture','hard_detail','glass','stone'):
                crease=obj.data.attributes.get('crease_edge')
                require(spec.get('approved_hard_edges') is True and crease is not None and crease.domain=='EDGE' and any(a.value>=.99 for a in crease.data),f'{name}: reviewed edge creases required; otherwise level 0')
            mod=obj.modifiers.new('META_OpenSubdiv','SUBSURF')
            mod.show_viewport=False;mod.show_render=False
            mod.subdivision_type='CATMULL_CLARK';mod.levels=level;mod.render_levels=level
            mod.quality=4;mod.use_creases=True;mod.uv_smooth='PRESERVE_BOUNDARIES';mod.boundary_smooth='PRESERVE_CORNERS'
            self.mods[name]=mod
        require(self.mods,'no actual subdivision requested; use ordinary bridge')
        self.recipe_sha256=hashlib.sha256(json.dumps(policy,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()

    def enabled(self, value):
        for m in self.mods.values(): m.show_viewport=value; m.show_render=value
        bpy.context.view_layer.update()

    def snapshot(self):
        dg=bpy.context.evaluated_depsgraph_get(); records={}; anchors={}
        for name,obj in self.meshes.items():
            ev=obj.evaluated_get(dg); me=ev.to_mesh()
            try:
                require(len(me.vertices)>0,f'{name}: empty mesh')
                me.calc_loop_triangles()
                coords=np.array([tuple(ev.matrix_world@v.co) for v in me.vertices],dtype=float)
                require(np.isfinite(coords).all(),f'{name}: invalid vertex')
                records[name]={'triangles':len(me.loop_triangles),'corners':sum(len(p.vertices) for p in me.polygons),'min':coords.min(axis=0).tolist(),'max':coords.max(axis=0).tolist()}
                anchors['mesh:'+name]=np.array(ev.matrix_world,dtype=float)
            finally: ev.to_mesh_clear()
        for o in self.anchors:
            ev=o.evaluated_get(dg);anchors['object:'+o.name]=np.array(ev.matrix_world,dtype=float)
            if o.type=='ARMATURE':
                for b in ev.pose.bones: anchors['bone:'+o.name+':'+b.name]=np.array(ev.matrix_world@b.matrix,dtype=float)
        require(all(np.isfinite(x).all() for x in anchors.values()),'nonfinite anchor')
        return records,anchors

    def check_pose(self, clip, frame):
        self.enabled(False); before,a=self.snapshot()
        projected=0
        for name,v in before.items():
            level=self.policy['meshes'][name]['levels']
            projected += 2*v['corners']*4**(level-1) if level else v['triangles']
        require(projected<=self.limit,f'{clip}:{frame}: estimated subdivision budget exceeded')
        self.enabled(True)
        try:
            after,b=self.snapshot()
            require(sum(v['triangles'] for v in after.values())<=self.limit,f'{clip}:{frame}: evaluated budget exceeded')
            require(set(a)==set(b) and all(np.max(np.abs(a[k]-b[k]))<=1e-5 for k in a),f'{clip}:{frame}: bone/socket/transform changed')
            drift=max(abs(x-y) for name in before for key in ('min','max') for x,y in zip(before[name][key],after[name][key]))
            require(drift<=self.tolerance,f'{clip}:{frame}: extent drift {drift:.6f} m')
            self.frames.append({'clip_id':clip,'frame':frame,'triangles_before':sum(v['triangles'] for v in before.values()),'triangles_after':sum(v['triangles'] for v in after.values()),'max_bounds_shift_m':drift})
        except Exception:
            self.enabled(False);raise
        # Keep refined evaluated geometry enabled for the existing bridge's pose extraction.

    def metadata(self):
        return {'backend':'Blender native SUBSURF / OpenSubdiv','recipe_sha256':self.recipe_sha256,'policy':self.policy,'frames':self.frames,'glb_representation':'unrefined rigged baseline; detail bake and visual parity pending','visual_approved':False}
