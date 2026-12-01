"""CPU OpenCV composition measurements for aligned BlenderProc RGB + focus masks.
No learned aesthetic score. All values are dimensionless; weights are heuristic.
"""
import cv2
import numpy as np


def composition(rgb, mask):
    rgb = np.asarray(rgb, dtype=np.float32)
    mask = np.asarray(mask, dtype=bool)
    if rgb.ndim != 3 or rgb.shape[2] != 3 or rgb.shape[:2] != mask.shape:
        raise ValueError('RGB and focal mask must be aligned')
    if not np.isfinite(rgb).all() or rgb.min() < 0 or rgb.max() > 1.0001:
        raise ValueError('Expected finite RGB in [0,1]')
    if not mask.any() or mask.all():
        raise ValueError('Need foreground and background pixels')
    h, w = mask.shape
    m = mask.astype(np.uint8)
    # A local ring, not unrelated distant scenery. Scales with the image.
    radius = max(2, round(min(h, w) * .025))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*radius+1,)*2)
    ring = cv2.dilate(m, kernel).astype(bool) & ~mask
    if not ring.any():
        raise ValueError('Empty focus surround')
    rgb = np.ascontiguousarray(rgb)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    gray = np.uint8(np.clip(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)*255+.5,0,255))
    edges = cv2.Canny(cv2.GaussianBlur(gray,(3,3),0), 45, 110, L2gradient=True)>0
    # Ignore the subject's own silhouette in the clutter measurement.
    clean_ring = ring & ~cv2.dilate(m, np.ones((3,3),np.uint8)).astype(bool)
    clutter = float(edges[clean_ring].mean()) if clean_ring.any() else 0.
    interior = cv2.erode(m,np.ones((3,3),np.uint8)).astype(bool)
    core = interior if interior.any() else mask
    # Robust color separation in CIELAB, normalized conservatively.
    fg, bg = np.median(lab[core],axis=0), np.median(lab[ring],axis=0)
    separation = float(np.clip(np.linalg.norm(fg-bg)/100,0,1))
    chroma = float(np.clip(np.linalg.norm((fg-bg)[1:])/100,0,1))
    # Diagnostics only: symmetry, center and thirds are not mandatory aesthetics.
    y,x = np.nonzero(mask)
    cx,cy = float(x.mean()/max(1,w-1)),float(y.mean()/max(1,h-1))
    thirds = min(float(np.hypot(cx-a,cy-b)) for a in (1/3,2/3) for b in (1/3,2/3))
    em = edges & ~cv2.dilate(m,kernel).astype(bool)
    # Normalized left/right edge distribution; not a penalty for asymmetry.
    left,right = int(em[:,:w//2].sum()),int(em[:,w//2:].sum())
    balance = abs(left-right)/max(1,left+right)
    return {'cv_separation':separation,'cv_chroma':chroma,'cv_clutter':clutter,
            'cv_focus_x':cx,'cv_focus_y':cy,'cv_thirds_distance':thirds,
            'cv_edge_imbalance':float(balance),'cv_negative_space':float((~mask & ~edges).mean()),
            'cv_background_edge_density':float(edges[~mask].mean())}


def visual_guard(row, *baselines):
    # Never let a larger score hide a substantial rise in adjacent visual clutter.
    # Color separation can be intentionally weak (monochrome, fog, etc.), so it
    # is a soft term only; artistic review remains required.
    return all(row['cv_clutter'] <= b['cv_clutter']+.035 for b in baselines)
