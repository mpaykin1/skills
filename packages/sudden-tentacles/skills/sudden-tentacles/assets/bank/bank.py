# Банк низких звуков: винил, саб-удары, скретчи, остановка плёнки, глитч, бытовые стуки. Всё считается офлайн, выше 1,9 кГц ничего нет
import numpy as np, subprocess, json, base64, os
from scipy.signal import butter, sosfiltfilt, sosfilt
SR=16000; R=np.random.default_rng(41); B={}
def lp(x,f,n=4): return sosfiltfilt(butter(n,f,'low',fs=SR,output='sos'),x)
def hp(x,f,n=2): return sosfiltfilt(butter(n,f,'high',fs=SR,output='sos'),x)
def bp(x,a,b,n=2): return sosfilt(butter(n,[a,b],'band',fs=SR,output='sos'),x)
def T(d): return np.arange(int(SR*d))/SR
def nz(d): return R.standard_normal(int(SR*d))
def env(n,a,dec): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/dec)
def sweep(f): return np.sin(2*np.pi*np.cumsum(f)/SR)
def put(name,x,top=1900,peak=.9,fade=.02):
    x=lp(x,top,6); x=hp(x,28); k=int(SR*fade); x[-k:]*=np.linspace(1,0,k); a=int(SR*.004); x[:a]*=np.linspace(0,1,a); B[name]=x/np.abs(x).max()*peak
# --- винил
def crackle(d,rate,big):
    n=int(SR*d); x=np.zeros(n+800)
    for _ in range(int(d*rate)):
        i=R.integers(0,n); L=R.integers(20,90); a=R.random()**3*(big if R.random()<.12 else .5)
        x[i:i+L]+=a*R.choice([-1,1])*np.sin(np.arange(L)/L*np.pi*R.uniform(1,3))*np.exp(-np.arange(L)/L*4)
    return x[:n]
put('vin1',crackle(1.6,55,1.6)+.05*lp(nz(1.6),700),1700); put('vin2',crackle(1.4,22,2.2)+.03*lp(nz(1.4),500),1500)
put('vdust',crackle(1.2,160,.7)+.10*bp(nz(1.2),200,900),1600)
t=T(1.3); put('vstat',lp(nz(1.3),900)*(.6+.4*np.sin(2*np.pi*.77*t))+.6*crackle(1.3,70,1.2),1200)
# --- низкие удары. Обертоны 150–600 Гц добавлены, чтобы удар был слышен и на динамике телефона
def dist(x,k): return np.tanh(x*k)/np.tanh(k)
t=T(1.0); f=34+78*np.exp(-t/.22); x=sweep(f)*env(len(t),.006,.38); put('sub',dist(x,3.2)+.3*sweep(2*f)*env(len(t),.006,.2),900)
t=T(.7); f=50+95*np.exp(-t/.035); x=sweep(f)*env(len(t),.004,.24); put('k808',dist(x,2.6),1100)
t=T(.6); f=62+150*np.exp(-t/.02); x=sweep(f)*env(len(t),.004,.15); put('k808b',dist(x,4.5)+.12*lp(nz(.6),900)*env(len(t),.002,.02),1300)
t=T(1.2); f=40+40*np.exp(-t/.09); x=dist(sweep(f)*env(len(t),.008,.4),2.5)+.8*lp(nz(1.2),260)*env(len(t),.01,.32)+.2*lp(nz(1.2),900)*env(len(t),.004,.06); put('boomk',x,1200)
t=T(.42); f=70+90*np.exp(-t/.018); x=dist(sweep(f)*env(len(t),.003,.09),3)+.5*lp(nz(.42),500)*env(len(t),.003,.05); put('low',x,1200)
t=T(.5); x=sum(a*np.sin(2*np.pi*g*t+p)*np.exp(-t/q) for g,a,q,p in((78,1,.16,0),(131,.6,.1,1),(207,.4,.07,2),(312,.25,.05,0)))+.35*lp(nz(.5),700)*env(len(t),.003,.03); put('thump',x,1200)
# --- пластинка под иглой: «запись» и рваное движение руки
def record(kind):
    n=SR*2; t=np.arange(n)/SR; g=np.zeros(n)
    base={0:(110,165,220),1:(98,147,196,247),2:(130,196),3:(82,123,164)}[kind]
    for f in base:
        for h in range(1,9): g+=np.sin(2*np.pi*f*h*t+R.random()*6)/h**.9
    form=bp(g+1.6*nz(2),*[(300,900),(240,700),(420,1100),(180,620)][kind]); return form/np.abs(form).max()
def scratch(kind,moves,d):
    rec=record(kind); t=T(d); pos=np.zeros(len(t)); sp=np.zeros(len(t))
    for a,b,v in moves:
        i,j=int(a*len(t)),int(b*len(t)); u=np.linspace(0,1,max(2,j-i)); sp[i:j]=v*np.sin(np.pi*u)**.7
    pos=np.cumsum(sp)+9000; y=np.interp(pos%len(rec),np.arange(len(rec)),rec); vol=np.minimum(1,np.abs(sp)*1.4); return y*vol
