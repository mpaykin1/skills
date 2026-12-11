"""Structural pre-pack validation, not an artistic/runtime release certificate."""
import json, sys, pathlib, hashlib
import numpy as np
from PIL import Image

def check(m, root):
    errors=[]; frames=m.get('frames',[]); hashes=[]; arrays=[]
    def fail(s): errors.append(s)
    def load(p): return np.asarray(Image.open(root/p).convert('RGBA'))
    if not frames: fail('empty frames')
    for i,f in enumerate(frames):
        try:
            a=load(f['png']); arrays.append(a)
            al=a[:,:,3]>0
            mask=np.asarray(Image.open(root/f['ownership_mask']).convert('L'))>0
            if mask.shape!=al.shape or np.any(al & ~mask): fail(f'{i}: outside ownership mask')
            if not al.any() or al[[0,-1],:].any() or al[:,[0,-1]].any(): fail(f'{i}: empty or clipped')
            if np.any(a[:,:,:3][~al]): fail(f'{i}: hidden RGB')
            if f.get('reviewed_identity') is not True or not f.get('source_id'): fail(f'{i}: unreviewed identity/source')
            if tuple(a.shape[:2][::-1])!=tuple(m['logical_size']) or f['pivot']!=m['pivot']: fail(f'{i}: inconsistent logical canvas/pivot')
            if 'atlas' in f:
                x,y,w,h=f['atlas_rect']; at=load(f['atlas'])
                if min(x,y,w,h)<0 or not np.array_equal(a,at[y:y+h,x:x+w]): fail(f'{i}: atlas differs')
            hashes.append(hashlib.sha256(a.tobytes()).hexdigest())
        except (KeyError,ValueError,OSError,IndexError,TypeError) as e: fail(f'{i}: {e}')
    if m.get('action')=='walk':
        if len(frames)<12 or len(set(hashes))<8: fail('walk: insufficient distinct frames')
        try:
            pts=np.array([[f['left_foot'],f['right_foot']] for f in frames],float)
            roots=np.array([f['root_x'] for f in frames],float)
            contacts=np.array([[f['left_contact'],f['right_contact']] for f in frames],bool)
            stride=float(m['stride_length']); tol=max(1.,stride*.04)
            if not np.isfinite(pts).all() or not np.isfinite(roots).all() or not np.isfinite(stride) or stride<=0: fail('invalid stride/coordinates')
            if not np.all(contacts.any(axis=1)): fail('unsupported phase')
            if not np.all(contacts.any(axis=0)) or not np.all((~contacts).any(axis=0)): fail('no alternating support')
            if not np.all((np.ptp(pts[:,:,0],axis=0)>=max(4,m['logical_size'][1]*.12))): fail('frozen feet')
            if not np.all(np.ptp(pts[:,:,1],axis=0)>=2): fail('no lift')
            if np.any(np.diff(roots)<-tol) or roots[-1]-roots[0]>stride+tol: fail('root reverses/exceeds stride')
            if any(not np.isfinite(float(f['duration_ms'])) or float(f['duration_ms'])<=0 for f in frames): fail('invalid timing')
            world=pts.copy(); world[:,:,0]+=roots[:,None]
            nxt=np.concatenate([world[1:],world[:1]+np.array([stride,0])],axis=0)
            both=contacts & np.roll(contacts,-1,axis=0)
            if np.any(np.linalg.norm(nxt-world,axis=2)[both]>tol): fail('stance foot skates')
            if len(arrays)==len(frames):
                for i,(a,p) in enumerate(zip(arrays,pts)):
                    for x,y in np.rint(p).astype(int):
                        if not (0<=x<a.shape[1] and 0<=y<a.shape[0]) or not a[max(0,y-2):y+3,max(0,x-2):x+3,3].any(): fail(f'{i}: landmark outside visible silhouette')
        except (KeyError,ValueError,IndexError,TypeError) as e: fail(f'walk: {e}')
    return errors

if __name__=='__main__':
    p=pathlib.Path(sys.argv[1]); e=check(json.loads(p.read_text()),p.parent)
    print(json.dumps({'structural_pass':not e,'errors':e,'final_release_verified':False},ensure_ascii=False));sys.exit(bool(e))
