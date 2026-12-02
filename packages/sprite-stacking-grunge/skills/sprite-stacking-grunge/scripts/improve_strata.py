"""Render the existing Strata RGBA-derived volume without changing geometry or poses."""
import json,re,base64,sys,math
from pathlib import Path
import numpy as np
from PIL import Image
from numba import njit
@njit(cache=True)
def draw(p,origin,step,angle,elev,S):
    pix=np.zeros((S,S,4),np.uint8); dep=np.full((S,S),-1e8,np.float32)
    c=math.cos(angle);s=math.sin(angle);ce=math.cos(elev);se=math.sin(elev);scale=S*.47;r=max(1,int(math.ceil(scale*step*.76)))
    for a in p:
        x=origin[0]+(a[0]+.5)*step;y=origin[1]+(a[1]+.5)*step-.84;z=origin[2]+(a[2]+.5)*step
        qx=c*x-s*z;qz=s*x+c*z;qy=ce*y-se*qz;d=se*y+ce*qz;sx=int(round(S*.5+qx*scale));sy=int(round(S*.5-qy*scale))
        for dy in range(-r,r+1):
            py=sy+dy
            if py<0 or py>=S:continue
            for dx in range(-r,r+1):
                px=sx+dx
                if px<0 or px>=S or dx*dx+dy*dy>(r+.3)**2:continue
                if dep[py,px]>=d:continue
                dep[py,px]=d
                for ch in range(3):pix[py,px,ch]=a[3+ch]
                pix[py,px,3]=255
    for y in range(2,S-2):
        for x in range(2,S-2):
            if pix[y,x,3]==0:continue
            d=dep[y,x];l=dep[y,x-2];r0=dep[y,x+2];u=dep[y-2,x];b=dep[y+2,x]
            if abs(l-d)>.04:l=d
            if abs(r0-d)>.04:r0=d
            if abs(u-d)>.04:u=d
            if abs(b-d)>.04:b=d
            nx=-(r0-l)*scale/4;ny=(b-u)*scale/4;nn=math.sqrt(nx*nx+ny*ny+1)
            light=.83+.34*max(0,(nx*(-.38)+ny*.48+.79)/nn)
            for ch in range(3):pix[y,x,ch]=min(255,int(pix[y,x,ch]*light))
    return pix

def main(src,out):
    src=Path(src);out=Path(out);out.mkdir(parents=True,exist_ok=True);s=src.read_text();m=re.search(r'const data=(\{.*?\});const cv=',s,re.S);d=json.loads(m[1]);p=[np.frombuffer(base64.b64decode(v),np.uint8).reshape(-1,6) for v in d['frames']];origin=np.array(d['origin']);step=d['pitch']
    t=s[:m.start(1)]+'__DATA__'+s[m.end(1):]
    t=t.replace('Math.min(740,Math.max(320,Math.min(W*1.52,H*.92)))','Math.min(640,Math.max(300,Math.min(W*1.52,H*.92)))')
    t=t.replace('let W,H,dpr,size,img,depth,start=','let W,H,dpr,size,img,depth,S,quality=1.5,last=0,slow=0,start=')
    t=t.replace('model.width=model.height=size;img=m.createImageData(size,size);depth=new Float32Array(size*size)','S=Math.round(size*quality);model.width=model.height=S;img=m.createImageData(S,S);depth=new Float32Array(S*S)')
    t=t.replace('function frame(now){const t=', 'function frame(now){if(last&&now-last>35){slow++;if(slow>=12&&quality>1){quality=Math.max(1,quality-.25);slow=0;resize()}}else slow=Math.max(0,slow-1);last=now;const t=')
    t=t.replace('scale=size*.47,step=data.pitch','scale=S*.47,step=data.pitch').replace('size*.5+qx*scale','S*.5+qx*scale').replace('size*.5-qy*scale','S*.5-qy*scale').replace('py>=size','py>=S').replace('px>=size','px>=S').replace('const id=py*size+px','if(xx*xx+yy*yy>(radius+.3)**2)continue;const id=py*S+px')
    t=t.replace('Math.ceil(scale*step*.81)','Math.ceil(scale*step*.76)').replace('const light=.90+.21*Math.min(1,Math.max(0,(y+.8)/1.5))+.08*Math.sin(theta+x*3+z*4);','const light=1;')
    t=t.replace('m.putImageData(img,0,0);','''for(let y=2;y<S-2;y++){for(let x=2;x<S-2;x++){const id=y*S+x,o=id*4;if(!pixels[o+3])continue;const z=depth[id],l=depth[id-2],r=depth[id+2],u=depth[id-2*S],b=depth[id+2*S],nx=-((Math.abs(r-z)<.04?r:z)-(Math.abs(l-z)<.04?l:z))*scale/4,ny=((Math.abs(b-z)<.04?b:z)-(Math.abs(u-z)<.04?u:z))*scale/4,n=Math.hypot(nx,ny,1),light=.91+.18*Math.max(0,(-.38*nx+.48*ny+.79)/n);pixels[o]*=light;pixels[o+1]*=light;pixels[o+2]*=light;}}m.putImageData(img,0,0);''')
    t=t.replace('g.drawImage(model,cx-size/2,cy-size/2);','g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(model,cx-size/2,cy-size/2,size,size);')
    (out/'strata.template.html').write_text(t);(out/'Strata.html').write_text(t.replace('__DATA__',m[1]));
    def frames(poses,angles,elevs,name,duration):
        ims=[]
        for ix,a,e in zip(poses,angles,elevs):
            im=Image.fromarray(draw(p[ix],origin,step,a,e,640)).resize((320,320),Image.Resampling.LANCZOS)
            al=np.asarray(im.getchannel('A'));rgb=im.convert('RGB').quantize(colors=255);rgb.paste(255,mask=Image.fromarray(np.uint8(al<96)*255));rgb.info['transparency']=255;ims.append(rgb)
        ims[0].save(out/name,save_all=True,append_images=ims[1:],duration=duration,loop=0,disposal=2,transparency=255,optimize=False)
    frames([0]*36,[i*math.tau/36 for i in range(36)],[.16]*36,'Strata-orbit.gif',80)
    frames(list(range(16)),[.5]*16,[.16]*16,'Strata-walk.gif',70)
    print('preserved',len(d['frames']), 'poses',sum(len(x) for x in p),'surface points')
if __name__=='__main__':main(sys.argv[1],sys.argv[2])
