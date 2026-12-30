"""Machined wheel faces, moulded radial tyres and floating brake rotors."""
from mesh import Model,mat,lerp,remap,clamp,smooth,sin,cos,tau,pi,sqrt
from math import asin,exp
import lettering

ax=(1,0,0)
hub=(0,0,0)
rubber=mat('212123',.721,.033,56)
cut=mat('131415',.841,.021,56)
bead=mat('1b1b1c',.698,.032,56)
rib=mat('27272a',.652,.041,56)
black=mat('171719',.54,.12,57)
turned=mat('b8b9b9',.217,.869,57)
steel=mat('858485',.382,.672,57)
recess=mat('343437',.512,.497,57)
stainless=mat('d6d5cf',.183,.914,57)
friction=mat('a3a5a6',.379,.753,58)

def carcass(o,r,w,rim,pattern):
    # Two beads, four circumferential channels and a lightly crowned centre
    # rib. Keep the lettering just above the sidewall all the way around.
    section=[(.153,r),(.172,r-.0008),(.185,r-.0059),(.195,r-.0067),
        (.232,r-.0067),(.249,r-.0058),(.259,r-.0021),(.536,r-.0024),
        (.547,r-.0057),(.561,r-.0069),(.608,r-.0069),(.621,r-.0062),(.632,r-.003),
        (.771,r-.0041),(.876,r-.0075),(.947,r-.0137),(.978,r-.02),
        (1.002,r*.921),(1.024,r*.905),(1.045,r*.871),(1.046,r*.831),
        (1.034,r*.806),(1.021,r*.796),(1.009,r*.786),(1.008,r*.772),
        (.987,rim+.003),(.963,rim-.002),(.887,rim-.002)]
    tread=[(-w*x,y) for x,y in section[::-1]]+[(w*x,y) for x,y in section]
    def material(i,j):
        n=abs(i-len(section)+1)
        return cut if n in (3,4,5,9,10,11) else bead if n>=23 else rubber
    o.profile(hub,ax,tread,material,68)
    for ratio,x,d,m in [(.902,1.024,.00136,rib),(.891,1.032,.00075,rib),
            (.812,1.037,.0017,bead),(.785,1.011,.0012,rib)]:
        o.profile(hub,ax,[(w*(x-.012),r*ratio+d),(w*(x+.014),r*ratio),
                            (w*(x-.012),r*ratio-d)],m,68)
    # Unequal pitch spreads the pattern noise. Each shoulder block wraps
    # down the sidewall. The transverse cuts curve out of the rain channels.
    for side in (-1,1):
        for belt in (0,1):
            n=48+pattern*2+(0 if belt else 4)
            span=tau/n
            def phase(j):
                return span*(j+.117*sin(tau*11*j/n)+.166*side+.627*belt)
            edge=[(.249,.0,.005),(.263,.006,.0008),(.305,.016,.0002),
                (.501,.048,0),(.533,.051,.0009),(.544,.05,.0049)] if belt==0 else [
                (.621,.033,.0055),(.637,.036,.001),(.766,.059,.0013),
                (.876,.077,.0048),(.941,.084,.011),(.985,.089,.02)]
            for j in range(n):
                start=phase(j)
                end=phase(j+1)
                rows=[]
                for u,z,d in edge:
                    a=start+z
                    b=end+z
                    slope=.004+.003*u
                    drift=.006*side*sin(j*2.49)
                    row=[]
                    for shift,drop in ((a+slope,.0036),(a+.009,0),(b-.009,0),(b-slope,.0037)):
                        t=side*(shift+drift*u)
                        row.append((side*u*w,(r-d-drop)*cos(t),(r-d-drop)*sin(t)))
                    rows.append(row)
                o.patch(rows,lambda a,b:rubber if b==1 else cut,(0,cos(start),side*sin(start)))
    # Alignment notches at the shoulder next to each wear bar.
    for i in range(6):
        a=tau*(i+.376)/6
        def point(d,y,u):return (w*d,r*y*cos(a+u),r*y*sin(a+u))
        o.panel([point(1.043,.893,-.019),point(1.043,.893,.019),point(1.017,.919,0)],rib,ax)
        for k in range(3):
            pts=[point(1.045,.897,.041+k*.013),point(1.017,.92,.047+k*.013)]
            o.rod(*pts,.00065,rib,3)
    # The outward face is +X on both copies of a wheel. Cast the lettering
    # into the sidewall with the same fillets as the badges on the body.
    relief=mat('323235',.619,.072,56)
    for j,name in enumerate(('KASANE','SPORT R','KASANE','RADIAL')):
        start=len(o.v)
        base=r*.851
        lettering.stamp(o,name,0,0,0,.159 if j%2==0 else .119,
            .0148 if j%2==0 else .0126,relief,.171,.198,.441,rim=rib)
        for k in range(start,len(o.v)):
            x,y,z=o.v[k]
            a=tau*j/4-x/base
            height=base+y
            wall=w*(1.046-.021*max(0.,(height/r-.871)/.034)-.012*max(0.,(.831-height/r)/.025))
            o.v[k]=(wall+z,height*cos(a),height*sin(a))

