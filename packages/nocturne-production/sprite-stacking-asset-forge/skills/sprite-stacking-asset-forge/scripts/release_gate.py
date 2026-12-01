#!/usr/bin/env python3
"""Fail-closed preflight for final HTML. Verifies files and review bindings, not artistic truth.
Run: python release_gate.py MANIFEST REVIEW ROOT [--build COMMAND ...]
The optional trusted local builder is executed only after successful preflight.
"""
import argparse, hashlib, json, math, re, struct, subprocess, sys
from pathlib import Path
from jsonschema import validate
from PIL import Image
BASE=Path(__file__).resolve().parents[1]
WEIGHTS={'silhouette':15,'proportions':10,'forms':10,'details':10,'materials':10,'motion':15,'palette':10,'style':10,'readability':5,'identity':5}
MODEL_IDS={f'UFO-{i:02}' for i in range(1,5)}|{f'NPC-{i:02}' for i in range(1,4)}|{f'CITY-{i:02}' for i in range(1,23)}|{'VEH-01','FX-06'}
# CITY-12 includes physical sign hardware; use hybrid there as well. Its text/light may be shader/UI.
CHECKS={'timing','phases','loop_or_end','transitions','contacts','jitter','jerks','event_sync','views','visual_motion','physics','source_identity'}
HYBRID_CHECKS={'stack_glb_parity','solid_motion','no_duplicate_geometry','materials','pivot_scale'}

def need(ok,msg):
    if not ok: raise ValueError(msg)
