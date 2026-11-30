"""Absolute per-run proxy budgets; shared by the clean comparison gate."""
import math

METRICS = frozenset(('raf_p95_ms','raf_p99_ms','raf_max_ms','long_task_ms'))


def check_limits(runs, limits):
    if not isinstance(limits,dict) or set(limits)!=METRICS:
        raise ValueError('predeclared absolute limits for every metric required')
    if any(type(v) not in (int,float) or not math.isfinite(v) or v<0 for v in limits.values()):
        raise ValueError('invalid absolute limits')
    failures=[]
    for r in runs:
        for key in sorted(METRICS):
            v=r['data'].get(key)
            if type(v) not in (int,float) or not math.isfinite(v) or v<0:
                raise ValueError('missing/invalid absolute metric '+key)
            if v>limits[key]:
                failures.append({'runId':r['runId'],'metric':key,'observed':v,'limit':limits[key]})
    return failures
