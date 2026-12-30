"""Passenger cell finishes in the same coordinate frame as the outer shell."""
from mesh import mat,pi,sin,cos,sqrt,lerp,remap,smooth

seal=mat('14171b',.621,.02,214)
cloth=mat('2c2d32',.841,.013,214)
thread=mat('5e5554',.737,.018,214)
liner=mat('323236',.531,.039,214)
leather=mat('222428',.483,.061,214)
alloy=mat('95948f',.316,.547,214)
bright=mat('a22927',.389,.117,214)
carpet=mat('202026',.931,.061,214)
black=mat('0e1013',.769,0,214)
cleat=mat('575859',.29,.417,214)

def shell(o,spec,index,front,back,waist):
    width=spec['width']*.5
    h=spec['height']
    w=width*.808
    mid=index==4
    sedan=index==3
    # Behind the seats the outer floor rises over the fuel tank and rear axle.
    wall=.559 if mid else .94 if sedan else .789 if index==1 else .886
    shelf=waist(back)-.021
    heel=front+.102
    deck=.829 if mid else wall+.198
    o.box((0,.207,(heel+wall)*.5),(2*w,.043,wall-heel+.132),carpet,bevel=.017)
    o.box((0,.536,heel),(2*w,.102+waist(front)-.34,.181),carpet,bevel=.021)
    centerStart=len(o.v)
    o.box((0,.521,-.047),(.235,.213,1.124),leather,bevel=.042)
    o.box((0,.608,.159),(.193,.081,.351),cloth,bevel=.036)
    o.box((0,.648,.159),(.174,.023,.333),leather,bevel=.011)
    for side in (-1,1):
        o.pipe([(side*.081,.658,z) for z in (.017,.048,.259,.302)],.001,thread,4)
    for i in range(centerStart,len(o.v)):
        x,y,z=o.v[i]
        o.v[i]=(x,y+spec['seat']['y']-1.233,z)
    # The rear bulkhead turns into the parcel shelf. Cover the box section
    # behind the quarter lights so suspension travel never exposes the road.
    top=[(wall-.049,.351),(wall-.039,.432),(wall+.039,.634),
         (deck-.037,shelf-.045),(deck-.011,shelf-.009),(deck+.015,shelf),
         (max(deck+.021,back-.219),shelf-.007),(back-.065,shelf-.012),(back+.026,shelf-.033)]
    cols=[-.982,-.893,-.769,-.642,-.53,-.302,0,.302,.53,.642,.769,.893,.982]
    o.patch([[(w*u,y-.037*abs(u)**4,z) for u in cols] for z,y in top],carpet,(0,1,-1))
    for s in (-1,1):
        o.patch([[(w*s*u,y-.031*abs(u)**4-.161*smooth(remap(u,1.003,1.061)),z)
            for u in (.956,1.019,1.074)] for z,y in top],seal,(0,1,0))
    if mid:
        o.box((0,.617,.504),(w*1.97,.481,.142),leather,bevel=.042)
        o.box((0,.847,.489),(w*1.947,.036,.103),seal,bevel=.016)
        o.box((0,.537,.411),(.281,.293,.124),liner,bevel=.027)
        o.box((0,.536,.341),(.253,.263,.031),seal,bevel=.014)
        for i in range(10):
            o.box((0,.609-i*.015,.322),(.199,.009,.022),leather,bevel=.003)
        for s in (-1,1):
            o.pipe([(w*s*.95,.772,.476),(w*s*.902,h-.171,.481),(w*s*.862,h-.093,.476),
                    (w*s*.771,h-.071,.477),(0,h-.061,.478)],.021,seal,9)
            o.box((w*.957*s,.878,.652),(.103,.264,.277),liner,(-.286,0,0),.035)
        o.panel([(-w*.912,.855,.485),(w*.912,.855,.485),(w*.884,h-.077,.485),(-w*.884,h-.077,.485)],
            mat('2a3035',.166,.152,2),(0,0,-1))
    else:
        # Rear cushion, split folding back, shoulder belts and anchor plates.
        room=.842 if sedan else .791 if index in (0,2,5) else .704
        y=waist(wall)-.014
        z0=wall-.214 if sedan else wall-.184
        for s in (-1,1):
            x=s*w*.454
            half=w*.437
            o.box((x,.484,z0),(2*half,.134,.388),cloth,(.117,0,0),.05)
            o.box((x,.548,z0-.029),(half*1.534,.034,.288),leather,(.12,0,0),.016)
            angle=-.196
            o.box((x,.5+(y-.5)*.5,wall-.009),(2*half,y-.376,.131),cloth,(angle,0,0),.053)
            o.box((x,y-.122,wall-.083),(half*1.49,.236,.052),leather,(angle,0,0),.024)
            o.oval((x*1.73,y-.11,wall-.082),(.051,.174,.083),liner,12,8,(angle,0,0))
            for i in range(6):
                t=i*.029
                o.pipe([(x-.112,y-.204+t,wall-.128+.213*t),(x+.109,y-.204+t,wall-.128+.213*t)],.0016,seal,4)
            if sedan or index in (0,2,5):
                depth=wall+.044
                for a in (-1,1):
                    o.rod((x+a*.074,y-.018,depth),(x+a*.074,y+.073,depth),.006,cleat,7)
                o.box((x,min(y+.102,room+.113),depth+.012),(.295,.148,.137),cloth,(angle,0,0),.047)
            strap=[(w*s*.889,.806,wall+.026),(w*s*.789,y+.034,wall-.055),
                   (w*s*.386,y-.092,wall-.141),(s*.084,.568,wall-.196)]
            belt=[[(a+d*s,b,z) for d in (-.024,-.021,0,.021,.024)] for a,b,z in strap]
            o.patch(belt,lambda i,j:seal if j in (0,3) else black,(0,0,-1))
            o.box((.087*s,.561,wall-.191),(.053,.081,.042),seal,bevel=.011)
            o.box((.087*s,.604,wall-.195),(.049,.008,.036),bright,bevel=.003)
            # Inset oval grilles are sunk into the carpeted shelf.
            if back-deck>.268:
                x=s*w*.571
                z=min(back-.182,deck+.185)
                y0=shelf-.008
                def ring(t,h):
                    return [(x+.118*cos(i*pi/14)*t,y0+h,z+.083*sin(i*pi/14)*t) for i in range(28)]
                o.patch([ring(1.,-.019),ring(1.,.004),ring(.971,.009),ring(.892,.009),ring(.866,.005)],liner,wrap=True)
                o.panel(ring(.874,.005),black,(0,1,0))
                for j in range(-7,8):
                    d=.094*sqrt(1-(j/8)**2)
                    o.rod((x-d,y0+.006,z+j*.0086),(x+d,y0+.006,z+j*.0086),.002,seal,4)
    innerDoor=len(o.f)
    # The quarter panel dives over the rear arch. Keep the inner wall inside
    # the highest point of the sill and place the armrest below the release.
    for s in (-1,1):
        def card(q):
            bend=smooth(remap(q,.271,wall+.07))
            y=waist(q)-.016
            a=w-.032*bend
            return [(s*x,h,q) for x,h in [(a-.061*bend,.196+.357*bend),(a-.014,.44+.113*bend),
                (a-.006,y-.146),(a-.012,y-.081),(a-.013,y-.022),(a-.004,y-.013),
                (a+.046,y-.008),(a+.059,y-.007),(a+.071,y-.01),(a+.078,y-.029)]]
        points=[lerp(front-.019,back-.013,i/31) for i in range(32)]
        o.patch([card(q) for q in points],lambda i,j:seal if j in (3,7,8) else liner,(-s,.194,0))
        o.pipe([(s*a,waist(q)-.027,q) for q in points for a in (w-.013-.031*smooth(remap(q,.247,wall)),)],.0041,thread,5)
        for frontDoor in ((True,False) if sedan else (True,)):
            a=0 if frontDoor else .629
            x=s*w
            y=min(waist(a)-.203,spec['seat']['y']-.571) if frontDoor else waist(a)-.237
            depth=.695 if frontDoor else .411
            p=-.295 if frontDoor else .59
            q=p-depth*.361
            x-=s*(.004 if index==0 else .012 if frontDoor else .061)
            o.box((x,y+.038,p),(.041,.148,depth),leather,bevel=.019)
            o.box((x-s*.017,y+.047,p),(.013,.118,depth*.846),cloth,bevel=.011)
            o.box((x-s*.043,y+.064,q),(.033,.061,.157),seal,bevel=.016)
            o.box((x-s*.063,y+.073,q),(.014,.016,.107),cleat,(-.119,0,0),.006)
            o.box((x-s*.073,y+.067,q+.049),(.008,.012,.019),bright,bevel=.003)
            o.box((x-s*.044,y-.071,p),(.116,.069,depth*.736),liner,bevel=.031)
            o.box((x-s*.072,y-.021,p-.028),(.047,.021,.154),seal,bevel=.01)
            for i in range(2):
                o.box((x-s*.076,y-.009,p-.063+i*.056),(.036,.017,.052),liner,bevel=.007)
            # On the narrow door the upper end of the pull returns into
            # the recess earlier, below the driver's elbow at lock.
            reach=.045 if index==0 else .062
            rise=.031 if index==0 else .048
            o.pipe([(x-s*reach,y-.048,p+.038),(x-s*(reach+.004),y-.002,p+.067),
                    (x-s*reach,y+rise,p+.074),(x-s*.021,y+rise+.034,p+.103)],.012,leather,9)
    for i in range(innerDoor,len(o.f)):o.m[i]=o.m[i]._replace(kind=228)

