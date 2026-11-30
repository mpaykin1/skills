"""FreeMoCap -> existing approved capture/IK bridges -> reviewed Dawn bake config.
No capture synthesis, no automatic approval, no source overwrite.
"""
import argparse, hashlib, json, math, re, subprocess, sys
from pathlib import Path


def sha(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def digest(obj):
    return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()


def need(ok,msg):
    if not ok: raise ValueError(msg)


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def write(path,obj):
    with Path(path).open('x',encoding='utf-8') as f:
        json.dump(obj,f,ensure_ascii=False,allow_nan=False,indent=2)


def checked(path,expected):
    p=Path(path).resolve(strict=True)
    need(p.is_file() and sha(p)==expected, f'approved SHA256 mismatch: {p.name}')
    return p


def validate_targets(d):
    need(d['schema']=='freemocap-control-targets-v1' and d['axes']=='blender-z-up-metres','target schema/axes')
    fps=d['fps']; frames=d['frames']; need(isinstance(fps,(int,float)) and 10<=fps<=120 and 12<=len(frames)<=601,'capture fps or Dawn clip budget')
    required={'hip','left_ankle','right_ankle','left_wrist','right_wrist'}
    for i,f in enumerate(frames):
        need(f['frame']==i and abs(f['time']-i/fps)<1e-6 and required<=f['targets'].keys(),'incomplete target timeline')
        for p in f['targets'].values():
            need(len(p)==3 and all(isinstance(v,(float,int)) and math.isfinite(v) for v in p),'nonfinite target')
    return fps,len(frames)


def prepare(a):
    c=read(a.capture_config); r=read(a.retarget_config); h=read(a.bridge_hashes)
    body=checked(a.body,c['source_sha256']); source=checked(a.source,r['source_sha256'])
    prep=checked(a.prepare_bridge,h['prepare_capture']); ret=checked(a.retarget_bridge,h['retarget_ik'])
    need(c['rights_confirmed'] is True and c['hero_id']==r['hero_id'] and r['ik_mode_reviewed'] is True,'approved capture and rig mapping required')
    need(r['root_mode'] in ('world','in_place'),'explicit root mode')
    need(type(c['start']) is int and type(c['end']) is int and 12<=c['end']-c['start']+1<=601,'split long captures into reviewed clips')
    out=Path(a.out).resolve(); out.mkdir(parents=True,exist_ok=False)
    targets=out/'targets.json'; draft=out/'ik-draft.blend'; rc=out/'retarget-bound.json'
    subprocess.run([sys.executable,str(prep),str(body),str(Path(a.capture_config).resolve()),str(targets)],check=True)
    d=read(targets); fps,n=validate_targets(d)
    need(d['capture_sha256']==c['source_sha256'] and d['hero_id']==c['hero_id'] and d['clip']==c['clip'],'capture identity mismatch')
    r['targets_sha256']=sha(targets); write(rc,r)
    subprocess.run([a.blender,'--background',str(source),'--python-exit-code','1','--python',str(ret),'--','--capture',str(targets),'--config',str(rc),'--out',str(draft)],check=True)
    need(draft.is_file() and draft.stat().st_size>0,'retarget output missing')
    write(out/'draft.json',dict(schema='dawn-mocap-draft-v1',hero_id=c['hero_id'],clip=c['clip'],capture_sha256=d['capture_sha256'],parent_sha256=sha(source),targets_sha256=sha(targets),draft_sha256=sha(draft),prepare_bridge_sha256=h['prepare_capture'],retarget_bridge_sha256=h['retarget_ik'],retarget_config_sha256=sha(rc),fps=fps,frame_count=n,root_mode=r['root_mode'],start_frame=r['start_frame'],rig=r['rig'],draft_action=r['action'],interpolated_marker_frames=d['interpolated_marker_frames']))


def validate_bound(meta,source_sha,asset,rig,clip,fps):
    need(meta['schema']=='dawn-mocap-reviewed-v1' and meta['hero_id']==asset and meta['rig']==rig,'mocap identity mismatch')
    need(meta['approved_blend_sha256']==source_sha and meta['clip_recipe_sha256']==digest(clip),'reviewed blend/clip mismatch')
    need(meta['clip']==clip['name'] and meta['start_frame']==clip['start'] and meta['frame_count']==clip['end']-clip['start']+1 and abs(meta['fps']-fps)<.001,'mocap timeline mismatch')
    need(meta['root_mode'] in ('world','in_place') and meta['reviewed'] is True,'mocap review required')
    for k in ('capture_sha256','parent_sha256','targets_sha256','draft_sha256','review_sha256','prepare_bridge_sha256','retarget_bridge_sha256'):
        need(isinstance(meta[k],str) and re.fullmatch('[0-9a-f]{64}',meta[k]),f'invalid provenance: {k}')
    return meta


def bind(a):
    folder=Path(a.draft_dir); d=read(folder/'draft.json'); r=read(a.review); cfg=read(a.bake_config)
    need(d['schema']=='dawn-mocap-draft-v1','draft schema')
    targets=checked(folder/'targets.json',d['targets_sha256']); checked(folder/'ik-draft.blend',d['draft_sha256']); checked(folder/'retarget-bound.json',d['retarget_config_sha256'])
    data=read(targets); fps,n=validate_targets(data)
    need(data['capture_sha256']==d['capture_sha256'] and data['hero_id']==d['hero_id'] and data['clip']==d['clip'] and n==d['frame_count'] and fps==d['fps'],'draft mismatch')
    blend=checked(a.approved_blend,r['approved_blend_sha256']); clip=cfg['clip']
    need(r['draft_sha256']==d['draft_sha256'] and r['targets_sha256']==d['targets_sha256'] and r['clip_recipe_sha256']==digest(clip),'review not bound to this clip')
    need(all(r.get(k) is True for k in ('owner_approved','contacts_reviewed','rotations_reviewed','root_motion_reviewed','events_reviewed','identity_reviewed')),'explicit post-IK review missing')
    need(cfg['source_sha256']==sha(blend) and cfg['assetId']==d['hero_id'] and cfg['rig']==d['rig'],'bake source mismatch')
    meta={k:v for k,v in d.items() if k!='schema'}
    meta.update(schema='dawn-mocap-reviewed-v1',approved_blend_sha256=sha(blend),clip_recipe_sha256=digest(clip),review_sha256=sha(a.review),reviewed=True)
    cfg['mocap']=validate_bound(meta,sha(blend),cfg['assetId'],cfg['rig'],clip,fps)
    write(a.out,cfg)


def main():
    p=argparse.ArgumentParser(); subs=p.add_subparsers(dest='mode',required=True)
    q=subs.add_parser('prepare')
    for k in ('body','capture-config','source','retarget-config','bridge-hashes','prepare-bridge','retarget-bridge','out'): q.add_argument('--'+k,required=True)
    q.add_argument('--blender',default='blender'); q.set_defaults(run=prepare)
    q=subs.add_parser('bind')
    for k in ('draft-dir','approved-blend','review','bake-config','out'): q.add_argument('--'+k,required=True)
    q.set_defaults(run=bind); a=p.parse_args(); a.run(a)

if __name__=='__main__': main()