def disc(o,rim,w):
    # Vented grey iron, relieved hub hat, narrow unswept rings and an arc of
    # drilled ports. The blue-grey braking band changes colour with heat.
    section=[(.311,.384),(.317,.739),(.353,.785),(.402,.791),(.419,.763),
        (.43,.733),(.451,.717),(.472,.785),(.508,.792),(.543,.779),(.546,.759),
        (.55,.749),(.55,.517),(.552,.502),(.567,.485),(.61,.469),(.637,.454),(.643,.257)]
    o.profile(hub,ax,[(w*x,rim*y) for x,y in section],
        lambda i,j:friction if i in (10,11,12) else black if 3<=i<=6 else recess if i>12 else steel,54,True)
    for i in range(15):
        for j in range(3):
            a=(i+.77)*tau/15+j*.074
            d=(.568+.078*j)*rim
            y,z=d*cos(a),d*sin(a)
            o.profile((w*.55,y,z),ax,[(-.0007,.0042),(.0007,.0037),(.00081,.00271)],
                lambda i,j:steel if i==0 else black,7,True)
        a=tau*i/15
        o.rod((w*.393,.751*rim*cos(a),.751*rim*sin(a)),(w*.488,.74*rim*cos(a+.094),.74*rim*sin(a+.094)),.004,recess,4)

# Width, sweep, raised rib, alloy finish, spoke count, inner radius, number of studs.
castings={
    'ae86':(.021,.0,.006,'444440',8,.061,4),
    'fd':(.028,.071,.0023,'bfbfbb',5,.067,5),
    'r32':(.022,.0,-.0029,'575555',5,.069,5),
    'evo':(.0092,-.006,.0017,'d6d6d0',12,.067,5),
    'nsx':(.049,.012,.0003,'c2c3bf',5,.084,5),
    's15':(.0114,.028,-.0027,'b0b2b7',12,.063,5),
    'supra':(.051,-.016,.0014,'c9c8c3',5,.098,5),
}

