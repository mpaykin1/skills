"""Actual joint-sample neutral posture audit. Not an animation solver.
Use actual world/local joint samples for each rendered actor, including decoded
morph/atlas phases. Authoritative source IK must perform corrections.
"""
import math
NEUTRAL={"idle","standing","wait","conversation","standing_aim"}
AUTHORED={"sit","crouch","run","walk","jump","land","climb","fall","attack","transition"}
def knee_flex(hip,knee,ankle):
    a=[h-k for h,k in zip(hip,knee)];b=[x-k for x,k in zip(ankle,knee)]
    if len(a)!=3 or len(b)!=3 or not all(math.isfinite(v) for v in a+b):
        raise ValueError("invalid joint positions")
    na=math.sqrt(sum(v*v for v in a));nb=math.sqrt(sum(v*v for v in b))
    if min(na,nb)<1e-8:raise ValueError("degenerate leg")
    dot=sum(x*y for x,y in zip(a,b))/(na*nb)
    return 180-math.degrees(math.acos(max(-1,min(1,dot))))
def audit_pose(p):
    mode=p["mode"];angles=[knee_flex(l["hip"],l["knee"],l["ankle"]) for l in p["legs"]]
    if mode in NEUTRAL:
        errors=[]
        if len(angles)!=2:errors.append("two human legs required")
        if any(a>25.00001 for a in angles):errors.append("neutral knee flex exceeds 25 degrees")
        support=[a for a,l in zip(angles,p["legs"]) if l.get("planted") is True]
        if not support or min(support)>15.00001:errors.append("no near-straight planted supporting leg")
        if p.get("hyperextended") is not False:errors.append("hyperextension not verified")
        return {"mode":mode,"angles":angles,"errors":errors}
    if mode not in AUTHORED:return {"mode":mode,"angles":angles,"errors":["unclassified mode"]}
    if p.get("authored_action_verified") is not True:return {"mode":mode,"angles":angles,"errors":["intentional action not verified"]}
    return {"mode":mode,"angles":angles,"errors":[]}
