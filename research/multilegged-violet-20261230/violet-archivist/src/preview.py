import numpy as np,struct
from PIL import Image
P=np.fromfile('pos.bin',np.float32).reshape(-1,3); U=np.fromfile('uv.bin',np.float32).reshape(-1,2); I=np.fromfile('idx.bin',np.uint32)
im=Image.open('baseColor.bin').convert('RGB').resize((512,512))
cols=np.array([[.31,.046,.019],[.035,.051,.055],[.039,.14,.1],[.62,.4,.1],[.72,.21,.064]])
cols=(np.where(cols<=.0031308,cols*12.92,1.055*np.power(cols,1/2.4)-.055)*255+.5).astype('uint8')
for i in range(5):
 w=np.fromfile(f'wire{i}-pos.bin',np.float32).reshape(-1,3); j=np.fromfile(f'wire{i}-index.bin',np.uint16).astype(np.uint32)
 # palette pixels used solely in offline preview raster
 im.paste(tuple(cols[i]),(i*4,508,i*4+4,512)); U=np.vstack([U,np.tile([(i*4+2)/512,510/512],(len(w),1))]);I=np.concatenate([I,j+len(P)]);P=np.vstack([P,w])
P[:,1]+=.4998632
open('texture.rgb','wb').write(im.tobytes())
open('archivist-preview.bin','wb').write(struct.pack('<II',len(P),len(I)//3)+P.astype('f4').tobytes()+U.astype('f4').tobytes()+np.ones_like(P,dtype='f4').tobytes()+I.tobytes())
