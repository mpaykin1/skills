#!/usr/bin/env python3
"""Skill Nexus automation audit: offline facts only; never calls external systems.
Input is a sanitized JSON snapshot of Automations.peek calls. Outputs a compact
machine-readable triage, not an assertion that a skill executed.
"""
import argparse
import json
import os
import tempfile
import re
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


def parse_result_dt(v):
    """Reject missing zones and malformed UTC offset components."""
    if not isinstance(v, str) or not v.strip():
        return None
    if not v.endswith('Z'):
        offset = re.search(r'[+-]([0-9]{2})(?::?([0-9]{2}))?(?::?([0-9]{2})(?:[.,][0-9]+)?)?$', v[10:])
        if offset is None:
            return None
        h, m, s = (int(part or 0) for part in offset.groups())
        if h >= 24 or m >= 60 or s >= 60:
            return None
    try:
        x = datetime.fromisoformat(v[:-1] + '+00:00' if v.endswith('Z') else v)
        return x.astimezone(timezone.utc) if x.utcoffset() is not None else None
    except (ValueError, OverflowError):
        return None


def digest(a, now, include_paused=False):
    enabled = a.get('is_enabled')
    if enabled is False and not include_paused:
        return None
    issues = []
    task_id = a.get('id')
    if not isinstance(task_id, str) or not task_id.strip():
        issues.append({'kind': 'invalid_task_id', 'certainty': 'observed'})
        task_id = None
    if not isinstance(enabled, bool):
        issues.append({'kind': 'invalid_enabled_state', 'certainty': 'observed'})
        enabled = None
    title = a.get('title')
    if title is not None and not isinstance(title, str):
        issues.append({'kind': 'invalid_task_title', 'certainty': 'observed'})
        title = None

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
    # Inspect timestamps only after result correlation.
    if 'scheduled_for' in result:
        result_schedule = parse_result_dt(result['scheduled_for'])
        if result_schedule is None:
            issues.append({'kind': 'invalid_result_scheduled_for', 'certainty': 'observed'})
        else:
            run_schedule = parse_dt(run.get('scheduled_for'))
            if run_schedule is None:
                issues.append({'kind': 'result_schedule_unverifiable', 'certainty': 'observed'})
            elif abs((result_schedule - run_schedule).total_seconds()) > 300:
                issues.append({'kind': 'result_schedule_mismatch', 'certainty': 'observed'})
    if 'created_at' in result:
        created = parse_result_dt(result['created_at'])
        if created is None:
            issues.append({'kind': 'invalid_result_created_at', 'certainty': 'observed'})
        else:
            started = parse_dt(run.get('started_at'))
            if started is not None and (started - created).total_seconds() > 300:
                issues.append({'kind': 'result_before_run', 'certainty': 'observed'})
            if (created - now).total_seconds() > 300:
                issues.append({'kind': 'future_result_created_at', 'certainty': 'observed'})
    if 'completed_at' in result:
        result_end = parse_result_dt(result['completed_at'])
        if result_end is None:
            issues.append({'kind': 'invalid_result_completed_at', 'certainty': 'observed'})
        else:
            if (result_end - now).total_seconds() > 300:
                issues.append({'kind': 'future_result_completed_at', 'certainty': 'observed'})
            started = parse_dt(run.get('started_at'))
            if started is not None and (started - result_end).total_seconds() > 300:
                issues.append({'kind': 'result_completed_before_run', 'certainty': 'observed'})
            run_end = parse_dt(run.get('completed_at'))
            if run_end is not None and abs((result_end - run_end).total_seconds()) > 300:
                issues.append({'kind': 'result_completion_mismatch', 'certainty': 'observed'})
            result_created = parse_result_dt(result.get('created_at'))
            if result_created is not None and result_end < result_created:
                issues.append({'kind': 'invalid_result_chronology', 'certainty': 'observed'})
    for flag in ('is_failure_message', 'requires_user_action', 'content_truncated'):
        if flag in result and not isinstance(result[flag], bool):
            issues.append({'kind': 'invalid_result_flag', 'certainty': 'observed', 'field': flag})
    if status == 'completed' and result and 'content_text' not in result:
        issues.append({'kind': 'completed_report_content_missing', 'certainty': 'observed'})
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
        'task_id': task_id, 'title': title,
        'is_enabled': enabled,
        'last_run_id': run_id, 'status': status,
        'has_result': bool(result), 'issues': issues,
        'skill_use': 'unverified', 'code_change': 'unverified',
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('snapshot', type=Path)
    ap.add_argument('--out', type=Path)
    ap.add_argument('--include-paused', action='store_true', help='Inspect paused tasks without activating them')
    ap.add_argument('--now', help='Fixed ISO 8601 time with explicit timezone')
    args = ap.parse_args()
    now = datetime.now(timezone.utc) if args.now is None else parse_result_dt(args.now)
    if now is None:
        raise SystemExit('Invalid audit time: expected ISO 8601 with timezone')
    try:
        raw = json.loads(args.snapshot.read_text(encoding='utf-8'))
    except (OSError, UnicodeError, ValueError, RecursionError):
        raise SystemExit('Invalid snapshot: unable to read or decode JSON input') from None
    if not isinstance(raw, dict) or not isinstance(raw.get('automations'), list):
        raise SystemExit('Expected object with automations list')
    # Validate identity across the entire snapshot before filtering or counting.
    seen_ids = set()
    for entry in raw['automations']:
        if not isinstance(entry, dict):
            continue
        task_id = entry.get('id')
        if isinstance(task_id, str) and task_id.strip():
            if task_id in seen_ids:
                raise SystemExit('Invalid snapshot: duplicate nonempty task ID')
            seen_ids.add(task_id)
    invalid_task_entries = sum(not isinstance(a, dict) for a in raw['automations'])
    tasks = [x for a in raw['automations'] if isinstance(a, dict) if (x := digest(a, now, include_paused=args.include_paused))]
    issues = sum(len(t['issues']) for t in tasks) + invalid_task_entries
    excluded_paused = sum(isinstance(a, dict) and a.get('is_enabled') is False for a in raw['automations']) if not args.include_paused else 0
    by_status = {}
    for task in tasks:
        status = task['status']
        by_status[status] = by_status.get(status, 0) + 1
    by_kind = {}
    by_certainty = {}
    for task in tasks:
        for issue in task['issues']:
            kind, certainty = issue['kind'], issue['certainty']
            by_kind[kind] = by_kind.get(kind, 0) + 1
            by_certainty[certainty] = by_certainty.get(certainty, 0) + 1
    if invalid_task_entries:
        by_kind['invalid_task_entries'] = invalid_task_entries
        by_certainty['observed'] = by_certainty.get('observed', 0) + invalid_task_entries
    # Count each checked task once per certainty, not each issue event.
    task_certainties = [{i['certainty'] for i in t['issues']} for t in tasks]
    report = {'task_counts_by_status': dict(sorted(by_status.items())),
              'tasks_with_observed_issues': sum('observed' in c for c in task_certainties),
              'tasks_with_suspected_issues': sum('suspected' in c for c in task_certainties),
              'tasks_with_any_issue': sum(bool(c) for c in task_certainties),
              'issue_counts_by_kind': dict(sorted(by_kind.items())),
              'issue_counts_by_certainty': dict(sorted(by_certainty.items())),
              'total_task_entries': len(raw['automations']),
              'excluded_paused_entries': excluded_paused,
              'active_tasks_checked': sum(t['is_enabled'] is True for t in tasks),
              'paused_tasks_checked': sum(t['is_enabled'] is False for t in tasks),
              'unknown_enabled_tasks_checked': sum(t['is_enabled'] is None for t in tasks), 'issues': issues,
              'invalid_task_entries': invalid_task_entries,
              'snapshot_issues': ([{'kind': 'invalid_task_entries', 'certainty': 'observed',
                                    'count': invalid_task_entries}] if invalid_task_entries else []),
              'notes': 'Diagnostics only; no skill usage or code changes verified',
              'tasks': tasks}
    encoded = json.dumps(report, ensure_ascii=True, indent=2) + '\n'
    if args.out:
        try:
            if args.out.resolve() == args.snapshot.resolve() or (
                args.out.exists() and args.out.samefile(args.snapshot)
            ):
                raise SystemExit('Output must differ from input snapshot')
        except (OSError, RuntimeError):
            raise SystemExit('Unable to validate audit output') from None
        temporary = None
        try:
            with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8',
                                             dir=args.out.parent, delete=False) as stream:
                temporary = stream.name
                stream.write(encoded)
            os.replace(temporary, args.out)
        except (OSError, UnicodeError):
            raise SystemExit('Unable to write audit report') from None
        finally:
            if temporary is not None:
                try:
                    os.unlink(temporary)
                except OSError:
                    pass
    else:
        print(encoded, end='')


if __name__ == '__main__':
    main()
