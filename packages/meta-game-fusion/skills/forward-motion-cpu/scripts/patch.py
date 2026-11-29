import re, json, base64, io, hashlib, argparse
from pathlib import Path
import cv2, numpy as np
from PIL import Image
root=Path(__file__).parent
ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('out',type=Path);args=ap.parse_args();src=args.source;out=args.out
if src.resolve()==out.resolve() or out.exists():raise ValueError('new output required')
s=src.read_text()
if "ASH VEIL — Ember Light CPU" not in s or "const fireProfiles=" not in s or "function startAction(s)" not in s:raise ValueError("unsupported source: expected original Ember Light CPU")
rects=json.loads(re.search(r'id="pose-rects"[^>]*>(.*?)</script>',s).group(1)); atlases=[Image.open(io.BytesIO(base64.b64decode(re.search(fr'id="packed-{i}"[^>]*>[^,]+,(.*?)</script>',s).group(1)))) for i in range(8)]
# Side-view full pose foot separation: only a geometric stride proxy, not anatomical contact proof.
stride={}
for clip,start in [('walk',8),('run',20)]:
 spans=[]
 for i in range(start,start+12):
  k,x,y,w,h,dx,dy=rects[i][2];a=np.array(atlases[k].crop((x,y,x+w,y+h)).convert('RGBA'));m=a[:,:,3]>128;bottom=np.nonzero(m)[0].max();band=m[bottom-28:bottom+1].astype('uint8');n,_,st,ct=cv2.connectedComponentsWithStats(band);feet=[float(pt[0]) for j,pt in enumerate(ct[1:]) if st[j+1,4]>30];
  if len(feet)==2:spans.append(abs(feet[1]-feet[0]))
 assert spans
 stride[clip]=round(2*max(spans)/110,4)
print('stride proxy',stride)
s=s.replace('ASH VEIL — Ember Light CPU','ASH VEIL — Forward Motion CPU').replace('A S H / 0 4','A S H / 0 5').replace('EMBER LIGHT · CPU','FORWARD MOTION · CPU').replace('p=[0,0],yaw=0','p=[0,-1.2],yaw=0')
old=re.search(r'function startAction\(s\)\{.*?\}\naddEventListener\(\'keydown\'',s,re.S);assert old
s=s[:old.start()]+f'const strideLengths={json.dumps(stride)};\n'+(root/'motion.js').read_text()+"\naddEventListener('keydown'"+s[old.end():]
start=s.index('function tick(ts)');end=s.index('window.safeRenderer=',start)
s=s[:start]+'''function tick(ts){let dt=Math.min(.10,Math.max(0,(ts-(last||ts))/1000));last=ts;if(active&&ready){accum+=dt;while(accum>=PHYS.step){updateMotion(PHYS.step);accum-=PHYS.step;}draw(dt);frameCount++;if(validated<2){if(!validCanvas()){if(frameCount>30){$('loadmsg').textContent='Не удалось отобразить сцену';window.sceneError='CPU frame invalid'}requestAnimationFrame(tick);return}validated++;if(validated===2){loading.hidden=true;window.sceneReady=true;}}
 $('energy').style.width=(act?Math.max(0,100-(clock-actAt)*100):100)+'%';window.sceneState={state,frame:idx,player:[p[0],airHeight,p[1]],yaw,webgl:false,renderer:'cpu-volume-projection',fireFrame:Math.floor(clock*16)%64,portrait,light:lights.slice(),jumpPhase:jumpMotion?.stage||'ground',velocity:velocity.slice(),jumpSerial,landSerial,simTime,gait,strideLengths};}requestAnimationFrame(tick);}
'''+s[end:]
s=s.replace('let foot=proj([p[0],0,p[1]]),sc=scale*bh*.5*focal/foot[2]/110,view=', 'let foot=proj([p[0],0,p[1]]),body=proj([p[0],airHeight,p[1]]),sc=scale*bh*.5*focal/body[2]/110,view=')
s=s.replace('let r=64*sc,sh=', 'let r=64*sc*(1+airHeight*.5),sh=').replace("sh.addColorStop(0,'rgba(2,6,11,.64)');", "sh.addColorStop(0,`rgba(2,6,11,${.64/(1+airHeight*2)})`);")
s=s.replace('drawPose(idx,dir,0,-airHeight*110*sc,sc,.18)', 'drawPose(idx,dir,body[0]-foot[0],(body[1]-foot[1]),sc,.18/(1+airHeight*2))')
s=s.replace('drawPose(idx,dir,foot[0],foot[1]-airHeight*110*sc,sc,1);','drawPose(idx,dir,body[0],body[1],sc,1);')
s=s.replace("(state==='air'?.50:.74)","(state==='air'?airDuration:.74)").replace('g.ellipse(foot[0],foot[1]-110*sc-airHeight*110*sc,','g.ellipse(body[0],body[1]-110*sc,')
# Visible landing response, attached to actual world-space impact. No duplicate movement controller.
s=s.replace(' haze(dt,true);',''' // Landing spray of water follows the actual contact event, not an independent animation timer.
 let lt=clock-landingAt;if(lt>=0&&lt<.42){let f=proj([landingOrigin[0],0,landingOrigin[1]]);g.save();g.globalCompositeOperation='screen';for(let i=0;i<18;i++){let a=i*2.39996,r=(12+35*(i%5)/4)*lt*sc*5;let x=f[0]+Math.cos(a)*r,y=f[1]+Math.sin(a)*r*.24-42*sc*lt*(1-lt/.42);g.globalAlpha=(1-lt/.42)*.45;g.strokeStyle=i%3?'#b4c8d4':'#e3aa8e';g.lineWidth=Math.max(.6,sc*.7);g.beginPath();g.moveTo(x,y);g.lineTo(x-Math.cos(a)*3*sc,y+2*sc);g.stroke();}g.restore();}
 haze(dt,true);''')
# Source image payloads unchanged.
def payloads(t):return {k:hashlib.sha256(v.encode()).hexdigest() for k,v in re.findall(r'<script id="([^"]+)" type="text/plain">(.*?)</script>',t,re.S)}
assert payloads(src.read_text())==payloads(s)
out.write_text(s);print(out,out.stat().st_size)
