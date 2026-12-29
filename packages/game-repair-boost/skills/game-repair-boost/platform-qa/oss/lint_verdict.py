"""Fail closed on absent/expired instrumentation; retain actionable console findings."""
from collections import Counter

def browser_check(data):
    if not isinstance(data,list) or not all(isinstance(r,dict) for r in data):return "BLOCKED"
    expected=Counter([("axe",False),("axe",True),("webgl-lint",False)])
    if any(type(r.get("mobile")) is not bool or not isinstance(r.get("tool"),str) for r in data):return "BLOCKED"
    if Counter((r["tool"],r["mobile"]) for r in data)!=expected:return "BLOCKED"
    if any(r.get("probe_error") for r in data):return "BLOCKED"
    lint=next(r for r in data if r["tool"]=="webgl-lint")
    for key in ("lifetime_before","lifetime_after"):
        s=lint.get(key,{})
        if not isinstance(s,dict) or s.get("active") is not True or s.get("unsupported")!=0 or s.get("lost")!=0 or s.get("removedOrReplaced")!=0:return "BLOCKED"
        if not isinstance(s.get("contexts"),int) or s["contexts"]<=0 or not isinstance(s.get("requests"),int) or s["requests"]<s["contexts"]:return "BLOCKED"
    if lint.get("instrumentation") is not True:return "BLOCKED"
    for r in data:
        if not isinstance(r.get("page_errors"),list) or not isinstance(r.get("warnings_errors"),list):return "BLOCKED"
        if r.get("page_errors") or r.get("warnings_errors"):return "FINDINGS"
        if r["tool"]=="axe":
            for p in ("start","gameplay"):
                d=r.get(p)
                if not isinstance(d,dict) or not isinstance(d.get("violations"),list) or not isinstance(d.get("passes"),int):return "BLOCKED"
                if d["violations"]:return "FINDINGS"
    return "PASS_SCOPED"
