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
def gen(key,prompt,w,h,seed,tl=False,neg=NEG,steps=24,g=6.5):
    if key in CACHE:
        IMG[key]=Image.open(CACHE[key]).convert('RGB');IMG[key].save(f'{O}/{key}.jpg',quality=93);log('cached',key);return
    tile(tl);im=pipe(prompt=prompt,negative_prompt=neg,width=w,height=h,num_inference_steps=steps,guidance_scale=g,generator=torch.Generator('cuda:0').manual_seed(seed)).images[0]
    IMG[key]=im;im.save(f'{O}/{key}.jpg',quality=93);log(key)
COL=['crimson red','emerald green','electric cyan','hot magenta pink','warm orange','lemon yellow','violet purple','ice blue','red and yellow','green and pink']
for i,c in enumerate(COL):
    gen(f'signh{i}',f'a single glowing {c} neon shop sign board, rectangular, invented abstract asian-style calligraphic glyphs and a small pictogram, glowing neon tubes, thin metal frame, front orthographic view, centered, pure black background, night, vivid, high detail',1024,384,100+i)
for i,c in enumerate(COL[:6]):
    gen(f'signv{i}',f'a single tall vertical glowing {c} neon shop sign, invented abstract asian calligraphic glyphs stacked vertically, neon tubes, metal frame, front orthographic view, centered, pure black background',384,1024,200+i)
FAC=['dense old asian shophouse apartment building facade at night, many small windows with warm and cold light, rusty balconies, air conditioner units, hanging laundry, pipes, small neon signs, wet grime',
'old tenement building facade at night, rows of windows with curtains, some lit orange, some dark, metal window grilles, potted plants, air conditioners, dripping stains, teal paint',
'facade of cramped asian market street building at night, shop shutters at bottom, red lanterns, balconies, cluttered signage, peeling paint, wires',
'old colonial style building facade at night, arched windows, warm lamplight, wooden shutters, stains, neon glow reflections, rain']
for i,p in enumerate(FAC):
    gen(f'fac{i}','orthographic front elevation, flat, '+p+', seamless tileable texture, high detail, cinematic',768,1024,300+i,tl=True)
gen('pano','wide night panorama of a dense hillside city across a dark harbor, thousands of tiny warm and cold lights climbing the mountain, misty haze, deep blue night sky, distant skyscrapers, cinematic, seamless',1536,512,400,tl=True,neg=NEG+', boats in foreground')
for i,p in enumerate(['night market food stall front view, hanging red paper lanterns, steaming pots, fruit crates, colorful awning, cluttered goods','street shopfront at night, open shop with shelves of goods, hanging lamps, plastic curtains, neon glow, cluttered','dim sum and noodle shop counter at night, glass display, steam, red lanterns, menu boards with invented glyphs']):
    gen(f'shop{i}','front orthographic view, '+p+', cinematic, detailed',1024,640,500+i)
