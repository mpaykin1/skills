"""Offline pre-pack gate. Requires Pillow, NumPy. Usage: python frame_locomotion_guard.py manifest.json.
Masks must be independently authored/reviewed, not inferred from the exported alpha.
Coordinates in common logical canvas pixels; root_x is actual world distance in same units.
"""
import json, sys, pathlib, hashlib
import numpy as np
from PIL import Image

def rgba(p):
    return np.asarray(Image.open(p).convert("RGBA"))

def check(m, root):
    errors=[]
    def fail(s): errors.append(s)
    def load(p): return rgba(root/p)
    frames=m["frames"]
    if not frames: fail("empty frames")
    hashes=[]
    for i,f in enumerate(frames):
        try:
            a=load(f["png"])
            mask=np.asarray(Image.open(root/f["ownership_mask"]).convert("L"))>0
            al=a[:,:,3]>0
            if mask.shape!=al.shape or np.any(al & ~mask): fail(f"{i}: pixels outside actor mask")
            if not al.any() or np.any(al[[0,-1],:]) or np.any(al[:,[0,-1]]): fail(f"{i}: empty or clipped frame")
            if np.any(a[:,:,:3][~al]): fail(f"{i}: hidden RGB in transparent area")
            if not f.get("reviewed_identity") or not f.get("source_id"): fail(f"{i}: identity/source unreviewed")
            if tuple(a.shape[:2][::-1])!=tuple(m["logical_size"]): fail(f"{i}: inconsistent canvas")
            if f["pivot"]!=m["pivot"]: fail(f"{i}: inconsistent pivot")
            if "atlas" in f:
                x,y,w,h=f["atlas_rect"]; at=load(f["atlas"])
                if not np.array_equal(a,at[y:y+h,x:x+w]): fail(f"{i}: atlas differs")
            hashes.append(hashlib.sha256(a.tobytes()).hexdigest())
        except (KeyError,ValueError,OSError,IndexError,TypeError) as e: fail(f"{i}: {e}")
    if m.get("action")=="walk":
        if len(frames)<12 or len(set(hashes))<8: fail("walk: insufficient independent poses")
        try:
            joints=np.array([[[*f["left_foot"]],[*f["right_foot"]]] for f in frames],float)
            roots=np.array([f["root_x"] for f in frames],float)
            contacts=np.array([[f["left_contact"],f["right_contact"]] for f in frames],bool)
            if not np.isfinite(joints).all() or not np.isfinite(roots).all(): fail("walk: invalid coordinates")
            if not np.all(contacts.any(axis=1)): fail("walk: unsupported phase")
            if not np.all(contacts.any(axis=0)) or not np.all((~contacts).any(axis=0)): fail("walk: missing alternating support")
            if not np.all((np.ptp(joints[:,:,0],axis=0)>=max(4,m["logical_size"][1]*.12))): fail("walk: frozen feet")
            stride=float(m["stride_length"]); tol=max(1.0, stride*.04)
            if stride<=0 or abs(roots[-1]-roots[0])>stride+tol: fail("walk: inconsistent stride")
            if np.any(np.diff(roots)<-tol): fail("walk: root reverses in cycle")
            world=joints.copy(); world[:,:,0]+=roots[:,None]
            world_next=np.concatenate([world[1:],world[:1]+np.array([stride,0])],axis=0)
            both=contacts & np.roll(contacts,-1,axis=0)
            if np.any(np.linalg.norm(world_next-world,axis=2)[both]>tol): fail("walk: stance foot skates")
            if any(float(f["duration_ms"])<=0 for f in frames): fail("walk: nonpositive duration")
        except (KeyError,ValueError,IndexError,TypeError) as e: fail(f"walk: missing/invalid landmarks: {e}")
    return errors

if __name__=="__main__":
    p=pathlib.Path(sys.argv[1]); errors=check(json.loads(p.read_text()),p.parent)
    print(json.dumps({"pass":not errors,"errors":errors},ensure_ascii=False))
    sys.exit(bool(errors))
