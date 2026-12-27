"""META evidence-based art-direction gate. Diagnostics are not automatic artistic scores.
Requires Pillow; owner judgement is an explicit scoped record, never inferred.
Paths are local authorized inputs. Do not publish original private frames.
"""
import hashlib,json,math,sys
from pathlib import Path
from PIL import Image
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def evidence(root,item):
    if not isinstance(item,dict) or not item.get("path") or not item.get("sha256"):raise ValueError("missing evidence path/hash")
    p=(root/item["path"]).resolve()
    if not p.is_file() or sha(p)!=item["sha256"]:raise ValueError("evidence absent or hash changed: "+str(item["path"]))
    return p
def photo(p):
    im=Image.open(p).convert("RGB").resize((240,135),Image.Resampling.LANCZOS)
    lum=[];warm=cool=0;regions=[[],[],[]]; rows=[[],[],[]]; warm_y=0.0
    for i,(r,g,b) in enumerate(im.getdata()):
        r,g,b=r/255,g/255,b/255
        y=.2126*r+.7152*g+.0722*b;lum.append(y);regions[(i%240)//80].append(y)
        rows[min(2,(i//240)//45)].append(y)
        iswarm=r-b>.065 and r>.15; warm+=iswarm; warm_y+=iswarm*((i//240+.5)/135);cool+=b-r>.045 and b>.12
    n=len(lum);q=sorted(lum)
    return {"mean":sum(lum)/n,"median":q[n//2],"p10":q[int(n*.1)],"p90":q[int(n*.9)],
      "dark":sum(x<.16 for x in lum)/n,"bright":sum(x>.45 for x in lum)/n,"warm":warm/n,"cool":cool/n,
      "left":sum(regions[0])/len(regions[0]),"center":sum(regions[1])/len(regions[1]),"right":sum(regions[2])/len(regions[2]),"top":sum(rows[0])/len(rows[0]),"middle":sum(rows[1])/len(rows[1]),"bottom":sum(rows[2])/len(rows[2]),"warm_y":warm_y/max(warm,1)}
def number(v):return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)
def coords(a,n):
    if not isinstance(a,list) or len(a)!=n or not all(number(x) and 0<=x<=1 for x in a):raise ValueError("bad normalized landmark")
    if n==4 and not(a[0]<a[2] and a[1]<a[3]):raise ValueError("empty bbox")
    return a
def compare_landmark(l):
    if not l.get("id") or not l.get("observation"):raise ValueError("landmark lacks semantics")
    kind=l.get("kind");n={"point":2,"bbox":4}.get(kind)
    if not n:raise ValueError("landmark kind")
    a=coords(l.get("reference"),n);b=coords(l.get("candidate"),n)
    ac=a[:2] if n==2 else ((a[0]+a[2])/2,(a[1]+a[3])/2)
    bc=b[:2] if n==2 else ((b[0]+b[2])/2,(b[1]+b[3])/2)
    dist=math.hypot(ac[0]-bc[0],ac[1]-bc[1]);tol=l.get("center_tolerance",.12)
    if not number(tol) or tol<=0 or tol>.35:raise ValueError("unreasonable landmark tolerance")
    report={"id":l["id"],"center_delta":dist,"flag":dist>tol}
    if kind=="bbox":
        ratio=((b[2]-b[0])*(b[3]-b[1]))/((a[2]-a[0])*(a[3]-a[1]))
        maxratio=l.get("area_ratio_limit",1.75)
        if not number(maxratio) or not 1<maxratio<=4:raise ValueError("unreasonable bbox tolerance")
        report.update(area_ratio=ratio,flag=report["flag"] or ratio>maxratio or ratio<1/maxratio)
    return report
def compare_light(a,b,limits):
    base={"mean_ratio_max":1.35,"mean_ratio_min":.70,"dark_loss_max":.20,"warm_growth_max":1.70,"warm_difference_max":.10,"regional_delta_max":.12,"warm_y_delta_max":.16}
    if limits:
        for k,v in limits.items():
            if k not in base or not number(v) or v<=0:raise ValueError("bad light threshold")
            base[k]=v
    ratio=b["mean"]/max(a["mean"],1e-6);wr=b["warm"]/max(a["warm"],.02)
    flags=[]
    if ratio>base["mean_ratio_max"] or ratio<base["mean_ratio_min"]:flags.append("GLOBAL_LUMA_DRIFT")
    if a["dark"]-b["dark"]>base["dark_loss_max"]:flags.append("SHADOW_POCKETS_LOST")
    if wr>base["warm_growth_max"] and b["warm"]-a["warm"]>.025 or b["warm"]-a["warm"]>base["warm_difference_max"]:flags.append("WARM_LIGHT_SPREAD")
    for k in ("left","center","right","top","middle","bottom"):
        if abs(a[k]-b[k])>base["regional_delta_max"]:flags.append("REGIONAL_LUMA_"+k.upper())
    if min(a["warm"],b["warm"])>.015 and abs(a["warm_y"]-b["warm_y"])>base["warm_y_delta_max"]:flags.append("WARM_LIGHT_VERTICAL_DISPLACEMENT")
    return {"mean_ratio":ratio,"warm_ratio":wr,"flags":flags,"limits":base}
def crop_bbox(im,box):
    x0,y0,x1,y1=coords(box,4); w,h=im.size
    return im.crop((int(x0*w),int(y0*h),max(1,math.ceil(x1*w)),max(1,math.ceil(y1*h))))
def region_stats(im):
    px=list(im.convert("RGB").getdata());n=len(px)
    return {"mean":sum(.2126*r+.7152*g+.0722*b for r,g,b in px)/(255*n),
            "warm":sum((r-b)/255>.065 and r/255>.15 for r,g,b in px)/n,
            "cool":sum((b-r)/255>.045 and b/255>.12 for r,g,b in px)/n}
def semantic_masks(ref,candidate,regions):
    if not isinstance(regions,list) or len(regions)<3:raise ValueError("at least three semantic regions")
    roles=set();ids=set();reports=[];flags=[]
    a=Image.open(ref).convert("RGB");b=Image.open(candidate).convert("RGB")
    for r in regions:
        role=r.get("role");rid=r.get("id")
        if not rid or rid in ids or not r.get("observation") or role not in {"warm-source","cold-aperture","shadow-pocket","other"}:raise ValueError("invalid semantic region")
        ids.add(rid);roles.add(role)
        x=region_stats(crop_bbox(a,r["reference_bbox"]));y=region_stats(crop_bbox(b,r["candidate_bbox"]))
        tol=r.get("luma_delta_max",.12)
        if not number(tol) or not 0<tol<=.25:raise ValueError("invalid semantic tolerance")
        f=[]
        if abs(x["mean"]-y["mean"])>tol:f.append("REGION_LUMA")
        if role=="warm-source" and abs(x["warm"]-y["warm"])>.25:f.append("REGION_WARM")
        if role=="cold-aperture" and abs(x["cool"]-y["cool"])>.25:f.append("REGION_COOL")
        reports.append({"id":rid,"role":role,"reference":x,"candidate":y,"flags":f})
        flags.extend(rid+":"+v for v in f)
    if not {"warm-source","cold-aperture","shadow-pocket"}<=roles:raise ValueError("missing semantic lighting roles")
    return reports,flags
def source_differential(root,p):
    if not p.get("source_id") or p.get("fixed_camera_time_exposure") is not True:raise ValueError("source A/B not frozen")
    on=Image.open(evidence(Path(root),p["on"])).convert("RGB");off=Image.open(evidence(Path(root),p["off"])).convert("RGB")
    if on.size!=off.size:raise ValueError("source A/B frame size changed")
    masks=[coords(m,4) for m in p.get("intended_masks",[])]
    if not masks:raise ValueError("source A/B intended region absent")
    tol=p.get("outside_max_ratio",.15)
    if not number(tol) or not 0<=tol<=.30:raise ValueError("source spill threshold")
    w,h=on.size; changed=outside=0
    for i,(a,b) in enumerate(zip(on.getdata(),off.getdata())):
        if max(abs(x-y) for x,y in zip(a,b))<3:continue
        changed+=1;x=(i%w+.5)/w;y=(i//w+.5)/h
        if not any(x0<=x<=x1 and y0<=y<=y1 for x0,y0,x1,y1 in masks):outside+=1
    ratio=outside/max(changed,1);flags=[]
    if changed<max(5,w*h*.0001):flags.append("SOURCE_LIGHT_INEFFECTIVE")
    if ratio>tol:flags.append("SOURCE_LIGHT_SPILL")
    return {"source_id":p["source_id"],"changed_pixels":changed,"outside_pixels":outside,"outside_ratio":ratio,"flags":flags}
def evaluate(m,root):
    root=Path(root).resolve()
    try:
        if m.get("schema") not in {1,2} or not m.get("scene_id") or not m.get("frozen_contract"):raise ValueError("missing frozen scene contract")
        artifact=evidence(root,m["artifact"]);proof=evidence(root,m["native_proof"])
        # Check actual evidence provenance, not just a declaration; technical fields are
        # operator-provided verified claims, not an inference from existence of the proof.
        technical=m.get("technical",{});fields=("actual_native_frames","zero_unexpected_errors","offline_verified","landscape","portrait")
        if not all(technical.get(k) is True for k in fields):raise ValueError("technical gate incomplete")
        shots=m.get("shots",[])
        if not isinstance(shots,list) or not shots:raise ValueError("no paired artwork frames")
        version=m["schema"]
        if version==1 and m.get("scope")=="full-scene" and m.get("owner_decision",{}).get("status")!="accepted":raise ValueError("schema 2 required for new full scene")
        reports=[];flags=[];ids=set();seen_kinds=set()
        if any(not s.get("id") or s["id"] in ids or ids.add(s["id"]) for s in shots):raise ValueError("duplicate/missing shot id")
        for s in shots:
            if s.get("kind") not in {"hero","near","route","material-macro"} or not s.get("camera_match_observation"):raise ValueError("unmatched shot")
            seen_kinds.add(s["kind"]);rp=evidence(root,s["reference"]);cp=evidence(root,s["candidate"])
            if sha(rp)==sha(cp):raise ValueError("source/self-comparison, not independent reference")
            a,b=photo(rp),photo(cp)
            lm=s.get("landmarks",[]);req=3 if s["kind"]=="hero" else 1
            if len(lm)<req or len(set(x.get("id") for x in lm))!=len(lm):raise ValueError("missing/duplicate semantic landmarks")
            ls=[compare_landmark(x) for x in lm];lc=compare_light(a,b,s.get("frozen_light_tolerances",{}))
            f=[x["id"] for x in ls if x["flag"]]+lc["flags"];flags.extend(s["id"]+":"+x for x in f)
            extra={}
            if version==2 and s["kind"]=="hero":
                cap=s.get("frozen_capture",{})
                if not isinstance(cap,dict) or not all(cap.get(k) for k in ("camera","time","exposure","geometry_overlay")):raise ValueError("hero frozen capture incomplete")
                evidence(root,cap["geometry_overlay"])
                sr,sf=semantic_masks(rp,cp,s.get("semantic_regions",[]));flags.extend(s["id"]+":"+x for x in sf)
                pairs=s.get("source_pairs",[])
                if not pairs:raise ValueError("actual source on/off proof missing")
                results=[source_differential(root,p) for p in pairs]
                if len(set(x["source_id"] for x in results))!=len(results):raise ValueError("duplicate source pair")
                for x in results:flags.extend(s["id"]+":"+x["source_id"]+":"+f for f in x["flags"])
                extra={"semantic_regions":sr,"source_differentials":results}
            reports.append({"id":s["id"],"kind":s["kind"],"reference":a,"candidate":b,"landmarks":ls,"light":lc,**extra})
        if "hero" not in seen_kinds:raise ValueError("hero composition not checked")
        # For a full new scene user must inspect macro and a movement/route or near frame.
        if m.get("scope")=="full-scene" and not({"material-macro"}<=seen_kinds and bool(seen_kinds&{"route","near"})):raise ValueError("missing near/macro evidence")
        mat=m.get("material_review",[]);required=m.get("required_material_ids",[])
        if not required or len(required)!=len(set(required)):raise ValueError("missing material inventory")
        if sorted(required)!=sorted(x.get("id") for x in mat):raise ValueError("material coverage incomplete")
        for row in mat:
            if row.get("status") not in {"visually-checked","needs-rework"} or not row.get("observation"):raise ValueError("material review invalid")
            evidence(root,row["frame"])
            if row["status"]=="needs-rework":flags.append("material:"+row["id"])
        opt=m.get("optimization",{})
        if opt.get("performed"):
            # Technical source/HQ-vs-compact proof separate; this cannot clear art flags.
            evidence(root,opt["proof"])
            if not opt.get("no_regression_verified"):flags.append("OPTIMIZATION_REGRESSION")
        o=m.get("owner_decision",{"status":"pending"})
        if o.get("status") not in {"pending","accepted","rejected"}:raise ValueError("bad owner state")
        if o["status"] in {"accepted","rejected"}:
            if not o.get("verified_owner_evidence") or o.get("artifact_sha256")!=sha(artifact):raise ValueError("owner decision not tied to current artifact")
        result={"diagnostic_flags":flags,"shots":reports,"technical_proof_sha256":sha(proof),"artifact_sha256":sha(artifact),
                "visual_parity":"not established by this diagnostic","disclaimer":"Numerical and manually annotated landmarks are diagnostic, not an aesthetic score; independently verify owner evidence."}
        baseline=m.get("protected_accepted_version")
        if baseline:evidence(root,baseline)
        if o["status"]=="rejected":
            result.update(status="NEEDS_REWORK",reason="owner rejected this exact build")
        elif o["status"]=="accepted":
            result.update(status="OWNER_ACCEPTED_SCOPED",reason="owner accepted this exact build; preserve it; diagnostics are advisory, no production/physical device parity claim")
        elif flags:result.update(status="NEEDS_REWORK",reason="actual frame diagnostic/material/regression flags")
        else:result.update(status="READY_FOR_ART_REVIEW",reason="technical and diagnostics pass; human art acceptance still pending")
        return result
    except (ValueError,KeyError,TypeError,FileNotFoundError,OSError) as e:
        return {"status":"BLOCKED_EVIDENCE","reason":str(e),"visual_parity":"unverified"}
if __name__=="__main__":
    p=Path(sys.argv[1]);m=json.loads(p.read_text());out=evaluate(m,p.parent)
    print(json.dumps(out,ensure_ascii=False,indent=2));sys.exit(0 if out["status"] in {"READY_FOR_ART_REVIEW","OWNER_ACCEPTED_SCOPED"} else 1)
