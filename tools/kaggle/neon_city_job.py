# Неоновый город v3: новые бесшовные текстуры (ткань плаща, потёки ржавчины, грязь стен, пар) — SDXL на T4.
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
for l in CONV:l.padding_mode='circular'
NEG="watermark, signature, logo, text, letters, blurry, lowres, frame, border, vignette, perspective, shadow gradient"
IMG={}
P={'cloth':('macro photo of off-white cotton gabardine trench coat fabric, fine diagonal twill weave, subtle stitched seam lines, soft folds, flat lighting, seamless tileable texture',900),
'rust':('old concrete wall with long vertical rust stains and dark water drip streaks running down, grime, flat front view, seamless tileable texture',901),
'grime':('dirty wet grey plaster wall, black mold patches, peeling paint, water stains, cracks, flat front view, seamless tileable texture',902),
'steam':('thin wisps of white steam and smoke on pure black background, soft, seamless tileable texture',903),
'metal':('brushed chrome metal surface with fine scratches and small dents, reflections of colorful neon lights, flat, seamless tileable texture',904),
'brick':('old dark red brick wall with deep mortar joints, wet, worn bricks, flat front orthographic view, seamless tileable texture',905)}
for k,(p,s) in P.items():
    IMG[k]=pipe(prompt=p,negative_prompt=NEG,width=768,height=768,num_inference_steps=26,guidance_scale=6.5,generator=torch.Generator('cuda:0').manual_seed(s)).images[0];log(k)
del pipe,CONV;gc.collect();torch.cuda.empty_cache()
W,H=840,580;sh=Image.new('RGB',(W,H));d=ImageDraw.Draw(sh);d.rectangle([0,0,W-1,H-1],outline=(0,255,0),width=6)
for i,k in enumerate(P):
    t=IMG[k].resize((128,128),Image.LANCZOS);tt=Image.new('RGB',(256,256))
    for a in range(2):
        for b in range(2):tt.paste(t,(a*128,b*128))
    sh.paste(tt.resize((262,262)),(10+(i%3)*275,10+(i//3)*285))
print('SHEET S9 (2x2 tiles):',list(P));show(sh,'JPEG',93)
DATA={}
for k in P:
    sz=192 if k in('cloth','brick','metal') else 160
    b=io.BytesIO();IMG[k].resize((sz,sz),Image.LANCZOS).save(b,'WEBP',quality=74,method=6);DATA['tex_'+k]=b.getvalue()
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
