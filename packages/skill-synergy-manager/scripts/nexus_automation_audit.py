#!/usr/bin/env python3
"""Skill Nexus automation audit: offline facts only; never calls external systems.
Input is a sanitized JSON snapshot of Automations.peek calls. Outputs a compact
machine-readable triage, not an assertion that a skill executed.
"""
import argparse
import json
from pathlib import Path
from datetime import datetime, timezone


def parse_dt(v):
    if not isinstance(v, str) or not v.strip():
        return None
    try:
        x = datetime.fromisoformat(v.replace('Z', '+00:00'))
        return x.astimezone(timezone.utc) if x.tzinfo else x.replace(tzinfo=timezone.utc)
    except (ValueError, OverflowError):
        return None


def digest(a, now, include_paused=False):
    if not a.get('is_enabled') and not include_paused:
        return None
    issues = []

    def mapping(value, field):
        if value is None:
            return {}
        if not isinstance(value, dict):
            issues.append({'kind': 'invalid_' + field, 'certainty': 'observed'})
            return {}
        return value

    rd = mapping(a.get('run_details'), 'run_details')
    # Delivery metadata is a contract observation, not proof of delivery.
    if 'delivery_status' in rd and rd['delivery_status'] is not None and rd['delivery_status'] != 'unknown':
        issues.append({'kind': 'invalid_delivery_status', 'certainty': 'observed'})
    run = mapping(rd.get('last_run'), 'last_run')
    result = mapping(rd.get('latest_result'), 'latest_result')
    raw_status = run.get('recorded_status')
    status = 'unknown'
    if isinstance(raw_status, str) and raw_status in ('completed', 'failed', 'no_update', 'in_progress'):
        status = raw_status
    elif raw_status is not None:
        issues.append({'kind': 'unknown_run_status', 'certainty': 'observed'})
    # A result from a different run cannot describe the current run.
    run_id = run.get('id')
    if run_id is not None and not (isinstance(run_id, str) and run_id.strip()):
        issues.append({'kind': 'invalid_last_run_id', 'certainty': 'observed'})
        run_id = None
    result_id = result.get('run_id')
    if result and not (isinstance(run_id, str) and run_id.strip() and isinstance(result_id, str) and result_id.strip()):
        issues.append({'kind': 'unlinked_result', 'certainty': 'observed'})
        result = {}
    elif run.get('id') and result.get('run_id') and run['id'] != result['run_id']:
        issues.append({'kind': 'stale_result', 'certainty': 'observed'})
        result = {}
    for flag in ('is_failure_message', 'requires_user_action', 'content_truncated'):
        if flag in result and not isinstance(result[flag], bool):
            issues.append({'kind': 'invalid_result_flag', 'certainty': 'observed', 'field': flag})
    raw_text = result.get('content_text')
    if 'content_text' in result and not isinstance(raw_text, str):
        issues.append({'kind': 'invalid_result_content_text', 'certainty': 'observed'})
    if status == 'completed' and isinstance(raw_text, str) and not raw_text.strip():
        issues.append({'kind': 'completed_empty_report', 'certainty': 'observed'})
    if status == 'completed' and isinstance(raw_text, str) and raw_text.strip() and rd.get('delivery_status') == 'unknown':
        issues.append({'kind': 'report_delivery_unknown', 'certainty': 'observed'})
    text = raw_text if isinstance(raw_text, str) else ''
    if not run:
        issues.append({'kind': 'no_last_run', 'certainty': 'observed'})
    if status == 'failed' or result.get('is_failure_message') is True:
        issues.append({'kind': 'failed', 'certainty': 'observed'})
    if result.get('requires_user_action') is True:
        issues.append({'kind': 'requires_user_action', 'certainty': 'observed'})
    if status == 'completed' and not result:
        issues.append({'kind': 'completed_without_result', 'certainty': 'observed'})
    if status == 'no_update':
        issues.append({'kind': 'no_update', 'certainty': 'observed'})
    if result.get('content_truncated') is True:
        issues.append({'kind': 'truncated_result', 'certainty': 'observed'})
    if 'scheduled_for' in run:
        scheduled = parse_dt(run['scheduled_for'])
        if scheduled is None:
            issues.append({'kind': 'invalid_scheduled_for', 'certainty': 'observed'})
        else:
            started = parse_dt(run.get('started_at'))
            if started is not None and (scheduled - started).total_seconds() > 300:
                issues.append({'kind': 'early_run_start', 'certainty': 'observed'})
    if status != 'in_progress' and 'started_at' in run:
        if parse_dt(run['started_at']) is None:
            issues.append({'kind': 'missing_or_invalid_started_at', 'certainty': 'observed'})
        elif (parse_dt(run['started_at']) - now).total_seconds() > 300:
            issues.append({'kind': 'future_started_at', 'certainty': 'observed'})
    if status == 'in_progress':
        if run.get('completed_at') is not None:
            issues.append({'kind': 'unexpected_completed_at', 'certainty': 'observed'})
        t = parse_dt(run.get('started_at'))
        if t is None:
            issues.append({'kind': 'missing_or_invalid_started_at', 'certainty': 'observed'})
        else:
            age = (now - t).total_seconds()
            # Allow up to five minutes of clock skew.
            if age < -300:
                issues.append({'kind': 'future_started_at', 'certainty': 'observed'})
            elif age > 7200:
                issues.append({'kind': 'long_running', 'certainty': 'suspected'})
    if status in ('completed', 'failed', 'no_update') and 'completed_at' in run:
        completed = parse_dt(run['completed_at'])
        if completed is None:
            issues.append({'kind': 'invalid_completed_at', 'certainty': 'observed'})
        else:
            started = parse_dt(run.get('started_at'))
            if started is not None and completed < started:
                issues.append({'kind': 'invalid_run_chronology', 'certainty': 'observed'})
            if (completed - now).total_seconds() > 300:
                issues.append({'kind': 'future_completed_at', 'certainty': 'observed'})
    # Results are prose, not execution traces: only suspect zero-value progress.
    needles = ('новых изменений не внесено', '0 п.п.', 'ничего не изменено', 'no changes made', 'no commits')
    if any(x in text.lower() for x in needles):
        issues.append({'kind': 'possibly_idle_run', 'certainty': 'suspected'})
    # Skill evidence must be checked against actual artifacts/commands.
    return {
        'task_id': a.get('id'), 'title': a.get('title'),
        'is_enabled': bool(a.get('is_enabled')),
        'last_run_id': run_id, 'status': status,
        'has_result': bool(result), 'issues': issues,
        'skill_use': 'unverified', 'code_change': 'unverified',
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('snapshot', type=Path)
    ap.add_argument('--out', type=Path)
    ap.add_argument('--include-paused', action='store_true', help='Inspect paused tasks without activating them')
    args = ap.parse_args()
    raw = json.loads(args.snapshot.read_text(encoding='utf-8'))
    if not isinstance(raw, dict) or not isinstance(raw.get('automations'), list):
        raise SystemExit('Expected object with automations list')
    # Validate identity across the entire snapshot before filtering or counting.
    seen_ids = set()
    for entry in raw['automations']:
        if not isinstance(entry, dict):
            continue
        task_id = entry.get('id')
        if isinstance(task_id, str) and task_id:
            if task_id in seen_ids:
                raise SystemExit('Invalid snapshot: duplicate nonempty task ID')
            seen_ids.add(task_id)
    now = datetime.now(timezone.utc)
    invalid_task_entries = sum(not isinstance(a, dict) for a in raw['automations'])
    tasks = [x for a in raw['automations'] if isinstance(a, dict) if (x := digest(a, now, include_paused=args.include_paused))]
    issues = sum(len(t['issues']) for t in tasks) + invalid_task_entries
    report = {'active_tasks_checked': sum(t['is_enabled'] for t in tasks),
              'paused_tasks_checked': sum(not t['is_enabled'] for t in tasks), 'issues': issues,
              'invalid_task_entries': invalid_task_entries,
              'snapshot_issues': ([{'kind': 'invalid_task_entries', 'certainty': 'observed',
                                    'count': invalid_task_entries}] if invalid_task_entries else []),
              'notes': 'Diagnostics only; no skill usage or code changes verified',
              'tasks': tasks}
    encoded = json.dumps(report, ensure_ascii=False, indent=2) + '\n'
    if args.out:
        args.out.write_text(encoded, encoding='utf-8')
    else:
        print(encoded, end='')


if __name__ == '__main__':
    main()
