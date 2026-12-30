"""Tailored arm sections in the local coordinate system of the steering shaft."""
from mesh import Vector,mat,sin,cos,tau,lerp,unit,basis
from pathlib import Path
import json

rig=json.loads((Path(__file__).resolve().parents[2]/'src/sim/arms.json').read_text())

def joint(side,name):
    x,y,z=rig[name]
    return Vector((x*side,y,z))

def dress(o,side,upper=False):
    kind=227 if upper else 226
    suit=mat('232634',.747,.023,kind)
    cloth=mat('303446',.813,.022,kind)
    welt=mat('626778',.653,.027,kind)
    ivory=mat('d6d1be',.691,.008,kind)
    braid=mat('9d3128',.561,.047,kind)
    if upper:
        start=joint(side,'elbow');end=joint(side,'shoulder')
        profile=[(-.029,.041),(-.018,.052),(.006,.058),(.047,.062),
            (.052,.066),(.065,.061),(.078,.064),(.111,.067),(.157,.07),
            (.193,.073),(.231,.077),(.255,.079),(.276,.069),(.287,.054)]
        o.oval(end,(.075,.078,.083),suit,18,11)
    else:
        start=joint(side,'wrist');end=joint(side,'elbow')
        profile=[(-.037,.031),(-.031,.039),(-.013,.044),(-.009,.045),(.002,.045),
            (.009,.044),(.013,.046),(.029,.047),(.032,.046),(.036,.049),(.043,.051),
            (.057,.051),(.062,.058),(.069,.055),(.079,.058),(.109,.059),
            (.168,.068),(.207,.067),(.216,.071),(.227,.066),(.236,.068),
            (.253,.067),(.267,.061),(.281,.051),(.29,.026)]
        o.oval(start,(.034,.036,.036),cloth,15,9)
        o.oval(end,(.061,.064,.064),cloth,18,11)
    axis,u,v=basis(end-start)
    def point(i,j,lift=0):
        d,r=profile[i]
        a=tau*j/20
        seam=.0038*cos(3*a+d*17.)+.0018*sin(5*a-d*31.)
        folds=.0031*sin(d*97.+a*2.1)+.0024*sin(d*66.+a*3.6)
        length=(end-start).length/(.278 if upper else .291)
        fade=1. if upper or d>.04 else .17
        return start+axis*(d*length+fade*seam)+(u*cos(a)+v*sin(a))*(r+lift+folds*fade)
    def finish(i,j):
        if not upper:
            if i in (3,6):return ivory
            if i in (4,5):return braid
        if j in (3,4,15,16):return cloth
        return suit
    o.patch([[point(i,j) for j in range(20)] for i in range(len(profile))],finish,wrap=True)
    for j in (3,5,15,17):
        first=0 if upper else 8
        o.pipe([point(i,j,.00033) for i in range(first,len(profile)-1)],.00083,welt,4)
