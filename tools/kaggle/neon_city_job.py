import os,sys,io,time,zlib,json,struct,subprocess,base64,gc
import numpy as np, torch
from PIL import Image, ImageDraw
from IPython.display import display, HTML
O='/kaggle/working';T0=time.time()
def log(*a):print('[%4ds]'%(time.time()-T0),*a,flush=True)
def show(im,fmt='PNG',q=92):
    b=io.BytesIO();im.save(b,fmt,quality=q);s=base64.b64encode(b.getvalue()).decode()
    m='png' if fmt=='PNG' else 'jpeg'
    display(HTML('<img style="max-width:none;width:%dpx;height:%dpx;image-rendering:pixelated;display:block;margin:30px 0" src="data:image/%s;base64,%s">'%(im.width,im.height,m,s)))
IMG={}
# ---------- 1. SDXL ----------
from diffusers import StableDiffusionXLPipeline
pipe=StableDiffusionXLPipeline.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0",torch_dtype=torch.float16,variant="fp16",use_safetensors=True).to("cuda:0")
pipe.set_progress_bar_config(disable=True)
CONV=[l for m in [pipe.unet,pipe.vae] for l in m.modules() if isinstance(l,torch.nn.Conv2d)]
def tile(on):
    for l in CONV:l.padding_mode='circular' if on else 'zeros'
NEG="watermark, signature, logo, blurry, lowres, frame, people, person, text of real brands, english words"
import glob
CACHE={os.path.basename(f)[:-4]:f for f in glob.glob('/kaggle/input/**/*.jpg',recursive=True)}
print('cache',len(CACHE))
DATA={}
def gen(key,prompt,w,h,seed,tl=False,neg=NEG,steps=24,g=6.5):
    if key in CACHE:
        IMG[key]=Image.open(CACHE[key]).convert('RGB');IMG[key].save(f'{O}/{key}.jpg',quality=93);log('cached',key);return
    tile(tl);im=pipe(prompt=prompt,negative_prompt=neg,width=w,height=h,num_inference_steps=steps,guidance_scale=g,generator=torch.Generator('cuda:0').manual_seed(seed)).images[0]
    IMG[key]=im;im.save(f'{O}/{key}.jpg',quality=93);log(key)
REF={'car':("a 1950s Indian Hindustan Ambassador style four-door sedan car, white roof and white upper body, deep crimson red lower body with a white sweep spear line on the side, chrome front grille with vertical bars, round chrome headlights, chrome bumpers with overriders, whitewall tyres with chrome hubcaps, chrome window frames, three-quarter front side view, full car visible, isolated on plain white studio background, soft light, highly detailed product photo",11),
 'tram':("a Hong Kong double-decker electric tram, dark green lower body and green advertising band, cream window frames, two decks of many small windows, rounded cream roof with roof vents, trolley pole on roof, destination board, three-quarter front view, whole tram visible, isolated on plain white studio background, highly detailed model photo",12),
 'cart':("an asian street food stall cart with red striped canvas awning, wooden counter, steel steamer pots, hanging bulb lamps, crates of fruit, wooden wheels, three-quarter view, isolated on plain white background, highly detailed product photo",13),
 'p1':("a man in white shirt and dark trousers holding an open black umbrella, walking, full body, three-quarter view, isolated on plain white background, studio photo",14),
 'p2':("an old woman in red cardigan with two shopping bags, full body, three-quarter view, isolated on plain white background, studio photo",15),
 'crates':("a stack of wooden fruit crates with oranges, green melons and bananas, market stall, three-quarter view, isolated on plain white background, studio photo",16)}
