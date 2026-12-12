"""Read-only inventory and reconciliation preview. No ledger write, no task lease."""
import argparse
import copy
import json
import shutil
import subprocess
from collections import Counter
from pathlib import Path

from optimizer import analyze, SCHEMA
from jsonschema import Draft202012Validator


def discover(root):
    root = Path(root).resolve(strict=True)
    if not root.is_dir():
        raise ValueError('Import root must be a directory')
    if shutil.which('rg'):
        proc = subprocess.run(['rg', '--files', '--glob', '*TASKS.import.json', '--', '.'], cwd=root, capture_output=True, text=True, timeout=30)
        if proc.returncode not in (0, 1):
            raise RuntimeError('ripgrep discovery failed')
        files = [root / p for p in proc.stdout.splitlines()]
        engine = 'ripgrep'
    else:
        files = list(root.rglob('*TASKS.import.json'))
        engine = 'pathlib'
    return sorted(p for p in files if p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(root)), engine


def load(path):
    if path.stat().st_size > 10_000_000:
        raise ValueError('Input exceeds 10 MB')
    with path.open(encoding='utf-8') as stream:
        data = json.load(stream)
    if not isinstance(data, dict):
        raise ValueError('JSON root must be an object')
    if shutil.which('jq'):
        # Independent structural/count check; no user data used as a command.
        proc = subprocess.run(['jq', '-ce', '{schema, n: (.tasks | length)}', '--', str(path.resolve())], capture_output=True, text=True, timeout=20, check=True)
        if json.loads(proc.stdout) != {'schema': data.get('schema'), 'n': len(data.get('tasks', []))}:
            raise ValueError('jq/Python structural mismatch')
    return data


def metadata_review(ledger, doc):
    """Return explicit project metadata requiring review; never modify either input.

    Compare supplied top-level fields using strict JSON equality. Extra canonical
    fields are preserved. Nested values are compared whole, not silently merged.
    Missing or divergent values require review, including metadata-only imports.
    """
    current = ledger.get('projects', {})
    projects = doc.get('projects', {})
    if not isinstance(current, dict) or not isinstance(projects, dict):
        raise ValueError('invalid project metadata mapping')
    items = list(projects.items())
    if 'projectMetadata' in doc:
        items.append((doc.get('project'), doc['projectMetadata']))
    pending = []
    def exact(a, b):
        return json.dumps(a, sort_keys=True, ensure_ascii=False, allow_nan=False) == json.dumps(b, sort_keys=True, ensure_ascii=False, allow_nan=False)
    for project, value in items:
        if not isinstance(project, str) or not project.strip() or not isinstance(value, dict):
            raise ValueError('invalid project metadata record')
        existing = current.get(project)
        if not isinstance(existing, dict) or any(k not in existing or not exact(existing[k], v) for k, v in value.items()):
            pending.append((project, value))
    return pending


def preview(ledger, imports):
    current = analyze(ledger)
    if not current['valid']:
        return {'status': 'invalid_ledger', 'canonical': current, 'write_performed': False}
    canonical = {t['id']: t for t in ledger['tasks']}
    incoming, patches, conflicts, sources, pending_metadata = {}, [], [], [], []
    for name, doc in imports:
        errors = list(Draft202012Validator(SCHEMA).iter_errors({'schema': doc.get('schema'), 'revision': 0, 'tasks': doc.get('tasks')}))
        if errors:
            conflicts.append({'file': name, 'reason': 'invalid_import_schema'}); continue
        ids = Counter(t['id'] for t in doc['tasks'])
        if any(n > 1 for n in ids.values()):
            conflicts.append({'file': name, 'reason': 'duplicate_ids_in_import'}); continue
        added = 0
        for task in doc['tasks']:
            i = task['id']
            if i in canonical:
                if any(canonical[i].get(k) != task.get(k) for k in ('project', 'goal')):
                    conflicts.append({'file': name, 'id': i, 'reason': 'canonical_identity_conflict'})
                continue
            if i in incoming:
                if incoming[i] != task:
                    conflicts.append({'file': name, 'id': i, 'reason': 'conflicting_import_records'})
                continue
            incoming[i] = task
            added += 1
        for patch in doc.get('patch_existing', []):
            if not isinstance(patch, dict) or not isinstance(patch.get('id'), str):
                conflicts.append({'file': name, 'reason': 'invalid_patch'}); continue
            patches.append((name, patch))
        try:
            pending_metadata.extend({'source': name, 'project': project} for project, _ in metadata_review(ledger, doc))
        except (ValueError, TypeError):
            conflicts.append({'file': name, 'reason': 'invalid_project_metadata'})
        sources.append({'file': name, 'records': len(doc['tasks']), 'new_unique': added})
    combined = copy.deepcopy(ledger)
    for task in incoming.values():
        t = copy.deepcopy(task)
        # Imported claims are not verified canonical states, even when marked done/ready.
        t['status'] = 'discovered'
        combined['tasks'].append(t)
    by = {t['id']: t for t in combined['tasks']}
    pending_patches = []
    for name, p in patches:
        t = by.get(p['id'])
        deps = p.get('add_dependencies', [])
        if t is None or not isinstance(deps, list) or any(not isinstance(d, str) for d in deps):
            conflicts.append({'file': name, 'id': p['id'], 'reason': 'invalid_patch_target_or_dependencies'}); continue
        new = sorted(set(deps) - set(t['dependencies']))
        # Model dependencies only; textual acceptance/nextAction require human/owner review.
        acceptance = p.get('append_acceptance', [])
        action = p.get('append_nextAction', '')
        if not isinstance(acceptance, list) or any(not isinstance(a, str) for a in acceptance) or not isinstance(action, str):
            conflicts.append({'file': name, 'id': p['id'], 'reason': 'invalid_patch_text'}); continue
        missing_acceptance = [a for a in acceptance if a not in (t.get('acceptance') or [])]
        missing_action = bool(action and action not in str(t.get('nextAction') or ''))
        if new or missing_acceptance or missing_action:
            pending_patches.append({'id': p['id'], 'add_dependencies': new, 'acceptance_review': bool(missing_acceptance), 'next_action_review': missing_action})
            t['dependencies'].extend(new)
            if t['status'] == 'done':
                conflicts.append({'file': name, 'id': p['id'], 'reason': 'patch_to_done_requires_regression_evidence'})
    projected = analyze(combined)
    return {'status': 'review_required' if conflicts or incoming or pending_patches or pending_metadata or not projected['valid'] else 'reconciled', 'write_performed': False, 'canonical_revision': ledger['revision'], 'canonical_tasks': len(canonical), 'canonical_ready_candidates': len(current['ranking']), 'import_sources': sources, 'unregistered_unique': len(incoming), 'unregistered_ids': sorted(incoming), 'pending_patches': pending_patches, 'pending_metadata': pending_metadata, 'conflicts': conflicts, 'projected_total': len(by), 'projected_missing_dependencies': projected.get('missing_dependencies', []), 'projected_cycles': projected.get('cycles', []), 'projected_valid': projected['valid'], 'next_action': 'Reconcile with current sources using META FINISH single authorized writer; no automatic merge or claim.'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('ledger', type=Path)
    p.add_argument('--imports', type=Path, required=True)
    args = p.parse_args()
    files, engine = discover(args.imports)
    result = preview(load(args.ledger), [(f.name, load(f)) for f in files])
    result['discovery_engine'] = engine
    result['json_crosscheck'] = 'jq' if shutil.which('jq') else 'unavailable'
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