put('scr1',scratch(0,[(0,.45,1.7),(.5,1,-1.9)],.26)); put('scr2',scratch(1,[(0,.22,2),(.26,.5,-2.2),(.54,.74,1.8),(.78,1,-1.4)],.38))
put('scr3',scratch(2,[(0,1,1.5)],.17)); put('scr4',scratch(3,[(0,.7,2.4),(.74,1,-3)],.34)); put('scr5',scratch(1,[(0,.3,-1.2),(.33,1,2.1)],.22))
put('scr6',scratch(3,[(k/6,(k+.8)/6,(-1)**k*2) for k in range(6)],.46))
# --- остановка плёнки
def tape(kind,d,p):
    rec=record(kind); t=T(d); sp=np.maximum(0,1-(t/d))**p*1.5; y=np.interp(np.cumsum(sp)%len(rec),np.arange(len(rec)),rec); return y*np.minimum(1,sp*3)
put('tape1',tape(1,.75,1.3)); put('tape2',tape(3,.5,.8)); t=T(.45); put('tape3',np.interp(np.cumsum((t/.45)**1.6*1.6),np.arange(2*SR),record(0))*np.minimum(1,t/.05))
# --- глитч: низкие рваные повторы
def glitch(d,seg,f0):
    x=[]; 
    while sum(map(len,x))<d*SR:
        L=int(SR*R.uniform(*seg)); f=f0*R.choice([1,1.5,2,.5,3]); u=np.arange(L)/SR; g=np.sign(np.sin(2*np.pi*f*u))*.5+.4*np.repeat(R.standard_normal(L//12+1),12)[:L]; g*=np.hanning(L)**.3
        for _ in range(R.integers(1,4)): x+= [g*R.choice([1,1,.0,.6])]
    return np.concatenate(x)[:int(d*SR)]
put('gl1',glitch(.22,(.008,.022),110),1500); put('gl2',glitch(.34,(.015,.04),82),1300); put('gl3',glitch(.16,(.005,.012),164),1500); put('gl4',glitch(.45,(.02,.06),65),1100)
# --- бытовые стуки и скрипы
def modes(d,L,noise=.4,nt=.01,nf=1500): 
    t=T(d); return sum(a*np.sin(2*np.pi*f*t+R.random()*6)*np.exp(-t/q) for f,a,q in L)+noise*lp(nz(d),nf)*env(len(t),.002,nt)
put('knok1',modes(.2,[(230,1,.03),(410,.6,.02),(690,.35,.012)])); put('knok2',modes(.22,[(165,1,.04),(318,.7,.025),(540,.3,.015)])); put('knok3',modes(.2,[(300,1,.02),(520,.7,.015),(910,.3,.01)],.6))
put('box',modes(.36,[(112,1,.07),(196,.8,.05),(288,.4,.04)],.7,.03,600)); put('door',modes(.5,[(84,1,.11),(141,.8,.08),(233,.5,.05),(377,.3,.04)],.8,.05,500))
put('sheet',modes(.55,[(143,1,.14),(271,.8,.11),(388,.7,.09),(602,.4,.05),(847,.2,.03)],.5,.02,1200)); put('pot',modes(.4,[(247,1,.09),(521,.6,.05),(733,.35,.035)],.3))
x=np.zeros(int(.3*SR)); [x.__setitem__(slice(int(a*SR),int(a*SR)+1600),x[int(a*SR):int(a*SR)+1600]+v*modes(.1,[(g,1,.015),(g*1.9,.5,.01)],.5)) for a,v,g in((0,.7,340),(.07,1,260),(.15,.6,390))]; put('latch',x)
def creak(d,f0,f1):
    n=int(SR*d); x=np.zeros(n+400); p=0.
    while p<n:
        k=p/n; f=f0+(f1-f0)*k; x[int(p):int(p)+400]+=np.exp(-np.arange(400)/60)*np.sin(np.arange(400)/SR*2*np.pi*(380+140*np.sin(k*5)))*R.uniform(.6,1); p+=SR/(f*R.uniform(.8,1.25))
    return x[:n]*np.hanning(n)**.5
put('creak1',creak(.45,38,95)); put('creak2',creak(.32,120,45)); put('creak3',creak(.7,22,60))
def rustle(d,k,a,b): 
    n=int(SR*d); e=np.interp(np.arange(n),np.linspace(0,n,k),R.random(k)**2); return bp(nz(d),a,b)*e*np.hanning(n)**.4
put('rust1',rustle(.35,22,250,1300)); put('rust2',rustle(.5,14,180,800)); put('cloth',rustle(.22,8,120,500)+.5*modes(.22,[(95,1,.05)],.2))
x=np.zeros(int(.55*SR)+2000)
for _ in range(13):
    i=int(R.random()*.42*SR); m=modes(.1,[(R.uniform(260,700),1,.018),(R.uniform(500,1100),.5,.01)],.3); x[i:i+len(m)]+=m*R.uniform(.3,1)
put('chain',x[:int(.55*SR)])
out={}; tot=0; os.makedirs('mp3',exist_ok=True)
for k,x in B.items():
    raw=(np.clip(x,-1,1)*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','24k','-write_xing','0','-map_metadata','-1','-id3v2_version','0',f'mp3/{k}.mp3'],input=raw,check=True)
    d=open(f'mp3/{k}.mp3','rb').read(); out[k]=base64.b64encode(d).decode(); tot+=len(d)
    s=np.abs(np.fft.rfft(x))**2; fr=np.fft.rfftfreq(len(x),1/SR); print(k,round(len(x)/SR,2),'с центр',int((s*fr).sum()/s.sum()),'Гц, выше 2к',round(100*s[fr>2000].sum()/s.sum(),3),'%')
json.dump(out,open('bank.json','w')); print(len(out),'звуков',tot,'байт')
