"""Create true horizontal RGBA slices from preserved original GLB pose meshes.
Offline demo renders the same volume, never generated substitute models.
"""
import base64, hashlib, io, json, struct, sys, zipfile
from pathlib import Path
import numpy as np
from scipy.ndimage import binary_fill_holes, distance_transform_edt
from PIL import Image
from numba import njit
@njit(cache=True)
def contour(v,c,idx,lo,pitch,ny,nz,nx):
    rgb=np.zeros((ny,nz,nx,4),np.uint8)
    for k in range(0,len(idx),3):
        ids=idx[k:k+3]; t=v[ids]; col=c[ids]; low=min(t[0,1],t[1,1],t[2,1]);high=max(t[0,1],t[1,1],t[2,1]);
        for iy in range(max(0,int(np.ceil((low-lo[1])/pitch-.5))),min(ny,int(np.floor((high-lo[1])/pitch-.5))+1)):
            y=lo[1]+(iy+.5)*pitch; pts=np.empty((3,2),np.float64); cs=np.empty((3,4),np.float64); n=0
            for e in range(3):
                a=t[e];b=t[(e+1)%3];d=b[1]-a[1]
                if abs(d)<1e-12 or not (min(a[1],b[1])<=y<max(a[1],b[1])):continue
                u=(y-a[1])/d;pts[n,0]=a[0]+u*(b[0]-a[0]);pts[n,1]=a[2]+u*(b[2]-a[2]);
                for ch in range(4):cs[n,ch]=col[e,ch]+u*(float(col[(e+1)%3,ch])-col[e,ch])
                n+=1
            if n<2:continue
            length=max(abs(pts[1,0]-pts[0,0]),abs(pts[1,1]-pts[0,1])); steps=max(1,int(np.ceil(length/pitch*2)))
            for s in range(steps+1):
                u=s/steps; ix=int(np.floor((pts[0,0]+u*(pts[1,0]-pts[0,0])-lo[0])/pitch));iz=int(np.floor((pts[0,1]+u*(pts[1,1]-pts[0,1])-lo[2])/pitch))
                if 0<=ix<nx and 0<=iz<nz:
                    for ch in range(3):rgb[iy,iz,ix,ch]=np.uint8(cs[0,ch]+u*(cs[1,ch]-cs[0,ch]))
                    rgb[iy,iz,ix,3]=255
    return rgb

def mesh(blob):
    n=struct.unpack_from('<I',blob,12)[0]; j=json.loads(blob[20:20+n]); b=blob[28+n:];p=j['meshes'][0]['primitives'][0]
    def read(i,dtype,dim):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]; start=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(b,dtype=dtype,count=a['count']*dim,offset=start).reshape(-1,dim)
    return read(p['attributes']['POSITION'],'<f4',3),read(p['attributes']['COLOR_0'],'u1',4),read(p['indices'],'<u4',1).ravel()

def main(src,out):
    out=Path(out);out.mkdir(exist_ok=True,parents=True); source=zipfile.ZipFile(src);blobs=[source.read(f'walk/{i:02d}_full.glb') for i in range(16)]; meshes=[mesh(b) for b in blobs];pitch=.0075;lo=np.floor(np.min([v.min(0) for v,_,_ in meshes],axis=0)/pitch)*pitch-pitch;hi=np.ceil(np.max([v.max(0) for v,_,_ in meshes],axis=0)/pitch)*pitch+pitch;nx,ny,nz=np.ceil((hi-lo)/pitch).astype(int);frames=[];stats=[]
    with zipfile.ZipFile(out/'Strata-slices.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as pack:
        for i,(v,c,idx) in enumerate(meshes):
            vol=contour(v,c,idx,lo,pitch,ny,nz,nx); raw=vol[:,:,:,3]>0
            for y in range(ny):
                mask=raw[y];inside=binary_fill_holes(mask); add=inside&~mask
                if add.any():
                    nearest=distance_transform_edt(~mask,return_distances=False,return_indices=True);vol[y,add]=vol[y,nearest[0][add],nearest[1][add]]
            occupied=vol[:,:,:,3]>0; surface=occupied.copy(); core=occupied.copy()
            for axis in range(3):core &= np.roll(occupied,1,axis)&np.roll(occupied,-1,axis)
            surface &= ~core
            points=np.argwhere(surface);colors=vol[surface,:3]; xyz=points[:,[2,0,1]].astype(np.uint8); rawbytes=np.column_stack([xyz,colors]).astype(np.uint8).tobytes();frames.append(base64.b64encode(rawbytes).decode());stats.append({'pose':i,'original_sha256':hashlib.sha256(blobs[i]).hexdigest(),'surface_points':len(points),'occupied_cells':int(occupied.sum()),'nonempty_slices':int(np.any(occupied,axis=(1,2)).sum())})
            for y in range(ny):
                stream=io.BytesIO();Image.fromarray(vol[y]).save(stream,format='PNG',optimize=True);pack.writestr(f'poses/{i:02d}/{y:03d}.png',stream.getvalue())
            print(i,stats[-1]['surface_points'],flush=True)
        info={'source':'NOCTURNE v0.7 walk/00..15_full.glb; original NPC-01, not A-017','axes':'glTF x,y(up),z; PNG x,z; bottom-first','pitch':pitch,'origin':lo.tolist(),'grid':[int(nx),int(ny),int(nz)],'stride':.66,'fps':16,'poses':stats,'method':'triangle-plane intersection at slice centers; enclosed contour fill; exposed cells rendered with z-buffer','approval':'candidate','source_sha256':hashlib.sha256(Path(src).read_bytes()).hexdigest()};pack.writestr('stack.json',json.dumps(info,indent=2))
    (out/'Strata.stack.json').write_text(json.dumps(info,indent=2));(out/'Strata.html').write_text(Path(__file__).with_name('strata.template.html').read_text().replace('__DATA__',json.dumps({'pitch':pitch,'origin':lo.tolist(),'frames':frames,'stride':.66},separators=(',',':'))))
if __name__=='__main__':main(sys.argv[1],sys.argv[2])
