"""A swallow-tailed silkmoth cut from four quilted panels, all hinged independently."""
from glade import *
s.name='Luna'
seed(74443)
tuft=nap(9163,.031,.00174,.218,6,border=.74)
silk=nap(2225,.042,.00226,.172,5)
s.group('Luna')
puff((0,-.063,-.199),(.203,.611,.183),'5b3733',MOTH,.236,power=.903,steps=54,bump=.007,nap=tuft)
for j in range(6):
    t=j/5.
    r=.173-.097*t**2
    puff((0.,-.206-.458*t,-.178-.054*t*t),(r,.136-t*.042,r*.8),pick(['d09743','d78c39','e9bd77']),MOTH,.169,steps=29,bump=.0031,nap=tuft)
    p=circle([0.,-.206-.458*t,-.171-.051*t*t],r*.841,n=57)
    p[:,2]=-.18+(p[:,2]+.18)*.87
    tube(p,.014,'7c3e26',VEIN,.122,sides=7,cap=False,nap=silk)
puff((0,.282,-.136),(.239,.19,.17),'f8ce86',MOTH,.221,steps=34,taper=.057,bump=.009,nap=nap(16350,.045,.00165,.315,7,border=1.26))
puff((0,.428,-.138),(.191,.161,.152),'f8dfb6',MOTH,.173,steps=37,bump=.0047,nap=tuft)
puff((0,.454,-.076),(.147,.125,.092),'fce4bc',MOTH,.133,steps=29,bump=.0036,nap=tuft)
# A turned-down cuff of rust blanket cloth gives both boots a firm place.
puff((0,0,-.067),(.169,.204,.068),'bb5841',MOTH,.164,power=.571,steps=32,nap=tuft)
u=np.linspace(0,tau,106)
cord(v3(.165*cos(u),.198*sin(u),-.053+.009*cos(3.*u)),.014,'fac474',VEIN,.078,turn=.14,cap=False,sides=5)
for side in [1,-1]:
    puff((side*.137,.524,-.122),(.038,.037,.048),'492d2d',MOTH,.11,steps=17)
    puff((side*.139,.55,-.104),(.011,.012,.011),'fcf7da',BELL,.085,steps=11)
    bend=spline([[.073*side,.45,-.027],[.133*side,.528,.086],[.196*side,.619,.158],
                [.234*side,.74,.177],[.292*side,.784,.148]],44)
    t=np.linspace(0,1,len(bend))
    tube(bend,.0135*(1.-.64*t),'643028',VEIN,.106,sides=7,nap=silk)
    for j in range(7,len(bend)-1,2):
        u=j/len(bend)
        for sign in [-1,1]:
            dis=side*sign*.047*sin(pi*u)
            p=bend[j]+v3(dis*t[:9]*5,.04*t[:9]*5,.026*sin(t[:9]*6.46))
            tube(p,np.linspace(.0064,.0017,len(p)),'d98c3d',VEIN,.089,sides=4)
    puff(bend[-1],(.021,.032,.021),'ffe88f',BELL,.074,steps=13,nap=silk)
    for j in range(3):
        leg=spline([[.077*side,.211-j*.183,-.219],[.166*side,.227-j*.191,-.327],[.191*side,.285-j*.32,-.352],[.198*side,.315-j*.346,-.341]],19)
        tube(leg,.0129,'7f4329',VEIN,.13,sides=7)
