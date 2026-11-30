"""Bounded POSIX subprocess supervision for trusted diagnostic workers, not a sandbox."""
import json
import math
import os
import selectors
import signal
import subprocess
import sys
import time
import uuid
import psutil
from pathlib import Path

MAX_OUTPUT = 16 * 1024 * 1024
ERROR_CODES = frozenset((
    "DEPENDENCY_MISSING", "SUBPROCESS_FAILED", "SUBPROCESS_TIMEOUT",
    "FILE_MISSING", "PERMISSION_DENIED", "INVALID_INPUT", "RUNTIME_ERROR"))


def supervise(argv, stage_timeout=20, total_timeout=120):
    if os.name != 'posix':
        raise RuntimeError('POSIX process-group supervisor required')
    if not all(isinstance(x, str) and x for x in argv) or not (1 <= stage_timeout <= total_timeout <= 600):
        raise ValueError('invalid supervisor arguments')
    start = time.monotonic()
    run_id = uuid.uuid4().hex
    p = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, start_new_session=True)
    owned = {}
    root = psutil.Process(p.pid)
    def track():
        for parent in [root, *list(owned.values())]:
            try:
                for child in parent.children(recursive=True):
                    owned.setdefault((child.pid, child.create_time()), child)
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
    sel = selectors.DefaultSelector()
    sel.register(p.stdout, selectors.EVENT_READ)
    deadline = start + stage_timeout
    last = 'worker_start'
    seen = set()
    buf = b''
    received = 0
    result = None
    error = None
    timeline = []
    rc = None
    status = 'WORKER_EXIT_RUNTIME_UNVERIFIED'
    try:
        while True:
            track()
            remaining = min(deadline, start + total_timeout) - time.monotonic()
            if remaining <= 0:
                status = 'WATCHDOG_TIMEOUT_RUNTIME_UNVERIFIED'
                break
            if not sel.select(min(remaining, .1)):
                continue
            chunk = os.read(p.stdout.fileno(), 65536)
            if not chunk:
                # EOF is not completion unless the worker exits normally with one result.
                try:
                    rc = p.wait(timeout=max(.001, min(deadline, start + total_timeout) - time.monotonic()))
                except subprocess.TimeoutExpired:
                    status = 'WATCHDOG_TIMEOUT_RUNTIME_UNVERIFIED'
                    break
                if not buf and rc == 0 and result is not None and error is None:
                    status = 'SUPERVISED_RESULT_RUNTIME_UNVERIFIED'
                elif not buf and rc != 0 and error is not None and result is None:
                    status = 'WORKER_REPORTED_ERROR_RUNTIME_UNVERIFIED'
                elif error is not None or (rc == 0 and result is None) or buf:
                    status = 'WORKER_PROTOCOL_ERROR_RUNTIME_UNVERIFIED'
                break
            received += len(chunk)
            if received > MAX_OUTPUT:
                status = 'OUTPUT_LIMIT_RUNTIME_UNVERIFIED'
                break
            buf += chunk
            invalid = False
            while b'\n' in buf:
                raw, buf = buf.split(b'\n', 1)
                try:
                    msg = json.loads(raw, parse_constant=lambda _: (_ for _ in ()).throw(ValueError('nonfinite JSON')))
                    if not isinstance(msg, dict) or result is not None or error is not None:
                        raise ValueError('unexpected message')
                    if msg.get('kind') == 'stage':
                        name = msg['name']
                        if set(msg) != {'kind', 'name'} or not isinstance(name, str) or not 1 <= len(name) <= 160 or name in seen or len(seen) >= 4096:
                            raise ValueError('invalid stage')
                        seen.add(name)
                        last = name
                        timeline.append({'stage':name,'elapsed_ms':round((time.monotonic()-start)*1000,3)})
                        deadline = time.monotonic() + stage_timeout
                    elif msg.get('kind') == 'result' and set(msg) == {'kind', 'data'} and isinstance(msg['data'], dict):
                        result = msg['data']
                    elif msg.get('kind') == 'error' and set(msg) == {'kind', 'code'} and msg['code'] in ERROR_CODES:
                        error = msg['code']
                    else:
                        raise ValueError('invalid message')
                except (ValueError, TypeError, KeyError):
                    invalid = True
                    break
            if invalid:
                status = 'WORKER_PROTOCOL_ERROR_RUNTIME_UNVERIFIED'
                break
    finally:
        sel.close()
        track()
        # The worker was launched as leader of a dedicated process group.
        # Do not signal unrelated processes. Detached descendants need separate containment.
        try:
            os.killpg(p.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        for child in owned.values():
            try:
                if child.is_running() and child.status() != psutil.STATUS_ZOMBIE:
                    child.kill()
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        _, survivors = psutil.wait_procs(list(owned.values()), timeout=1)
        live_survivors = []
        for child in survivors:
            try:
                if child.is_running() and child.status() != psutil.STATUS_ZOMBIE:
                    live_survivors.append(child.pid)
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        p.stdout.close()
        try:
            p.wait(timeout=2)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait(timeout=2)
    if live_survivors:
        status = 'PROCESS_CLEANUP_INCOMPLETE_RUNTIME_UNVERIFIED'
    if status == 'SUPERVISED_RESULT_RUNTIME_UNVERIFIED':
        result = {**result, 'runId':run_id}
    return {'status': status, 'runId':run_id, 'last_stage': last, 'stage_count': len(seen),
            'stage_timeline': timeline, 'worker_exit_code':p.returncode,
            'error_code':error if status == 'WORKER_REPORTED_ERROR_RUNTIME_UNVERIFIED' else None,
            'tracked_descendants':len(owned), 'live_tracked_survivors':live_survivors,
            'cleanup_scope':'process group and observed descendants only; not containment proof',
            'elapsed_s': round(time.monotonic()-start, 3),
            'result': result if status == 'SUPERVISED_RESULT_RUNTIME_UNVERIFIED' else None}


def emit(kind, **payload):
    print(json.dumps({'kind': kind, **payload}, allow_nan=False, separators=(',', ':')), flush=True)


def run_worker(config_path):
    import importlib.util
    import contract_cycle
    import cycle
    path = Path(config_path).resolve(strict=True)
    if path.stat().st_size > 8_000_000:
        raise ValueError('configuration too large')
    config = json.loads(path.read_text(encoding='utf-8'))
    if config['mode'] not in cycle.MODES:
        raise ValueError('unknown mode')
    stage = lambda name: emit('stage', name=name)
    stage('actual_ajv_plan')
    plan = contract_cycle.actual_plan(config['contracts'], config['runner'])
    game = Path(config['game']).resolve(strict=True)
    adapter = Path(config['adapter']).resolve(strict=True)
    scenario = config['scenario']
    stage('admission')
    contract_cycle.admit(plan, scenario, game, adapter)
    stage('load_trusted_adapter')
    spec = importlib.util.spec_from_file_location('approved_precision_adapter', adapter)
    if spec is None or spec.loader is None:
        raise ValueError('adapter load failure')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    result = contract_cycle.run(plan, scenario, game, adapter, module, config['mode'], config.get('cycles', 2), stage=stage)
    stage('verify_source_identity')
    contract_cycle.admit(plan, scenario, game, adapter)
    emit('result', data=result)


def error_code(exc):
    for cls, code in ((ModuleNotFoundError,'DEPENDENCY_MISSING'),
                      (subprocess.TimeoutExpired,'SUBPROCESS_TIMEOUT'),
                      (subprocess.CalledProcessError,'SUBPROCESS_FAILED'),
                      (FileNotFoundError,'FILE_MISSING'),
                      (PermissionError,'PERMISSION_DENIED'),
                      (ValueError,'INVALID_INPUT'), (KeyError,'INVALID_INPUT')):
        if isinstance(exc, cls): return code
    return 'RUNTIME_ERROR'


def main():
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument('config', type=Path)
    p.add_argument('--worker', action='store_true')
    p.add_argument('--stage-timeout', type=float, default=45)
    p.add_argument('--total-timeout', type=float, default=180)
    a = p.parse_args()
    if a.worker:
        try:
            run_worker(a.config)
        except Exception as exc:
            emit('error',code=error_code(exc))
            return 2
    else:
        result = supervise([sys.executable, str(Path(__file__).resolve()), str(a.config.resolve()), '--worker'], a.stage_timeout, a.total_timeout)
        print(json.dumps(result, ensure_ascii=False, allow_nan=False))
        return 0 if result['status'] == 'SUPERVISED_RESULT_RUNTIME_UNVERIFIED' else 2


if __name__ == '__main__':
    raise SystemExit(main())
