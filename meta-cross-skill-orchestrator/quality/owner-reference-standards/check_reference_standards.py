"""85-rule evidence inventory gate; DOES NOT score art or authenticate observations.
Mandatory companion to meta-art-direction-guard owner-art-acceptance-v2.
Real V2 manifest and referenced native evidence must exist locally. No private
reference frames need be committed. CLI refuses missing, stale, incomplete or
contradictory evidence. Only a scoped, separately verified owner decision can
approve artwork; this script never upgrades a candidate to owner accepted.
"""
from pathlib import Path
import hashlib, json, sys, importlib.util
from PIL import Image
HERE = Path(__file__).resolve().parent
STANDARDS = HERE / "standards.json"
class Invalid(ValueError): pass
IMAGE_KINDS={"matched-hero","portrait","thumbnail","grayscale","silhouette","depth","detail-map","geometry-overlay","neutral","macro","near-far"}
def evidence_kind(root,e,kind):
    p=proof(root,e)
    if kind in IMAGE_KINDS:
        try:
            with Image.open(p) as im:
                if im.width<32 or im.height<32:raise Invalid("invalid tiny visual evidence: "+kind)
                im.verify()
        except (OSError,ValueError) as ex:raise Invalid("invalid visual evidence for "+kind) from ex
    return p
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def proof(root, e):
    if not isinstance(e,dict) or not isinstance(e.get("path"),str) or not isinstance(e.get("sha256"),str):
        raise Invalid("missing evidence path or sha256")
    path=(root / e["path"]).resolve()
    if not path.is_relative_to(root): raise Invalid("evidence outside authorized proof root")
    if not path.is_file() or digest(path)!=e["sha256"]: raise Invalid("missing/stale evidence: "+e["path"])
    return path
def run_v2(root, entry, v2_script=None):
    p=proof(root, entry)
    choices=[HERE.parent/"owner-art-acceptance-v2"/"art_acceptance.py"]
    script=Path(v2_script).resolve() if v2_script else next((x for x in choices if x.is_file()),None)
    if not script or not script.is_file(): raise Invalid("canonical owner-art-acceptance-v2 script unavailable")
    manifest=json.loads(p.read_text())
    if manifest.get("schema")!=2: raise Invalid("V2 schema 2 mandatory for new passes")
    spec=importlib.util.spec_from_file_location("meta_owner_art_v2",script)
    if not spec or not spec.loader: raise Invalid("cannot load V2 script")
    gate=importlib.util.module_from_spec(spec);spec.loader.exec_module(gate)
    return gate.evaluate(manifest,p.parent)
