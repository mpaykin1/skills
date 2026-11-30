"""Pure Nexus policy: validated input -> decision, no network or scheduling side effects."""
import json
import sys

def decide(s):
    n, streak = s["n"], s["low_streak"]
    slots = s["slots"]
    if type(n) is not int or not 1 <= n <= 5 or type(streak) is not int or not 0 <= streak <= 1:
        raise ValueError("invalid policy state")
    if len(slots) != n or len({v["slot"] for v in slots}) != n:
        raise ValueError("invalid slot set")
    if any(v["status"] not in ("PASS", "FAIL", "UNVERIFIED", "PENDING", "NOT_STARTED") for v in slots):
        raise ValueError("invalid status")
    started = sum(v.get("started") is True for v in slots)
    seen = set()
    x = 0
    for v in slots:
        if v["status"] == "PASS":
            key = v.get("artifact")
            if v.get("started") is True and v.get("verified") is True and isinstance(key, str) and key.strip() and key not in seen:
                seen.add(key)
                x += 1
    out = {"n": n, "useful": x, "started": started, "planned": n,
           "percent": 100*x/n, "coverage": 100*started/n}
    if s.get("already_closed") is True:
        return dict(out, action="NOOP", low_streak=streak)
    if s.get("closed") is not True:
        return dict(out, action="WAIT", low_streak=streak)
    if any(v["status"] == "PENDING" for v in slots) and s.get("deadline_elapsed") is not True:
        return dict(out, action="WAIT", low_streak=streak)
    if 100*x < 80*n:
        if streak == 1 and s.get("repair_applied") is True:
            return dict(out, action="DOWNSHIFT" if n > 1 else "STOP_WORK",
                        next_n=max(1,n-1), low_streak=0)
        return dict(out, action="REPAIR_RETRY", next_n=n, low_streak=1)
    return dict(out, action="UPSHIFT" if 100*x > 80*n and n < 5 else "HOLD",
                next_n=min(5,n+1) if 100*x > 80*n else n, low_streak=0)

if __name__ == "__main__":
    try:
        print(json.dumps(decide(json.load(sys.stdin)), sort_keys=True))
    except (KeyError, TypeError, ValueError):
        raise SystemExit("Invalid Nexus policy input")
