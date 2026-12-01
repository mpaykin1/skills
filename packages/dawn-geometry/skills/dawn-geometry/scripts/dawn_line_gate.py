"""Fail-closed readability/style floor. Supply actual rendered subject ROI, never reference pixels as output.
Requires Pillow, NumPy, SciPy. Passing this numeric floor does not establish artistic match.
"""
import argparse, json
from PIL import Image
import numpy as np
from scipy.ndimage import distance_transform_edt, maximum_filter

def measure(path, roi):
    img=Image.open(path).convert('RGB')
    if roi:
        if not (0 <= roi[0] < roi[2] <= img.width and 0 <= roi[1] < roi[3] <= img.height):
            raise ValueError('ROI outside rendered image')
        img=img.crop(roi)
    a=np.asarray(img).astype(float); v=a.max(axis=2)
    dark=float(np.mean(v<=22)); core=v>=190
    lit=v>=60; ridge=distance_transform_edt(lit)
    maxima=lit & (ridge>=maximum_filter(ridge,size=3)-1e-6)
    widths=2*ridge[maxima]
    q25,q90=np.percentile(widths,[25,90]) if widths.size else (0,0)
    dist=distance_transform_edt(~core) if core.any() else np.full(v.shape,999.)
    halo=(v>=25)&(v<150)&(dist<=12)&(~core)
    result={'bright_peak':float(v.max()),'core_fraction':float(core.mean()),'dark_fraction':dark,'ridge_width_ratio':float(q90/max(q25,.1)),'halo_to_core':float(halo.sum()/max(core.sum(),1))}
    # This floor is intentionally not a percentage similarity score; human art review remains mandatory.
    result['pass']=bool(result['bright_peak']>=245 and .003<=result['core_fraction']<=.20 and dark>=.50 and result['ridge_width_ratio']>=2.0 and result['halo_to_core']>=.6)
    return result
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('frame');p.add_argument('--roi',type=int,nargs=4,required=True);a=p.parse_args();r=measure(a.frame,a.roi);print(json.dumps(r));raise SystemExit(0 if r['pass'] else 2)