def digest(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def read(p): return json.loads(p.read_text(encoding='utf8'))
def canon(x): return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def file(root,ref):
    need(isinstance(ref,dict) and isinstance(ref.get('path'),str),'missing file reference')
    p=(root/ref['path']).resolve();need(p.is_relative_to(root) and p.is_file() and p.stat().st_size>0,'missing or unsafe file: '+str(ref.get('path')))
    need(digest(p)==ref.get('sha256'),'changed file: '+ref['path']);return p
def files(root,refs):
    need(isinstance(refs,list) and refs,'no files');return [file(root,x) for x in refs]
def number(x): return type(x) in (int,float) and math.isfinite(x)
def review_checks(checks,required,root,label):
    need(isinstance(checks,dict) and required<=checks.keys(),label+': checks missing')
    for k in required:
        c=checks[k]; status=c.get('status');need(status in ('pass','not_applicable'),label+': '+k+' failed or unchecked')
        need(isinstance(c.get('reason'),str) and c['reason'].strip(),label+': '+k+' requires reason')
        if status=='not_applicable':
            need(k in {'contacts','loop_or_end','transitions','physics','solid_motion'},label+': mandatory check cannot be N/A: '+k)
        files(root,c.get('records'))
def glb(p,animated):
    with p.open('rb') as f:
        need(len(h:=f.read(12))==12,'truncated GLB');magic,v,n=struct.unpack('<4sII',h);need(magic==b'glTF' and v==2 and n==p.stat().st_size,'bad GLB');s,k=struct.unpack('<I4s',f.read(8));need(k==b'JSON' and 0<s<=n-20,'bad GLB JSON');d=json.loads(f.read(s))
    need(any(m.get('primitives') for m in d.get('meshes',[])),'GLB has no meshes')
    if animated: need(any(a.get('channels') for a in d.get('animations',[])),'GLB has no animation channels')
def stack(root,ref,asset):
    p=file(root,ref);d=read(p);ls=d.get('layers');need(isinstance(ls,list) and len(ls)>1 and len(ls)==len(set(ls)),'invalid stack layer list')
    if asset.get('slice_count') is not None: need(len(ls)==asset['slice_count'],'slice count mismatch')
    for k in ('spacing','pivot'):
        v=d.get(k);need(isinstance(v,list) and len(v)==3 and all(number(x) and (k!='spacing' or x>0) for x in v),'bad stack '+k)
    # Layer hashes are bound by a separate immutable layer list in every stack reference.
    declared=ref.get('layer_files');need(isinstance(declared,list) and len(declared)==len(ls),'missing layer hashes')
    shape=None; nonempty=0; hashes=set()
    for name,lf in zip(ls,declared):
        q=file(root,lf);need(q==(p.parent/name).resolve(),'stack layer path mismatch')
        with Image.open(q) as im:
            need(im.format=='PNG' and im.mode=='RGBA','layer must be RGBA PNG');need(shape is None or im.size==shape,'inconsistent slices');shape=im.size
            if im.getchannel('A').getbbox(): nonempty+=1;hashes.add(lf['sha256'])
    need(nonempty>=2 and len(hashes)>=2,'empty, flat or repeated-only stack')
    if asset.get('resolution_px') is not None: need(list(shape)==asset['resolution_px'],'slice resolution mismatch')
    return (tuple(d['spacing']),tuple(d['pivot']),shape,len(ls))
def preflight(manifest,ledger,root,profile=None):
    validate(manifest,read(BASE/'references/asset-manifest.schema.json'))
    if profile is None:
        rows={m.group(1):m.group(0) for m in re.finditer(r'^\| ([A-Z]+-\d+) \|.*$',(BASE/'references/ufo-city-inventory.md').read_text(),re.M)}
        need(len(rows)==51,'NOCTURNE inventory changed; review requirements before release')
        models=MODEL_IDS
    else:
        from world_cycle import validate_profile
        validate_profile(manifest,profile,root)
        need(ledger.get('profile_sha256')==canon(profile),'review not bound to project profile')
        inv=file(root,profile['inventory'])
        if inv.suffix.lower()=='.json':
            rows=read(inv);need(isinstance(rows,dict) and all(isinstance(x,str) and x.strip() for x in rows.values()),'inventory JSON must map exact IDs to specification text')
        else:
            pairs=[(m.group(1),m.group(0)) for m in re.finditer(r'^\| ([A-Za-z0-9_.-]+) \|.*$',inv.read_text(),re.M)];rows=dict(pairs);need(len(rows)==len(pairs),'duplicate inventory row')
        need(set(rows)==set(profile['roles']),'inventory rows must cover exact project profile')
        models=set(profile['physical_models'])
    assets={a['id']:a for a in manifest['assets']};need(len(assets)==len(manifest['assets']) and rows.keys()<=assets.keys(),'missing/duplicate inventory asset')
    need(not manifest['gaps'],'manifest has unresolved gaps')
    need(ledger.get('manifest_sha256')==canon(manifest),'review is not bound to this manifest')
    approved=ledger.get('assets',{});need(set(approved)==set(assets),'missing/extra asset reviews')
    for aid,a in assets.items():
        try:
            r=approved[aid];need(r.get('status')=='ready' and r.get('simplified_procedural') is False,'not ready or simplified/procedural placeholder')
            need(r.get('asset_sha256')==canon(a),'stale asset review')
            if aid in rows: need(r.get('inventory_row_sha256')==hashlib.sha256(rows[aid].encode()).hexdigest(),'inventory row mismatch')
            need(r.get('inventory_coverage_reviewed') is True,'full inventory actions/variants coverage not reviewed'); files(root,r.get('inventory_review_records'))
            model=aid in models or a['render_method'] in ('rgba_stack','hybrid');need(not model or a['render_method']=='hybrid','full hybrid mandatory')
            if model: need(r.get('hybrid_complete') is True,'hybrid not complete')
            files(root,r.get('source_files')); files(root,r.get('reference_files')); files(root,r.get('comparison_files'))
            if a['source_status'] in ('proposed','unknown','inferred'): need(r.get('reference_approved') is True,'missing approval for reconstructed reference')
            need(r.get('reference_reviewed') is True,'reference not reviewed')
            scores=r.get('reference_scores',{});need(set(scores)==set(WEIGHTS),'incomplete reference rubric')
            for k,s in scores.items(): need(number(s) and 0<=s<=100,'invalid reference score: '+k)
            score=sum(scores[k]*w for k,w in WEIGHTS.items())/100
            need(score>=70 and number(r.get('reference_score')) and abs(r['reference_score']-score)<1e-6,'reference fidelity below 70 or inconsistent')
            need(r.get('animation_quality_pass') is True,'animation quality not passed')
            checks=r.get('quality_tools',{});need('Animation Quality' in checks,'Animation Quality not executed')
            if model: need('solid-motion-guard' in checks and 'glTF Validator' in checks,'model quality tools missing')
            for tool,record in checks.items(): need(record.get('status')=='pass',tool+' not passed');files(root,record.get('records'))
            review_checks(r.get('checks'),CHECKS|(HYBRID_CHECKS if model else set()),root,aid)
            clip_specs={c['clip_id']:c for c in a['clips']};need(len(clip_specs)==len(a['clips']),'duplicate clip'); clips=r.get('clips',{});need(set(clips)==set(clip_specs),'missing/extra clips')
            if not clips: need(bool(a['static_reason']),'unjustified static asset')
            grid=None
            for cid,c in clip_specs.items():
                v=clips[cid]; n=c['frame_count']; fps=c['fps'];need(type(n)==int and n>0 and number(fps) and fps>0 and number(c['duration_s']) and abs(n/fps-c['duration_s'])<=.002,'unresolved clip timing')
                need(v.get('frame_count')==n and v.get('fps')==fps and v.get('playback')==c['playback'] and v.get('events')==c['events'],'clip metadata mismatch '+cid)
                need(v.get('status')=='pass','unchecked clip '+cid);files(root,v.get('rendered_previews'));files(root,v.get('animation_quality_records'))
                review_checks(v.get('checks'),CHECKS|(HYBRID_CHECKS if model else set()),root,aid+'/'+cid)
                if model:
                    ps=v.get('poses');need(isinstance(ps,list) and len(ps)==n,'missing full stack poses '+cid)
                    for ref in ps:
                        g=stack(root,ref,a);need(grid is None or g==grid,'stack grid drift');grid=g
                    animated=c['playback']!='hold' and n>1
                    # Pure volume deformation can use a static detail GLB, but its sync review remains mandatory.
                    glb(file(root,v['full_glb']),animated);glb(file(root,v['detail_glb']),False)
                else: files(root,v.get('runtime_files'))
            if model and not clips:
                stack(root,r['static_stack'],a);glb(file(root,r['full_glb']),False);glb(file(root,r['detail_glb']),False)
            if not model and not clips: files(root,r.get('runtime_files'))
        except (ValueError,KeyError,TypeError,AttributeError,OSError,struct.error) as e: raise ValueError(f'{aid}: {e}') from e
    return len(assets)
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('manifest',type=Path);p.add_argument('review',type=Path);p.add_argument('root',type=Path);p.add_argument('--profile',type=Path);p.add_argument('--world-state',type=Path);p.add_argument('--build',nargs=argparse.REMAINDER);a=p.parse_args()
    try:
        manifest=read(a.manifest);profile=read(a.profile) if a.profile else None
        if a.build or profile is not None:
            need(profile is not None and a.world_state is not None,'final build requires project profile and world state')
            from world_cycle import plan
            need(plan(manifest,profile,read(a.world_state),a.root.resolve())['next_stage']=='final_release_preflight','living world stages incomplete')
        count=preflight(manifest,read(a.review),a.root.resolve(),profile)
    except Exception as e: print('BLOCKED: '+str(e),file=sys.stderr);return 1
    print(f'Preflight passed: {count} assets; stored reviews/file integrity checked. Artistic review is external.')
    if a.build:
        # Call only an explicitly chosen trusted builder; no shell interpretation.
        return subprocess.run(a.build,cwd=a.root.resolve(),check=False).returncode
    return 0
if __name__=='__main__': sys.exit(main())
