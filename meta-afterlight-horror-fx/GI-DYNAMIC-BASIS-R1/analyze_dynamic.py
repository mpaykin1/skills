from pathlib import Path
import os,json,numpy as np,hashlib
P0=Path(__file__).resolve().parent;R17=P0.parent/'neon-city-r17-vct'
# Load actual original verified voxel/source geometry and source SAT helpers without rerunning R17 generator.
os.chdir(R17);prefix=(R17/'voxelize.py').read_text().split('# Actual R15 source neon geometry')[0]
exec(prefix)
# Original R17 alpha already includes all black geometry and excluded flicker/sparks.
out=[]
for q in json.load(open('selected.json')):
 id=q['id'];reg=q['district'];pos=np.asarray(q['position']);lo=pos-3.2;hi=lo+6.4
 T=V[I];m=select(T,lo,hi);S=I[m];kind=K[S]
 f=(kind[:,:,0]==1).all(1)&(kind[:,:,2]>.5).all(1)
 if not f.any():continue
 ids=np.unique(kind[f,:,1]);assert len(ids)==1 and ids[0].is_integer()
 e=int(ids[0]);tris=T[m][f];c=C[S][f].mean(1)
 static=np.load(f'private-voxels-{id}.npy');d=np.zeros_like(static);d[:,:,:,3]=static[:,:,:,3]
 color=np.rint(np.clip(c,0,1)**2.2*255).astype(np.uint8)
 rec,occ=voxelize(tris,color,lo,.1,64,d,'dynamic')
 assert np.array_equal(d[:,:,:,3],static[:,:,:,3]),'flicker alpha changed original occupancy'
 sr=static[:,:,:,:3];dr=d[:,:,:,:3];ss=sr>0;dd=dr>0;overlap=ss&dd
 # Strict physical max classification over full source q range .64..1.
 below=(dr<=sr)&overlap;above=(dr.astype(float)*.64>=sr)&overlap;cross=overlap&~below&~above
 row={'region':reg,'sourceSign':id,'emitterId':e,'triangles':len(tris),'voxelization':rec,'dynamicRadiantCells':int(dd.any(3).sum()),'sharedRadianceCells':int(overlap.any(3).sum()),'sharedChannels':int(overlap.sum()),'alwaysBelowStatic':int(below.sum()),'alwaysAboveStatic':int(above.sum()),'crossingChannels':int(cross.sum()),'staticSourceSHA':hashlib.sha256(static.tobytes()).hexdigest(),'dynamicBasisSHA':hashlib.sha256(d.tobytes()).hexdigest(),'sourceAlphaExact':True}
 print(row,flush=True);out.append(row)
 # Save only actual dynamic RGB basis separately for chosen source evidence (private).
 np.save(P0/f'dynamic-voxels-r{reg}.npy',d)
(P0/'overlap-receipt.json').write_text(json.dumps(out,indent=2))
