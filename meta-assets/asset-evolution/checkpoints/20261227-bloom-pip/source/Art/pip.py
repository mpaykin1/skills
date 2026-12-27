"""Pip, the little keeper of the summer. All paths are drawn at resting pose."""
from loom import *

s=Loom('PipSculpt')
seed(492)
cream='f5deb9'
hem='ebcda2'
skin='f5b98d'
fern='118879'
petrol='074d50'
mint='369788'
gold='e8a043'
flax='ebb461'
puff,tube,cord=s.puff,s.tube,s.cord
soft=dict(density=6660,length=.025,width=.00124,steps=7,lift=.238,border=1.34,fuzz=.073)
high=dict(density=2190,length=.0235,width=.00098,lift=.216,border=1.65,fuzz=.061,steps=7)
fluff=dict(density=5900,length=.024,width=.00128,steps=6,lift=.255,fuzz=.12)
tight=dict(density=3420,length=.016,width=.001,steps=5,lift=.19,fuzz=.073)
def loop(x,y,z,rx,ry,n=64,p=.8,zs=0.):
    a=np.linspace(0,tau,n)
    return v3(x+rx*spow(cos(a),p),y+ry*spow(sin(a),p),z+zs*sin(a*4+.5))
def running(path,n,r,c,margin=.0):
    for i in range(n):
        seg=respline(path,np.linspace(i+.15,i+.82,5)/n*(len(path)-1))
        seg[:,1]-=margin+sin(np.linspace(0,pi,5))*.0013
        tube(seg,r*rnd(.78,1.22),c,CORD,.056,sides=5)
def stem(path,r,c,sides=7):tube(spline(path,14),r,c,CORD,.06,sides=sides)

# Boots have a continuous felt sole, separate upper and turned cuff.
for sign,letter in [(-1,'L'),(1,'R')]:
    x=.076*sign
    s.group('Leg'+letter,(x,0,.298))
    puff((x,-.003,.193),(.039,.041,.151),'f3c398',COAT,.14,power=.8,bump=.0017,nap=tight)
    for z,dye in [(.124,'e4c498'),(.135,'e8c89f')]:
        tube(loop(x,-.003,z,.039,.04,32),.0043,dye,CORD,.087,sides=6,cap=False)
    s.group('Boot'+letter,(x,0,.077))
    puff((x,.016,.024),(.061,.099,.019),'914127',COAT,.105,power=.68,steps=32,bump=.0017)
    puff((x,.018,.059),(.064,.101,.048),'de5f17',COAT,.15,power=.78,steps=32,taper=.073,bump=.0025,nap=soft)
    puff((x,-.004,.086),(.059,.063,.034),'ed6a1d',COAT,.13,power=.65,bump=.002,nap=fluff)
    tube(loop(x,-.002,.100,.056,.060,38,.84),.0081,'e57427',CORD,.14,sides=8,cap=False,nap=tight)
    for z in [.03,.038]:
        tube(loop(x,.018,z,.061,.098,44,.83),.0029,'b7491a',CORD,.08,sides=6,cap=False)
    # A single bow of rusty thread tucked on the vamp.
    for side in (-1,1):
        stem([(x,.060,.102),(x+side*.027,.065,.11),(x+side*.033,.054,.108),(x,.060,.102)],.0041,'fc9c4b')
    puff((x,.06,.104),(.009,.008,.007),'ae4721',COAT,.1,steps=12)

s.group('Coat',(0,0,.298))
puff((0,0,.582),(.079,.073,.08),skin,SKIN,power=.74)
# Turned-in, softly flared hem.
rings=[(.209,.002,.002),(.207,.179,.119),(.210,.191,.133),(.222,.194,.14),(.252,.185,.135),(.305,.164,.12),(.403,.131,.106),(.476,.117,.092),(.525,.133,.091),(.560,.129,.081),(.583,.095,.060),(.594,.056,.045),(.588,.001,.001)]
v=respline(rings,np.linspace(0,len(rings)-1,48))
u=np.linspace(0,tau,73)[None,:]
z,rx,ry=v.T[:,:,None]
folds=(.007*sin(6*u+z*2)+.004*cos(9*u-z*4))*smooth(.5,.2,z)
def roll(x):return x+.002*sin(9*u+z*4)
body=v3((rx+folds)*cos(u),(ry+folds*.72)*sin(u),z+.005*sin(3*u-.74)*smooth(.50,.21,z))
body=fleecy(body,.0035,15,2.)
s.grid(body,grade('ddbf95',cream,.5+.47*smooth(.21,.27,body[...,2])),COAT,.19,nap=soft)
tube(body[3],.0045,'f5d9ae',COAT,.15,sides=7,cap=False)
# Tonal chain embroidery peeking out above the hem.
running(body[6],38,.00175,'cba878')
for i in range(3):
    z=.36+.064*i
    puff((0,.114-.009*i,z),(.012,.008,.012),'af6331',WOOD,.09,steps=14)