def transfer(o,part,position,skin):
    base=len(o.v)
    o.v.extend(position(*p) for p in part.v)
    for face,m,smoothed,uv in zip(part.f,part.m,part.s,part.uv):
        finish,chart=skin(m,uv)
        if finish is None:continue
        o.face([i+base for i in face],finish,None,smoothed,chart)

def controls(o,spec,index):
    # Fit the same instrument panel and steering wheel used for the driving
    # camera. Only the near-camera trim outside the shell is left out.
    import cabin
    seat=spec['seat']
    dx,dy,dz=seat['x'],seat['y']+.013,seat['z']
    limit=spec['width']*.418
    def at(x,y,z):
        x+=dx
        # The upper dash must finish inside the window seal.
        p=max(0.,(abs(x)-limit)/.056)
        return ((1 if x>0 else -1)*min(abs(x),limit+.029*p),dy+y-.023*p,dz+z)
    def skin(m,uv):
        if m.kind in (119,117,118):return None,None
        return m._replace(kind=216 if m.kind==14 else 214,emit=0),uv
    transfer(o,cabin.dashboard(spec,index,True),at,skin)
    for k,g in enumerate([seat['tach'],seat['speed']]+seat['dials']):
        x,y,z,r=g['x'],g['y'],g['z'],g['r']
        x,y,z=at(x,y,z+.0062)
        def point(a,b,c):return x+a*r,y+b*r,z+c*r
        def material(m,uv):return m._replace(kind=217+k,emit=0),[(x,y)]*len(uv)
        transfer(o,cabin.pointer(),point,material)
    # Passenger glove compartment, flush latch, lock, knee pad and seam.
    x=-dx
    y=dy-.441
    z=dz-.556
    o.box((x,y,z),(.437,.21,.043),seal,bevel=.013)
    o.box((x,y,z+.006),(.429,.201,.046),liner,bevel=.018)
    o.box((x,y+.043,z+.028),(.122,.041,.017),black,bevel=.008)
    o.box((x,y+.046,z+.036),(.106,.012,.016),cleat,bevel=.005)
    o.rod((x-.089,y+.044,z+.027),(x-.089,y+.044,z+.032),.014,alloy,9)
    o.box((x-.089,y+.044,z+.032),(.002,.015,.002),black)
    o.box((x,y-.146,z-.036),(.453,.091,.112),leather,bevel=.031)
    def grip(x,y,z):
        return (dx+x,dy-.421+cos(.267)*y+sin(.267)*z,dz-.488+cos(.267)*z-sin(.267)*y)
    pivot=(dx,dz-.488)
    def material(m,uv):
        if m.kind==14:return None,None
        return m._replace(kind=37,emit=0),[pivot]*len(uv)
    transfer(o,cabin.steering(spec,index),grip,material)
    import sleeves
    from mesh import Model
    arms=Model()
    for side in (-1,1):sleeves.dress(arms,side,True)
    transfer(o,arms,grip,lambda m,uv:(m,[pivot]*len(uv)))
    transfer(o,cabin.gloves(),grip,lambda m,uv:(m._replace(kind=226 if m.kind==226 else 101,emit=0),[pivot]*len(uv)))