def text(v):return isinstance(v,str) and len(v.strip())>=8
def evaluate(manifest,proof_root,standards_path=STANDARDS,v2_script=None):
    root=Path(proof_root).resolve()
    try:
        standards=json.loads(Path(standards_path).read_text())
        if manifest.get("schema")!=1 or manifest.get("standard_catalog_sha256")!=digest(Path(standards_path)):
            raise Invalid("wrong/stale standard catalog")
        if not text(manifest.get("scene_id")) or not text(manifest.get("reviewer")):raise Invalid("scene and independent reviewer identity missing")
        artifact=proof(root,manifest["artifact"])
        artifact_sha=digest(artifact)
        freeze=proof(root,manifest["frozen_reference_contract"])
        if not text(manifest.get("owner_scope")):raise Invalid("owner scope missing")
        required=set(standards["features"]);inv=manifest.get("feature_inventory",{})
        if set(inv)!=required:raise Invalid("feature inventory incomplete or unexpected")
        scene=manifest["scene_id"]
        profile_key="A02-FLOODED-CITY" if scene.upper().startswith("A02") else scene
        required_profile=standards.get("profiles",{}).get(profile_key,{})
        forced=set(required_profile.get("required_features",[]))|{"core"}
        present=set()
        for feature,x in inv.items():
            if x.get("state") not in {"present","absent"} or not text(x.get("reason")):raise Invalid("unreviewed feature: "+feature)
            proof(root,x["evidence"])
            if x["state"]=="present":present.add(feature)
            elif feature in forced:raise Invalid("required feature cannot be absent: "+feature)
        protected=manifest.get("protected_versions",{})
        for name,sha in required_profile.get("protected_hashes",{}).items():
            if name not in protected or digest(proof(root,protected[name]))!=sha:
                raise Invalid("protected baseline missing or changed: "+name)
        applicable={r["id"]:r for r in standards["rules"] if r["feature"] in present}
        other={r["id"] for r in standards["rules"]}-set(applicable)
        results=manifest.get("rule_reviews",[])
        if not isinstance(results,list):raise Invalid("invalid rule reviews")
        found={}
        for r in results:
            i=r.get("id")
            if i in found:raise Invalid("duplicate rule: "+str(i))
            found[i]=r
        missing=set(applicable)-set(found);extra=set(found)-set(applicable)
        if missing:raise Invalid("unreviewed rule IDs: "+",".join(sorted(missing)))
        if extra:raise Invalid("extra/unapplicable rule IDs: "+",".join(sorted(extra)))
        failures=[]
        for i,rule in applicable.items():
            r=found[i]
            if r.get("status") not in {"observed-pass","needs-rework"} or not text(r.get("observation")):
                raise Invalid("unsupported/blank result: "+i)
            if r.get("artifact_sha256")!=artifact_sha:raise Invalid("stale artifact result: "+i)
            ev=r.get("evidence",{})
            if set(ev)!=set(rule["required_evidence"]):raise Invalid("evidence kinds missing or extra: "+i)
            for k,item in ev.items():
                evidence_kind(root,item,k)
                if not text(item.get("observation")):raise Invalid("evidence observation missing: "+i+":"+k)
            for a,b in [("matched-hero","neutral"),("matched-hero","portrait"),("thumbnail","grayscale"),("depth","geometry-overlay")]:
                if a in ev and b in ev and ev[a]["sha256"]==ev[b]["sha256"]:raise Invalid("distinct visual evidence required: "+i+":"+a+"/"+b)
            if r["status"]=="needs-rework":failures.append(i)
        v2=run_v2(root,manifest["owner_art_v2_manifest"],v2_script)
        if v2.get("status")=="BLOCKED_EVIDENCE":raise Invalid("V2 blocked: "+str(v2.get("reason")))
        if v2.get("artifact_sha256")!=artifact_sha:raise Invalid("V2 artifact mismatch")
        if v2.get("status") not in {"READY_FOR_ART_REVIEW","OWNER_ACCEPTED_SCOPED","NEEDS_REWORK"}:raise Invalid("invalid V2 status")
        if v2.get("status")=="NEEDS_REWORK":failures.append("OWNER_ART_V2")
        return {"status":"NEEDS_REWORK" if failures else "READY_FOR_SCOPED_OWNER_REVIEW",
                "scene":manifest["scene_id"],"artifact_sha256":artifact_sha,
                "frozen_reference_sha256":digest(freeze),"applicable_rules":len(applicable),
                "not_applicable_rules":sorted(other),"failed_rule_ids":failures,"v2_status":v2["status"],
                "artistic_parity":"NOT ESTABLISHED","note":"Evidence/coverage verified; independent visual review and user approval remain mandatory. No metric is an automatic aesthetic score."}
    except (Invalid,KeyError,TypeError,ValueError,OSError,AttributeError) as e:
        return {"status":"BLOCKED_EVIDENCE","reason":str(e),"artistic_parity":"NOT ESTABLISHED"}
if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser();p.add_argument("manifest");p.add_argument("--proof-root");p.add_argument("--v2-script")
    a=p.parse_args();m=Path(a.manifest).resolve();r=evaluate(json.loads(m.read_text()),a.proof_root or m.parent,v2_script=a.v2_script)
    print(json.dumps(r,ensure_ascii=False,indent=2))
    sys.exit(0 if r["status"]=="READY_FOR_SCOPED_OWNER_REVIEW" else 1)
