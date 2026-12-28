#!/usr/bin/env python3
"""Summarize actual paired native CPU timings and MicroProfile per-frame CSV.
No input bytes or raw source digest emitted by default. No performance claim
if stage/frame/byte gates fail."""
import csv, json, math, pathlib, statistics, sys
P=pathlib.Path
LABELS=["Transport total","gzip9 pack","base64 encode","base64 decode","gzip unpack","SHA256 source","Exact byte gate"]
def p95(x):
    return sorted(x)[math.ceil(.95*len(x))-1]
def stats(x):
    return {"median_ms":statistics.median(x),"p95_ms":p95(x),"min_ms":min(x),"max_ms":max(x)}
def log(p):
    ls=p.read_text().splitlines()
    h=[l for l in ls if l.startswith("META_RESULT ")]
    assert len(h)==1
    meta=dict(x.split("=",1) for x in h[0].split()[1:])
    assert meta["exact"]=="1"
    rows=[list(map(float,l.split()[1:])) for l in ls if l.startswith("META_TIMING ")]
    assert len(rows)==int(meta["iterations"])
    assert [int(r[0]) for r in rows]==list(range(len(rows)))
    assert all(math.isfinite(v) and v>0 for r in rows for v in r[1:])
    return meta,rows
def main():
    path=P(sys.argv[1] if len(sys.argv)>1 else "results")
    count=int(sys.argv[2] if len(sys.argv)>2 else 6)
    paired=[]; stage_rows=[]; ref=None; all_data={"off":{1:[],2:[]},"on":{1:[],2:[]}}
    for k in range(count):
        pair={}
        for mode,m in [("off","0"),("on","1")]:
            meta,rows=log(path/f"paired-{k}-{mode}.log")
            assert meta.pop("mode")==m
            if ref is None: ref=meta
            assert ref==meta,"input/codec/iteration mismatch"
            pair[mode]={"wall":stats([r[1] for r in rows]),"process_cpu":stats([r[2] for r in rows])}
            for idx in [1,2]: all_data[mode][idx].extend(r[idx] for r in rows)
            if mode=="on": onRows=rows
        pair["wall_delta_percent"]=100*(pair["on"]["wall"]["median_ms"]/pair["off"]["wall"]["median_ms"]-1)
        pair["cpu_delta_percent"]=100*(pair["on"]["process_cpu"]["median_ms"]/pair["off"]["process_cpu"]["median_ms"]-1)
        with (path/f"paired-{k}-on_timer_frames.csv").open() as f:
            parsed=list(csv.DictReader(f,skipinitialspace=True))
        pos=[{l:float(row[l]) for l in LABELS} for row in parsed if float(row[LABELS[0]])>0]
        n=int(ref["iterations"]);assert len(pos)==n+3,"dropped or missing frame"
        measured=pos[3:]
        for i,r in enumerate(measured):
            assert all(math.isfinite(v) and v>0 for v in r.values()),"unrecorded marker"
            assert sum(r[l] for l in LABELS[1:])<=r[LABELS[0]]+.025,"scope hierarchy mismatch"
            # Capture and outer sample must correspond to the same measured work;
            # outer timing additionally contains Flip and OS scheduling.
            assert abs(r[LABELS[0]]-onRows[i][1])<max(5,onRows[i][1]*.18),"capture/sample mismatch"
        stage_rows.extend(measured)
        paired.append(pair)
    summary={
      "scope":"native equivalent gzip9/base64/roundtrip/SHA256 packaging; not game runtime or GPU",
      "pairs":count,"iterations_per_pair_per_mode":int(ref["iterations"]),
      "exact_native_roundtrips":2*count*int(ref["iterations"]),
      "original_data_byte_gate":"all expected gzip/base64/raw/SHA256 comparisons matched; input identity kept private",
      "source_bytes":int(ref["source_bytes"]),"gzip_bytes":int(ref["gzip_bytes"]),"base64_bytes":int(ref["base64_bytes"]),"zlib_version":ref["zlib"],
      "all_samples":{m:{k:stats(all_data[m][idx]) for idx,k in [(1,"wall"),(2,"process_cpu")]} for m in all_data},
      "paired":paired,
      "pair_median_percent_delta":{k:{"median":statistics.median([p[k] for p in paired]),"range":[min(p[k] for p in paired),max(p[k] for p in paired)]} for k in ["wall_delta_percent","cpu_delta_percent"]},
      "captured_measured_frames":len(stage_rows),
      "native_marker_stats":{l:stats([r[l] for r in stage_rows]) for l in LABELS},
      "native_marker_wall_share_percent":{l:100*sum(r[l] for r in stage_rows)/sum(r[LABELS[0]] for r in stage_rows) for l in LABELS[1:]},
      "overhead_note":"observed paired delta includes scheduler and profiler Flip; variability across pairs prevents isolated overhead estimate",
      "no_game_fps_inference":True}
    print(json.dumps(summary,indent=2))
if __name__=="__main__": main()
