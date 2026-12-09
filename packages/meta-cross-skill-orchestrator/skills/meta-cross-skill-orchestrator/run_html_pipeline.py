#!/usr/bin/env python3
"""Run three version-pinned, offline META skill adapters against an immutable HTML copy.
No LLM, API, network, browser execution, arbitrary command, or deployment.
Validation is limited to extraction, byte inventory and canonical private pack integrity, not gameplay.
"""
import argparse, base64, hashlib, json, os, pathlib, re, shutil, subprocess, sys, tempfile, zipfile
from dispatcher import dispatch, digest

HERE = pathlib.Path(__file__).resolve().parent
SOURCES = json.loads((HERE / 'adapters' / 'sources.json').read_text(encoding='utf8'))

def tool(name, args, component=None):
    record = SOURCES[name] if component is None else SOURCES[name][component]
    path = HERE / 'adapters' / record['file']
    if digest(path) != record['sha256']:
        raise ValueError('pinned adapter source mismatch: ' + name)
    result = subprocess.run([sys.executable, '-I', str(path), *map(str,args)],
                            capture_output=True, text=True, timeout=180, check=True,
                            cwd=HERE, env={**os.environ, 'PYTHONNOUSERSITE':'1'})
    return json.loads(result.stdout)

def validate_archive(archive, html):
    raw=html.read_bytes(); source_hash=hashlib.sha256(raw).hexdigest()
    with zipfile.ZipFile(archive) as z:
        manifest=json.loads(z.read('manifest.json'))
        objects=manifest['objects']; sources=manifest['html_sources']
        if len(sources)!=1 or sources[0]['sha256']!=source_hash:
            raise ValueError('wrong HTML in archive')
        if z.read(objects[source_hash]['path'])!=raw:
            raise ValueError('original bytes changed')
        for h,o in objects.items():
            value=z.read(o['path'])
            if hashlib.sha256(value).hexdigest()!=h or len(value)!=o['size']:
                raise ValueError('object checksum/size mismatch')
        for item in sources[0]['assets']+sources[0]['source_blocks']:
            off, length = item['offset'],item['length']
            if not (0<=off<=len(raw) and 0<=length<=len(raw)-off):
                raise ValueError('bad source range')
            value=raw[off:off+length]
            if value.startswith(b'data:') and 'kind' not in item:
                value=base64.b64decode(value.split(b',',1)[1],validate=True)
            if hashlib.sha256(value).hexdigest()!=item['sha256']:
                raise ValueError('object source range mismatch')
    return manifest

def extract_adapter(project, phase, proposal):
    if phase=='assess':
        return {'task':'Lossless capture of source HTML and embedded assets','target':'html/asset-capture','priority':100}
    staging=pathlib.Path(project['staging']); html=staging/'source.html'; out=staging/'assets.zip'
    tool('meta-artifacts',[out,html]); validate_archive(out,html)
    return {'validated':True,'artifacts':[str(out)],'validation_scope':'asset byte integrity only'}

def size_adapter(project, phase, proposal):
    if phase=='assess':
        return {'task':'Independent byte and duplicate inventory','target':'html/byte-inventory','priority':90}
    staging=pathlib.Path(project['staging']); html=staging/'source.html'; out=staging/'inventory.json'
    data=tool('meta-game-repair',['inventory',html])
    if data['sha256']!=digest(html) or data['raw_bytes']!=html.stat().st_size:
        raise ValueError('inventory source identity mismatch')
    if data['recognized_data_url_bytes']+data['other_bytes']!=data['raw_bytes']:
        raise ValueError('inconsistent byte inventory')
    # Cross-check against the actual extracted archive when present.
    archive=staging/'assets.zip'
    if archive.exists():
        manifest=validate_archive(archive,html); by_hash=manifest['objects']
        for duplicate in data['duplicates']:
            # Extractor and inventory support different data URL syntax; no claim of full coverage.
            if duplicate['sha256'] in by_hash and duplicate['mime']!=by_hash[duplicate['sha256']]['mime']:
                raise ValueError('inconsistent asset MIME')
    data['validation_scope']='static byte inventory; no browser/gameplay verification'
    data['file']='source.html'; out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    return {'validated':True,'artifacts':[str(out)],'validation_scope':'static byte inventory only'}


