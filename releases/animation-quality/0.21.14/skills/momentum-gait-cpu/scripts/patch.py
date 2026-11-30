"""Constrained CPU gait refinement and continuous steering for Ash Veil Ground Truth.
Uses actual source sole coordinates from the preceding verified volume calibration.
No new poses, no sprite warping, no second root transform.
"""
import argparse, json, re, hashlib
from pathlib import Path
import numpy as np
import casadi as ca

def req(ok,msg):
    if not ok: raise ValueError(msg)
def payloads(s): return dict(re.findall(r'<script id="([^\"]+)"[^>]*>(.*?)</script>',s,re.S))
def patch(src,out):
    req(not out.exists(),'new output required'); s=src.read_text(); old=s
    req('ASH VEIL — Ground Truth CPU' in s,'unsupported source edition')
    c=json.loads(re.search(r'const contactData=(.*?);',s).group(1)); feet=np.array(c['feet']); L=json.loads(re.search(r'const strideLengths=(.*?);',s).group(1));req(feet.shape==(54,2,3) and np.isfinite(feet).all(),'source contacts')
    stats={}; schedules={}; lengths={}
    for clip,off,v,minl,mind in [('walk',8,1.5,1.10,.035),('run',20,2.8,1.28,.055)]:
        a=feet[off:off+12];b=np.roll(a,-1,axis=0);mask=(a[:,:,1]<.025)&(b[:,:,1]<.025);dz=b[:,:,2]-a[:,:,2];dx=b[:,:,0]-a[:,:,0];prev=np.diff(c['bounds'][clip])*L[clip]
        req(np.all(mask.any(axis=1)),'unexpected contacts');x=ca.MX.sym('d',6);d=ca.vertcat(x,x);loss=0
        for i,j in zip(*np.where(mask)):loss+=(d[int(i)]+dz[i,j])**2+dx[i,j]**2
        loss+=.10*ca.sumsqr(d-ca.sum1(d)/12)+.03*(ca.sum1(d)-L[clip])**2
        solver=ca.nlpsol('gait','ipopt',{'x':x,'f':loss,'g':ca.sum1(d)},{'ipopt.print_level':0,'print_time':False,'ipopt.sb':'yes','ipopt.tol':1e-10})
        res=solver(x0=prev[:6],lbx=mind,ubx=.24,lbg=minl,ubg=L[clip]);req(solver.stats()['success'],'IPOPT failed')
        q=np.tile(np.array(res['x']).ravel(),2);total=float(sum(q));req(np.isfinite(q).all() and q.min()>=mind-1e-7 and q.max()<=.240001 and minl-1e-7<=total<=L[clip]+1e-7,'constraint violation')
        def rms(q):return float(np.sqrt(np.mean(((q[:,None]+dz)**2+dx**2)[mask])))
        before,after=rms(prev),rms(q);req(after<before,'no improvement');bounds=np.r_[0,np.cumsum(q/total)];bounds[-1]=1.;schedules[clip]=bounds.round(9).tolist();lengths[clip]=total
        stats[clip]={'before_m':before,'after_m':after,'reduction_pct':100*(1-after/before),'cycles_per_s':v/total,'stride_m':total,'previous_stride_m':L[clip]}
    def once(a,b):
        nonlocal s
        req(s.count(a)==1,'patch marker: '+a[:70]);s=s.replace(a,b,1)
    once('ASH VEIL — Ground Truth CPU','ASH VEIL — Momentum CPU');once('A S H / 0 6','A S H / 0 7');once('GROUND TRUTH · CPU','MOMENTUM · CPU')
    once(re.search(r'const strideLengths=.*?;',s).group(), 'const strideLengths='+json.dumps(lengths,separators=(',',':'))+';')
    c['bounds']=schedules;c['momentumMetrics']=stats;c['optimizer']='CasADi '+ca.__version__+' / IPOPT';once(re.search(r'const contactData=.*?;',s).group(),'const contactData='+json.dumps(c,separators=(',',':'))+';')
    # At launch the actual chosen direction stays fixed for the ballistic phase. Ground turns follow the velocity vector with a bounded turn speed.
    once('function accelerate(target,rate,dt){','''function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
function turnToward(a,b,max){return a+clamp(angleDelta(a,b),-max,max);}
function groundStep(input,dt){
 const oldSpeed=Math.hypot(...velocity),heading=oldSpeed>.015?Math.atan2(velocity[0],velocity[1]):yaw;
 let target=input.moving?Math.atan2(input.x,input.z):heading,err=Math.abs(angleDelta(heading,target));
 let desired=input.moving?(input.fast?PHYS.run:PHYS.walk):0;
 // Brake for sharp turns before accelerating in the opposite direction. One physical velocity only.
 if(input.moving)desired*=Math.max(0,Math.cos(Math.min(Math.PI/2,err)));
 let speed=oldSpeed+clamp(desired-oldSpeed,-PHYS.brake*dt,PHYS.accel*dt),face=turnToward(heading,target,(oldSpeed>.15?7:11)*dt);
 if(speed<.015)speed=0;
 yaw=face;velocity=[Math.sin(face)*speed,Math.cos(face)*speed];
 const moved=moveVelocity(dt),dist=Math.hypot(...moved);
 if(dist>1e-6){yaw=Math.atan2(moved[0],moved[1]);let next=dist/dt>2.05?'run':'walk';gait=(gait+dist/strideLengths[next])%1;idx=gaitFrame(next,gait);return next;}
 return 'idle';
}
function accelerate(target,rate,dt){''')
    # Landing recovery follows the same contact-driven gait, instead of frozen landing pose sliding over the ground.
    once("}else{airHeight=0;idx=53;const speed=input.fast?PHYS.run:PHYS.walk;accelerate([input.x*speed,input.z*speed],input.moving?PHYS.accel:PHYS.brake,dt);moveVelocity(dt);if(j.t>=PHYS.land){act='';jumpMotion=null;}}", "}else{airHeight=0;next=groundStep(input,dt);if(next==='idle'){next='jump';idx=53;}if(j.t>=PHYS.land){act='';jumpMotion=null;}}")
    start=s.index('  airHeight=0;const speed=input.fast?PHYS.run:PHYS.walk,target=');end=s.index('\n }\n footContact',start)
    s=s[:start]+"  airHeight=0;next=groundStep(input,dt);if(next==='idle')idx=Math.floor((clock-(state==='idle'?stateAt:clock))/1.8*8)%8;"+s[end:]
    once('gaitProxy:contactData.metrics};','gaitProxy:contactData.metrics,momentumMetrics:contactData.momentumMetrics};')
    req(payloads(old)==payloads(s),'asset payload changed');out.write_text(s);print(json.dumps(stats,indent=2));print('bytes',src.stat().st_size,out.stat().st_size)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('src',type=Path);p.add_argument('out',type=Path);a=p.parse_args();patch(a.src,a.out)
