"""Pack authored multiview architectural drawings, complete props and eight real fire poses.
Atlas layout is recovered from complete connected silhouettes, not assumed cell crops.
All original generated sources remain intact; derived candidates are not human-approved.
"""
from pathlib import Path
import argparse,base64,hashlib,io,json
from PIL import Image
import cv2,numpy as np

def silhouette_profile(im):
 a=np.array(im.getchannel('A'));ys,xs=np.where(a>=32);l,r=int(xs.min()),int(xs.max());t,b=int(ys.min()),int(ys.max());result=[]
 for i in range(33):
  x=round(l+(r-l)*i/32);col=np.where(a[:,x]>=128)[0]
  result.append([i/32,round(1-(int(col.min())-t)/max(1,b-t),5) if len(col) else 0,round(1-(int(col.max())-t)/max(1,b-t),5) if len(col) else 0])
 return result

def main():
 p=argparse.ArgumentParser();p.add_argument('sources',type=Path);p.add_argument('output',type=Path);a=p.parse_args();assets={};buildings={};out=a.output.parent/'rich-png';out.mkdir(parents=True,exist_ok=True)
 def add(key,im,profile,source,pad=32):
  if im.mode!='RGBA' or im.getchannel('A').getextrema()[0]!=0:raise ValueError('Missing true alpha: '+key)
  mask=im.getchannel('A').point(lambda x:255 if x>=32 else 0);b=mask.getbbox()
  if b is None or min(b[0],b[1],im.width-b[2],im.height-b[3])<2:raise ValueError('Raw silhouette cut at image/cell border: '+key)
  packed=Image.new('RGBA',(im.width+pad*2,im.height+pad*2));packed.paste(im,(pad,pad));bb=packed.getchannel('A').point(lambda x:255 if x>=32 else 0).getbbox();packed.save(out/(key+'.png'))
  f=io.BytesIO();packed.save(f,'WEBP',lossless=True,method=3,exact=True);data=f.getvalue();assets[key]={'url':'data:image/webp;base64,'+base64.b64encode(data).decode(),'width':packed.width,'height':packed.height,'bbox':list(bb),'pivot':[packed.width/2,bb[3]-1],'role':profile,'sha256':hashlib.sha256(data).hexdigest(),'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest()};return key
 for kind in ['arch','tower','wall']:
  path=a.sources/(kind+('-source.png' if kind=='arch' else '-clean.png'));im=Image.open(path);alpha=np.array(im.getchannel('A'));n,labels,stats,centroids=cv2.connectedComponentsWithStats((alpha>100).astype('uint8'))
  ids=sorted(range(1,n),key=lambda i:-stats[i,4])[:5];parts={}
  for i in ids:
   x,y,w,h,area=map(int,stats[i]);cx,cy=centroids[i];index=(0 if cy<im.height/2 else 3)+min(2,int(cx/im.width*3));face=['front','left','right','rear','roof','empty'][index]
   if face=='empty' or face in parts:raise ValueError('Ambiguous multiview layout '+kind)
   rect=(max(0,x-12),max(0,y-12),min(im.width,x+w+12),min(im.height,y+h+12));parts[face]=add('rich_'+kind+'_'+face,im.crop(rect),'architecture',path)
  if set(parts)!={'front','left','right','rear','roof'}:raise ValueError('Five actual independent PNG views required')
  buildings[kind]={'views':parts,'identity':kind+'-ash-ruin','inferredViews':['front','left','right','rear','roof'],'humanApproved':False,'frontProfile':silhouette_profile(Image.open(out/(parts['front']+'.png'))),'geometry':'extruded-open-arch' if kind=='arch' else 'hollow-irregular-round-tower' if kind=='tower' else 'jagged-extruded-wall'}
 for kind,b in buildings.items():
  dims={'arch':[12,7,2.2],'tower':[6,10,6],'wall':[6,3.8,.8]}[kind]
  b.update(sourceSHA256=assets[b['views']['front']]['sourceSHA256'],dimensions=dims,viewFiles={f:i+'.png' for f,i in b['views'].items()},uvMaps={f:'projected-'+f+'-silhouette-bbox' for f in b['views']},anchors={'groundY':0,'sharedWidth':dims[0],'sharedHeight':dims[1],'sharedDepth':dims[2]},perFaceProvenance={f:'independently painted inferred view; panorama used only as style reference' for f in b['views']})
 for kind in ['rocks','stump','log','crack']:
  path=a.sources/(kind+'-source.png');im=Image.open(path);im.thumbnail((768,768),Image.Resampling.LANCZOS);add('rich_'+kind,im,'ground-decal' if kind=='crack' else 'complete-prop',path,48)
 path=a.sources/'fire-source.png';im=Image.open(path)
 for i in range(8):
  x0=round((i%4)*im.width/4);x1=round((i%4+1)*im.width/4);y0=round((i//4)*im.height/2);y1=round((i//4+1)*im.height/2);cell=im.crop((x0,y0,x1,y1));bb=cell.getchannel('A').point(lambda x:255 if x>=32 else 0).getbbox()
  if not bb or min(bb[0],bb[1],cell.width-bb[2],cell.height-bb[3])<2:raise ValueError('Clipped fire pose')
  frame=Image.new('RGBA',(512,512));frame.paste(cell,((512-cell.width)//2,460-bb[3]));add('rich_fire_'+str(i),frame,'effect-frame',path,0)
 pack={'kind':'rich-world-assets','version':1,'assets':assets,'buildings':buildings,'fireFrames':['rich_fire_'+str(i) for i in range(8)],'provenance':{'generatedBy':'image_gen','reviewedBy':'assistant','humanApproved':False,'sourceRole':'independent whole assets, original panorama style only'}}
 a.output.write_text(json.dumps(pack,separators=(',',':')),encoding='utf8');(out/'building.views.json').write_text(json.dumps(buildings,indent=2),encoding='utf8');print(json.dumps({'textures':len(assets),'buildings':len(buildings),'bytes':a.output.stat().st_size}))
if __name__=='__main__':main()
