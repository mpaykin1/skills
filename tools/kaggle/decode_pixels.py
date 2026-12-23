# Находит на скриншотах картинки-коды (рамка пурпурная), читает 3x3 блоки по 2 бита на канал, проверяет CRC
import sys,glob,zlib,struct,json,numpy as np
from PIL import Image
BW=BH=200
def find_frames(a):
    m=(a[:,:,0]>245)&(a[:,:,1]<10)&(a[:,:,2]>245)
    out=[];y=0;H,W=m.shape
    while y<H:
        r=m[y];best=None
        # самый длинный отрезок в строке
        d=np.diff(np.concatenate([[0],r.astype(int),[0]]));st=np.where(d==1)[0];en=np.where(d==-1)[0]
        for a,b in zip(st,en):
            if b-a>=200 and (best is None or b-a>best[1]-best[0]):best=(a,b)
        if best and all(abs((y2,best[0],best[1]-best[0])[0]-y2)<1 for y2 in [y]):
            w=best[1]-best[0];
            if not any(abs(o[1]-best[0])<5 and o[0]<=y<o[0]+o[2] for o in out):out.append((y,best[0],w,w));y+=w+10;continue
        y+=1
    return out
chunks={}
for f in sys.argv[1:]:
    a=np.array(Image.open(f).convert('RGB')).astype(int)
    for (y,x,h,w) in find_frames(a):
        if y+w>a.shape[0]:continue
        # рамка 6px, потом 6px чёрного, потом данные; масштаб по размеру
        s=w/(BW*3+24)
        x0=x+12*s;y0=y+12*s;bs=3*s
        ys=(y0+(np.arange(BH)+.5)*bs).astype(int);xs=(x0+(np.arange(BW)+.5)*bs).astype(int)
        blk=a[ys][:,xs]
        v=np.clip(np.round(blk/85.),0,3).astype(np.uint8)
        bits=np.stack([v>>1,v&1],-1).reshape(-1).astype(np.uint8)
        raw=np.packbits(bits).tobytes()
        ci,n,L,crc=struct.unpack('<HHII',raw[:12]);ch=raw[12:12+L]
        ok=zlib.crc32(ch)==crc
        print(f,'frame',x,y,w,'scale %.3f'%s,'chunk',ci,'/',n,'len',L,'CRC',ok)
        if ok:chunks[ci]=(n,ch)
if chunks:
    n=list(chunks.values())[0][0]
    if all(i in chunks for i in range(n)):
        payload=b''.join(chunks[i][1] for i in range(n));hl=struct.unpack('<I',payload[:4])[0];idx=json.loads(payload[4:4+hl]);blob=payload[4+hl:]
        import os;os.makedirs('/home/user/nc/kg/out',exist_ok=True)
        for k,(o,l) in idx.items():open(f'/home/user/nc/kg/out/{k}.bin','wb').write(blob[o:o+l]);print('saved',k,l)
    else:print('missing chunks',[i for i in range(n) if i not in chunks])
