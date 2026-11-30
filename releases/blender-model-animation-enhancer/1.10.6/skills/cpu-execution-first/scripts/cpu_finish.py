"""ASH VEIL Ember Cut offline CPU finishing adapter. Keeps authored pose/FX bytes intact."""
import argparse, re, base64, io, json, hashlib, os
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import cv2

def sha(x):return hashlib.sha256(x).hexdigest()
def build(src,out):
    if out.exists():raise FileExistsError(out)
    raw=src.read_text(); s=raw
    if '<script id="pose-rects"' not in s or 'EMBER CUT' not in s:raise ValueError('Expected original Ember Cut source')
    assets={k:base64.b64decode(b) for k,b in re.findall(r'<script id="([^"]+)" type="text/plain">data:image/\w+;base64,([^<]+)</script>',s)}
    # Measure light from the existing animated RGBA images, not independent sine flicker.
    profiles={}
    for prefix,w,h in [('fire-',500,325),('pfire-',250,500)]:
        levels=[]
        for j in range(2):
            a=np.asarray(Image.open(io.BytesIO(assets[prefix+str(j)])).convert('RGBA'),np.float32)/255
            for k in range(32):
                p=a[k//4*h:(k//4+1)*h,k%4*w:(k%4+1)*w];rgb=p[...,:3];lin=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
                # Approximate display-derived luminance, not original HDR or physical field.
                lum=cv2.transform(lin,np.array([[.2126,.7152,.0722]],dtype=np.float32))*p[...,3];levels.append([float(lum[:,:w//2].sum()),float(lum[:,w//2:].sum())])
        a=np.asarray(levels);a=a/np.maximum(a.max(axis=0),1e-8);profiles[prefix]=np.round(gaussian_filter(a,sigma=(.55,0),mode='wrap'),4).tolist()
    # CPU-only standalone edition, original WebGL edition remains unmodified.
    s=s[:s.index('<script id="voldata"')]+ '</body></html>'
    s=s.replace('ASH VEIL — Ember Cut','ASH VEIL — Ember Light CPU').replace('EMBER CUT</div>','EMBER LIGHT · CPU</div>').replace('A S H / 0 3','A S H / 0 4').replace('CPU · 2.5D / 3D','CPU · 2.5D')
    s=s.replace("mode.onclick=()=>{if(location.hash==='#3d'){location.hash='';location.reload()}else{location.hash='3d';location.reload()}};","mode.disabled=true;mode.title='Автономный CPU-режим, без WebGL';")
    s=s.replace('const rects=JSON.parse', 'const fireProfiles='+json.dumps(profiles,separators=(',',':'))+';\nconst rects=JSON.parse',1)
    s=s.replace("function drawPose(f,d,px,py,sc,alpha=1){", "const lit=document.createElement('canvas');lit.width=256;lit.height=256;const lg=lit.getContext('2d');let lights=[0,0];\nfunction drawPose(f,d,px,py,sc,alpha=1){")
    old="g.globalAlpha=alpha;g.drawImage(assets['packed-'+r[0]],r[1],r[2],r[3],r[4],px+(r[5]-144)*sc,py+(r[6]-296)*sc,r[3]*sc,r[4]*sc);g.globalAlpha=1;"
    new="""g.globalAlpha=alpha;const im=assets['packed-'+r[0]],dx=px+(r[5]-144)*sc,dy=py+(r[6]-296)*sc;
 if(alpha===1){lg.clearRect(0,0,256,256);lg.globalCompositeOperation='source-over';lg.drawImage(im,r[1],r[2],r[3],r[4],0,0,r[3],r[4]);lg.globalCompositeOperation='source-atop';let t=lg.createLinearGradient(0,0,r[3],r[4]*.2);let near=Math.max(.15,1-Math.abs(p[1]+2.65)*.15);t.addColorStop(0,`rgba(255,137,78,${.06+.19*lights[0]*near})`);t.addColorStop(.44,'rgba(255,137,78,0)');t.addColorStop(.65,'rgba(66,113,160,0)');t.addColorStop(1,`rgba(115,161,204,${.06+.05*lights[1]})`);lg.fillStyle=t;lg.fillRect(0,0,r[3],r[4]);lg.globalCompositeOperation='source-over';g.drawImage(lit,0,0,r[3],r[4],dx,dy,r[3]*sc,r[4]*sc);}else g.drawImage(im,r[1],r[2],r[3],r[4],dx,dy,r[3]*sc,r[4]*sc);g.globalAlpha=1;"""
    assert old in s;s=s.replace(old,new)
    s=s.replace('const fire=fireFrame();g.drawImage(...fire,ox,oy,bw*scale,bh*scale);', '''const fire=fireFrame(),fi=Math.floor(clock*16)%64,blend=clock*16%1,lp=fireProfiles[portrait?'pfire-':'fire-'];lights=lp[fi].map((v,i)=>v*(1-blend)+lp[(fi+1)%64][i]*blend);g.drawImage(...fire,ox,oy,bw*scale,bh*scale);
 // Localized distorted reflection of the very same flame frame. Clip to asphalt.
 g.save();g.beginPath();g.rect(0,Math.max(0,oy+bh*scale*.62),W,H);g.clip();g.globalCompositeOperation='screen';g.globalAlpha=.16;
 const sy=fire[2],sx=fire[1],sw=fire[3],fh0=fire[4];let top=oy+bh*scale*.64,hh=bh*scale*.36;g.translate(ox+Math.sin(clock*2.2)*scale*1.5,top+hh);g.scale(1,-1);g.filter='blur(3px)';g.drawImage(fire[0],sx,sy+fh0*.08,sw,fh0*.60,0,0,bw*scale,hh);g.filter='none';g.restore();''')
    s=s.replace('pulse=.5+.3*Math.sin(clock*7.4+k)+.2*Math.sin(clock*13.8+k*2)','pulse=lights[k]')
    s=s.replace("if(state==='walk'||state==='run')gait=0", "/* preserve gait phase across speed changes */")
    # Existing pose and fire atlases byte-identical. Resize backing buffer cap for mobile/desktop CPU.
    s=s.replace('let d=Math.min(1.5,devicePixelRatio||1);','let d=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1050000/(innerWidth*innerHeight)));')
    s=s.replace("fireFrame:Math.floor(clock*16)%64,portrait", "fireFrame:Math.floor(clock*16)%64,portrait,light:lights.slice()")
    s=s.replace("$('view').style.visibility='hidden';$('fx').style.visibility='hidden';", "$('view').style.visibility='hidden';$('fx').style.visibility='hidden';")
    out.write_text(s)
    for k,b in re.findall(r'<script id="([^"]+)" type="text/plain">data:image/\w+;base64,([^<]+)</script>',s):assert sha(base64.b64decode(b))==sha(assets[k]),k
    print(json.dumps({'input_bytes':src.stat().st_size,'output_bytes':out.stat().st_size,'unchanged_image_assets':len(assets),'opencv':cv2.__version__,'light_frames':128},indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args();build(a.source,a.output)
