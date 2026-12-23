# Неоновый город v4: 6 неоновых реклам с лицами, руками, ногами и фантастическими приборами — SDXL на T4.
# Вывод: лист S9 для глаз и точные данные WebP картинками-кодами (DATAIMG), как в v2.
import os,sys,io,time,zlib,json,struct,base64,gc
import numpy as np, torch
from PIL import Image, ImageDraw
from IPython.display import display, HTML
O='/kaggle/working';T0=time.time()
def log(*a):print('[%4ds]'%(time.time()-T0),*a,flush=True)
def show(im,fmt='PNG',q=92):
    b=io.BytesIO();im.save(b,fmt,quality=q);s=base64.b64encode(b.getvalue()).decode();m='png' if fmt=='PNG' else 'jpeg'
    display(HTML('<img style="max-width:none;width:%dpx;height:%dpx;image-rendering:pixelated;display:block;margin:30px 0" src="data:image/%s;base64,%s">'%(im.width,im.height,m,s)))
from diffusers import StableDiffusionXLPipeline
pipe=StableDiffusionXLPipeline.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0",torch_dtype=torch.float16,variant="fp16",use_safetensors=True).to("cuda:0")
pipe.set_progress_bar_config(disable=True)
CONV=[l for m in [pipe.unet,pipe.vae] for l in m.modules() if isinstance(l,torch.nn.Conv2d)]

NEG="watermark, signature, real brand logo, latin letters, english words, blurry, lowres, frame border, nsfw, nude, cleavage"
IMG={}
ST=', vertical neon billboard advertisement poster at night, glowing neon outlines, invented asian calligraphic glyphs as text, dark background, vivid, high contrast, retro-futuristic, cinematic'
P={'ad0':('close-up portrait of a woman wearing a glowing cybernetic visor headset with antennas, magenta and cyan'+ST,910),
'ad1':('a giant hand holding a glowing fantastical gadget device with sparks and dials, orange and teal'+ST,911),
'ad2':('two running legs in futuristic glowing sneakers with motion lines, green and pink'+ST,912),
'ad3':('a smiling man wearing a strange brass and glass mechanical helmet device with tubes, yellow and red'+ST,913),
'ad4':('two hands holding a glowing orb machine, a face looking at it, violet and ice blue'+ST,914),
'ad5':('a calm face of an old man with a floating holographic halo machine above his head, blue and gold'+ST,915)}
for k,(p,s) in P.items():
    IMG[k]=pipe(prompt=p,negative_prompt=NEG,width=512,height=768,num_inference_steps=26,guidance_scale=7,generator=torch.Generator('cuda:0').manual_seed(s)).images[0];log(k)
del pipe,CONV;gc.collect();torch.cuda.empty_cache()
W,H=840,440;sh=Image.new('RGB',(W,H));d=ImageDraw.Draw(sh);d.rectangle([0,0,W-1,H-1],outline=(0,255,0),width=6)
for i,k in enumerate(P):sh.paste(IMG[k].resize((130,195)),(10+i*137,10))
print('SHEET S10 ads:',list(P));show(sh,'JPEG',93)
DATA={}
for k in P:
    b=io.BytesIO();IMG[k].resize((192,288),Image.LANCZOS).save(b,'WEBP',quality=74,method=6);DATA['tex_'+k]=b.getvalue()
blob=b'';index={}
for k,v in DATA.items():index[k]=[len(blob),len(v)];blob+=v
hdr=json.dumps(index).encode();payload=struct.pack('<I',len(hdr))+hdr+blob
BW=200;BH=200;cap=BW*BH*6//8-12;chunks=[payload[i:i+cap] for i in range(0,len(payload),cap)]
print('DATA bytes',len(payload),'images',len(chunks),index)
LV=np.array([0,85,170,255],np.uint8)
for ci,ch in enumerate(chunks):
    raw=struct.pack('<HHII',ci,len(chunks),len(ch),zlib.crc32(ch))+ch
    bits=np.unpackbits(np.frombuffer(raw,np.uint8));bits=np.concatenate([bits,np.zeros(BW*BH*6-len(bits),np.uint8)])
    v=(bits.reshape(-1,2)*[2,1]).sum(1).reshape(BH,BW,3);blk=LV[v].repeat(3,0).repeat(3,1)
    im=np.zeros((BH*3+24,BW*3+24,3),np.uint8);im[:]=(255,0,255);im[6:-6,6:-6]=0;im[12:-12,12:-12]=blk
    print('DATAIMG',ci);show(Image.fromarray(im),'PNG')
log('ALL DONE')
