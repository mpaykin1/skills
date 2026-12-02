"""Measure verified run output; never infer throughput from task counts or plans."""
import argparse
import json
from pathlib import Path
from collections import Counter
from datetime import datetime
from statistics import median
from optimizer import analyze


def moment(value):
    d = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if d.tzinfo is None:
        raise ValueError('Timezone required')
    return d


def summarize(ledger, runs):
    check = analyze(ledger)
    if not check['valid']:
        return {'status': 'invalid_ledger', 'metrics': None}
    ids, outputs, finished, useful, elapsed, unblock = set(), set(), set(), 0, 0., []
    # Source receipts must have been independently checked by META FINISH.
    # Run records themselves cannot verify a remote result. Repeated outputs count once.
    ordered = sorted(runs, key=lambda r: moment(r['startedAt']))
    previous_end = None
    for r in ordered:
        if not isinstance(r['runId'], str) or not r['runId'] or r['runId'] in ids:
            raise ValueError('Duplicate/invalid run ID')
        ids.add(r['runId'])
        start, end = moment(r['startedAt']), moment(r['endedAt'])
        if end <= start or (previous_end is not None and start < previous_end):
            raise ValueError('Invalid or overlapping single-writer run interval')
        previous_end = end
        elapsed += (end-start).total_seconds()/3600
        new = False
        for output in r.get('outputs', []):
            if output.get('kind') not in ('accepted_task', 'accepted_reusable_output') or output.get('readbackVerified') is not True or not output.get('receipt'):
                continue
            key = output.get('outputId')
            if not isinstance(key,str) or not key:
                raise ValueError('Missing output ID')
            if key in outputs:
                continue
            outputs.add(key)
            if output['kind'] == 'accepted_task':
                task_id = output.get('taskId')
                if not isinstance(task_id,str) or not task_id:
                    raise ValueError('Missing completed task ID')
                if task_id in finished:
                    continue
                finished.add(task_id)
            new = True
        useful += int(new)
        for event in r.get('clearedBlockers', []):
            if event.get('readbackVerified') is True and event.get('receipt'):
                hours = (moment(event['clearedAt']) - moment(event['blockedAt'])).total_seconds()/3600
                if hours < 0:
                    raise ValueError('Negative blocker duration')
                unblock.append(hours)
    n = len(ordered)
    return {'status': 'measured_from_supplied_verified_receipts' if n else 'no_run_records',
            'ledger_revision': ledger['revision'], 'ledger_tasks': len(ledger['tasks']),
            'ledger_statuses': dict(Counter(t['status'] for t in ledger['tasks'])),
            'run_count': n, 'useful_runs': useful if n else None,
            'useful_run_rate': useful/n if n else None, 'unique_completed_tasks': len(finished) if n else None,
            'completed_tasks_per_hour': len(finished)/elapsed if elapsed else None,
            'median_unblock_hours': median(unblock) if unblock else None,
            'note': 'All supplied eligible runs count, including failures. No receipts were independently fetched by this module. Ledger status alone is not throughput.'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('ledger',type=Path); p.add_argument('--runs',type=Path)
    a=p.parse_args()
    ledger=json.loads(a.ledger.read_text(encoding='utf-8'))
    runs=json.loads(a.runs.read_text(encoding='utf-8')) if a.runs else []
    if not isinstance(runs,list): p.error('Run log must be an array')
    print(json.dumps(summarize(ledger,runs),ensure_ascii=False,indent=2))


if __name__=='__main__':
    main()
