import numpy as np,pathlib
p=pathlib.Path('raw');np.savez(p/'source.npz',p=np.fromfile(p/'view1.bin',dtype='<f4').reshape(-1,3),ix=np.fromfile(p/'view4.bin',dtype='<u4'),uv=np.fromfile(p/'view3.bin',dtype='<f4').reshape(-1,2),norm=np.fromfile(p/'view2.bin',dtype='i1').reshape(-1,4)[:,:3].astype('f4')/127.)
