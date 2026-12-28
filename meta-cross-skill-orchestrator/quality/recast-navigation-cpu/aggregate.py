"""Derive aggregate proof from actual local native and source receipts.

Only counts/hashes/metrics; no private source triangles, target coordinates,
scene binary, reference artwork, nav blobs or runtime package.
"""
import json,pathlib,hashlib
p=pathlib.Path("/tmp/meta-recast-a02");j=lambda name:json.loads((p/name).read_text())
sh=lambda name:hashlib.sha256((p/name).read_bytes()).hexdigest()
def check_replay(name):
 for line in (p/name).read_text().splitlines():
  sha,file=line.split(maxsplit=1)
  assert sh(file.strip())==sha, "deterministic replay mismatch: "+file
check_replay("source-pre-replay.sha256")
check_replay("nav-pre-replay.sha256")
assert (p/"sanitized-hall.log").stat().st_size==(p/"sanitized-corridor.log").stat().st_size==0
assert "LeakSanitizer does not work under ptrace" in (p/"sanitized-leak-blocked.log").read_text()
source=j("source-receipt.json")
r={
 "status":"VERIFIED_SCOPED_OFFLINE_NAV_QA_NOT_GAME_RUNTIME",
 "upstream":{"repo":"https://github.com/recastnavigation/recastnavigation","tag":"v1.6.0","commit":"6dc1667f580357e8a2154c28b7867bea7e8ad3a7","tree":"d6cec358e2fb658cd62ff1cb4a6640323f47c481","license":"zlib","licenseBlob":"c259ddf6cd36f4745ca71bff1092d3c9d2af900d","licenseSHA256":sh("upstream/License.txt"),"compiler":"GCC 14.2.0 Debian x86_64"},
 "source":{"scope":source["scope"],"triangleCount":source["triangles"],"meshRecords":source["meshRecords"],"actualInstances":source["instances"],"excluded":source["excluded"],"colliderBoxes":source["colliderBoxes"],"originalRoute":source["route"],"floorRangeM":source["routeFloorRange"],"triangleSoupSHA256":sh("a02-tris.f32le"),"routeRecordSHA256":sh("nav-records.txt"),"fullInternalSourceReceiptSHA256":sh("source-receipt.json"),"sourceReplayExact":True,"solidSourceParity":{"targets":len(source["solidBlocks"]),"directions":sum(len(x["actualSolidParityRays"]) for x in source["solidBlocks"]),"allOdd":all(len(v["actualTriangleHits"])%2==1 for x in source["solidBlocks"] for v in x["actualSolidParityRays"])}},
 "cases":{},"sanitizer":{"ASan_UBSan_twoModes":"PASS_NO_DIAGNOSTICS","LeakSanitizer":"BLOCKED_BY_EXECUTOR_PTRACE_NOT_TESTED","initialLeakBlockedLogSHA256":sh("sanitized-leak-blocked.log")},
 "limitations":["Full collision and articulated motion remain required.","Original camera route is not universally traversable as a foot-level agent; shallow floodwater is treated as allowed for this benchmark.","No raw game geometry/navigation assets or game runtime bytes included.","No artistic criterion, performance on mobile, whole-game movement or navigation deployment claimed."]
}
for mode in ["hall","corridor"]:
 q=j(mode+".json");s=j("sanitized-"+mode+".json");a=q["boundaryWaypointAdapter"];assert a==s["boundaryWaypointAdapter"];assert q["solidBlockedStrictReject"]==q["solidBlockedTotal"]==q["solidLineStops"]==5
 assert a["success"] and a["oldGuardHits"]==a["strictNavMisses"]==0 and a["successRays"]==3 and a["fixedEndpoints"] and a["maxActualShiftM"]<=.021
 raw_path={k:v for k,v in q["path"].items() if k not in ["corners","missedSingleNearest"]}
 raw_path["unacceptedBoundarySamples"]=len(q["path"]["missedSingleNearest"])
 compact={k:q[k] for k in ["tris","walkableSlopeTris","cells","agent","spanCount","postErodeWalkableSpans","contours","polyVerts","polyCount","detailTris","navBytes","buildMs","route","solidBlockedStrictReject","solidBlockedTotal","solidLineRays","solidLineStops","cameraPolicyNegative","offMeshLinks","directRouteRay"]}
 compact["rawPath"]=raw_path;compact["inwardAdapter"]={k:v for k,v in a.items() if k!="waypoints"};compact["nativeNavSHA256"]=sh(mode+".nav");compact["originalRawMetricsSHA256"]=sh(mode+"-original.json");compact["fullInternalMetricsSHA256"]=sh(mode+".json");compact["sanitizedRawMetricsSHA256"]=sh("sanitized-"+mode+".json");compact["sanitizeLogBytes"]=(p/("sanitized-"+mode+".log")).stat().st_size;compact["nativeNavReplayExact"]=True
 r["cases"][mode]=compact
assert r["source"]["solidSourceParity"]["directions"]==30 and r["source"]["solidSourceParity"]["allOdd"]
assert r["cases"]["hall"]["route"]["strictAccepted"]<551 and r["cases"]["hall"]["cameraPolicyNegative"]["strictNavRejected"]<26
(pathlib.Path(__file__).with_name("aggregate-proof.json")).write_text(json.dumps(r,indent=2,ensure_ascii=False)+"\n")
