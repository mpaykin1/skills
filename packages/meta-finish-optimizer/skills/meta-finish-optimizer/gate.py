"""Read-only apply gate. Rebuild proposal from fresh inputs; never writes TASKS.json."""
import argparse
import json
from datetime import datetime
from pathlib import Path
from reconcile import digest, plan
from preflight import discover, load


def validate(ledger, imports, proposal, observed_current_version_number=None):
    # An internal revision, file version_id or guessed integer is not a storage CAS token.
    # Caller must obtain current_version_number from canonical storage metadata itself.
    reasons = []
    if not isinstance(proposal, dict) or proposal.get('kind') != 'meta-finish-reconciliation-proposal':
        return {'status': 'blocked', 'reasons': ['invalid_proposal'], 'write_performed': False}
    if proposal.get('base_revision') != ledger.get('revision') or proposal.get('base_sha256') != digest(ledger):
        reasons.append('stale_base')
    actual_sources = {name: digest(doc) for name, doc in imports}
    if not imports or len(actual_sources) != len(imports) or actual_sources != proposal.get('source_digests'):
        reasons.append('source_drift_or_incomplete_inventory')
    additions = proposal.get('append_only')
    if not isinstance(additions, list):
        reasons.append('invalid_append_records')
    # Recompute the complete proposal, rather than trusting editable counts, graph or rows.
    if not reasons:
        try:
            stamps = {t['history'][-1]['at'] for t in additions}
            if len(stamps) > 1:
                raise ValueError('mixed proposal timestamps')
            stamp = next(iter(stamps), '2000-01-01T00:00:00+00:00')
            parsed = datetime.fromisoformat(stamp.replace('Z', '+00:00'))
            if parsed.tzinfo is None:
                raise ValueError('timezone missing')
            expected = plan(ledger, imports, stamp)
            if expected != proposal:
                reasons.append('proposal_content_mismatch')
            if expected.get('status') != 'review_required' or not expected.get('projected_valid'):
                reasons.append('invalid_projection')
        except (KeyError, ValueError, TypeError, IndexError, AttributeError):
            reasons.append('malformed_proposal')
    if any(t.get('owner') or t.get('leaseUntil') or t.get('status') == 'running' for t in ledger.get('tasks', [])):
        reasons.append('leases_require_reconciliation')
    if type(observed_current_version_number) is not int or observed_current_version_number < 0:
        reasons.append('storage_current_version_number_unavailable')
    if proposal.get('patches_for_review'):
        reasons.append('patch_review_required')
    if proposal.get('metadata_for_review'):
        reasons.append('metadata_review_required')
    # Even a clean gate cannot authenticate storage metadata or exclusive writer access.
    return {'status': 'blocked' if reasons else 'candidate_for_meta_finish_review',
            'base_revision': ledger.get('revision'), 'reasons': reasons,
            'write_performed': False, 'requires_remote_cas_and_readback': True}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('ledger', type=Path)
    p.add_argument('--imports', required=True, type=Path)
    p.add_argument('--proposal', required=True, type=Path)
    p.add_argument('--observed-current-version-number', type=int)
    a = p.parse_args()
    files, _ = discover(a.imports)
    root = a.imports.resolve()
    imports = [(str(f.relative_to(root)), load(f)) for f in files]
    if a.proposal.stat().st_size > 10_000_000:
        p.error("Proposal exceeds 10 MB")
    proposal = json.loads(a.proposal.read_text(encoding="utf-8"))
    print(json.dumps(validate(load(a.ledger), imports, proposal, a.observed_current_version_number), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