gen('tramside','orthographic side elevation of a vintage dark green double-decker street tram, cream stripe, two rows of windows with warm light inside, advertisement panel with invented glyphs, isolated on pure black background, flat side view',1536,512,600,neg=NEG+', perspective')
gen('road','top-down view of wet dark asphalt street at night, puddles, worn painted lines, tram rail grooves, oil stains, seamless tileable texture',768,768,610,tl=True)
REF={'car':('1950s vintage four-door sedan car, white roof and white upper body, deep red lower body, chrome bumpers, round headlights, three-quarter front view, full car visible, isolated on pure white background, studio product photo',700),
'cart':('small vintage asian street food cart with wheels, red canopy, steaming pot, wooden body, three-quarter view, isolated on pure white background, product photo',701),
'p1':('full body photo of a man in a dark raincoat holding a black umbrella, standing, three-quarter view, isolated on pure white background',702),
'p2':('full body photo of an old woman in a red jacket holding shopping bags, standing, three-quarter view, isolated on pure white background',703),
'p3':('full body photo of a young man in a green hoodie and cap looking at a phone, standing, three-quarter view, isolated on pure white background',704)}
for k,(p,s) in REF.items():gen('ref_'+k,p,1024,1024,s,neg='cropped, cut off, background clutter, shadow, multiple objects, '+NEG)
del pipe,CONV;gc.collect();torch.cuda.empty_cache()
# ---------- 2. contact sheets (lossy, visual) ----------
def sheet(items,W,H,cols,cw,ch,name):
    im=Image.new('RGB',(W,H),(0,0,0));d=ImageDraw.Draw(im);d.rectangle([0,0,W-1,H-1],outline=(0,255,0),width=8)
    for n,k in enumerate(items):
        x=12+(n%cols)*cw;y=12+(n//cols)*ch;im.paste(IMG[k].resize((cw-4,ch-4),Image.LANCZOS),(x,y))
    IMG[name]=im;show(im.resize((880,int(H*880/W)),Image.LANCZOS),'JPEG',95);return im
SHEETS={'S1':(['signh%d'%i for i in range(10)],1000,664,3,325,160),
'S2':(['signv%d'%i for i in range(6)],1000,664,6,162,430),
'S3':(['fac%d'%i for i in range(4)],1000,664,4,244,320),
'S4':(['pano'],1000,360,1,976,330),
'S5':(['shop0','shop1','shop2','road'],1000,664,2,488,320),
'S6':(['tramside'],1000,360,1,976,330),
'S7':(['ref_car','ref_cart','ref_p1','ref_p2','ref_p3'],1000,664,3,325,325)}
for k,v in SHEETS.items():
    try:
        print('SHEET',k,v[0]);sheet(v[0],*v[1:],k)
    except Exception as e:print('sheet fail',k,e)
log('sheets shown')
# ---------- 3. TripoSR: picture -> voxels ----------
DATA={}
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
    model=TSR.from_pretrained("stabilityai/TripoSR",config_name="config.yaml",weight_name="model.ckpt")
    model.renderer.set_chunk_size(131072);model.to('cuda:0')
    R=float(model.renderer.cfg.radius);N=80
    lin=torch.linspace(-R,R,N)
    gx,gy,gz=torch.meshgrid(lin,lin,lin,indexing='ij')
    pts=torch.stack([gx,gy,gz],-1).reshape(-1,3).cuda()
    proj=[]
    for k in REF:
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
    IMG['S8']=im;print('SHEET S8 projections (axis0 | axis1 | axis2) rows:',list(REF));show(im.resize((880,int(H*880/W)),Image.LANCZOS),'JPEG',95)
    del model;gc.collect();torch.cuda.empty_cache()
except Exception as e:
    import traceback;traceback.print_exc();log('TRIPOSR FAILED',e)
# ---------- 4. MusicGen ambient ----------
try:
    from transformers import AutoProcessor, MusicgenForConditionalGeneration
    proc=AutoProcessor.from_pretrained("facebook/musicgen-small");mg=MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-small").to('cuda:0')
    sr=mg.config.audio_encoder.sampling_rate
    P=["calm melancholic night city ambient music, slow 72 bpm, soft warm electric piano chords, gentle erhu melody, soft pads, light rain, harmonious, lo-fi, no drums",
       "tense running chase music in a neon night city, 110 bpm, soft taiko pulse, warm synth bass, plucked guzheng melody, harmonious minor key, cinematic, not harsh"]
    for j,p in enumerate(P):
        inp=proc(text=[p],padding=True,return_tensors='pt').to('cuda:0')
        torch.manual_seed(7+j)
        a=mg.generate(**inp,max_new_tokens=1500,do_sample=True,guidance_scale=3.5)[0,0].float().cpu().numpy()
        a=a/ (np.abs(a).max()+1e-6)*.85
        L=int(sr*1.5);body=a[:-L].copy();tail=a[-L:];f=np.linspace(0,1,L)
        body[:L]=body[:L]*f+tail*(1-f)   # seamless loop
        wav=(body*32767).astype(np.int16)
        import wave
        with wave.open(f'{O}/music{j}.wav','wb') as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(wav.tobytes())
        r=subprocess.run(f'ffmpeg -y -loglevel error -i {O}/music{j}.wav -ac 1 -ar 32000 -c:a libmp3lame -b:a 24k {O}/music{j}.mp3',shell=True)
        if r.returncode!=0:
            subprocess.run('pip install -q lameenc',shell=True);import lameenc
            e=lameenc.Encoder();e.set_bit_rate(24);e.set_in_sample_rate(sr);e.set_channels(1);e.set_quality(2)
            open(f'{O}/music{j}.mp3','wb').write(e.encode(wav.tobytes())+e.flush())
        DATA['music%d'%j]=open(f'{O}/music{j}.mp3','rb').read();log('music',j,len(DATA['music%d'%j]),len(body)/sr)
    del mg;gc.collect();torch.cuda.empty_cache()
except Exception as e:
    import traceback;traceback.print_exc();log('MUSIC FAILED',e)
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