puff((0,-.006,.57),(.126,.093,.048),'edc662',COAT,.17,power=.7,nap=fluff)
for sign,letter in [(-1,'L'),(1,'R')]:
    x=.123*sign
    s.group('Arm'+letter,(x,0,.531))
    a=spline([(x,0,.54),(x*1.17,.001,.501),(x*1.31,.008,.435),(x*1.52,.011,.369)],26)
    tube(a,np.interp(np.linspace(0,1,len(a)),[0,.13,.57,.9,1],[.042,.050,.042,.043,.037]),cream,COAT,.17,sides=22,bump=.0023,nap=soft)
    tube(loop(x*1.52,.011,.37,.04,.04,26,.91),.0063,hem,COAT,.13,sides=7,cap=False)
    puff((x*1.54,.014,.338),(.033,.036,.048),skin,SKIN,.13,power=.91,nap=tight)
    puff((x*1.51,.043,.343),(.016,.016,.026),'eeb388',SKIN,.121,rot=rotate(.23,0,0),nap=tight)

# Harness rests on the shoulders. Backpack is its own rocking joint.
s.group('Coat')
for sign in [-1,1]:
    path=spline([(sign*.068,-.129,.426),(sign*.095,-.093,.527),(sign*.105,-.012,.578),(sign*.108,.060,.535),(sign*.117,.068,.473),(sign*.121,.029,.40),(sign*.10,-.105,.367)],43)
    tube(path,.018,fern,TWINE,.125,sides=10,aspect=.57,guide=(1,0,0),nap=tight)
s.group('Pack',(0,-.104,.516))
puff((0,-.140,.449),(.123,.067,.119),'095555',COAT,.125,power=.666,steps=40,bump=.0025,nap=fluff)
puff((0,-.151,.452),(.119,.068,.114),fern,COAT,.141,power=.715,steps=44,bump=.0028,nap=soft)
# Knit ribs on the bag, with turned loops in alternating directions.
for sign in [-1,1]:
    for row in range(9):
        z=.37+row*.017
        pts=[(sign*(.103+.012*sin(row*.36)),y,z+sin(i*.74)*.0025) for i,y in enumerate(np.linspace(-.111,-.194,8))]
        tube(pts,.004,pick(['128477','1c8874','0f6d62']),TWINE,.059,sides=5)
for j in range(-6,7):
    x=j*.014
    for r in range(6):
        z=.367+r*.021
        y=-.212+.006*abs(x)/.087
        tube(spline([(x-.005,y,z+.018),(x,y-.004,z),(x+.005,y,z+.018)],7),.0032,pick(['166e65','0d675e','14776a']),TWINE,.053,sides=5)
puff((-.005,-.214,.418),(.094,.031,.061),'086061',COAT,.133,power=.722,steps=34,bump=.0023,nap=fluff)
puff((-.005,-.224,.423),(.089,.031,.058),'12766b',COAT,.118,power=.685,steps=34,bump=.0018,nap=fluff)
# Each row on the pocket loops under the preceding one. Wrap the yarn
# around the actual superellipse so the corners curl out of view naturally.
def knity(x,z):
    p=2./.685
    volume=1.-abs((x+.005)/.089)**p-abs((z-.423)/.058)**p
    return -.224-.031*(max(.03,volume)**(1./p))
for row in range(5):
    for column in range(-5,6):
        x=-.005+column*.0146
        z=.3776+row*.0148
        if abs(column)==5 and row==0:continue
        line=[]
        for dx,dz,d in [(-.0075,.015,.0004),(-.005,.011,-.0026),(-.002,.002,-.0028),
                   (.001,-.0005,-.001),(.0045,.005,-.0017),(.006,.011,-.0024),(.008,.015,.001)]:
            line.append((x+dx,knity(x+dx,z+dz)+d,z+dz+.0015*sin(column*1.04)))
        tube(spline(line,15),.00345,pick(['177b72','1e8374','117969','1a796d']),TWINE,.059,sides=6)