def panel(side,fore):
    # Parameters sweep the wing from the narrow body seam out to the tip.
    name=('Fore' if fore else 'Hind')+('L' if side<0 else 'R')
    pivot=np.array([side*.113,.142 if fore else -.17,-.146 if fore else -.157])
    s.group(name,pivot)
    def surface(t,q,face=0):
        u=sin(t*pi*.50)
        pinch=np.maximum(.0001,cos(t*pi*.5))**(.71 if fore else .517)
        if fore:
            reach=1.42*u
            f=.074+.298*u+.363*u**2
            half=(.221+.43*sin(2.43*u)**.878)*pinch
            f=f+.034*sin(8.7*u+.319)*q*u
            x=reach-.17*q*sin(pi*u)
            fold=.087*u**1.47-.095*sin(pi*u)
        else:
            reach=1.094*u
            f=-.121-.47*u+.26*u*u
            half=(.186+.487*sin(u*2.84)**.831)*pinch
            f=f+.037*abs(q)**2*sin(24.*u)*sin(2.32*u)
            x=reach+.071*q*sin(pi*u)
            fold=.054*u**1.53-.117*sin(pi*u)-.067
        height=fold+.046*q*q+.021*sin(q*6.33+u*4.97)*sin(pi*u)+.033*cos(q*3.51-1.)*u
        return pivot+v3(side*x,f+half*q,height+face*(.016+.015*(1.-q*q)*pinch))
    for face in [1,-1]:
        t=np.linspace(0,.99996,79)[:,None]
        q=np.linspace(-1,1,42)[None,:]
        pos=surface(t,q,face)
        dusk=grade('194557' if fore else '1a5157','239f96' if fore else '55c7a4',smooth(0.,.649,t*1.138+.172*q))
        pigment=grade(dusk,'a0dfb3',smooth(.334,.792,t+.169*q)*.822)
        pigment=grade(pigment,'246d75',smooth(.624,.752,t-.048*q)*.976)
        pigment=grade(pigment,'17384e',smooth(.713,.827,abs(q)*.79+.219*t)*.918)
        pigment*=1.+.09*wobble(pos,8.,.4)[...,None]
        s.grid(pos,pigment,MOTH,.239,loop=False,flip=face*side>0,nap=silk,uv=v3(t*1.421,q*.624))
    for sign in [-1,1]:
        t=np.linspace(.001,.99996,131)
        edge=surface(t,sign)
        tube(edge,.028,'1a3544',MOTH,.163,sides=8,nap=silk)
        cord(edge+[0,0,.017],.0121,'f7c97c',VEIN,.157,sides=4,turn=.103,nap=silk)
        for u in np.arange(.051,.872,.0274):
            q=np.linspace(-1.,1.,7)
            seam=surface(u+.004*q,sign*(.971-.061*q),1)+v3(.0,.0,.007+.007*sin(q*pi*.5+pi*.5))
            tube(seam,.0051,'fceabb',VEIN,.129,sides=4)
    for u in np.linspace(-.779,.781,6):
        t=np.linspace(.007,.745+.084*sin(7.*u),32)
        q=u*(.67+.39*t)+.043*sin(7.11*t+u*2.)
        line=surface(t,q,1)
        tube(line,np.linspace(.009,.0031,len(t)),'18636c',MOTH,.143,sides=6)
        tube(line+[side*.0072,.004,.0051],np.linspace(.0051,.0022,len(t)),'edbc66',VEIN,.119,sides=5)
    for d,ink in [(.0,'fed187'),(.033,'ed9265')]:
        q=np.linspace(-.97,.96,73)
        t=.638+.0275*cos(q*17.)+.047*q+d
        tube(surface(t,q,1),.0092,ink,VEIN,.129,sides=6)
    for i in range(8):
        q=-.817+i*.23
        t=.755+.046*cos(i*1.14)
        p=surface(t,q,1)
        puff(p,(.022,.022,.0096),'ffca61',BELL,.07,steps=9)
    # Gold-rimmed peacock eyes in coral, petrol and the palest cream.
    origin=.438 if fore else .389
    for face in [1,-1]:
        p=surface(origin,.027,face)
        for j,(r,ink) in enumerate([(.176,'183347'),(.149,'f9ab53'),(.121,'c94943'),(.096,'193447'),(.068,'2da592'),(.031,'fff1a5')]):
            c=p+[side*(j-2)*.005,j*.004,face*(.009+j*.006)]
            puff(c,(r,r*.919,.018-j*.00164),ink,MOTH if j<5 else BELL,.177,steps=31,rows=8,power=.831,bump=.0013,nap=nap(1202,.026,.00148))
        edge=circle(p+[0,0,face*.021],.161,(1.,0.,0.),(0.,1.,0.),78)
        tube(edge,.0068,'fff0ad',VEIN,.121,sides=5,cap=False)
    if not fore:
        start=surface(.423,-1.)
        ribbon=spline([start,start+[side*.097,-.178,.013],start+[side*.054,-.364,.081],
              start+[side*.118,-.582,.136],start+[side*.186,-.745,.071],start+[side*.128,-.804,.03]],66)
        t=np.linspace(0,1,len(ribbon))
        width=.069*(1.-.56*sin(pi*t))*(1.-smooth(.865,1.,t)*.844)
        tube(ribbon,width,'328b83',MOTH,.177,sides=10,aspect=.414,guide=(1.,0.,0.),twist=t*1.74,nap=silk)
        tube(ribbon+[.0,.0,.024],.009,'fcbe65',VEIN,.084,sides=5,nap=silk)
        puff(ribbon[-8],(.047,.083,.023),'fe994a',BELL,.139,steps=14)
for a in [-1,1]:
    panel(a,True);panel(a,False)
s.export()
