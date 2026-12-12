"""Render only the actual scene. No visible inspector or controls. All assets embedded."""
import argparse,base64,io,json,re,math
from pathlib import Path
from PIL import Image
import numpy as np

def compact(data):
    for a in data.values():
        for v in a['clips'].values():
            im=Image.open(io.BytesIO(base64.b64decode(v['img'].split(',')[1]))).convert('RGBA');w,h,n,cols=[v[x] for x in ('w','h','n','cols')]
            assert im.size==(w*cols,h*math.ceil(n/cols))
            frames=[im.crop(((i%cols)*w,(i//cols)*h,(i%cols+1)*w,(i//cols+1)*h)) for i in range(n)]
            bb=[f.getchannel('A').getbbox() for f in frames];bb=[b for b in bb if b];assert bb
            box=(min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb));cw,ch=box[2]-box[0],box[3]-box[1]
            pages=[];per=max(1,min(8,4_194_304//(cw*ch)));pc=min(4,per)
            for k in range(0,n,per):
                fs=frames[k:k+per];sheet=Image.new('RGBA',(pc*cw,math.ceil(len(fs)/pc)*ch))
                for j,f in enumerate(fs):sheet.paste(f.crop(box),(j%pc*cw,j//pc*ch))
                out=io.BytesIO();sheet.save(out,format='WEBP',lossless=True,method=3,exact=True);blob=out.getvalue();ar=np.array(sheet);dec=np.array(Image.open(io.BytesIO(blob)).convert('RGBA'));assert np.array_equal(ar,dec)
                pages.append({'img':'data:image/webp;base64,'+base64.b64encode(blob).decode(),'bytes':sheet.width*sheet.height*4})
            v.update(pages=pages,per=per,pc=pc,cw=cw,ch=ch,ox=box[0],oy=box[1]);v.pop('img',None)
    return data
HTML='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>NOCTURNE</title><style>html,body{margin:0;width:100%;height:100%;background:#070706;overflow:hidden}canvas{display:block;width:100dvw;height:100dvh;touch-action:none}</style></head><body><canvas aria-label="Ночной город"></canvas><script>
const D=__DATA__, BG=__BG__;const cv=document.querySelector('canvas'),g=cv.getContext('2d',{alpha:false});let W,H,dpr,t=0,last=0,cache=new Map(),bytes=0,seen=new Set(),draws=0;const budget=48*1024*1024,bg=new Image();if(BG)bg.src=BG;
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0)}resize();addEventListener('resize',resize);
function page(a,c,p){const v=D[a].clips[c],k=a+'/'+c+'/'+p;if(cache.has(k)){let e=cache.get(k);cache.delete(k);cache.set(k,e);return e.im}let s=v.pages[p];while(bytes+s.bytes>budget&&cache.size){let [key,e]=cache.entries().next().value;cache.delete(key);bytes-=e.bytes;e.im.src=''}let im=new Image();cache.set(k,{im,bytes:s.bytes});bytes+=s.bytes;im.src=s.img;return im}
function draw(a,c,e,x,y,w,h,alpha=1){let v=D[a]?.clips[c];if(!v)return;let i=Math.floor(Math.max(0,e)*v.fps);i=v.loop?i%v.n:Math.min(v.n-1,i);let p=Math.floor(i/v.per),j=i%v.per,im=page(a,c,p);if(!im.complete||!im.naturalWidth)return;g.globalAlpha=alpha;g.drawImage(im,j%v.pc*v.cw,Math.floor(j/v.pc)*v.ch,v.cw,v.ch,(x+v.ox/v.w*w)*W,(y+v.oy/v.h*h)*H,w*v.cw/v.w*W,h*v.ch/v.h*H);g.globalAlpha=1;seen.add(a+'/'+c);draws++;if((i%v.per)>v.per-3&&p+1<v.pages.length)page(a,c,p+1)}
const groups=[['FX-01',.14,.04,.72,.79],['FX-02',.05,.02,.90,.66],['FX-03',.12,.16,.76,.75],['FX-04',.21,.03,.58,.77],['FX-05',.22,.20,.56,.68],['FX-07',.46,.28,.44,.72],['FX-08',.08,-.03,.84,.90],['FX-09',0,0,1,1],['FX-10',.22,.12,.56,.75],['FX-11',.18,.51,.64,.49],['FX-12',.15,.05,.70,.85],['SKY-02',-.15,-.30,1.3,.72],['SKY-03',0,0,1,1],['SKY-04',.06,-.24,.88,.65],['SKY-01',.05,-.05,.9,.65],['ENV-01',0,.69,1,.31],['SCREEN-02',0,0,1,1],['SCREEN-01',0,0,1,1]];
let cues=[],end=0;for(let [a,x,y,w,h] of groups){if(!D[a])continue;for(let [c,v] of Object.entries(D[a].clips)){let dur=v.n/v.fps,span=Math.max(dur,v.loop?dur*1.7:dur)+.25;cues.push({a,c,x,y,w,h,start:end,dur,span});end+=span}}for(let a of Object.keys(D))if(!groups.some(z=>z[0]===a))throw Error('No scene choreography '+a);
function render(now){t+=last?Math.min(.08,(now-last)/1000):0;last=now;let z=t%end;g.fillStyle='#070706';g.fillRect(0,0,W,H);const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#070706');grad.addColorStop(.7,'#171610');grad.addColorStop(1,'#070706');g.fillStyle=grad;g.fillRect(0,0,W,H);
if(bg.complete&&bg.naturalWidth){let h=H*.50,w=Math.max(W*1.12,h*bg.width/bg.height);g.globalAlpha=.88;g.drawImage(bg,(W-w)/2+Math.sin(t*.13)*W*.035,H-h,w,h);g.globalAlpha=1;let q=g.createLinearGradient(0,H-h,0,H-h+H*.15);q.addColorStop(0,'#070706');q.addColorStop(1,'#07070600');g.fillStyle=q;g.fillRect(0,H-h,W,H*.15)}
draw('SKY-01','shadow',t*.6,.03,-.06,.94,.66,.85);draw('SKY-02','drift',t*.53,-.17,-.25,1.34,.63,.44);draw('SKY-04','drift',t*.77,.04,-.26,.92,.65,.38);draw('ENV-01','ripple',t,0,.80,1,.20,.68);draw('SKY-03','drift',t,0,0,1,1,.46);draw('FX-09','fall',t,0,0,1,1,.42);
let q=cues.find(v=>z>=v.start&&z<v.start+v.span);if(q){let e=z-q.start;draw(q.a,q.c,e,q.x,q.y,q.w,q.h,q.a==='SCREEN-01'?.2:1);if(q.a==='FX-03'||q.a==='FX-05')draw('FX-04','rise',t,.23,.04,.54,.80,.65);if(q.a==='FX-08')draw('SKY-04','light',e,.08,-.24,.84,.65,.65);if(q.a==='FX-11')draw('ENV-01','ring',e,0,.68,1,.32,.85)}draw('SCREEN-02','grain',t,0,0,1,1,.22);requestAnimationFrame(render)}requestAnimationFrame(render);window.__scene={seen,cacheBytes:()=>bytes,draws:()=>draws,duration:end,clips:cues.length};
</script></body></html>'''
def build(data,bg,out):
    data=compact(data);out.write_text(HTML.replace('__DATA__',json.dumps(data,ensure_ascii=False,separators=(',',':'))).replace('__BG__',json.dumps(bg)),encoding='utf8')
def main():
    p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('out',type=Path);p.add_argument('--background',type=Path);a=p.parse_args();from cycle_preview import pack,uri
    data,_,_=pack(a.root);build(data,uri(a.background.read_bytes(),'image/jpeg') if a.background else '',a.out)
if __name__=='__main__':main()
