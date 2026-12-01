"""CPU DeepLabCut SuperAnimal + calibrated Anipose bridge. No invented landmarks."""
import argparse, hashlib, json, math, pathlib, re
import numpy as np

PAWS=('front_left','front_right','hind_left','hind_right')
REQUIRED=('nose','neck','pelvis','tail_base',*(f'{p}_{j}' for p in PAWS for j in ('proximal','middle','distal','paw')))
CLIPS=('walk','trot','gallop','accelerate','brake','turn','jump_crouch','jump_takeoff','jump_flight','jump_land','jump_down','ledge_grab','climb','balance','idle')
def need(v,m):
    if not v: raise ValueError(m)
def sha(p):
    h=hashlib.sha256()
    with pathlib.Path(p).open('rb') as f:
        for b in iter(lambda:f.read(1<<20),b''):h.update(b)
    return h.hexdigest()
def checked(root,entry):
    p=(root/entry['file']).resolve();need(p.is_relative_to(root.resolve()) and p.is_file() and sha(p)==entry['sha256'],'file/hash mismatch');return p
def write(p,d):
    with pathlib.Path(p).open('x',encoding='utf8') as f:json.dump(d,f,ensure_ascii=False,allow_nan=False)
def infer(recipe,out):
    c=json.loads(recipe.read_text());need(c['rights_confirmed'] is True and c['single_cat_reviewed'] is True,'authorized single cat required')
    video=checked(recipe.parent,c['video']);pose=checked(recipe.parent,c['pose_checkpoint']);det=checked(recipe.parent,c['detector_checkpoint']);config=checked(recipe.parent,c['model_config']);need(not out.exists(),'new output only')
    import deeplabcut as dlc
    need(dlc.__version__==c['reviewed_dlc_version'],'DLC version mismatch')
    from deeplabcut.modelzoo.video_inference import video_inference_superanimal
    out.mkdir(parents=True)
    video_inference_superanimal(videos=[str(video)],superanimal_name='superanimal_quadruped',model_name='hrnet_w32',detector_name='fasterrcnn_resnet50_fpn_v2',dest_folder=str(out),device='cpu',video_adapt=False,max_individuals=1,batch_size=1,detector_batch_size=1,customized_pose_checkpoint=str(pose),customized_detector_checkpoint=str(det),customized_model_config=str(config),create_labeled_video=True)
    files=sorted(out.glob('*.h5'));need(len(files)==1,'expected one prediction HDF5; inspect actual DLC output')
    write(out/'capture.json',{'schema':'dawn-feline-dlc-v1','video_sha256':sha(video),'pose_sha256':sha(pose),'detector_sha256':sha(det),'config_sha256':sha(config),'dlc_version':dlc.__version__,'prediction':{'file':files[0].name,'sha256':sha(files[0])},'reviewed':False})
def read_points(path, mapping, n):
    import pandas as pd
    d=pd.read_hdf(path);need(len(d)==n and d.index.tolist()==list(range(n)),'exact synchronized frame indices required')
    need(isinstance(d.columns,pd.MultiIndex) and d.columns.nlevels in (3,4),'DLC HDF5 columns')
    prefix={tuple(v[:-2]) for v in d.columns};need(len(prefix)==1,'single individual/scorer required')
    pref=next(iter(prefix));a=[]
    for name in REQUIRED:
        label=mapping[name];cols=[(*pref,label,k) for k in ('x','y','likelihood')];need(all(c in d.columns for c in cols),'missing landmark '+name);a.append(d.loc[:,cols].to_numpy(dtype=float))
    return np.stack(a,axis=1)
