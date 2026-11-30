"""COLMAP 3.13 CPU adapter. Sparse SfM only; no metric or dense mesh claims."""
import argparse,json,shutil,subprocess,math,statistics
from pathlib import Path

def call(bin,*args):
    subprocess.run([bin,*map(str,args)],check=True,timeout=1800)

def read_model(folder):
    images=(folder/'images.txt').read_text().splitlines()
    poses={};i=0
    while i<len(images):
        line=images[i].strip();i+=1
        if not line or line.startswith('#'):continue
        a=line.split(maxsplit=9)
        if len(a)!=10:raise ValueError('Malformed COLMAP image header')
        if i>=len(images):raise ValueError('Missing observations')
        obs=images[i].split();i+=1
        if len(obs)%3:raise ValueError('Malformed image observations')
        q=list(map(float,a[1:5]));t=list(map(float,a[5:8]))
        if not all(map(math.isfinite,q+t)):raise ValueError('Nonfinite pose')
        poses[a[9]]={'image_id':int(a[0]),'q_wxyz':q,'t_xyz':t,'camera_id':int(a[8]),'observations':[{'u':float(obs[j]),'v':float(obs[j+1]),'point_id':int(obs[j+2])} for j in range(0,len(obs),3) if int(obs[j+2])>=0]}
    points={}
    for line in (folder/'points3D.txt').read_text().splitlines():
        if not line.strip() or line.startswith('#'):continue
        a=line.split(); xyz=list(map(float,a[1:4])); err=float(a[7]); track=(len(a)-8)//2
        if len(a)<10 or (len(a)-8)%2 or not all(map(math.isfinite,xyz+[err])):raise ValueError('Malformed 3D point')
        points[int(a[0])]={'xyz':xyz,'rgb':list(map(int,a[4:7])),'error_px':err,'track_length':track}
    cameras={}
    for line in (folder/'cameras.txt').read_text().splitlines():
        if not line.strip() or line.startswith('#'):continue
        a=line.split();cameras[int(a[0])]={'model':a[1],'width':int(a[2]),'height':int(a[3]),'params':list(map(float,a[4:]))}
    return poses,points,cameras

def main():
    p=argparse.ArgumentParser();p.add_argument('--frames',type=Path,required=True,help='overlap.py output directory');p.add_argument('--out',type=Path,required=True);p.add_argument('--masks',type=Path,required=True,help='Reviewed static opaque masks named image.png.png (white usable, black excluded)');p.add_argument('--colmap',default='colmap');a=p.parse_args()
    exe=shutil.which(a.colmap)
    if not exe:raise SystemExit('COLMAP 3.13 CLI missing; install official CPU-capable build')
    version=subprocess.run([exe,'-h'],capture_output=True,text=True,check=True,timeout=20)
    if 'COLMAP 3.13' not in version.stdout+version.stderr:raise SystemExit('Requires verified COLMAP 3.13 CLI')
    import cv2
    data=json.loads((a.frames/'overlap.json').read_text()); images=a.frames/'images'; expected={f['name'] for f in data['frames']}
    if len(expected)<3 or expected!={x.name for x in images.iterdir() if x.is_file()}:raise SystemExit('Image manifest mismatch')
    if not any(e['candidate'] and not e['planar_or_rotation_warning'] for e in data['pairs']):raise SystemExit('No promising non-planar pair; acquire additional views')
    for name in expected:
        im=cv2.imread(str(images/name),0); mask=cv2.imread(str(a.masks/(name+'.png')),0)
        if im is None or mask is None or im.shape!=mask.shape or not ((mask==0)|(mask==255)).all() or not (mask==255).any():raise SystemExit('Missing or invalid reviewed mask: '+name)
    a.out.mkdir(parents=True,exist_ok=False);db=a.out/'database.db'; sparse=a.out/'sparse';sparse.mkdir()
    call(exe,'feature_extractor','--database_path',db,'--image_path',images,'--ImageReader.mask_path',a.masks,'--FeatureExtraction.use_gpu','0','--FeatureExtraction.num_threads','2')
    call(exe,'sequential_matcher','--database_path',db,'--FeatureMatching.use_gpu','0','--FeatureMatching.num_threads','2','--SequentialMatching.overlap','10')
    call(exe,'mapper','--database_path',db,'--image_path',images,'--output_path',sparse,'--Mapper.num_threads','2')
    candidates=[]
    for model in sorted(sparse.iterdir()):
        if not model.is_dir():continue
        dest=a.out/('text-'+model.name);dest.mkdir()
        call(exe,'model_converter','--input_path',model,'--output_path',dest,'--output_type','TXT')
        poses,points,cameras=read_model(dest); candidates.append((poses,points,cameras,model.name))
    if not candidates:raise SystemExit('No registered model')
    poses,points,cameras,model=max(candidates,key=lambda r:(len(r[0]),len(r[1])))
    good=[v for v in points.values() if v['track_length']>=3 and 0<=v['error_px']<=2]
    coverage=len(poses)/len(expected)
    median=statistics.median(v['error_px'] for v in points.values()) if points else None
    eligible=coverage>=.7 and len(good)>=100 and median is not None and median<=2
    result={'schema':'meta-architecture/sfm-1','coordinate_system':'COLMAP world, arbitrary similarity scale; q_wxyz,t_xyz map world to camera','model':model,'coverage':coverage,'median_error_px':median,'good_tracks':len(good),'candidate_for_depth_alignment':eligible,'fusion_authorized':False,'cameras':cameras,'poses':poses,'points':points}
    (a.out/'sfm.json').write_text(json.dumps(result,allow_nan=False))
    if not eligible:raise SystemExit('Sparse model quality below provisional threshold; no fusion')
    print('Sparse candidate only; verify baseline, masks and depth alignment before fusion')
if __name__=='__main__':main()
