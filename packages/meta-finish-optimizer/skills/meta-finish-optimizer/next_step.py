"""Read-only preflight coordinator; do not recreate proposals while storage is blocked."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from preflight import discover, load, preview
from reconcile import digest, plan
from gate import validate
from independent import prepare_candidates


def decide(ledger, imports, prior=None, observed_current_version_number=None, now=None):
    """Always scan fresh sources; never accept a cached proposal as a write authorization."""
    scan = preview(ledger, imports)
    base = digest(ledger)
    sources = {name: digest(doc) for name, doc in imports}
    storage = type(observed_current_version_number) is int and observed_current_version_number >= 0
    stale = prior is not None and (prior.get('base_revision') != ledger.get('revision') or prior.get('base_sha256') != base or prior.get('source_digests') != sources)
    result = {'base_revision': ledger.get('revision'), 'base_sha256': base, 'source_digests': sources,
              'prior_stale': stale, 'scan': scan, 'proposal_generated': False, 'write_performed': False}
    if not imports or len(sources) != len(imports) or scan.get('conflicts') or not scan.get('projected_valid'):
        return dict(result, action='resolve_input_conflicts')
    if scan['status'] == 'reconciled':
        return dict(result, action='no_import_drift')
    # Fresh scan remains available to META FINISH; avoid producing another large
    # immutable candidate when the same external prerequisite is still missing.
    if not storage:
        return dict(result, action='wait_for_storage_cas', blocker='storage_current_version_number_unavailable',
                    independent_preparation=prepare_candidates(ledger, imports, scan))
    if prior is not None and not stale:
        gate = validate(ledger, imports, prior, observed_current_version_number)
        if not any(r in gate['reasons'] for r in ('invalid_proposal','invalid_append_records','proposal_content_mismatch','malformed_proposal','invalid_projection')):
            return dict(result, action='review_existing_proposal', gate=gate)
    proposal = plan(ledger, imports, now or datetime.now(timezone.utc).isoformat())
    return dict(result, action='review_fresh_proposal', proposal_generated=True, proposal=proposal)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('ledger',type=Path);p.add_argument('--imports',required=True,type=Path)
    p.add_argument('--prior',type=Path);p.add_argument('--observed-current-version-number',type=int)
    a=p.parse_args(); root=a.imports.resolve(); files,_=discover(root)
    imports=[(str(f.relative_to(root)),load(f)) for f in files]
    prior=json.loads(a.prior.read_text(encoding='utf-8')) if a.prior else None
    print(json.dumps(decide(load(a.ledger),imports,prior,a.observed_current_version_number),ensure_ascii=False,indent=2))

if __name__=='__main__':main()