def nexus_pack_adapter(project, phase, proposal):
    """Use the original Nexus pack builder and independent verifier, not simulated outputs."""
    if phase == 'assess':
        return {'task': 'Build and independently verify canonical private META ASSETS candidate',
                'target': 'html/canonical-asset-pack', 'priority': 80}
    staging = pathlib.Path(project['staging'])
    html, archive, inventory = (staging / n for n in ('source.html', 'assets.zip', 'inventory.json'))
    if not archive.is_file() or not inventory.is_file():
        raise ValueError('requires completed capture and byte inventory')
    manifest = validate_archive(archive, html)
    inv = json.loads(inventory.read_text(encoding='utf8'))
    if inv['sha256'] != digest(html) or inv['raw_bytes'] != html.stat().st_size or inv['recognized_data_url_bytes'] + inv['other_bytes'] != inv['raw_bytes']:
        raise ValueError('inventory source identity mismatch')
    if digest(html) != project['source_sha256']:
        raise ValueError('source identity mismatch')
    out = staging / 'canonical-assets.zip'
    with tempfile.TemporaryDirectory(prefix='nexus-pack-', dir=staging) as tmp:
        temp = pathlib.Path(tmp)
        payload = temp / 'payload'
        payload.mkdir()
        mapping = {}
        # Never trust archive member names as local paths. Content hashes determine names.
        with zipfile.ZipFile(archive) as z:
            for sha, obj in sorted(manifest['objects'].items()):
                if not re.fullmatch(r'[0-9a-f]{64}', sha):
                    raise ValueError('invalid source hash')
                ext = pathlib.PurePosixPath(obj['path']).suffix.lower()
                if not re.fullmatch(r'\.[a-z0-9]{1,8}', ext):
                    ext = '.bin'
                name = 'original/source.html' if sha == project['source_sha256'] else f"extracted/{sha}{ext}"
                target = payload / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(z.read(obj['path']))
                if digest(target) != sha:
                    raise ValueError('extracted content hash mismatch')
                mapping[sha] = name
        provenance = {'source_sha256': project['source_sha256'], 'source_capture': manifest,
                      'logical_paths': mapping, 'tool_sources': SOURCES,
                      'validation_scope': 'static bytes and syntax where supported; external dependencies, rights and runtime unverified'}
        (payload / 'metadata').mkdir()
        (payload / 'metadata' / 'capture.json').write_text(json.dumps(provenance, ensure_ascii=False, sort_keys=True, indent=2)+'\n', encoding='utf8')
        shutil.copyfile(inventory, payload / 'metadata' / 'inventory.json')
        expected = {p.relative_to(payload).as_posix(): (digest(p), p.stat().st_size) for p in payload.rglob('*') if p.is_file()}
        recipe = {'project_id': project['project_id'], 'asset_id': project['project_id']+'-html-capture',
                  'revision': project['source_sha256'][:16]+'-'+digest(a_source_path())[:12],
                  'producer': 'meta-cross-skill-orchestrator', 'parent_manifest_sha256': None,
                  'rights': 'Authorized private project inspection only; redistribution, external dependency licenses and reuse rights require review.',
                  'visibility': 'private', 'approval': 'candidate',
                  'dependencies': [{'id': n, 'version': r['version'], 'status': 'required'} for n,r in sorted(SOURCES.items())]
                      + [{'id':'game-external-dependencies','version':'unresolved','status':'unverified'}]}
        recipe_path=temp/'recipe.json'
        recipe_path.write_text(json.dumps(recipe, ensure_ascii=False), encoding='utf8')
        # Build in private staging first, then atomically publish only verified bytes.
        candidate = temp/'candidate.zip' if not out.exists() else out
        if not out.exists():
            tool('skill-synergy-manager', ['build', payload, recipe_path, candidate])
        result = tool('skill-synergy-manager', ['verify', candidate])
        second = tool('skill-synergy-manager', [candidate], 'verify')
        if result['integrity'] != 'verified' or second['integrity'] != 'verified' or result['approval'] != 'candidate' or second['approval'] != 'candidate':
            raise ValueError('canonical pack verification failed')
        with zipfile.ZipFile(candidate) as z:
            m = json.loads(z.read('manifest.json'))
            observed = {e['name']: (e['sha256'], e['bytes']) for e in m['entries']}
            if observed != expected or any(m.get(k) != v for k,v in recipe.items()):
                raise ValueError('canonical pack content or recipe mismatch')
        if candidate != out:
            os.link(candidate, out)
    return {'validated': True, 'artifacts': [str(out)], 'validation_scope': 'private candidate; verified pack integrity only'}


