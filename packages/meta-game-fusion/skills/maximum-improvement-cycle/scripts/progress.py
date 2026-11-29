"""Calculate relative improvements without conflating incompatible metrics."""
import argparse
import json
import math
from pathlib import Path

def number(x):
    return type(x) in (int, float) and math.isfinite(x) and x >= 0

def require(ok, message):
    if not ok:
        raise ValueError(message)

def relative(base, value, direction):
    if base == 0:
        return None
    sign = 1 if direction == "higher" else -1
    return sign * (value - base) / base * 100

def calculate(doc):
    rows = doc.get("metrics")
    require(isinstance(rows, list) and len(rows) <= 1000, "metrics list")
    results, seen = [], set()
    for m in rows:
        ident = m.get("id")
        require(isinstance(ident, str) and ident.strip() and ident not in seen, "unique metric id")
        seen.add(ident)
        direction = m.get("direction")
        require(direction in ("higher", "lower"), "direction")
        require(m.get("kind") in ("measured", "proxy"), "kind")
        require(isinstance(m.get("unit"), str) and m["unit"].strip(), "unit")
        require(isinstance(m.get("basis"), str) and m["basis"].strip(), "basis")
        b, a = m.get("before"), m.get("after")
        require(all(v is None or number(v) for v in (b, a)), "nonnegative finite metric values")
        protocols = (m.get("before_protocol"), m.get("after_protocol"))
        comparable = (number(b) and number(a) and
                      all(isinstance(p, str) and p.strip() for p in protocols) and
                      protocols[0] == protocols[1])
        if m["unit"] == "%":
            require(all(v is None or v <= 100 for v in (b, a)), "percentage scale 0..100")
        r = dict(id=ident, unit=m["unit"], kind=m["kind"], before=b, after=a,
                 basis=m["basis"], comparable=bool(comparable),
                 improvement_pct=relative(b,a,direction) if comparable else None,
                 absolute_change=a-b if comparable else None,
                 percentage_points=a-b if comparable and m["unit"] == "%" else None,
                 reason=("zero baseline" if b == 0 else None) if comparable else "missing or noncomparable measurement")
        f=m.get("forecast")
        if f is not None:
            lo, hi=f.get("low"), f.get("high")
            require(number(lo) and number(hi) and lo <= hi, "forecast range")
            if m["unit"] == "%":
                require(hi <= 100, "percentage forecast range")
            require(type(f.get("available_now")) is bool, "forecast availability")
            require(isinstance(f.get("basis"),str) and f["basis"].strip(), "forecast basis")
            estimates=[relative(a,v,direction) for v in (lo,hi)] if number(a) else [None,None]
            r["forecast"] = dict(status="conditional estimate", available_now=f["available_now"],
                                 target_range=[lo,hi], basis=f["basis"],
                                 improvement_pct_range=sorted(estimates) if all(v is not None for v in estimates) else None,
                                 absolute_change_range=[lo-a,hi-a] if number(a) else None)
        results.append(r)
    return {"metrics":results,"overall_improvement_pct":None,
            "note":"No heterogeneous aggregate; input measurements and forecast basis must be independently verified."}

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("input", type=Path)
    args=p.parse_args()
    print(json.dumps(calculate(json.loads(args.input.read_text(encoding="utf-8"))),ensure_ascii=False,indent=2,allow_nan=False))
