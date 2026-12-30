"""Driver shell, visor, hardware and woven restraints. Body frame in metres."""
from mesh import Vector,mat,sin,cos,tau,pi,clamp,remap,smooth,lerp

# Pearl, interrupted band, pinstripe, shield coating, shoulder webbing.
colours=[
    ('e7e3d8','961c20','14203a','244058','932c22'),
    ('171e29','f1b922','f3f2dd','492f21','c02621'),
    ('e8edf0','2c5595','cf2224','17293b','20458a'),
    ('e3e7db','b4172d','282b37','413238','ae1e2a'),
    ('eff0eb','b41629','cea257','352944','862437'),
    ('263441','1ea299','d6fdf4','143c39','327770'),
    ('e9e3cf','df5526','2e2b32','3b3031','af4628')
]
# Vertical stations at the chin. The rear skirt rises at the nape, below
# the large spherical section. At the temples the width stays near constant.
profile=[
    (-.137,.084,.139,.081),(-.135,.101,.146,.086),(-.131,.107,.15,.092),
    (-.124,.11,.154,.099),(-.121,.114,.157,.107),(-.118,.115,.158,.11),
    (-.112,.115,.158,.112),(-.107,.114,.156,.114),(-.097,.114,.153,.115),
    (-.077,.118,.152,.118),(-.061,.119,.153,.122),(-.053,.12,.151,.123),
    (-.049,.122,.147,.124),(-.04,.123,.144,.127),(-.021,.126,.142,.13),
    ( .003,.127,.14,.131),(.023,.127,.136,.131),(.041,.124,.134,.129),
    (.052,.122,.132,.127),(.058,.121,.129,.125),(.073,.115,.121,.117),
    (.087,.108,.112,.107),(.104,.094,.098,.093),(.118,.079,.081,.08),
    (.129,.064,.067,.066),(.138,.045,.048,.046),(.143,.026,.028,.029),
    (.145,.012,.013,.014),(.1458,.0005,.0005,.0005)
]
seal=mat('13151b',.621,.037)
carbon=mat('212631',.34,.104)
bright=mat('cdd3dc',.25,.829)
socket=mat('0c1118',.497,.24)
steel=mat('555e66',.248,.84)
liner=mat('181d26',.87,.006)

def value(y):
    for first,second in zip(profile,profile[1:]):
        if y<=second[0]:
            t=remap(y,first[0],second[0])
            return [lerp(first[i],second[i],t) for i in range(1,4)]
    return profile[-1][1:]