def a_source_path():
    return HERE / 'adapters' / 'sources.json'

def run(input_path,work_root,library,run_id,registry=None,project_id=None):
    if not re.fullmatch(r'[A-Za-z0-9_-]+',run_id): raise ValueError('invalid run ID')
    source=pathlib.Path(input_path).resolve(strict=True)
    if not source.is_file() or source.suffix.lower() not in ('.html','.htm') or source.stat().st_size>256*1024*1024:
        raise ValueError('expected HTML file up to 256 MiB')
    project_id=project_id or source.stem
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,105}',project_id): raise ValueError('invalid project ID')
    work_root=pathlib.Path(work_root).resolve(); library=pathlib.Path(library).resolve()
    staging=work_root/run_id; staging.mkdir(parents=True,exist_ok=True)
    if not staging.resolve().is_relative_to(work_root) or library==staging or library.is_relative_to(staging):
        raise ValueError('invalid staging/library layout')
    copy=staging/'source.html'; h=digest(source)
    if copy.is_symlink(): raise ValueError('symlink staging source')
    if copy.exists():
        if digest(copy)!=h: raise ValueError('run source changed; use a new run ID')
    else:
        with source.open('rb') as r,copy.open('xb') as w: shutil.copyfileobj(r,w)
        if digest(copy)!=h: raise ValueError('source changed during copy')
    for name in ('assets.zip','inventory.json','canonical-assets.zip'):
        if (staging/name).is_symlink(): raise ValueError('symlink artifact')
    pins={name:r['version'] for name,r in SOURCES.items()}
    registry=dict(pins if registry is None else registry)
    if any(registry.get(n)!=v for n,v in pins.items()): raise ValueError('adapter version mismatch with registry')
    project={'kind':'offline-html-asset-capture','project_id':project_id,'staging':str(staging),'source_sha256':h,'validation_scope':'static-only','pipeline_version':'0.1.6','source_pins_sha256':digest(a_source_path())}
    state=dispatch(project,registry,{'meta-artifacts':extract_adapter,'meta-game-repair':size_adapter,'skill-synergy-manager':nexus_pack_adapter},library,run_id,max_jobs=3)
    for job in state['jobs'].values():
        if job['status']=='saved_local':
            for artifact in job['artifacts']:
                dest=library/artifact['path']
                if not dest.is_file() or dest.is_symlink() or digest(dest)!=artifact['sha256']:
                    raise ValueError('saved artifact missing or corrupt; reconcile before reuse')
    if digest(source)!=h or digest(copy)!=h: raise RuntimeError('original or staging source changed')
    return state

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('html');p.add_argument('--work-root',required=True);p.add_argument('--library',required=True);p.add_argument('--run-id',required=True);p.add_argument('--project-id',help='Stable project identifier (defaults to source stem).');p.add_argument('--registry',help='Optional exact version snapshot JSON; other skills are explicitly blocked.')
    args=p.parse_args(); registry=json.loads(pathlib.Path(args.registry).read_text()) if args.registry else None
    state=run(args.html,args.work_root,args.library,args.run_id,registry,args.project_id)
    print(json.dumps({'skills':{k:v['status'] for k,v in state['skills'].items()},'jobs':state['jobs'],'scope':'static asset extraction and canonical candidate pack; no gameplay or deployment'},ensure_ascii=False,indent=2))