for x in [-.085,.075]:
    running([(x,-.245,.395),(x,-.249,.424),(x,-.245,.451)],5,.00248,'83c4af',.001)
puff((-.004,-.212,.502),(.12,.043,.052),'1d9e91',COAT,.143,power=.866,steps=40,bump=.0023,nap=soft)
edge=spline([(-.111,-.223,.492),(-.093,-.245,.469),(-.052,-.251,.46),(.0,-.253,.453),(.056,-.248,.46),(.094,-.237,.467),(.106,-.216,.482)],38)
tube(edge,.0055,'0f665b',CORD,.092,sides=7)
running(edge+[0,-.002,.008],18,.00271,'78bdac',.001)
puff((.001,-.253,.451),(.023,.009,.032),'ab5721',COAT,.076,power=.56,steps=19,rot=rotate(0.,-.07))
puff((.001,-.263,.447),(.022,.008,.028),'f6a32b',BRASS,.07,power=.411,steps=21,bump=.0009)
puff((.001,-.271,.447),(.007,.003,.007),'e0a140',BRASS,.044,steps=12)
tube(spline([(-.042,-.136,.555),(-.04,-.133,.59),(0,-.132,.60),(.04,-.133,.59),(.045,-.134,.555)],24),.011,fern,TWINE,.107,sides=7,nap=tight)
# Two tiny embroidered seeds on a side pocket.
for x in (-.121,.121):
    puff((x,-.133,.429),(.021,.042,.045),'14746a',COAT,.12,power=.59,steps=20,bump=.0016,nap=fluff)
    tube(loop(x,-.134,.458,.023,.042,24,.78),.004,'259685',CORD,.08,sides=6,cap=False)

# The brass stud is also the centre of a small, unassuming wool daisy.
# The petals unfold around the button after Pip's first hop.
for j in range(7):
    a=j*tau/7.+.084*sin(j*12.43)+.12
    p=np.array([.001,-.264,.447])
    v=np.array([sin(a),0.,cos(a)])
    s.group('Button'+str(j),p)
    face=p+v*.026
    puff(face,(.0098,.0058,.016+rnd(-.002,.0016)),pick(['fff6dd','ffe7bd','fff3cf']),COAT,.054,
         power=.87,steps=15,rot=rotate(0.,a,0.),bump=.00071)
    stem([p+v*.017-[0,.0053,0],face-[0,.0063,0],p+v*.0342-[0,.0046,0]],.00129,'f4c880',4)
s.group('Head',(0,0,.590))
# Two tiny brown seed stitches. The cheeks are peach roving worked into
# the base layer, their contour crossing no seam on the head.
face,idx=puff((0,.009,.766),(.164,.15,.166),'ffd0a9',SKIN,.23,power=.976,steps=74,rows=53,bump=.0014,rate=15)
x,y,z=face[:,:3].T
cheek=np.exp(-((abs(x)-.099)/.042)**2-((z-.724)/.028)**2)*smooth(.04,.131,y)
face[:,14:17]=grade('ffcfaa','ed957d',cheek*.86)
s.curl(face,idx,density=1570,length=.014,width=.00088,steps=6,lift=.176,fuzz=.067,border=2.7)
for sign in [-1,1]:
    puff((sign*.155,.013,.748),(.018,.025,.034),'fac29a',SKIN,.135,steps=21,nap=tight)
s.group('Eyes',(0,.1485,.755))
for sign in [-1,1]:
    puff((sign*.061,.1485,.755),(.0081,.0048,.01045),'4b2824',TWINE,.064,steps=23,rot=rotate(0.,0.,-sign*.375),bump=.00037)
