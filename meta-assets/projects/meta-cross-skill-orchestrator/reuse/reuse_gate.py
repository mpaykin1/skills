"""Validate/recommend reuse receipts. No storage writes, scheduling, agent dispatch, or publishing."""
import argparse
import json
import re
from pathlib import Path

ID = re.compile(r'[a-z0-9]+(?:[._-][a-z0-9]+)*\Z')
SHA = re.compile(r'[0-9a-f]{64}\Z')
PASS_FIELDS = ('behavior', 'art', 'performance', 'regressions')
READBACK_STATES = {'validated', 'published_verified'}
SCHEMA = 'meta-assets-reuse-v1'

def named(x):
    return isinstance(x, str) and bool(ID.fullmatch(x))

def digest(x):
    return isinstance(x, str) and bool(SHA.fullmatch(x))

def filled(x):
    return isinstance(x, str) and bool(x.strip())

def proof_ok(p):
    return isinstance(p, dict) and digest(p.get('build_sha256')) and filled(p.get('evidence')) and p.get('status') in READBACK_STATES and p.get('native') is True

def evaluate(r):
    errors, offers = [], []
    if not isinstance(r, dict) or r.get('schema') != SCHEMA or not isinstance(r.get('cards'), list):
        return {'ok': False, 'errors': ['schema'], 'offers': [], 'metrics': {}}
    ids, artifact_ids, accepted_pairs, returns = set(), set(), set(), set()
    imported, ready, reused, source_proofs = 0, 0, 0, 0
    for card in r['cards']:
        if not isinstance(card, dict):
            errors.append('invalid-card')
            continue
        key = card.get('id')
        origin = card.get('origin_project')
        rights = card.get('reuse_scope')
        status = card.get('status')
        if not named(key) or key in ids:
            errors.append(f'duplicate-or-invalid-card:{key}')
            continue
        ids.add(key)
        if not named(origin) or rights not in ('owner-projects', 'license-cleared', 'restricted', 'unknown') or status not in ('idea', 'verified-source', 'retired'):
            errors.append(f'invalid-card-metadata:{key}')
            continue
        art = card.get('artifact')
        if not isinstance(art, dict):
            errors.append(f'invalid-artifact:{key}')
            continue
        sha = art.get('sha256')
        own = card.get('origin_proof')
        safe = rights in ('owner-projects', 'license-cleared')
        verified = (status == 'verified-source' and safe and filled(card.get('provenance')) and
                    digest(sha) and filled(art.get('ref')) and proof_ok(own) and
                    filled(card.get('fallback')) and filled(card.get('negative_case')))
        if status == 'verified-source' and not verified:
            errors.append(f'unsupported-source:{key}')
        if verified:
            source_proofs += 1
        if digest(sha) and sha in artifact_ids:
            errors.append(f'duplicate-artifact:{key}')
            verified = False
        if digest(sha):
            artifact_ids.add(sha)
        need_rows, target_ids = card.get('targets', []), set()
        if not isinstance(need_rows, list):
            errors.append(f'bad-targets:{key}')
            continue
        verified_receivers = 0
        for row in need_rows:
            if not isinstance(row, dict):
                errors.append(f'invalid-target:{key}')
                continue
            dest, stage = row.get('project'), row.get('state')
            if not named(dest) or dest == origin or dest in target_ids or stage not in ('proposed', 'blocked', 'adopted', 'rejected'):
                errors.append(f'duplicate-or-invalid-target:{key}:{dest}')
                continue
            target_ids.add(dest)
            if stage == 'proposed' and verified and filled(row.get('need')) and row.get('compatible') is True and row.get('authorized') is True:
                if row.get('owned_elsewhere') is not True:
                    offers.append({'id': key, 'destination': dest, 'need': row['need']})
                    ready += 1
            if stage == 'adopted':
                b = row.get('before_sha256')
                p = row.get('proof')
                supported = (verified and row.get('compatible') is True and row.get('authorized') is True and
                             digest(b) and proof_ok(p) and b != p['build_sha256'] and row.get('source_sha256') == sha and
                             isinstance(row.get('checks'), dict) and all(row['checks'].get(k) is True for k in PASS_FIELDS))
                if not supported:
                    errors.append(f'unproven-adoption:{key}:{dest}')
                    continue
                imported += 1
                verified_receivers += 1
                accepted_pairs.add((key, dest))
                back = row.get('returned')
                if back is not None:
                    ret_ok = (isinstance(back, dict) and digest(back.get('revision_sha256')) and back['revision_sha256'] != sha and
                              proof_ok(back.get('origin_proof')) and filled(back.get('improvement')) and
                              back.get('origin_project') == origin and back.get('sync_verified') is True)
                    if not ret_ok:
                        errors.append(f'unproven-return:{key}:{dest}')
                    else:
                        returns.add((key, back['revision_sha256']))
            elif row.get('returned') is not None:
                errors.append(f'return-without-adoption:{key}:{dest}')
        if verified_receivers:
            reused += 1
    return {'ok': not errors, 'errors': errors, 'offers': offers if not errors else [], 'metrics': {
        'verified_sources': source_proofs, 'ready_offers': ready, 'adoptions': imported,
        'solutions_in_two_or_more_projects': reused, 'returned_improvements': len(returns)}}

def main():
    p = argparse.ArgumentParser()
    p.add_argument('receipt', type=Path)
    a = p.parse_args()
    result = evaluate(json.loads(a.receipt.read_text(encoding='utf8')))
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result['ok'] else 1

if __name__ == '__main__':
    raise SystemExit(main())