def build(o,index,dx,eye):
    start=len(o.f)
    white,colour,trim,tint,belt=colours[index]
    shell=mat(white,.247,.238)
    paint=mat(colour,.223,.33)
    ribbon=mat(trim,.275,.32)
    shield=mat(tint,.069,.863)
    def point(a,y,lift=0):
        r,f,b=value(y)
        c=cos(a)
        rise=.052*smooth(remap(y,.016,-.126))*(1.-c)*.5
        front=lerp(b,f,.5+.5*c)
        # Close the gap beneath the cheek pads and flare the skirt.
        return Vector((dx+(r+lift)*sin(a),eye+y+rise,.014-(front+lift)*c))
    def direction(a):return (sin(a),0,-cos(a))
    def arc(lo,hi,n):return [lerp(lo,hi,i/n) for i in range(n+1)]
    n=64
    rows=[[point(j*tau/n,y) for j in range(n)] for y,*_ in profile]
    o.patch(rows,lambda i,j:liner if i<2 else seal if i<4 else ribbon if i==5 else shell,
            lambda i,j:direction(tau*(j+.5)/n),wrap=True)
    o.panel(rows[-1],shell,(0,1,0))
    o.panel(rows[0],liner,(0,-1,0))

    def band(a,b,lower,upper,depth,material,n=30,m=2):
        angles=arc(a,b,n)
        path=[[point(t,lerp(lower(t),upper(t),j/m),depth) for t in angles] for j in range(m+1)]
        o.patch(path,material,lambda i,j:direction(angles[j]))
    # Two colours sweep from under the visor hinges, across the ears
    # and round the nape. Each suit has its own band angle.
    for sign in (-1,1):
        def line(a):
            t=remap(abs(a),1.402,pi)
            z=smooth(remap(t,.08,.705))
            return .022+.054*z-.022*smooth(remap(t,.63,1))+.017*sin(4*t+index)*sin(pi*t)
        def cut(a):
            return -.031+.069*smooth(remap(abs(a),1.61,2.72))-.023*smooth(remap(abs(a),2.647,3.14))
        band(1.38*sign,pi*sign,cut,line,.00128,paint,37,8)
        band(1.391*sign,pi*sign,lambda a:line(a)+.0041,lambda a:line(a)+.0101,.00116,ribbon,42)
        band(.765*sign,pi*sign,lambda a:cut(a)-.02,lambda a:cut(a)-.014,.00133,ribbon,44)
        band(.919*sign,pi*sign,lambda a:cut(a)-.031,lambda a:cut(a)-.029,.00141,paint,44)
    # Sloped eye port. The elastomer gasket is slightly wider than the
    # optical surface and the visor carries a separate clear rolled edge.
    def lower(a):
        k=abs(a)/1.603
        return -.048+.023*k*k+.024*k**8
    def upper(a):
        k=abs(a)/1.603
        return .047-.016*k*k+.008*k**7
    band(-1.624,1.624,lambda a:lower(a)-.0048,lambda a:upper(a)+.004,.0041,seal,58,10)
    band(-1.604,1.604,lower,upper,.0078,shield,64,12)
    band(-1.602,1.602,lambda a:upper(a)-.0097,upper,.00824,carbon,59)
    band(-1.58,1.58,lambda a:upper(a)-.011,lambda a:upper(a)-.0099,.00831,ribbon,56,1)
    for fun in (lower,upper):
        o.pipe([point(a,fun(a),.0071) for a in arc(-1.6,1.6,55)],.0011,steel,5)
    # Three recessed chin ports in the recess under the visor seal.
    for j in (-1,0,1):
        mid=j*.294
        for inset,height,d,m in [(.124,.0054,.0013,carbon),(.109,.0031,.0022,socket)]:
            angles=arc(mid-inset,mid+inset,14)
            def slot(a,k):
                h=height*(.064+.936*max(0.,1-(abs(a-mid)/inset)**6)**.5)
                return point(a,-.067+.026*abs(a)**2+k*h,d)
            pads=[[slot(a,k) for a in angles] for k in (-1,0,1)]
            o.patch(pads,m,lambda i,k:direction(angles[k]))
            if m==carbon:o.pipe(pads[0],.00071,steel,5)
        for k in (-1,0,1):
            a=mid+k*.044
            o.rod(point(a,-.069+.026*abs(a)**2,.0021),point(a,-.065+.026*abs(a)**2,.0021),.00056,steel,5)
    # Original crest is painted directly across the front brow curvature.
    def logo(u,v):return point(u,.083+v,.00198)
    ring=[logo(.227*cos(a),.0128*sin(a)) for a in arc(0,tau,38)]
    o.pipe(ring,.00104,paint,6)
    for x0,x1 in [(-.153,-.094),(-.071,-.012)]:
        o.panel([logo(x0-.036,-.008),logo(x1-.036,-.008),logo(x1+.031,.008),logo(x0+.031,.008)],ribbon,(0,.45,-1))
    o.panel([logo(.007,.0007),logo(.098,.0087),logo(.178,.0087),logo(.081,0),
             logo(.142,-.008),logo(.058,-.008)],paint,(0,.41,-1))

    for s in (-1,1):
        # The silver pivot and the smaller visor limiter have individual
        # washers. The head of each screw has a recessed hexagonal drive.
        def fitting(a,y,r,protrusion):
            d=Vector(direction(s*a)).normalized()
            base=point(s*a,y,.0001)
            end=base+d*protrusion
            steps=[(0,r*.87),(.002,r),(protrusion-.002,r),(protrusion,r*.855),
                   (protrusion,r*.714),(protrusion-.001,r*.669)]
            o.profile(base,d,steps,lambda i,j:carbon if i<4 else steel,22)
            o.rod(end-d*.002,end+d*.00024,r*.636,bright,18,r*.561)
            o.rod(end+d*.00023,end+d*.00066,r*.276,socket,6,r*.211)
            o.rod(end+d*.00064,end+d*.0007,r*.101,steel,6)
        fitting(1.559,.017,.0137,.0148)
        fitting(1.233,.016,.0078,.0123)
        fitting(1.337,-.022,.0049,.004)
        fitting(2.059,-.078,.0114,.0056)
        o.pipe([point(s*t,.014-.137*(1.231-t),.0108) for t in arc(1.147,1.232,7)],.003,carbon,8)
        # Locking tab, spring release, and moulded teardrop-shaped cheeks.
        fitting(.807,-.055,.0071,.0061)
        o.pipe([point(s*t,-.055-.004*sin((t-.602)*14),.0056) for t in arc(.602,.807,8)],.00353,carbon,8)
        o.rod(point(s*.783,-.051,.0048),point(s*.788,-.041,.0093),.0041,steel,8)
        path=[point(s*t,-.1+.037*smooth(remap(t,.922,1.625)),.0016) for t in arc(.671,1.91,26)]
        o.pipe(path,.0014,paint,5)
        # Channel each crown vent along the curvature of the shell. At
        # the mouth the raised lip bridges a recessed dark rectangle.
        def scoop(a0,y0,length,da):
            grid=[]
            for k in range(9):
                t=k/8
                row=[]
                for j in range(11):
                    u=j/5-1
                    a=s*(a0+u*da*(1.-.28*t))
                    y=y0+t*length
                    p=point(a,y,.00063)
                    normal=Vector((sin(a),1.28,-cos(a))).normalized()
                    row.append(p+normal*(1-u**4)*(.0068+.0021*sin(pi*t))*(1-t**2))
                grid.append(row)
            o.patch(grid,lambda i,j:paint if i==0 or j in (0,9) else shell,(s*.5,1,0))
            bottom=[point(s*(a0+(i/5-1)*da),y0-.00048,.00074) for i in range(11)]
            o.patch([bottom,grid[0]],socket,(0,0,-cos(a0)))
            o.pipe(grid[0],.00076,carbon,5)
            for i in (3,5,7):o.rod(bottom[i],grid[0][i],.00072,steel,6)
        scoop(.546,.099,.024,.154)
        scoop(2.69,.089,.037,.217)
    for i in range(start,len(o.f)):
        o.m[i]=o.m[i]._replace(kind=100)
        o.uv[i]=[(dx,eye)]*len(o.f[i])
    return mat(belt,.669,.011)



