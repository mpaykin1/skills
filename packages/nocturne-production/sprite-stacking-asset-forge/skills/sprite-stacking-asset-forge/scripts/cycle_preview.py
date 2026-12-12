#!/usr/bin/env python3
"""Standalone cycle preview of actual RGBA VFX candidates (not final release). No placeholders."""
import argparse,base64,io,json,math,hashlib
from pathlib import Path
from PIL import Image
import numpy as np,cv2
from scipy.ndimage import gaussian_filter1d
NAMES={'FX-01':'Луч захвата','FX-02':'Красный импульс','FX-03':'Взрыв','FX-04':'Дым','FX-05':'Огонь','FX-07':'Поток у фасада','FX-08':'Молния','FX-09':'Дождь','FX-10':'Искры','FX-11':'Всплеск воды','FX-12':'Маркер зоны','SKY-02':'Облака','SKY-03':'Частицы воздуха','SKY-04':'Грозовая туча'}
LABELS={'open':'Раскрытие','flow':'Поток','pulse':'Пульсация / импульс','close':'Закрытие','cut':'Обрыв','charge':'Заряд','impact':'Попадание','fade':'Затухание','impulse':'Импульс','scatter':'Разлёт','cloud':'Облако','birth':'Зарождение','rise':'Подъём','flash':'Вспышка','burn':'Горение','start':'Начало','stop':'Остановка','grow':'Формирование','strike':'Разряд','decay':'Спад','fall':'Падение','gust':'Порыв','intensity':'Интенсивность','jet':'Выброс','drops':'Капли','ripple':'Круги','appear':'Появление','vanish':'Исчезновение','drift':'Дрейф','light':'Подсветка'}
def uri(data,mime):return 'data:'+mime+';base64,'+base64.b64encode(data).decode('ascii')
def pack(root):
 m=json.loads((root/'assets.json').read_text());data={}; audits={}; total=0
 for aid,clips in m['assets'].items():
  if aid not in NAMES:raise ValueError('unsupported physical model or effect ID: '+aid)
  data[aid]={'name':NAMES[aid],'clips':{}};audits[aid]={}
  for cid in clips:
   d=root/aid/cid;c=json.loads((d/'clip.json').read_text());n=c['frame_count'];fps=c['fps'];files=c['rgba_frames'];assert len(files)==n and n>0 and fps>0 and abs(n/fps-c['duration_s'])<.002 and c['asset_id']==aid and c['clip_id']==cid
   ims=[];alpha=[]
   for f in files:
    path=(d/f).resolve();assert path.is_relative_to(d.resolve());im=Image.open(path);assert im.mode=='RGBA';ims.append(im.copy());alpha.append(np.asarray(im)[:,:,3].copy())
   w,h=ims[0].size;assert all(im.size==(w,h) for im in ims);cols=min(8,n);rows=math.ceil(n/cols);sheet=Image.new('RGBA',(w*cols,h*rows))
   for i,im in enumerate(ims):sheet.paste(im,((i%cols)*w,(i//cols)*h))
   # Lossless atlas export. Verify visible RGB and all alpha after decode, PNG fallback.
   buf=io.BytesIO();sheet.save(buf,format='WEBP',lossless=True,method=0,exact=True);binary=buf.getvalue();fmt='image/webp'
   arr=np.asarray(sheet);out=np.asarray(Image.open(io.BytesIO(binary)).convert('RGBA'));mask=arr[:,:,3]>0
   if not (np.array_equal(arr[:,:,3],out[:,:,3]) and np.array_equal(arr[mask,:3],out[mask,:3])):
    buf=io.BytesIO();sheet.save(buf,format='PNG',compress_level=4);binary=buf.getvalue();fmt='image/png';assert np.array_equal(arr,np.asarray(Image.open(io.BytesIO(binary)).convert('RGBA')))
   dif=np.array([cv2.absdiff(x,y).mean() for x,y in zip(alpha,alpha[1:])]);assert n==1 or np.any(dif>0),'no actual animation'; sm=gaussian_filter1d(dif,1) if len(dif)>1 else dif
   audits[aid][cid]={'frames':n,'fps':fps,'nonempty':sum(bool(x.any()) for x in alpha),'changed_transitions':int(np.count_nonzero(dif)),'transitions':len(dif),'seam_alpha_mean':float(cv2.absdiff(alpha[-1],alpha[0]).mean()) if c['playback']=='loop' else None,'transition_deviation':float(np.max(np.abs(dif-sm))) if len(dif) else 0,'lossless_atlas':True,'visual_approved':False}
   data[aid]['clips'][cid]={'name':LABELS.get(cid,cid),'n':n,'fps':fps,'loop':c['playback']=='loop','w':w,'h':h,'cols':cols,'img':uri(binary,fmt)};total+=n
 return data,audits,total
def main():
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('out',type=Path);p.add_argument('--background',type=Path);p.add_argument('--audit',type=Path);a=p.parse_args();data,audits,total=pack(a.root);bg=uri(a.background.read_bytes(),'image/jpeg') if a.background else '';from scene_only import build;build(data,bg,a.out);
 if a.audit:a.audit.write_text(json.dumps(audits,indent=2),encoding='utf8')
 print(json.dumps({'assets':len(data),'clips':sum(len(x['clips']) for x in data.values()),'frames':total,'bytes':a.out.stat().st_size,'release_approved':0}))
if __name__=='__main__':main()
