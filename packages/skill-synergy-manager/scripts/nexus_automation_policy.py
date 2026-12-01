"""Pure Nexus policy: validated input -> decision, no network or scheduling side effects."""
import json
import sys

def decide(s):
    limit = s.get("worker_limit", 4)
    if type(limit) is not int or not 0 <= limit <= 4:
        raise ValueError("invalid worker limit")
    n, streak = s["n"], s["low_streak"]
    slots = s["slots"]
    if type(n) is not int or not 0 <= n <= 5 or type(streak) is not int or not 0 <= streak <= (2 if n == 0 else 1):
        raise ValueError("invalid policy state")
    if len(slots) != n or len({v["slot"] for v in slots}) != n:
        raise ValueError("invalid slot set")
    if any(v["status"] not in ("PASS", "FAIL", "UNVERIFIED", "PENDING", "NOT_STARTED") for v in slots):
        raise ValueError("invalid status")
    if n == 0:
        return {"n": 0, "useful": 0, "started": 0, "planned": 0,
                "percent": None, "coverage": None, "rejected": [],
                "action": "NOOP", "next_n": 0, "low_streak": streak}
    started = sum(v.get("started") is True for v in slots)
    def identity(value):
        return value.strip() if isinstance(value, str) and value.strip() else None

    def ledger(field):
        values = s.get(field, [])
        if not isinstance(values, list) or any(identity(v) is None for v in values):
            raise ValueError("invalid deduplication ledger")
        return {identity(v) for v in values}

    seen = ledger("prior_artifacts")
    goals = ledger("prior_goals")
    require_goal = s.get("require_goal") is True
    x = 0
    rejected = []
    for v in slots:
        if v["status"] != "PASS":
            continue
        key = identity(v.get("artifact"))
        goal = identity(v.get("goal"))
        if v.get("started") is not True or v.get("verified") is not True or key is None:
            reason = "unverified"
        elif key in seen:
            reason = "duplicate_artifact"
        elif require_goal and goal is None:
            reason = "missing_goal"
        elif goal is not None and goal in goals:
            reason = "duplicate_goal"
        else:
            seen.add(key)
            if goal is not None:
                goals.add(goal)
            x += 1
            continue
        rejected.append({"slot": v["slot"], "reason": reason})
    out = {"n": n, "useful": x, "started": started, "planned": n,
           "percent": 100*x/n, "coverage": 100*started/n, "rejected": rejected}
    if s.get("already_closed") is True:
        return dict(out, action="NOOP", low_streak=streak)
    if s.get("closed") is not True:
        return dict(out, action="WAIT", low_streak=streak)
    if any(v["status"] == "PENDING" for v in slots) and s.get("deadline_elapsed") is not True:
        return dict(out, action="WAIT", low_streak=streak)
    if 100*x < 80*n:
        if streak == 1 and s.get("repair_applied") is True:
            return dict(out, action="DOWNSHIFT" if n > 1 else "STOP_WORK",
                        next_n=n-1, low_streak=2 if n == 1 else 0)
        return dict(out, action="REPAIR_RETRY", next_n=n, low_streak=1)
    return dict(out, action="UPSHIFT" if 100*x > 80*n and n < limit else "HOLD",
                next_n=n + 1 if 100*x > 80*n and n < limit else n, low_streak=0)

if __name__ == "__main__":
    try:
        print(json.dumps(decide(json.load(sys.stdin)), sort_keys=True))
    except (KeyError, TypeError, ValueError):
        raise SystemExit("Invalid Nexus policy input")