def suit(o,spec,dx,eye,web):
    from sleeves import rig
    # The centre section is measured from the same two shoulder pivots
    # that the sleeve IK uses. This keeps a tall sedan and a low coupe in
    # their own driving positions, including a left-hand steering column.
    _,ry,rz=rig['shoulder']
    ct,st=cos(rig['tilt']),sin(rig['tilt'])
    Y=spec['seat']['y']+.013-rig['drop']+ct*ry+st*rz
    Z=spec['seat']['z']-rig['forward']+ct*rz-st*ry
    cloth=mat('252a3b',.827,.014)
    side=mat('303446',.813,.022)
    tape=mat('151823',.735)
    border=mat('7c8790',.683,.054)
    braid=mat('d8d5c0',.648,.03)
    def p(x,y,z):return (dx+x,Y+y,Z+z)
    # Height, half width, distance forward from the shoulder, back.
    torso=[(-.473,.142,.114,.044),(-.435,.164,.126,.06),
        (-.392,.164,.136,.066),(-.353,.156,.123,.076),
        (-.326,.148,.118,.083),(-.314,.151,.124,.084),(-.293,.154,.119,.086),
        (-.28,.158,.125,.087),(-.261,.158,.127,.094),
        (-.24,.151,.126,.09),(-.211,.153,.122,.099),(-.188,.16,.13,.101),
        (-.149,.174,.135,.11),(-.093,.195,.137,.123),(-.055,.204,.134,.128),
        (-.022,.208,.12,.132),(.009,.208,.111,.124),(.028,.198,.101,.111),
        (.043,.18,.086,.101),(.055,.148,.081,.091),(.062,.119,.077,.083),
        (.067,.092,.069,.07)]
    def size(y):
        for a,b in zip(torso,torso[1:]):
            if y<=b[0]:
                u=remap(y,a[0],b[0])
                return [lerp(a[i],b[i],u) for i in range(1,4)]
        return torso[-1][1:]
    def chest(x,y):
        width,near,back=size(y)
        return .5*(back-near)-.5*(back+near)*max(0.,1-(x/width)**2)**.5
    shape=[]
    for y,width,front,back in torso:
        shape.append([p(width*sin(j*tau/42),y,.5*((back-front)-(back+front)*cos(j*tau/42)))
                       for j in range(42)])
    o.patch(shape,lambda i,j:side if .213<abs(cos((j+.5)*tau/42))<.513 else cloth,
            lambda i,j:(sin((j+.5)*tau/42),0,-cos((j+.5)*tau/42)),wrap=True)
    o.panel(shape[-1],cloth,(0,1,0))
    # Raised cotton collar and balaclava. Adjust the neck to suit the roof.
    collar=[(-.049,.091),(.003,.094),(.034,.097),(.061,.093),(.066,.091),(.071,.089),(.071,.081)]
    o.profile(p(0,0,-.019),(0,1,0),collar,lambda i,j:braid if i==3 else tape if i==4 else cloth,36)
    o.profile(p(0,0,-.021),(0,1,0),[(.025,.082),(.051,.077),(.062,.078),(.079,.074),
        (.091,.079),(.101,.073),(.113,.078),(max(.119,eye-Y-.04),.073)],liner,29)
    o.pipe([p(0,y,-front-.001) for y,_,front,_ in torso[1:19]],.005,tape)
    o.pipe([p(0,y,-front-.005) for y,_,front,_ in torso[1:19]],.00166,steel,5)
    for s in (-1,1):
        # The lap buckle sits just above the driver's hips. Above that,
        # the webbing follows each section of the finished suit.
        def station(y):return .046+.069*smooth(remap(y,-.354,.039))
        def webPoint(y,u=0,lift=0):
            x=station(y)+u*.026
            return p(x*s,y,chest(x,y)-.0046-.0012*(1-u*u)-lift)
        cuts=sorted(set([y for y,*_ in torso if -.338<=y<=.052]+[-.337,-.117,-.097,-.075,-.067,-.015,.046]))
        offsets=(-1.,-.934,-.859,0,.859,.934,1.)
        path=[[webPoint(y,t) for t in offsets] for y in cuts]
        for y,z,x in [(.056,-.044,.114),(.068,-.022,.113),(.069,.012,.113),
                      (.061,.046,.112),(.047,.091,.104),(.034,.152,.101),(.031,.184,.093)]:
            path.append([p(s*(x+t*.026),y-.006*t,z) for t in offsets])
        o.patch(path,lambda i,j:border if j in (0,5) else web,
                lambda i,j:(s*.43,0,-1) if i<len(cuts) else (0,1,0))
        for j in (1,-2):o.pipe([row[j] for row in path],.00078,braid,4)
        for bar in (-1,1):
            o.pipe([webPoint(-.138+j*.015,bar,.004) for j in range(5)],.0038,steel,7)
            o.pipe([webPoint(-.108+.026*bar,k/5,.004) for k in range(-5,6)],.0035,bright,7)
        a=webPoint(-.111,0,.012)
        o.box(a,(.045,.017,.008),bright,(.013,-s*.342,0),.0016)
        o.box(webPoint(-.111,0,.017),(.032,.012,.004),web,(.013,-s*.342,0),.0015)
        o.box(webPoint(-.174,0,.003),(.041,.024,.005),braid,(.09,-s*.33,0),.001)
        for j in range(4):o.box(webPoint(-.174,.287*(j-1.5),.006),(.003,.015,.002),seal,(.087,-s*.33,-.22))
        # Shoulder reinforcement follows the crease above the arm.
        for i,m in enumerate((border,tape,braid)):
            x=.148+.004*i
            seam=[p(x*s,y,chest(x,y)-.0019) for y in [-.183,-.149,-.093,-.055,-.022,.009,.025,.043]]
            o.pipe(seam,.0014,m,5)
        belt=[(.021,-.335,-.14),(.083,-.344,-.131),(.145,-.361,-.111),
               (.183,-.369,-.068),(.201,-.376,-.004),(.215,-.393,.072)]
        o.patch([[p(s*x,y+off,z) for off in (-.024,.024)] for x,y,z in belt],web,(s,0,-.52))
        o.box(p(.042*s,-.338,-.142),(.044,.039,.016),steel,bevel=.004)
    o.rod(p(0,-.337,-.164),p(0,-.337,-.111),.041,carbon,24,.036)
    o.rod(p(0,-.337,-.169),p(0,-.337,-.164),.035,steel,26)
    o.box(p(0,-.337,-.175),(.052,.016,.016),web,(0,0,.238),.003)
    o.rod(p(0,-.337,-.188),p(0,-.337,-.184),.008,bright,14)
