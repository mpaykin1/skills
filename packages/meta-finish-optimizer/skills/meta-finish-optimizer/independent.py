"""Conservative read-only routing for preparatory work during import/CAS blockers."""
import argparse
import json
from pathlib import Path
import networkx as nx
from optimizer import analyze
from preflight import discover, load, preview


def prepare_candidates(ledger, imports, scan=None):
    """Never claim/execute a task. Caller must attest complete authorized inventory.

    Projects with pending imports/patches and their dependent tasks are excluded.
    Any unresolved canonical lease, invalid graph or import conflict stops routing.
    No priority change: ordering is canonical priority then oldest updatedAt then ID.
    """
    def blocked(reason):
        return {'status': 'blocked', 'reason': reason, 'candidates': [],
                'execution_authorized': False, 'write_performed': False}
    if not imports or len({name for name, _ in imports}) != len(imports):
        return blocked('missing_or_duplicate_import_sources')
    if not isinstance(ledger.get('tasks'), list):
        return blocked('invalid_canonical_ledger')
    check = analyze(ledger)
    if not check.get('valid'):
        return blocked('invalid_canonical_ledger')
    scan = preview(ledger, imports) if scan is None else scan
    if scan.get('conflicts') or not scan.get('projected_valid'):
        return blocked('unresolved_import_conflict_or_invalid_projection')
    by = {t['id']: t for t in ledger['tasks']}
    if any(t.get('owner') or t.get('leaseUntil') or t['status'] == 'running' for t in by.values()):
        return blocked('canonical_lease_requires_reconciliation')
    pending_ids = set(scan.get('unregistered_ids', []))
    affected = {t['project'].casefold() for _, doc in imports for t in doc['tasks'] if t['id'] in pending_ids}
    patch_targets = {p['id'] for p in scan.get('pending_patches', [])}
    affected.update(by[i]['project'].casefold() for i in patch_targets if i in by)
    # Project metadata changes can also affect task eligibility. Conservative exclusion.
    # A legacy/malformed scan must not hide pending metadata. Recompute in that case.
    if 'pending_metadata' not in scan:
        scan = preview(ledger, imports)
        if scan.get('conflicts') or not scan.get('projected_valid'):
            return blocked('unresolved_import_conflict_or_invalid_projection')
    affected.update(m['project'].casefold() for m in scan['pending_metadata'])
    graph = nx.DiGraph()
    graph.add_nodes_from(by)
    graph.add_edges_from((d, i) for i, t in by.items() for d in t['dependencies'])
    impacted = {i for i, t in by.items() if t['project'].casefold() in affected} | (patch_targets & by.keys())
    for i in tuple(impacted):
        impacted.update(nx.descendants(graph, i))
    ranked = sorted(check['ranking'], key=lambda r: (r['priority'], r['updatedAt'], r['id']))
    candidates = [{'id': r['id'], 'project': by[r['id']]['project'], 'priority': r['priority']}
                  for r in ranked if r['id'] not in impacted]
    return {'status': 'preparation_candidates' if candidates else 'no_independent_preparation',
            'affected_project_count': len(affected), 'excluded_ready_count': len(ranked)-len(candidates),
            'candidates': candidates, 'execution_authorized': False, 'write_performed': False,
            'requires_complete_inventory_and_fresh_checkpoint': True,
            'note': 'Preparation only: recover and inspect sources, create isolated reversible candidates. No canonical task execution, lease, status promotion, or remote writes without META FINISH authorization and coordination.'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('ledger', type=Path)
    p.add_argument('--imports', required=True, type=Path)
    a = p.parse_args(); root = a.imports.resolve(); files, _ = discover(root)
    print(json.dumps(prepare_candidates(load(a.ledger), [(str(f.relative_to(root)), load(f)) for f in files]), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
