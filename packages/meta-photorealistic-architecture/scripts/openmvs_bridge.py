"""OpenMVS v2.3.0 external CLI adapter. Never authorizes geometry fusion."""
import argparse, hashlib, json, os, shutil, subprocess
from pathlib import Path

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def require(p):
    if not p.is_file() or not p.stat().st_size:
        raise RuntimeError(f'Missing output: {p}')
    return p

def executable(name):
    result=shutil.which(name)
    if not result: raise RuntimeError(f'External executable missing: {name}')
    return result

def call(name, *args, cwd, timeout=3600):
    subprocess.run([name,*map(str,args)],check=True,cwd=cwd,timeout=timeout)

def check_flags(exe, flags):
    r=subprocess.run([exe,'--help'],capture_output=True,text=True,timeout=30)
    helptext=r.stdout+r.stderr
    if any(flag not in helptext for flag in flags):
        raise RuntimeError('Unsupported CLI flags: '+exe)

def load_review(path, sfm_path, images, masks=None):
    review=json.loads(require(path).read_text())
    if review.get('sfm_sha256')!=digest(sfm_path) or review.get('baseline_reviewed') is not True or review.get('opaque_masks_reviewed') is not True or not review.get('reviewer'):
        raise RuntimeError('Actual review of baseline and opaque masks is required')
    if review.get('images_sha256')!={p.name:digest(p) for p in images}:
        raise RuntimeError('Review does not match exact images')
    if masks is not None and review.get('masks_sha256')!={p.name:digest(p) for p in masks}:
        raise RuntimeError('Review does not match exact masks')
    return review

def main():
    p=argparse.ArgumentParser()
    p.add_argument('stage',choices=['prepare','densify'])
    p.add_argument('--sfm',type=Path,required=True,help='COLMAP bridge output directory')
    p.add_argument('--images',type=Path,required=True,help='Original frame folder')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--review',type=Path,required=True)
    p.add_argument('--masks',type=Path,help='Reviewed undistorted masks: frame-000000.mask.png; black excluded')
    p.add_argument('--threads',type=int,default=2)
    a=p.parse_args()
    if not 1<=a.threads<=8:p.error('threads 1..8')
    sfm_path=require(a.sfm/'sfm.json')
    sfm=json.loads(sfm_path.read_text())
    if sfm.get('schema')!='meta-architecture/sfm-1' or sfm.get('candidate_for_depth_alignment') is not True:
        raise RuntimeError('No eligible sparse reconstruction')
    names=sorted(sfm['poses'])
    if len(names)<3 or any(Path(n).name!=n or Path(n).suffix.lower()!='.png' for n in names):raise RuntimeError('Unexpected registered image names')
    originals=[require(a.images/n) for n in names]
    out=a.out.resolve(); dense=out/'undistorted'
    if a.stage=='prepare':
        load_review(a.review,sfm_path,originals)
        colmap=executable('colmap')
        model=a.sfm/'sparse'/str(sfm['model'])
        if not model.is_dir():raise RuntimeError('Selected sparse model missing')
        out.mkdir(parents=True,exist_ok=False)
        call(colmap,'image_undistorter','--image_path',a.images.resolve(),'--input_path',model.resolve(),'--output_path',dense,'--output_type','COLMAP',cwd=out)
        for n in names:require(dense/'images'/n)
        (out/'prepared.json').write_text(json.dumps({'sfm_sha256':digest(sfm_path),'originals':{x.name:digest(x) for x in originals},'undistorted':{n:digest(dense/'images'/n) for n in names}},indent=2))
        print('Undistorted images ready; review masks in this exact pixel space before densification.')
        return
    import cv2
    import numpy as np
    import trimesh
    if a.masks is None:p.error('densify requires --masks')
    images=[require(dense/'images'/n) for n in names]
    prepared=json.loads(require(out/'prepared.json').read_text())
    if prepared!={'sfm_sha256':digest(sfm_path),'originals':{x.name:digest(x) for x in originals},'undistorted':{x.name:digest(x) for x in images}}:raise RuntimeError('Prepared image provenance mismatch')
    masks=[require(a.masks/(Path(n).stem+'.mask.png')) for n in names]
    load_review(a.review,sfm_path,images,masks)
    for img,mask in zip(images,masks):
        x=cv2.imread(str(img),0);m=cv2.imread(str(mask),0)
        if x is None or m is None or x.shape!=m.shape or not np.isin(m,[0,255]).all() or not (m==255).any():raise RuntimeError('Invalid mask: '+mask.name)
    interface=executable('InterfaceCOLMAP'); densify=executable('DensifyPointCloud'); mesh=executable('ReconstructMesh')
    check_flags(interface,['--image-folder']);check_flags(densify,['--ignore-mask-label','--mask-path','--archive-type','--number-views-fuse']);check_flags(mesh,['--archive-type'])
    # Use a verified CPU-only OpenMVS build, not a GPU fallback.
    if os.environ.get('META_OPENMVS_CPU_BUILD_VERIFIED')!='1':raise RuntimeError('Verify CPU-only v2.3.0 build provenance first')
    run=out/'mvs';run.mkdir(exist_ok=False)
    call(interface,'-i',dense,'-o',run/'scene.mvs','--image-folder',dense/'images',cwd=run)
    require(run/'scene.mvs')
    call(densify,'-i',run/'scene.mvs','-o',run/'dense.mvs','--mask-path',a.masks.resolve(),'--ignore-mask-label','0','--number-views-fuse','3','--archive-type','2','--max-threads',a.threads,cwd=run)
    require(run/'dense.mvs')
    cloud=trimesh.load(require(run/'dense.ply'),process=False)
    v=np.asarray(cloud.vertices)
    if len(v)<100 or v.ndim!=2 or v.shape[1]!=3 or not np.isfinite(v).all():raise RuntimeError('Invalid or insufficient dense points')
    # Native mesh is a candidate only; meshing may bridge excluded regions.
    call(mesh,'-i',run/'dense.mvs','-o',run/'mesh.mvs','--archive-type','2','--max-threads',a.threads,cwd=run)
    candidate=trimesh.load(require(run/'mesh.ply'),process=False)
    if not isinstance(candidate,trimesh.Trimesh) or not len(candidate.faces) or not np.isfinite(candidate.vertices).all():raise RuntimeError('Invalid mesh candidate')
    colors=getattr(cloud,'colors',None)
    ids=np.linspace(0,len(v)-1,min(len(v),30000),dtype=int)
    preview={'schema':'meta-architecture/dense-preview-1','points':v[ids].tolist(),'colors':np.asarray(colors)[ids,:3].tolist() if colors is not None and len(colors)==len(v) else None,'source_points':len(v),'mesh_faces':len(candidate.faces),'fusion_authorized':False}
    (run/'dense-preview.json').write_text(json.dumps(preview,allow_nan=False))
    print('Dense cloud and unapproved mesh candidate. Compare learned depth, masks and reference before texturing or GLB.')
if __name__=='__main__':main()