def spider(o,name,rim,w,small=False):
    width,sweep,crown,color,count,cap,lugs=castings[name]
    enamel=mat(color,.296,.734,57)
    classic=name=='ae86'
    polished=name in ('r32','s15')
    deep=name in ('supra','nsx')
    # The barrel narrows at the drop centre. Separate turned bands catch
    # the environment right up to the bead on the outboard face.
    contour=[(-.98,.951),(-1.016,1.01),(-.981,1.028),(-.927,1.024),(-.89,.981),
        (-.208,.981),(.003,.961),(.073,.961),(.28,.981),(.949,.981),
        (1.011,1.019),(1.036,1.017),(1.052,1.003),(1.053,.986),
        (1.024,.975),(.988,.97),(.979,.967),(.98,.956),(1.008,.946),
        (1.012,.938),(.982,.929),(.925,.91),(.882,.901),(.815,.894),
        (.789,.876),(.337,.876),(.258,.868),(-.116,.868),(-.193,.891),(-.913,.923),(-.98,.951)]
    if classic:
        contour=[(d-.121*smooth(remap(i,17,24))*smooth(remap(i,28,24)),k)
            for i,(d,k) in enumerate(contour)]
    def paint(i,j):
        if 10<=i<=14 or i==19:return stainless if classic else turned
        if i in (15,16) or i>=24 or i<8:return recess
        if 17<=i<=23 and classic:return turned
        return enamel
    if small:
        band=[1,10,12,15,21,24,29]
        o.profile(hub,ax,[(contour[i][0]*w,rim*contour[i][1]) for i in band],
            lambda i,j:paint(band[i],j),24)
    else:o.profile(hub,ax,[(x*w,rim*y) for x,y in contour],paint,64)
    # A casting has a continuous fillet into the hub and the rim. Work in
    # polar coordinates so broad spokes curve around the centre cap.
    sections=[0,.049,.117,.196,.309,.489,.656,.738,.798,.862,.901,.932,.958,.981,1.]
    if small:sections=[0,.206,.698,1]
    for i in range(count):
        a=tau*i/count
        rows=[]
        for t in sections:
            radius=lerp(cap*.848,rim*.928,t)
            arc=pi/count
            center=a+sweep*smooth(t)
            flare=(1-t)**4.33
            toe=t**7.46
            if classic:
                outer=.904-.101*t+.083*sin(pi*t)
                half=width*(1-.203*t+.42*toe)
            elif name=='nsx':
                outer=1.049-.038*t**2
                half=width*(1.-.181*sin(pi*t)+.19*toe)
            elif name=='supra':
                outer=1.132-.137*t*t
                half=width*(.882-.155*sin(pi*t)+.252*toe)
            elif name=='fd':
                outer=.968+.102*sin(2.262*t)-.112*toe
                half=width*(1.-.126*t+.164*sin(pi*t)+.725*toe)
            elif name=='r32':
                outer=.972+.091*sin(pi*t)-.089*toe
                half=width*(1.-.218*t+.148*sin(pi*t)+.721*toe)
            else:
                outer=.961+.089*sin(2.49*t)-.057*toe
                half=width*(1.-.198*t+.362*toe)
            arcwidth=min(arc*.999,asin(min(.98,half/radius))+arc*flare*.687)
            # An inset runs down the Skyline and Silvia faces. The bright
            # chamfer on each edge is narrower than the painted centre.
            row=[]
            for u,depth in ((-1.,-.035),(-1.,-.012),(-.97,-.0057),(-.876,-.0017),
                   (-.78,-.0004),(-.546,0),(-.243,0),(0.,0),(.243,0),(.546,0),(.78,-.0004),
                   (.876,-.0017),(.97,-.0057),(1.,-.012),(1.,-.035)):
                angle=center+u*arcwidth
                relief=(1-u*u) if not polished else exp(-u*u*5)*smooth(remap(t,.014,.371))*smooth(remap(t,.969,.817))
                face=w*outer+depth+crown*relief
                row.append((face,radius*cos(angle),radius*sin(angle)))
            rows.append([row[k] for k in (0,3,7,11,14)] if small else row)
        # Winding follows the casting around the rim, including the two
        # almost vertical walls. A face-on test loses those side normals.
        o.patch([row[::-1] for row in rows],
            lambda i,j:turned if polished and j in ((0,3) if small else (3,10)) else enamel)
        o.patch([[row[0],row[-1]] for row in rows],recess,(-1,0,0))
    # Lug holes with a radiused entry, washer, hex nut and end cap.
    lid=.962 if classic else 1.109 if name=='supra' else 1.045 if name=='nsx' else 1.00
    face=w*lid
    if small:
        o.profile(hub,ax,[(.038,cap*.89),(face-.009,cap),(face,cap*.952)],enamel,16,True)
        o.profile(hub,ax,[(face-.001,.034),(face+.005,.028)],turned,12,True)
        if name!='supra':
            for j in range(lugs):
                a=tau*j/lugs+pi/lugs
                d=.0465 if classic else .0545
                o.profile((face,d*cos(a),d*sin(a)),ax,[(0,.014),(.004,.008)],recess,5,True)
        return
    o.profile(hub,ax,[(.037,cap*.886),(.067,cap*.987),(face-.009,cap),(face-.003,cap*.99),
        (face,cap*.954),(face+.0006,cap*.92),(face+.0006,cap*.344)],enamel,42,True)
    if name=='supra':
        o.profile(hub,ax,[(face,.094),(face+.002,.093),(face+.003,.091),(face+.002,.088),
            (face+.004,.087),(face+.005,.085),(face+.007,.038),(face+.007,.017)],
            lambda i,j:black if i==2 else enamel,53,True)
        o.oval((face+.009,0,0),(.0034,.012,.022),turned,22,8)
    else:
        circle=.0465 if classic else .0545
        for j in range(lugs):
            a=tau*j/lugs+pi/lugs
            y=circle*cos(a);z=circle*sin(a)
            place=(face,y,z)
            o.profile(place,ax,[(-.003,.0147),(.0021,.014),(.0029,.0123),(.0021,.01)],
                lambda i,j:turned if i==0 else black,12,True)
            o.profile(place,ax,[(.002,.0098),(.004,.0094),(.0111,.0094),(.0128,.0083)],
                lambda i,j:stainless if i!=1 else steel,6,True)
            o.rod((face+.0129,y,z),(face+.0132,y,z),.0052,turned,9)
        o.profile((face,0,0),ax,[(-.002,.032),(.002,.031),(.004,.029),(.005,.026),
            (.0047,.025),(.006,.023),(.007,.003)],lambda i,j:(enamel,turned,turned,black,black,enamel)[i],32,True)
        o.profile((face+.007,0,0),ax,[(.0001,.018),(.0011,.0173),(.0014,.016)],
            lambda i,j:turned if not j%3 else steel,28)
    # Bolt-in valve positioned in the open sector between two spokes.
    a=pi/count+sweep
    base=(w*.798,rim*.889*cos(a),rim*.889*sin(a))
    o.profile(base,(.77,-.63*cos(a),-.63*sin(a)),
        [(-.007,.007),(.007,.0066),(.012,.0041),(.026,.0039),(.027,.0048),(.035,.0048),(.036,.0037)],
        lambda i,j:steel if i in (0,3) else black,9,True)

