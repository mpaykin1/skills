"""Native Blender OpenSubdiv evaluation, bounded depth pose stream and semantic curves.
No changes to source on disk. Blender's compiled backend, not a separate library build.
"""
import hashlib, json, math
import numpy as np

class Refiner:
    def __init__(self, cfg, meshes, frame_count):
        self.meshes=meshes; self.mods={}; self.indices={}; self.frames=[]; self.nframes=frame_count
        self.recipe=cfg; self.levels=cfg['levels']; self.steps=int(cfg.get('curve_steps',4))
        self.shift=float(cfg.get('max_projection_m',.035)); self.limit=int(cfg.get('max_triangles',100000)); self.byte_limit=int(cfg.get('max_bytes',32*1024*1024))
        if not self.levels or not set(self.levels)<=set(meshes) or not 2<=self.steps<=8 or not 0<self.shift<=.1 or not 1<=self.limit<=250000 or not 1<=self.byte_limit<=64*1024*1024: raise ValueError('invalid subdiv recipe')
        if cfg.get('approved_source') is not True: raise ValueError('explicit source authorization required')
        if not any(v>0 for v in self.levels.values()): raise ValueError('no subdivision requested')
        budget=0
        for name,obj in meshes.items():
            lev=self.levels.get(name,0)
            if type(lev) is not int or not 0<=lev<=2: raise ValueError('subdivision level 0..2')
            if lev and any(m.type=='SUBSURF' for m in obj.modifiers): raise ValueError('existing subdivision must be reviewed separately')
            if lev and name in cfg.get('hard_surface_meshes',[]): raise ValueError('hard surfaces preserved at level 0')
            budget+=sum(len(p.vertices) for p in obj.data.polygons)*2*4**lev
        if budget>self.limit: raise ValueError('conservative triangle budget exceeded')
        try:
            for name,lev in self.levels.items():
                if not lev: continue
                obj=meshes[name]; m=obj.modifiers.new('DAWN_OPEN_SUBDIV','SUBSURF'); self.mods[name]=m
                m.subdivision_type='CATMULL_CLARK'; m.levels=lev; m.render_levels=lev; m.show_viewport=False
        except Exception:
            self.close(); raise
    def toggle(self,on):
        import bpy
        for m in self.mods.values(): m.show_viewport=on
        bpy.context.view_layer.update()
    def close(self):
        for name,m in list(self.mods.items()): self.meshes[name].modifiers.remove(m)
        self.mods.clear()
    def sample(self, sem, coarse, xyz):
        import bpy
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        self.toggle(True)
        try:
            dg=bpy.context.evaluated_depsgraph_get(); trees={}; arrays={}; tri_count=0
            for name,obj in self.meshes.items():
                ev=obj.evaluated_get(dg); me=ev.to_mesh()
                try:
                    me.calc_loop_triangles(); pos=np.asarray([xyz(ev.matrix_world@v.co) for v in me.vertices],dtype='<f4'); idx=np.asarray([tuple(t.vertices) for t in me.loop_triangles],dtype='<u4').reshape(-1,3)
                    if not len(pos) or not len(idx) or not np.isfinite(pos).all(): raise ValueError('invalid evaluated depth mesh')
                    tri_count+=len(idx)
                    if name in self.indices and (self.indices[name][0]!=len(pos) or not np.array_equal(self.indices[name][1],idx)): raise ValueError('unstable subdiv topology')
                    self.indices[name]=(len(pos),idx); arrays[name]=pos
                    if name in self.mods: trees[name]=BVHTree.FromPolygons([Vector(v) for v in pos],idx.tolist(),all_triangles=True)
                finally: ev.to_mesh_clear()
            size=sum(p.nbytes*self.nframes+self.indices[n][1].nbytes for n,p in arrays.items())
            if tri_count>self.limit or size>self.byte_limit: raise ValueError('evaluated depth stream budget exceeded')
            edges=[]
            for e in sem:
                name=e['mesh']; i,j=e['vertices']; a,b=np.asarray(coarse[name][i]),np.asarray(coarse[name][j]); n=self.steps if name in trees else 1
                points=[]
                for k in range(n+1):
                    p=a+(b-a)*(k/n)
                    if name in trees:
                        hit,_,_,dist=trees[name].find_nearest(Vector(p),self.shift)
                        if hit is None or dist>self.shift: raise ValueError('semantic edge left approved surface projection radius')
                        p=np.asarray(hit)
                    points.append(p)
                length=float(np.linalg.norm(b-a));
                if length<=1e-8: raise ValueError('degenerate semantic edge')
                for k,(p,q) in enumerate(zip(points,points[1:])):
                    d=float(np.linalg.norm(q-p))
                    if d<1e-8 or d>length/n+2*self.shift: raise ValueError('unstable refined semantic edge')
                    arc0=float(e.get('arc0',0)); arc1=float(e.get('arc1',1))
                    edges.append(dict(a=p.tolist(),b=q.tolist(),strength=float(e.get('strength',1)),arc0=arc0+(arc1-arc0)*k/n,arc1=arc0+(arc1-arc0)*(k+1)/n))
            self.frames.append(arrays); return edges
        finally: self.toggle(False)
    def write(self,out):
        if len(self.frames)!=self.nframes: raise ValueError('incomplete subdiv poses')
        file=out/'depth-poses.bin'; entries=[]
        with file.open('wb') as f:
            for name,(n,idx) in self.indices.items():
                io=f.tell(); f.write(idx.tobytes()); po=f.tell()
                for frame in self.frames: f.write(frame[name].tobytes())
                entries.append(dict(name=name,vertexCount=n,indexCount=idx.size,indexOffset=io,positionOffset=po))
        return dict(file=file.name,byteLength=file.stat().st_size,frameCount=self.nframes,meshes=entries,recipeSha256=hashlib.sha256(json.dumps(self.recipe,sort_keys=True,separators=(',',':')).encode()).hexdigest(),backend='Blender native Catmull-Clark SUBSURF')
