"""Produce unfilled standards manifest. No fake passes/evidence."""
import json,sys
from pathlib import Path
from check_reference_standards import STANDARDS,digest
d=json.loads(STANDARDS.read_text())
profile=sys.argv[1] if len(sys.argv)>1 else "A02-FLOODED-CITY"
empty={"path":"","sha256":"","observation":""}
m={"schema":1,"scene_id":profile,"standard_catalog_sha256":digest(STANDARDS),"reviewer":"","owner_scope":"pending independent owner review","artifact":empty,"frozen_reference_contract":empty,"owner_art_v2_manifest":empty,
   "feature_inventory":{f:{"state":"","reason":"","evidence":empty} for f in d["features"]},
   "protected_versions":{k:empty for k in d["profiles"].get("A02-FLOODED-CITY" if profile.startswith("A02") else profile,{}).get("protected_hashes",{})},
   "rule_reviews":[{"id":r["id"],"status":"","artifact_sha256":"","observation":"","evidence":{k:empty for k in r["required_evidence"]}} for r in d["rules"]]}
print(json.dumps(m,ensure_ascii=False,indent=2))