s.group('Head')
# Shadow mass beneath the plies of golden yarn.
puff((.001,-.031,.848),(.175,.148,.131),'d69544',HAIR,.18,steps=42,bump=.004,nap=fluff)
s.group('Locks',(0,-.028,.87))
# Keep the underfelt inside the curtain of yarn even when the ponytail
# swings toward the neck. The backing shares the pivot of the braid.
puff((0,-.076,.746),(.144,.075,.149),'e7a454',HAIR,.17,steps=38,bump=.002)
# A warmer inner layer of yarn stays visible through changing openings
# between the swaying locks, including in profile at the river.
seed(9104)
for j in range(10):
    a=(j-4.5)*.287
    x=sin(a)
    w=cos(a)
    s.group('LocksL' if j<3 else 'LocksR' if j>=7 else 'Locks',(0,-.028,.87))
    guide=spline([(.096*x,-.021-.115*w,.904),(.146*x,-.018-.154*w,.83),
                  (.154*x,-.013-.165*w,.735),(.164*x,-.009-.169*w,.671),
                  (.183*x,-.014-.182*w,.613),(.188*x,-.009-.188*w,.579),
                  (.181*x,-.002-.173*w,.57)],43)
    f=np.linspace(0,1,len(guide))
    guide[:,0]+=.0021*sin(f*10.+j)
    tube(guide,.0231*(.54+.48*sin(pi*f)**.49),pick(['e5a959','eba74d','dc9a47']),HAIR,.128,sides=9,bump=.00117)
seed(24723)
# Broad separate tresses. A thicker central roving holds the shape while
# three smaller plies travel around it. Each tip folds back toward the neck.
def tress(path,rad,tone,pitch,phase,hairnap):
    a,b,t=basis(path,None)
    th=distances(path)*(tau/pitch)+phase
    dye=rgb(tone)
    tube(path,rad*.952,dye*.99,HAIR,.147,sides=11,bump=.00056)
    for lane in range(3):
        u=th+lane*tau/3.
        ply=path+(a*cos(u)[:,None]+b*sin(u)[:,None])*(rad[:,None]*.429)
        color=dye*[1.031,1.,.97][lane]
        tube(ply,rad*.627,color,HAIR,.137,sides=11,nap=hairnap,bump=.00076)
    for fly in range(2):
        t0=rnd(.056,.74)
        u=np.linspace(0.,1.,17)
        t=t0+u*rnd(.115,.251)
        centre=respline(path,t*(len(path)-1))
        angle=rnd(-1.68,1.78)+.7*sin(u*6.+phase)
        away=np.interp(t,np.linspace(0.,1.,len(rad)),rad)*(.876+rnd(.13,.367)*sin(u*pi))
        curve=centre+v3(sin(angle)*away,-cos(angle)*away,.009*sin(u*9.81))
        tube(curve,.000695*sin(.1+u*2.92)**.51,tone,HAIR,.053,sides=4)
for j in range(11):
    a=(j-5)/5.
    s.group("LocksL" if j<=2 else "LocksR" if j>=8 else "Locks",(0,-.028,.87))
    q=math.sin(a*1.447)
    x=.168*q
    w=math.cos(a*1.447)
    ztip=.574+.019*abs(a)**1.7+rnd(-.003,.003)+.003*cos(a*5.-.8)
    hook=rnd(-.003,.003)
    phase=rnd(-.002,.002)
    pts=[(-.014+.036*a,-.022-.01*w,.962+.016*w),
         (x*.52-.011,-.023-.082*w,.948+.016*w),
         (x*.876-.008,-.022-.143*w,.891+.011*w),
         (x*1.022+phase,-.012-.179*w,.81),
         (x*1.008+phase+.002*sin(j),-.011-.177*w,.741),
         (x*1.043+hook,-.011-.182*w,.679+rnd(-.004,.004)),
         (x*1.098+hook+.002*sin(j*2.),-.012-.197*w,ztip+.052),
         (x*1.109+hook,-.006-.202*w,ztip+.019),
         (x*1.083+hook,-.008-.186*w,ztip),
         (x*1.053+hook,-.009-.172*w,ztip+.009)]
    path=spline(pts,85)
    f=np.linspace(0,1,len(path))
    path[:,0]+=.00139*sin(f*13+j*1.85)+.0036*sin(f*10.3+1.28)
    path[:,1]+=.00173*sin(f*15.+j*.8)
    width=rnd(.0279,.0289)*(.975+.055*w)
    rad=width*np.interp(f,[0,.085,.28,.56,.77,.904,.966,1],[.49,.87,.985,1.,1.029,.98,.71,.19])
    tone=['ebb05e','e8a24d','f7bb6b','e8a352','f1b161','ecaa54','f7ba69','edab55','efa755','ecae5c','ecae5e'][j]
    tress(path,rad,tone,rnd(.234,.267),1.57+j*.441,high)
