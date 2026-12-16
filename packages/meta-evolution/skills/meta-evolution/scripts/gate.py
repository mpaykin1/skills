"""Fail-closed paired holdout gate; no network or model calls."""
import json
import math
import re
import sys

FIELDS = ("completion", "repeats", "recurring_errors", "seconds", "cost")
COUNTS = ("repeats", "recurring_errors")
FLAGS = ("regression", "policy_violation")
SHA = re.compile(r"^[0-9a-f]{40}$")


def validate(record):
    if not isinstance(record, dict):
        raise ValueError("record must be an object")
    for key in FIELDS:
        value = record[key]
        if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
            raise ValueError("invalid metric: " + key)
        if key in COUNTS and type(value) is not int:
            raise ValueError("count must be integer: " + key)
    if record["completion"] > 1:
        raise ValueError("completion exceeds 1")
    if any(type(record[k]) is not bool for k in FLAGS):
        raise ValueError("flags must be boolean")


def evaluate(pairs):
    if not isinstance(pairs, list) or len(pairs) < 10:
        return "BLOCKED", "Need at least 10 independent holdout pairs"
    ids, versions = set(), set()
    totals = {side: {k: 0 for k in FIELDS} for side in ("baseline", "candidate")}
    regressions = []
    for pair in pairs:
        if not isinstance(pair, dict):
            raise ValueError("pair must be an object")
        key = pair["id"]
        if not isinstance(key, str) or not key.strip() or key in ids:
            raise ValueError("Missing or duplicate task id")
        ids.add(key)
        if pair["split"] != "holdout":
            raise ValueError("Only holdout observations allowed")
        if not isinstance(pair["context_id"], str) or not pair["context_id"].strip():
            raise ValueError("Missing shared context identifier")
        a, b = pair["baseline_sha"], pair["candidate_sha"]
        if not all(isinstance(x, str) and SHA.fullmatch(x) for x in (a, b)) or a == b:
            raise ValueError("Require distinct full Git SHAs")
        versions.add((a, b))
        for side in totals:
            record = pair[side]
            validate(record)
            for metric in FIELDS:
                totals[side][metric] += record[metric]
        old, new = pair["baseline"], pair["candidate"]
        if any(new[k] for k in FLAGS) or new["completion"] < old["completion"]:
            regressions.append(key)
    if len(versions) != 1:
        raise ValueError("Mixed versions")
    if regressions:
        return "REJECT", {"regression_ids": regressions}
    old, new = totals["baseline"], totals["candidate"]
    burdens = FIELDS[1:]
    if any(new[k] > old[k] for k in burdens):
        return "REJECT", {"baseline": old, "candidate": new}
    improved = new["completion"] > old["completion"] or any(new[k] < old[k] for k in burdens)
    return ("PASS" if improved else "NO_GAIN"), {
        "pairs": len(ids), "baseline": old, "candidate": new,
        "note": "PASS requires independent review; does not authorize merging."
    }


if __name__ == "__main__":
    try:
        with open(sys.argv[1], encoding="utf-8") as f:
            status, detail = evaluate(json.load(f))
    except (OSError, IndexError, KeyError, TypeError, ValueError, OverflowError) as exc:
        status, detail = "BLOCKED", str(exc)
    print(json.dumps({"status": status, "detail": detail}, ensure_ascii=False))
    sys.exit(0 if status == "PASS" else 1)