def triangulate(recipe,out):
    from aniposelib.cameras import CameraGroup
    c=json.loads(recipe.read_text());root=recipe.parent;need(c['rights_confirmed'] is True and c['sync_reviewed'] is True and c['calibration_reviewed'] is True and c['landmarks_reviewed'] is True,'review required')
    need(c['clip'] in CLIPS and isinstance(c['assetId'],str) and c['assetId'],'asset/clip')
    n=c['frames'];fps=float(c['fps']);need(type(n)==int and 12<=n<=601 and math.isfinite(fps) and 24<=fps<=120,'clip range/fps')
    cal=checked(root,c['calibration']);g=CameraGroup.load(str(cal));names=list(g.get_names());cams=c['cameras'];need(2<=len(names)<=12 and len(names)==len(set(names)) and set(names)==set(cams),'calibrated camera names')
    mapping=c['landmark_map'];need(set(mapping)==set(REQUIRED) and len(set(mapping.values()))==len(REQUIRED),'explicit unique feline landmark map required')
    arr=[];sources={};model_ids=set()
    for name in names:
        e=cams[name];p=checked(root,e['prediction']);meta=checked(root,e['capture']);m=json.loads(meta.read_text());need(m['schema']=='dawn-feline-dlc-v1' and m['prediction']['sha256']==sha(p),'prediction provenance');model_ids.add((m['pose_sha256'],m['detector_sha256'],m['config_sha256'],m['dlc_version']));sources[name]=sha(p);arr.append(read_points(p,mapping,n))
    need(len(model_ids)==1,'same model across cameras')
    a=np.stack(arr);conf=a[...,2];good=np.isfinite(a).all(axis=-1)&(conf>=.8)&(conf<=1);xy=np.where(good[...,None],a[...,:2],np.nan).reshape(len(names),-1,2)
    need(np.all(good.sum(axis=0)>=2),'occluded/low-confidence landmark: recapture; no invented poses')
    p=np.asarray(g.triangulate(xy,progress=False));pred=np.asarray(g.project(p));need(p.shape==(n*len(REQUIRED),3) and pred.shape==xy.shape and np.isfinite(p).all(),'invalid triangulation')
    err=np.linalg.norm(pred-xy,axis=-1)[good.reshape(len(names),-1)];need(np.isfinite(err).all() and np.quantile(err,.95)<=3 and err.max()<=8,'reprojection error; inspect calibration or identity')
    rot=np.asarray(c['camera_to_blender_rotation'],float);offset=np.asarray(c['camera_origin_blender_m'],float);scale=float(c['meters_per_calibration_unit']);need(rot.shape==(3,3) and np.isfinite(rot).all() and np.allclose(rot@rot.T,np.eye(3),atol=1e-6) and np.linalg.det(rot)>.999999 and offset.shape==(3,) and np.isfinite(offset).all() and math.isfinite(scale) and scale>0,'metric proper transform')
    v=(p.reshape(n,len(REQUIRED),3)*scale)@rot.T+offset;ix={k:i for i,k in enumerate(REQUIRED)}
    trunk=np.linalg.norm(v[:,ix['neck']]-v[:,ix['pelvis']],axis=1);need(.12<=np.median(trunk)<=.85,'cat scale mismatch')
    for paw in PAWS:
        for j,k in [('proximal','middle'),('middle','distal'),('distal','paw')]:
            seg=np.linalg.norm(v[:,ix[f'{paw}_{j}']]-v[:,ix[f'{paw}_{k}']],axis=1);med=np.median(seg);need(med>.005 and med<.5 and np.max(np.abs(seg-med))/med<=.25,'unstable limb segment: '+paw)
    write(out,{'schema':'dawn-feline-targets-v1','assetId':c['assetId'],'clip':c['clip'],'fps':fps,'axes':'blender-z-up-metres','sourceRecipeSHA256':sha(recipe),'calibrationSHA256':sha(cal),'predictions':sources,'reprojectionP95Px':float(np.quantile(err,.95)),'frames':[{'frame':i,'t':i/fps,'targets':dict(zip(REQUIRED,v[i].tolist()))} for i in range(n)],'approved':False})
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('mode',choices=['infer','triangulate']);p.add_argument('recipe',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();(infer if a.mode=='infer' else triangulate)(a.recipe.resolve(),a.out.resolve())