for k,(p,s) in REF.items():gen('ref_'+k,p,1024,1024,s,neg="blurry, lowres, cropped, cut off, text, watermark, multiple objects, background scenery")
del pipe;gc.collect();torch.cuda.empty_cache()
W=1000;cw=325;im=Image.new('RGB',(W,664));d=ImageDraw.Draw(im);d.rectangle([0,0,W-1,663],outline=(0,255,0),width=8)
for n,k in enumerate(REF):
    t=IMG['ref_'+k].resize((cw-6,cw-6));im.paste(t,(12+(n%3)*cw,12+(n//3)*325))
print('SHEET S7',list(REF));show(im.resize((840,int(664*840/W)),Image.LANCZOS),'JPEG',95)
# ---------- 3. TripoSR: picture -> voxels ----------
try:
    import types
    if not os.path.exists('/kaggle/tmp/TripoSR'):
        subprocess.run('git clone -q https://github.com/VAST-AI-Research/TripoSR /kaggle/tmp/TripoSR',shell=True,check=True)
    subprocess.run('pip install -q omegaconf einops trimesh rembg onnxruntime imageio',shell=True)
    sys.path.insert(0,'/kaggle/tmp/TripoSR')
    sys.modules['torchmcubes']=types.SimpleNamespace(marching_cubes=None)
    from tsr.system import TSR
    from tsr.utils import remove_background, resize_foreground
    import rembg
    sess=rembg.new_session()
    from huggingface_hub import hf_hub_download
    from omegaconf import OmegaConf
    cfg=OmegaConf.load(hf_hub_download("stabilityai/TripoSR","config.yaml"));OmegaConf.resolve(cfg)
    model=TSR(cfg)
    ck=torch.load(hf_hub_download("stabilityai/TripoSR","model.ckpt"),map_location='cpu',weights_only=False)
    want=set(model.state_dict().keys())
    RULES=[('image_tokenizer.model.encoder.layer.','image_tokenizer.model.layers.'),('.attention.attention.query.','.attention.q_proj.'),('.attention.attention.key.','.attention.k_proj.'),('.attention.attention.value.','.attention.v_proj.'),('.attention.output.dense.','.attention.o_proj.'),('.intermediate.dense.','.mlp.fc1.'),('.output.dense.','.mlp.fc2.')]
    ck2={}
    for k,v in ck.items():
        k2=k
        if k2 not in want:
            for a,b in RULES:k2=k2.replace(a,b)
        ck2[k2]=v
    r=model.load_state_dict(ck2,strict=False);log('tsr load missing',len(r.missing_keys),r.missing_keys[:6],'unexpected',len(r.unexpected_keys),r.unexpected_keys[:6])
    if len(r.missing_keys)>0:raise RuntimeError('weights still missing')
    model.renderer.set_chunk_size(131072);model.to('cuda:0')
    R=float(model.renderer.cfg.radius)
    proj=[]
    for k in REF:
        N=96 if k in('car','tram') else 72
        lin=torch.linspace(-R,R,N);gx,gy,gz=torch.meshgrid(lin,lin,lin,indexing='ij');pts=torch.stack([gx,gy,gz],-1).reshape(-1,3).cuda()
        im=remove_background(IMG['ref_'+k],sess);im=resize_foreground(im,0.85)
        a=np.array(im).astype(np.float32)/255.;a=a[:,:,:3]*a[:,:,3:4]+(1-a[:,:,3:4])*.5
        with torch.no_grad():
            sc=model([Image.fromarray((a*255).astype(np.uint8))],device='cuda:0')
            out=model.renderer.query_triplane(model.decoder,pts,sc[0])
        den=out['density_act'].reshape(N,N,N).float().cpu().numpy();col=out['color'].reshape(N,N,N,3).float().cpu().numpy()
        occ=den>25.0
        # keep largest blob only (drop floaters)
        from scipy import ndimage
        lab,nl=ndimage.label(occ)
        if nl>1:
            sz=ndimage.sum(occ,lab,range(1,nl+1));occ=lab==(1+int(np.argmax(sz)))
        idx=np.argwhere(occ);lo=idx.min(0);hi=idx.max(0)+1
        occ=occ[lo[0]:hi[0],lo[1]:hi[1],lo[2]:hi[2]];col=col[lo[0]:hi[0],lo[1]:hi[1],lo[2]:hi[2]]
        inner=ndimage.binary_erosion(occ);surf=occ&~inner
        C=col[surf]
        # kmeans 15
        rng=np.random.default_rng(0);cent=C[rng.choice(len(C),15,replace=False)]
        for it in range(25):
            lab2=((C[:,None,:]-cent[None])**2).sum(-1).argmin(1)
            for j in range(15):
                if (lab2==j).any():cent[j]=C[lab2==j].mean(0)
        code=np.zeros(occ.shape,np.uint8);code[inner]=255;code[surf]=lab2.astype(np.uint8)+1
        pal=(np.clip(cent,0,1)*255).astype(np.uint8)
        DATA['vox_'+k]=zlib.compress(struct.pack('<3H',*occ.shape)+pal.tobytes()+code.tobytes(),9)
        log('vox',k,occ.shape,int(surf.sum()))
        # projections for checking orientation: max along each axis, first-hit color
        views=[]
        for ax in range(3):
            o=np.moveaxis(occ,ax,0);c=np.moveaxis(col,ax,0)
            first=o.argmax(0);has=o.any(0)
            img=np.take_along_axis(c,first[None,...,None],0)[0]
            img=(np.clip(img,0,1)*255).astype(np.uint8);img[~has]=30
            views.append(Image.fromarray(img).resize((img.shape[1]*3,img.shape[0]*3),Image.NEAREST))
        proj.append((k,views))
    W=1000;H=12+len(proj)*250;im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im);d.rectangle([0,0,W-1,H-1],outline=(0,255,0),width=8)
    for r,(k,vs) in enumerate(proj):
        x=12
        for v in vs:
            v.thumbnail((310,240));im.paste(v,(x,12+r*250));x+=325
    IMG['S8']=im;print('SHEET S8 projections (axis0 | axis1 | axis2) rows:',list(REF));show(im.resize((840,int(H*840/W)),Image.LANCZOS),'JPEG',95)
    del model;gc.collect();torch.cuda.empty_cache()
except Exception as e:
    import traceback;traceback.print_exc();log('TRIPOSR FAILED',e)
# ---------- 5. exact data as pixel images (3px blocks, 2 bits per channel) ----------
blob=b''
index={}
for k,v in DATA.items():
    index[k]=[len(blob),len(v)];blob+=v
hdr=json.dumps(index).encode()
payload=struct.pack('<I',len(hdr))+hdr+blob
BW=200;BH=200;cap=BW*BH*6//8-12
chunks=[payload[i:i+cap] for i in range(0,len(payload),cap)]
print('DATA bytes',len(payload),'images',len(chunks),index)
LV=np.array([0,85,170,255],np.uint8)
for ci,ch in enumerate(chunks):
    raw=struct.pack('<HHII',ci,len(chunks),len(ch),zlib.crc32(ch))+ch
    bits=np.unpackbits(np.frombuffer(raw,np.uint8))
    bits=np.concatenate([bits,np.zeros(BW*BH*6-len(bits),np.uint8)])
    v=(bits.reshape(-1,2)*[2,1]).sum(1).reshape(BH,BW,3)
    blk=LV[v].repeat(3,0).repeat(3,1)
    im=np.zeros((BH*3+24,BW*3+24,3),np.uint8);im[:]=(255,0,255);im[6:-6,6:-6]=0;im[12:-12,12:-12]=blk
    print('DATAIMG',ci);show(Image.fromarray(im),'PNG')
log('ALL DONE')