# Fine three-strand half crown. Each strand crosses under the next in a
# figure eight, and all three gather into the same soft linen knot.
s.group('Locks',(0,-.028,.87))
seed(82931)
braidnap=dict(density=2510,length=.016,width=.0011,lift=.214,steps=6,border=1.23,fuzz=.054)
for sign in (-1,1):
    t=np.linspace(0.,1.,163)
    theta=1.42*(1.-t)
    arc=v3(sign*.193*sin(theta),-.014-.209*cos(theta),.851-.088*smooth(.01,.99,t)-.006*t+.003*sign)
    normal=v3(sign*sin(theta),-cos(theta),.12+0*t)
    up=np.array([0.,0.,1.])
    for lane,tone in enumerate(['efad53','f9c677','e89d42']):
        angle=3.24*tau*t+lane*tau/3.+.183*sign
        path=arc+normal*(.0067*cos(angle*2.)[:,None])+up*(.0128*sin(angle)[:,None])
        s.cord(path,.0095*(.68+.31*smooth(.0,.21,t)),tone,HAIR,.089,sides=7,count=3,turn=.116,nap=braidnap)
# Woven turquoise ribbon. It ties the braids where the hair curves in,
# above the bag so both silhouettes remain legible in the distance.
knot=np.array([.001,-.239,.758])
for sign in [-1,1]:
    bow=spline([(0.,-.002,0.),(.035,-.015,.023),(.066,-.008,.027),(.074,.004,.008),
        (.067,.005,-.011),(.046,-.004,-.014),(.012,-.006,-.006)],43)
    bow[:,0]*=sign
    bow[:,2]+=sign*bow[:,0]*sign*.071
    t=np.linspace(0.,1.,len(bow))
    tube(knot+bow,.0088+.0037*sin(t*pi),'138c83',LINEN,.077,sides=10,aspect=1.22,nap=braidnap)
    puff(knot+[sign*.044,.001,.005],(.026,.008,.014),'086664',LINEN,.095,steps=23,rot=rotate(.0,-.2*sign,0.),nap=braidnap)
    tail=spline([(.002,0.,0.),(.016,.002,-.023),(.022,.007,-.042),(.037,.005,-.067),(.043,.009,-.071)],27)
    tail[:,0]*=sign
    tail[:,2]*=1.+.084*sign
    tube(knot+tail,.0125,'187c74',LINEN,.089,sides=11,aspect=.563,guide=(1.,0.,0.),nap=braidnap)
    cord(knot+tail+[.0062*sign,-.006,0.],.00139,'7cc7a1',CORD,.096,sides=5,count=2,turn=.043)
puff(knot+[0,-.003,0],(.0164,.015,.017),'49aa91',LINEN,.084,steps=24,nap=tight)
puff(knot+[0,-.017,.001],(.0104,.0068,.0103),'ed9e30',BRASS,.069,steps=17)
# A swept fringe made by folding a continuous thread around the hairline.
s.group('Head')
for i in range(-5,6):
    a=i/5
    q=sin(a*1.453)
    w=cos(a*1.453)
    x=.172*q
    length=.776+.069*w+.023*sin(a*3.2)+.003*sin(3*i)
    path=spline([(-.013+.030*a,-.027,.975),(.498*x-.016,.064*w,.954+.012*w),(.870*x-.011,.123*w,.912),(x-.004,.143*w,.862+.027*w),(x+.016*w,.158*w,length+.017),(x+.02*w,.15*w,length),(x+.021*w,.131*w,length+.002)],50)
    f=np.linspace(0,1,len(path))
    rad=.02247*np.interp(f,[0,.1,.44,.77,.9,1],[.49,.84,1.,.993,.76,.15])
    tress(path,rad,pick(['ebaa55','f3b96a','efae59']),.255,rnd(.1,6.),high)
# A loose loop at the parting and a small five-petal stitch by one temple.
cord(spline([(-.052,-.01,.979),(-.042,.006,.998),(.002,.001,1.005),(.026,-.021,.984)],21),.012,'edb760',HAIR,.1,turn=.08,nap=fluff)
for a in np.arange(5)*tau/5:
    puff((.181,.039+.018*cos(a),.839+.018*sin(a)),(.006,.018,.009),'fff0c8',COAT,.092,steps=13,rot=rotate(a,0,0))
puff((.188,.039,.839),(.008,.012,.012),'c97424',COAT,.12,steps=16)
import wisps
wisps.yarn(s)
s.export()
