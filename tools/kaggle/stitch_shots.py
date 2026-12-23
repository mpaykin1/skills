import sys,numpy as np
from PIL import Image
fs=sys.argv[2:];out=sys.argv[1]
A=[np.array(Image.open(f).convert('RGB')).astype(int)[160:985,:1180] for f in fs]  # top->bottom order
H=A[0].shape[0];canvas=[A[0]];pos=[0]
for i in range(1,len(A)):
    up,lo=A[i-1],A[i]
    best=None
    for s in range(600,H-4):  # lo row 0 == up row s
        ov=H-s; d=np.abs(up[s:s+min(ov,40)]-lo[:min(ov,40)]).mean()
        if best is None or d<best[0]:best=(d,s)
    print(fs[i],'shift',best[1],'err %.2f'%best[0]);pos.append(pos[-1]+best[1])
T=np.zeros((pos[-1]+H,1180,3),np.uint8)
for p,a in zip(pos,A):T[p:p+H]=a
Image.fromarray(T).save(out);print(T.shape)
