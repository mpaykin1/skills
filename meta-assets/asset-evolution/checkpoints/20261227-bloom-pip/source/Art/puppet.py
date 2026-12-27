"""Pose library for a little jointed wool doll. No skinning on the yarn plies.
Lengths in metres. Output is used both by Blender's keys and the UE clip reader.
"""
from loom import *
from math import atan2
def xyz(x=0.,y=0.,z=0.):
    return np.array([x,y,z],float)
def spin(pitch=0.,lean=0.,yaw=0.):
    return rotate(*np.radians([pitch,lean,yaw]))
STRIDE=.49
FIRST=1
WALK=145
LEAP=179
frames=[(1,120),(145,24),(179,24),(217,132),(361,24)]
def arc(control,t):
    return float(respline(control,t*(len(control)-1)))
def puppet(pivots,clip,t):
    pose={}
    # Soft tubes connect the shoes to the skirt. Body and head have different
    # centers of mass and their extrema never line up perfectly.
    idle=clip==0
    gait=clip==1
    jump=clip==2
    swing=bob=sway=lean=turn=nod=lag=hair=flap=rise=roll=arm_angle=spine=bend=0.
    ease_to=1.
    bodyScale=xyz(1,1,1)
    phase=t*tau
    boots={}
    arms={}
    if idle:
        # Two breaths, a small turn toward the horizon, a shift onto one shoe.
        breathe=sin(phase*2-.36)
        bob=.0048*breathe+.0022*cos(phase)
        sway=.006+.007*sin(phase-.5)
        lean=.9*sin(phase+.1)
        turn=-1.8-4.6*sin(phase-.81)-1.76*sin(phase*2+.49)
        nod=3.5+1.9*cos(phase*2+.84)
        roll=2.1+1.42*sin(phase-.72)
        spine=-1.9+.91*sin(phase*2)
        hair=1.42*sin(phase*2-.8)
        lag=1.11*sin(phase-.37)
        flap=1.6*sin(phase*2-.51)
        for sign in [-1,1]:
            heel=float(sign<0)*(.83+.17*sin(phase-.8))
            boots[sign]=(xyz(.004*sign,sign*.054,-.008+.017*heel),spin(-13.5*heel,0.,-5.*sign-1.6))
            arms[sign]=spin(sign*6.+1.3*sin(phase*2-.47),-sign*1.5,0)
    if gait:
        # Pace is distance driven. The foot travels backwards at exactly the
        # speed of the belt during the planted portion of every step.
        swing=sin(phase+pi/2)
        bob=.009*(-cos(2*phase-.26))-.0025
        sway=.012*cos(phase-1.52)
        lean=-1.8*sin(phase-.91)
        bend=-4.25
        spine=4.55*cos(phase+.2)
        nod=1.36*sin(2*phase-.93)+4.08
        turn=-.29*spine
        roll=1.36*sin(phase-.79)
        hair=2.26*sin(phase*2-.75)+1.1
        lag=2.75*sin(phase-.44)
        flap=3.25*sin(2*phase-.7)
        for sign in [-1,1]:
            u=(t+(0 if sign==1 else .5))%1.
            toe=0.
            lift=0.
            if u<.5:
                reach=STRIDE*(.25-u)
                toe=1.6*(.5-u)
            else:
                x=(u-.5)*2.
                w=float(ease(x))
                reach=STRIDE*.25*(2.*w-1.)-.018*sin(x*tau)
                lift=.082*(sin(pi*x)**1.31)
                toe=sin(x*pi)*(-13.-17.*cos(pi*x))
            boots[sign]=(xyz(sign*.007*sin(u*tau),reach,lift-.009),spin(toe,0.,-sign*4.0))
            arms[sign]=spin(-sign*22.*cos(phase-.21)+1.,-sign*(3.+3.8*sin(u*tau+.87)),0)
    if clip==4:
        # A planted third of the cycle, toe-off, a heel kick and a short
        # period with both shoes clear of the ground. One cycle covers .818 m.
        step=.818
        land=.334
        bob=.0089-.0087*cos(phase*2-1.18)
        sway=.0105*cos(phase-1.09)
        lean=-1.73*sin(phase-.74)
        bend=-8.84+.746*sin(2*phase-.88)
        spine=5.24*cos(phase+.24)
        nod=8.68+.972*sin(2*phase-1.379)
        turn=-.527*spine
        roll=1.35*sin(phase-.56)
        hair=-3.2+1.87*sin(phase*2-1.58)
        lag=2.58*sin(phase-.699)
        flap=2.63*sin(2*phase-1.273)-1.718
        bodyScale=xyz(1+.005*cos(phase*2-1.18),1.,1.-.005*cos(phase*2-1.18))
        for sign in [-1,1]:
            u=(t+(0 if sign==1 else .5))%1.
            if u<land:
                reach=step*(.5*land-u)
                lift=.006*float(smooth(.26,land,u))
                toe=5.*float(smooth(.07,0.,u))-11.*float(smooth(.223,land,u))
            else:
                a=(u-land)/(1.-land)
                # Hermite endpoints match the speed of the ground. The
                # rear shoe curls behind the hem before it swings through.
                reach=step*land*(float(ease(a))-.5)-step*(1.-land)*sin(tau*a)/tau
                h=sin(pi*a)
                lift=.006*(1.-a)+.123*h**1.28*(1.+.42*cos(pi*a))
                toe=-11.*(1.-a)+5.*a+(-16.-36.*cos(pi*a))*h
            boots[sign]=(xyz(.012*sign*sin(u*tau),reach,lift-.009),spin(toe,2.86*sign,-sign*6.1))
            arms[sign]=spin(-sign*31.3*cos(phase+.306)+4.6,-sign*(10.42+4.97*sin(u*tau+.56)),sign*6.85)
    if jump:
        # Anticipation at 2/24s, toe-off at 3/24s, reunion with the path at 16/24s.
        f=t*24.
        air=float(np.clip((f-3.)/13.,0.,1.))
        rise=1.185*air*(1.-air)
        tuck=sin(air*pi)
        press=float(smooth(0.,1.85,f)*smooth(3.25,1.85,f))
        land=float(smooth(15.24,17.38,f)*smooth(20.72,17.38,f))
        spring=float(smooth(18.42,20.87,f)*smooth(24.,20.87,f))
        squash=press*.89+land-.245*spring
        trail=float(smooth(2.,5.,f)*smooth(10.,5.,f))
        descent=float(smooth(10.,14.96,f)*smooth(17.08,14.96,f))
        bob=rise-.046*squash+.009*trail
        sway=.018*tuck
        bend=-7.8*squash-1.7*tuck+1.05*spring
        lean=3.43*tuck
        spine=4.8*tuck
        turn=-7.25*tuck
        nod=-3.*squash+5.93*tuck-3.8*descent
        roll=5.8*tuck
        hair=5.4*trail-7.53*descent+4.79*land-1.36*spring
        lag=-2.8*tuck+2.17*land
        flap=-2.7*press-6.*trail+8.9*descent-5.*land+1.8*spring
        bodyScale=xyz(1+.052*squash-.011*tuck,1+.036*squash,1.-.063*squash+.018*tuck)
        for sign in [-1,1]:
            reach=sign*.066*tuck+.014*descent
            lift=tuck*(.028 if sign==1 else .058)
            boots[sign]=(xyz(sign*(.025*tuck+.009*squash),reach,rise+lift-.009),spin(-18.*tuck+sign*11.*tuck,sign*.78,-6.*sign))
            arms[sign]=spin(-10.*press+9.*tuck+sign*14.*tuck+5.*land,-sign*(4.+43.*tuck+8.*land),-sign*6.*tuck)
    if clip==3:
        # Turn with two tiny pairs of planted steps. Her eyes lead the turn,
        # then she opens her arms to the breeze coming back from the valley.
        seconds=t*5.5
        def lift(a,b,c,d):return float(smooth(a,b,seconds)*smooth(d,c,seconds))
        step=lift(.18,.45,1.58,1.9)
        f=math.tau*(seconds-.133)/.816
        openArms=lift(1.47,2.33,3.98,5.43)
        breath=sin(phase*2.)
        sail=lift(1.83,2.31,2.36,2.65)
        turn=22.6*lift(.012,.353,.79,1.56)-8.13*openArms+4.82*breath
        nod=2.17+7.3*openArms+3.9*sail-.9*breath
        roll=-5.67*openArms+1.8*breath
        spine=7.1*step-2.56*openArms
        hair=-4.16*step+1.78*sail+1.72*sin(f*2.)*step
        lag=-4.76*step
        flap=4.6*step*sin(f*2.)-2.9*openArms
        sway=.014*step*sin(f)-.009*openArms
        bob=.020*step*abs(sin(f))+.008*openArms+.003*breath
        lean=step*3.26*sin(f)+1.35*openArms
        for sign in [-1,1]:
            up=max(0.,sign*sin(f))*step
            boots[sign]=(xyz(.011*sign*up,sign*.027,-.008+.052*up),spin(-7.*up,0.,-sign*8.-12.*up))
            arms[sign]=spin(sign*6.+sign*9.2*step*sin(f)+5.*openArms,-sign*(1.5+8.1*step+openArms*(53.+7.68*sign+3.*breath)+3.1*sail),-sign*3.4*openArms)
    hip=pivots['Coat']
    pivot=hip+xyz(sway,0.,bob)
    body=spin(bend,lean,spine)
    def child(k):return pivot+body@((pivots[k]-hip)*bodyScale)
    pose['Coat']=(pivot,body,bodyScale)
    face=body@spin(nod,roll,turn)
    pose['Head']=(child('Head'),face,xyz(1,1,1))
    # One pair of stitched seeds. The vertical thread draws together on
    # impact, on the second breath, and once as the valley opens below.
    def wink(time,centre):
        return float(smooth(centre-.081,centre-.011,time)*smooth(centre+.103,centre+.01,time))
    shut=wink(t*5.,2.269) if idle else wink(t,.719) if jump else wink(t*5.5,2.615) if clip==3 else 0.
    pose['Eyes']=(child('Head')+face@(pivots['Eyes']-pivots['Head']),face,xyz(1.,1.,1.-.86*shut))
    lock=child('Head')+face@(pivots['Locks']-pivots['Head'])
    pose['Locks']=(lock,face@spin(hair,lag,-.28*turn),xyz(1,1,1))
    for j,side in [(-1,'L'),(1,'R')]:
        pose['Locks'+side]=(lock,face@spin(hair*(1.+.133*j),lag+1.25*j*abs(lag)*.45,-.39*turn),xyz(1,1,1))
    pack=child('Pack')+body@xyz(0.,-.00087*abs(flap),-.00092*flap)
    rock=body@spin(flap,lag*.55,.23*spine)
    pose['Pack']=(pack,rock,xyz(1,1,1))
    for j in range(7):
        part='Button'+str(j)
        pose[part]=(pack+rock@(pivots[part]-pivots['Pack']),rock,xyz(1,1,1))
    for sign,letter in [(-1,'L'),(1,'R')]:
        arm='Arm'+letter
        leg='Leg'+letter
        boot='Boot'+letter
        pose[arm]=(child(arm),body@arms[sign],xyz(1,1,1))
        off,R=boots[sign]
        foot=pivots[boot]+off
        pose[boot]=(foot,R,xyz(1.,1.,1.))
        root=child(leg)
        D=foot-root
        z=np.linalg.norm(D)
        r=rotate(atan2(D[1],-D[2]),-atan2(D[0],max(.075,z)),0.)
        pose[leg]=(root,r,xyz(1.,1.,np.clip(z/.221,.67,1.31)))
    return pose