def wheel(spec):
    o=Model()
    name=spec['id']
    r=spec['radius']
    w=spec['tireWidth']*.5
    rim=r*(.666 if name=='ae86' else .738)
    carcass(o,r,w,rim,1 if name in ('fd','nsx') else 2 if name in ('r32','supra') else 0)
    disc(o,rim,w)
    spider(o,name,rim,w)
    return o

def silhouette(spec):
    # Preserve the wheel's actual crown, dish, casting and brake band
    # in a distant mirror. The smallest cuts are smaller than one texel.
    o=Model()
    name=spec['id']
    r=spec['radius']
    w=spec['tireWidth']*.5
    rim=r*(.666 if name=='ae86' else .738)
    shoulder=[(.035,r),(.831,r-.006),(1.011,r-.027),(1.046,.842*r),(.982,rim-.002)]
    profile=[(-w*x,d) for x,d in shoulder[::-1]]+[(w*x,d) for x,d in shoulder]
    o.profile(hub,ax,profile,rubber,26)
    o.profile(hub,ax,[(x*w,y*rim) for x,y in [(.312,.765),(.518,.788),(.55,.738),(.55,.494),(.641,.456)]],
        lambda i,j:friction if i==2 else recess,20,True)
    spider(o,name,rim,w,True)
    return o

def caliper(spec,small=False):
    # Fixed to the upright. The caliper straddles the friction ring with
    # two dark pad faces and a machined channel between the halves.
    o=Model()
    name=spec['id']
    rim=spec['radius']*(.666 if name=='ae86' else .738)
    paint=mat({'ae86':'515058','r32':'42454e','fd':'a83224','nsx':'57575b','s15':'ba8924',
        'evo':'b5261d','supra':'2e2e35'}[name],.341,.418,57)
    pad=mat('232329',.561,.239,57)
    scale=rim/.233
    scaleX=.818 if name=='ae86' else 1
    def at(a,r,x):return (x,r*sin(a),r*cos(a))
    def cast(profile,angle,span,color):
        rows=[]
        half=3 if small else 11
        for i in range(2*half+1):
            u=i/half-1
            a=angle+span*u
            taper=1-.296*abs(u)**5
            row=[at(a,rim*.682+off*scale*taper,x-.007*taper*abs(u)**8) for off,x in profile]
            rows.append(row)
        o.patch(rows,color,wrap=True)
        for j in (0,-1):
            a=angle+span*(1 if j else -1)
            s=1 if j else -1
            o.panel(rows[j],color,(0,s*cos(a),-s*sin(a)))
    # The axial limit is below the back of the spoke at this radius.
    support=[(-.036,.019),(-.021,.016),(.028,.016),(.041,.023),
        (.041,.069),(.027,.071),(-.028,.071),(-.036,.063)]
    cast([(off,x*scaleX) for off,x in support],.137,.581,recess)
    profile=[(-.033,.069),(-.031,.076),(-.022,.078),(.02,.078),(.027,.076),(.031,.072),
             (.031,.067),(.026,.06),(-.029,.062)]
    # Maximum X is 78 mm. Taper the bridge for the small eight-spoke wheel.
    profile=[(off,x*scaleX) for off,x in profile][::-1]
    cast(profile,.137,.536,paint)
    if small:return o
    for direction in (-1,1):
        a=.137+direction*.374
        x=.077*scaleX
        _,y,z=at(a,rim*.694,x)
        o.profile((x,y,z),ax,[(-.005,.019),(.001,.018),(.002,.016),(.001,.013)],
            lambda i,j:paint if i<2 else black,16,True)
        o.profile((x,y,z),ax,[(.001,.0082),(.004,.0077),(.0043,.0041)],
            lambda i,j:steel if i==0 else turned,7,True)
        o.rod((x+.0042,y,z),(x+.0047,y,z),.0034,black,6)
        for d in (0,1):
            ang=.137+direction*(.422+d*.068)
            p=at(ang,rim*.579,.072*scaleX)
            o.rod(at(ang,rim*.57,.031),p,.0053,pad,7)
    for i in range(4):
        a=.057+i*.054
        o.box(at(a,rim*.692,.0782*scaleX),(.002,.0043,.030-i*.002),turned,(-a,0,.12),.00057)
    o.pipe([at(.137+i*.069,rim*.806,.031+.006*cos(i*.7)) for i in range(-7,8)],.0028,steel,6)
    return o
