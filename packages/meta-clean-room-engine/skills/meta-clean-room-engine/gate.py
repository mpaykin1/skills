#!/usr/bin/env python3
"""Fail-closed metadata and exact output inventory check; not a legal opinion."""
import argparse, hashlib, json, re, sys
from pathlib import Path

SHA = re.compile(r'^[a-f0-9]{64}$')
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def check(case, root):
    failures = []
    def require(ok, msg):
        if not ok: failures.append(msg)
    require(bool(case.get('case_id')), 'missing case ID')
    for key in ('source_license_review', 'rights_review', 'dependency_review'):
        require(case.get(key) == 'approved', key + ' not approved')
    for key in ('research_scope_authorized','spec_approved','isolation_confirmed','provenance_reviewed','behavior_verified'):
        require(case.get(key) is True, key + ' not confirmed')
    roles = [case.get(k) for k in ('researcher','spec_reviewer','implementer','release_reviewer')]
    require(all(isinstance(x,str) and x.strip() for x in roles) and len(set(map(str,roles))) == 4, 'four distinct accountable roles required')
    require(bool(SHA.fullmatch(str(case.get('spec_sha256','')))), 'invalid spec digest')
    deps = case.get('dependencies')
    require(isinstance(deps,list), 'invalid dependencies')
    if isinstance(deps,list):
        for dep in deps:
            require(isinstance(dep,dict) and dep.get('disposition') == 'approved' and bool(dep.get('source')) and bool(dep.get('license')) and bool(dep.get('revision')), 'unapproved or unpinned dependency')
    files = case.get('output_files')
    require(isinstance(files,list) and bool(files), 'no output files')
    declared = set()
    root = root.resolve()
    require(root.is_dir(), 'output root missing')
    if isinstance(files,list):
        for f in files:
            if not isinstance(f,dict): failures.append('invalid file record'); continue
            rel = f.get('path','')
            if not isinstance(rel,str) or not rel or Path(rel).is_absolute() or '..' in Path(rel).parts or rel in declared:
                failures.append('invalid/duplicate path'); continue
            declared.add(rel)
            p = root / rel
            require(p.is_file() and p.resolve().is_relative_to(root) and not any(x.is_symlink() for x in [p,*p.parents] if x != root and x.is_relative_to(root)), 'unsafe/missing file: '+rel)
            if p.is_file() and p.resolve().is_relative_to(root):
                require(digest(p)==f.get('sha256'), 'digest mismatch: '+rel)
            require(f.get('origin') in ('independent','approved_dependency','license_notice'), 'unapproved origin: '+rel)
    actual = {p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file() or p.is_symlink()} if root.is_dir() else set()
    require(actual == declared, 'inventory mismatch')
    return failures

if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('case'); parser.add_argument('--root', type=Path, required=True); args = parser.parse_args()
    try:
        failures = check(json.loads(Path(args.case).read_text()), args.root)
    except (ValueError, OSError, TypeError, AttributeError) as exc:
        failures = [f'invalid input: {exc}']
    print(json.dumps({'status':'BLOCKED' if failures else 'METADATA_GATE_PASS', 'failures':failures, 'legal_clearance_guaranteed':False},ensure_ascii=False))
    sys.exit(1 if failures else 0)
