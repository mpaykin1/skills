"""Import a reviewed OpenMVS mesh into Blender, preserving native coordinates.
Run inside Blender 4.5 LTS. Output remains a candidate, not a validated game asset.
"""
import argparse, hashlib, json, math, sys
from pathlib import Path
import bpy

def digest(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def require(p):
    if not p.is_file() or not p.stat().st_size: raise RuntimeError('Missing file: '+str(p))
    return p

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--mesh',type=Path,required=True)
    p.add_argument('--review',type=Path,required=True)
    p.add_argument('--sfm',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    if bpy.app.version[:2]!=(4,5): raise RuntimeError('Requires Blender 4.5 LTS')
    source=require(a.mesh.resolve())
    if source.suffix.lower()!='.ply': raise RuntimeError('Expected native OpenMVS mesh PLY')
    sfm_path=require(a.sfm.resolve())
    sfm=json.loads(sfm_path.read_text())
    r=json.loads(require(a.review.resolve()).read_text())
    if sfm.get('schema')!='meta-architecture/sfm-1' or sfm.get('candidate_for_depth_alignment') is not True:raise RuntimeError('Sparse gate failed')
    if r.get('mesh_sha256')!=digest(source) or r.get('sfm_sha256')!=digest(sfm_path):raise RuntimeError('Review binds a different mesh or SfM revision')
    if not isinstance(r.get('reviewer'),str) or not r['reviewer'].strip() or any(r.get(k) is not True for k in ('opaque_geometry_reviewed','reference_views_reviewed','mask_boundaries_reviewed')):raise RuntimeError('Real geometry review required')
    out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # PLY is already in COLMAP/OpenMVS world. Explicit identity axis mapping.
    bpy.ops.wm.ply_import(filepath=str(source),forward_axis='Y',up_axis='Z',global_scale=1.0,merge_verts=False)
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
    if not objects: raise RuntimeError('PLY contained no mesh')
    scene=bpy.context.scene
    scene.unit_settings.system='NONE'
    scene['meta_scale_status']='arbitrary similarity scale; not metres'
    scene['meta_source_sha256']=digest(source)
    scene['meta_sfm_sha256']=digest(sfm_path)
    scene['meta_review_state']='candidate; no collision or gameplay approval'
    for o in objects:
        m=o.data
        if not len(m.vertices) or not len(m.polygons) or any(not all(math.isfinite(c) for c in v.co) for v in m.vertices):raise RuntimeError('Invalid mesh')
        if m.validate(verbose=False,clean_customdata=False):raise RuntimeError('Importer produced invalid topology; abort, do not silently repair')
        o.name='Observed_Opaque_Candidate_'+o.name
        o['meta_provenance']='OpenMVS reviewed candidate'
        o['meta_collision_authorized']=False
        if len(m.color_attributes):
            attr=m.color_attributes.active_color or m.color_attributes[0]
            mat=bpy.data.materials.new('Source vertex colors - not calibrated PBR')
            mat.use_nodes=True
            shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            color=mat.node_tree.nodes.new('ShaderNodeVertexColor');color.layer_name=attr.name
            mat.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])
            m.materials.append(mat)
            for face in m.polygons:face.material_index=len(m.materials)-1
    # Separate inferred parts; do not create placeholders or guess geometry.
    inferred=bpy.data.collections.new('Inferred_Architecture_Not_Approved');scene.collection.children.link(inferred)
    candidate=out/'architecture-candidate.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(candidate))
    require(candidate)
    # GLB is an inspection candidate only; the editable BLEND and source PLY are preserved.
    glb=out/'architecture-candidate.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_apply=False,export_animations=False,export_extras=True)
    require(glb)
    print('Saved editable candidate; inspect actual reference views before accepting.')
if __name__=='__main__':main()
