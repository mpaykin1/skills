"""Admission bridge for actual Ajv plans and trusted ordinary-input adapters."""
import hashlib
import json
import re
import subprocess
from pathlib import Path

SHA = re.compile(r'^[a-f0-9]{64}$')


def digest(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def actual_plan(contracts, runner, node='node'):
    contracts, runner = Path(contracts).resolve(strict=True), Path(runner).resolve(strict=True)
    if contracts.stat().st_size > 8_000_000 or runner.name != 'runner.mjs':
        raise ValueError('invalid contract input or runner')
    p = subprocess.run([node, str(runner), str(contracts)], cwd=runner.parent,
                       capture_output=True, timeout=30, check=True)
    if len(p.stdout) > 32_000_000:
        raise ValueError('plan exceeds budget')
    plan = json.loads(p.stdout)
    if plan.get('status') != 'CONTRACT_VALID_RUNTIME_UNVERIFIED' or not SHA.fullmatch(plan.get('contractHash', '')):
        raise ValueError('not a valid Ajv plan')
    return plan


def admit(plan, scenario, game, adapter):
    """Structural/provenance checks; plan must come directly from actual_plan in production."""
    if plan.get('status') != 'CONTRACT_VALID_RUNTIME_UNVERIFIED' or not SHA.fullmatch(plan.get('contractHash', '')):
        raise ValueError('invalid plan')
    for key in ('game', 'contractHash'):
        if not plan.get(key) or scenario.get(key) != plan[key]:
            raise ValueError('identity mismatch: ' + key)
    if scenario.get('contractRevision') != plan.get('revision'):
        raise ValueError('contract revision mismatch')
    cases = [c for c in plan['cases'] if (c['contractId'], c['scenarioId']) == (scenario['contractId'], scenario['scenarioId'])]
    if len(cases) != 1:
        raise ValueError('ambiguous or missing case')
    case = cases[0]
    if not 1 <= len(case['actions']) <= 64 or canonical(case['actions']) != canonical(scenario['actions']):
        raise ValueError('action mapping differs from approved plan')
    if canonical(case['expected']) != canonical(scenario['expected']):
        raise ValueError('expected outcomes differ from approved plan')
    if canonical(case['observations']) != canonical(scenario['observations']):
        raise ValueError('observation mapping differs from approved plan')
    game, adapter = Path(game).resolve(strict=True), Path(adapter).resolve(strict=True)
    if game.suffix.lower() != '.html' or adapter.suffix != '.py' or not game.is_file() or not adapter.is_file():
        raise ValueError('trusted HTML and adapter required')
    for path, key in ((game, 'gameSha256'), (adapter, 'adapterSha256')):
        if digest(path) != scenario.get(key):
            raise ValueError('file digest mismatch: ' + key)
    ids = [a['id'] for a in case['actions']]
    if len(set(ids)) != len(ids):
        raise ValueError('duplicate action id')
    obs = [o['id'] for o in case['observations']]
    if not obs or len(set(obs)) != len(obs):
        raise ValueError('invalid observation ids')
    expected_ids = [o['id'] for o in case['expected']]
    if not expected_ids or len(set(expected_ids)) != len(expected_ids) or any(not o['observations'] or not set(o['observations']) <= set(obs) for o in case['expected']):
        raise ValueError('invalid expected outcome coverage')
    identity = {'game': plan['game'], 'revision': scenario['gameSha256'], 'contractHash': plan['contractHash'],
                'scenarioId': case['contractId'] + '/' + case['scenarioId'], 'sha256': scenario['gameSha256'],
                'bytes': game.stat().st_size}
    workload = {'case': case, 'adapterSha256': scenario['adapterSha256'], 'settings': scenario['workload']}
    canonical(workload)
    return identity, workload, case


def callbacks(adapter, case, stage=None):
    """Adapter is explicitly trusted source, not executable code read from scenario JSON."""
    expected = {o['id']: o for o in case['expected']}
    required = {oid for outcome in expected.values() for oid in outcome['observations']}

    notify = stage or (lambda name: None)
    invocation = 0

    def replay(page):
        nonlocal invocation
        n = invocation
        invocation += 1
        for i, action in enumerate(case['actions']):
            notify(f'action:{n}:{i}')
            adapter.perform(page, action)
            notify(f'action_done:{n}:{i}')

    def observe(page):
        actual = adapter.observe(page, case['observations'])
        if not isinstance(actual, dict) or not required <= actual.keys():
            raise ValueError('missing actual observations')
        canonical(actual)
        verdicts = adapter.evaluate(case['expected'], actual)
        if not isinstance(verdicts, dict) or set(verdicts) != set(expected) or any(type(v) is not bool for v in verdicts.values()):
            raise ValueError('invalid independent outcome evaluation')
        return {'outcomes': verdicts, 'observations': actual}

    return replay, observe


def run(plan, scenario, game, adapter_path, adapter, mode, cycles=2, stage=None):
    """Caller must use independent process watchdog and verify adapter provenance."""
    import cycle
    if not getattr(adapter, '__file__', None) or Path(adapter.__file__).resolve() != Path(adapter_path).resolve():
        raise ValueError('loaded adapter does not match approved path')
    identity, workload, case = admit(plan, scenario, game, adapter_path)
    replay, observe = callbacks(adapter, case, stage=stage)
    result = cycle.run_phase(lambda: adapter.factory(Path(game).resolve(), scenario['workload']),
                             replay, observe, mode, identity, workload, cycles, stage=stage)
    result['contract_status'] = ('CONTRACT_OUTCOME_REJECTED' if any(not all(o['outcomes'].values()) for o in result['outcomes'])
                                 else 'CONTRACT_OUTCOMES_OBSERVED_RUNTIME_UNVERIFIED')
    return result

def compare_contract_clean(before, after, case, tolerances, absolute_limits=None):
    """Keep raw observations intact; compare independently evaluated outcome IDs.
    Caller must verify all original observation tolerances and protected asset parity.
    """
    import cycle
    ids = {o['id'] for o in case['expected']}
    if not ids:
        raise ValueError('no approved outcomes')
    def project(r):
        projected = []
        for o in r['outcomes']:
            v = o['outcomes']
            if set(v) != ids or any(type(x) is not bool for x in v.values()) or not isinstance(o['observations'], dict):
                raise ValueError('missing evaluated observations')
            projected.append(v)
        return {**r, 'outcomes': projected}
    if not before or not after:
        raise ValueError('missing comparable runs')
    expected = [dict.fromkeys(ids, True) for _ in range(before[0]['cycles'])]
    return cycle.compare_clean([project(r) for r in before], [project(r) for r in after], expected, tolerances, absolute_limits=absolute_limits)
