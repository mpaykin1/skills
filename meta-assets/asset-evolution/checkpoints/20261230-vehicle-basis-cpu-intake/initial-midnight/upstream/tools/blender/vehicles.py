"""Original lofts for seven Japanese road cars. All dimensions are in metres."""
from mesh import *
import helmet, saloon, seats, bodywork, quarters, tails, lettering, running_gear, fascia
import wipers, popups, lamps, door_mirrors, coachwork
from rolling import wheel,caliper
from bisect import bisect_right
from math import acos
black=mat(0x12151a,.38,.19)
trim=mat(0x25272a,.5,.21)
rubber=mat(0x232327,.83)
shadow=mat(0x08090c,.85)
smoke=mat(0x1e1821,.15,.41)
chrome=mat(0xe1dfd9,.21,.95)
steel=mat(0x94949a,.37,.74)
alloy=mat(0xb7b7b2,.29,.83)
glass=mat(0x142332,.13,.25,2)
rearGlass=mat(0x1d2831,.14,.18,2)
stop=mat(0x9d1017,.24,.15,3,.092)
highStop=mat(0x790918,.157,.209,92)
red=mat(0x840e13,.2,.18,4,.087)
amber=mat(0xf07b13,.22,.29,4,.035)
white=mat(0xbec1b4,.21,.45)
clearLens=mat(0x939a9e,.048,.138,63)
tintLens=mat(0x241219,.073,.073,63)
reverseLamp=mat(0xd2cbc2,.193,.483,75,.025)
reflectorLens=mat(0xd7dad5,.154,.509,76,.531)
head=mat(0xffeed3,.14,.42,5,1.18)
reflector=mat(0xf1dbc5,.22,.36)
exhaust=mat(0x66635c,.33,.9)

def spline(values,s):
    x=clamp(s)*(len(values)-1)
    i=min(len(values)-2,int(x))
    t=x-i
    a,b,c,d=[values[min(len(values)-1,max(0,i+j))] for j in (-1,0,1,2)]
    return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)))

# Cowl, roof, backlight, cabin width, roof crown, waist heights, taper at each end.
shape={
 'ae86':(.288,.437,.61,.9,.80,.031,[.59,.665,.736,.782,.805,.824,.838,.866,.862],.86,.90),
 'fd':  (.315,.455,.566,.867,.713,.058,[.515,.637,.737,.752,.73,.746,.83,.854,.811],.717,.805),
 'r32': (.303,.471,.623,.822,.772,.041,[.652,.720,.79,.815,.843,.86,.886,.91,.888],.85,.86),
 'evo': (.255,.411,.645,.809,.793,.046,[.690,.734,.787,.822,.83,.878,.914,.943,.915],.81,.88),
 'nsx': (.217,.413,.546,.821,.75,.048,[.474,.583,.706,.709,.703,.741,.784,.81,.781],.783,.882),
 's15': (.318,.482,.616,.81,.764,.051,[.584,.676,.756,.805,.815,.848,.882,.896,.855],.74,.82),
 'supra':(.311,.469,.585,.89,.768,.064,[.557,.691,.775,.799,.812,.846,.905,.903,.85],.71,.795),
}

def body(spec,index):
    o=Model()
    name=spec['id']
    ae=name=='ae86';fd=name=='fd';gtr=name=='r32';nsx=name=='nsx';evo=name=='evo'
    s15=name=='s15';supra=name=='supra'
    angular=ae or gtr or evo
    paint=mat(spec['paint'],.207,.397,1)
    dark=mat(0x17191d,.29,.4)
    skirt=dark if ae else paint
    length=spec['length']; half=length/2; w=spec['width']/2; h=spec['height']
    axle=spec['wheelbase']/2;r=spec['radius'];arch=r+.045
    cowl,wind,roof,back,cabin,crown,heights,nose,tail=shape[name]
    def z(t):return t*length-half
    def t(z):return z/length+.5
    def archDist(p):return abs(abs(p)-axle)
    def line(p):return spline(heights,t(p))
    def roundoff(p):
        return w*(1-(nose if p<0 else tail))*(.745 if angular else .887)
    def spread(p):
        # Elliptic quarter panels, with a vertical tangent where each returns
        # into the closing panel. Do not narrow the full lamp panel to a point.
        radius=roundoff(p)
        u=clamp(1-(half-abs(p))/radius)
        waist=(.017 if angular else .043)*smooth(remap(archDist(p),.2,1))
        return w*(1-waist)-radius*(1-sqrt(max(0,1-u*u)))
    def swell(p):return smooth(remap(archDist(p),.56,.16))
    def edge(p):return spread(p)-(.058 if angular else .117)
    def floor(p):
        d=archDist(p)
        if d<=arch:return r+sqrt(max(0,arch*arch-d*d))
        if d<arch+.03:return lerp(r,.165,remap(d,arch,arch+.03))
        return .165+.036*smooth(remap(abs(p),axle+.28,half))
    def shoulder(p):return line(p)-(.052 if angular else .093)+swell(p)*(.044 if not angular else .012)
    duct=quarters.AirDuct(name) if name in quarters.profiles else None
    def side(p,q):
        top=shoulder(p)
        v=clamp((top-q)/max(.22,top-.155))
        # A soft convex shoulder gathers the brighter reflections above the
        # door crease. The rocker panels turn down to face the road.
        profile=(0,.013,.019,.02,.016,.009,.005,.009,.008,-.003,-.017,-.037)
        curve=spline(profile,v)
        bulge=spread(p)+curve*(.707 if angular else 1)
        if gtr:bulge+=.014*swell(p)*smooth(remap(v,.74,.11))
        if ae or evo or gtr:
            bulge+=.008*smooth(remap(q,.415,.447))-.006*smooth(remap(q,.471,.489))
        return bulge
    ymax=.48 if ae else .485 if fd or gtr or s15 else .507 if evo else .464
    def deck(p,k):
        value=line(p)+.016*(1-k*k)+swell(p)*(.006 if angular else .046)*k**3
        if p>=z(cowl):return value
        # Crown the wings above the struts, drawing the bonnet surface in
        # on each side of the raised centre pressing.
        along=remap(p,-half,z(cowl))
        across=k-.033*along
        if evo:
            relief=(0,.001,.007,.01,.01,.007,.001,-.009,-.011,.001,.008,.009,.003)
        elif ae or gtr:
            relief=(0,.001,.002,.003,.005,.005,.004,.002,0,-.004,-.006,.002,.002)
        elif nsx:
            relief=(.009,.008,.005,.002,-.003,-.006,-.012,-.017,-.02,-.017,0,.012,.016)
        elif fd:
            relief=(.006,.006,.005,.001,-.002,-.006,-.014,-.016,-.011,.002,.019,.028,.02)
        else:
            relief=(.012,.012,.01,.007,.002,-.004,-.011,-.014,-.011,.002,.013,.017,.009)
        pressing=spline(relief,across)
        return value+pressing*smooth(remap(along,.065,.391))*smooth(remap(along,1,.831))
    def return_amount(p,y):
        return smooth(remap(abs(p),axle+arch+.026,axle+arch+.074))*smooth(remap(y,ymax-.003,ymax-.063))
    # The lower edges of the side panels follow circular fender openings.
    samples=set([z(i/72) for i in range(73)]+[z(i) for i in (cowl,wind,roof,back,.018,.982)])
    for s in (-1,1):
        samples.update([s*(half-roundoff(s)*(1-sin(i*pi/30))) for i in range(15)])
    for wheelz in (-axle,axle):
        for i in range(33):samples.add(wheelz-arch*cos(pi*i/32))
        for s in (-1,1):samples.update((wheelz+s*(arch+.008),wheelz+s*(arch+.031)))
    if duct:
        for p in duct.cuts():
            if min(abs(p-v) for v in samples)>.00081:samples.add(p)
    samples=sorted(samples)
    for sign in (-1,1):
        upper=[];flanks=[]
        for p in samples:
            bottom=floor(p)
            b=max(shoulder(p),bottom+.027)
            # The shoulder and flank share the same point, including
            # the broader wings on the Skyline and the belt pressing.
            a=side(p,b)
            keys=(0,.085,.167,.254,.33,.391,.457,.532,.596,.65,.712,.751,.793,.83,.871,.908,.948,.977,1)
            ring=[(sign*edge(p)*k,deck(p,k),p) for k in keys]
            ring.extend([(sign*lerp(edge(p),a,.6),lerp(deck(p,1),b,.19),p),
                         (sign*(a-.008),lerp(deck(p,1),b,.57),p),(sign*a,b,p)])
            upper.append(ring)
            flank=[]
            levels=(0,.07,.145,.241,.32,.369,.439,.48,.5,.52,.57,.628,.73,.812,.91,.967,1)
            def level(k):
                split=clamp(.456,bottom+.005,b-.005)
                y=(lerp(b,split,k*2) if k<=.5 else lerp(split,bottom,2*k-1)) if ae else lerp(b,bottom,k)
                return k,y,0
            sections=duct.section(p,bottom,b) if duct else map(level,levels)
            for k,y,indent in sections:
                x=side(p,y)+swell(p)*.009*k+indent
                if k==1:x-=.016
                # Recess the sill backing behind the wrap-around bumper.
                flange=return_amount(p,y)
                wrap=max(0,(half-abs(p))/roundoff(p))
                x-=.054*flange
                flank.append((sign*x,y,p-(.049 if p>0 else -.049)*flange*max(0,1-wrap)**2))
            flanks.append(flank)
        # Drop the deck below the glass so seats and the parcel shelf sit inside.
        exposed=[i for i,p in enumerate(samples) if p<=z(cowl)]
        aft=[i for i,p in enumerate(samples) if p>=z(back)]
        o.patch([upper[i] for i in exposed],paint,(0,1,0))
        o.patch([upper[i] for i in aft],paint,(0,1,0))
        o.patch([upper[i][len(keys)-1:] for i in range(exposed[-1],aft[0]+1)],paint,(0,1,0))
        o.patch([[(sign*(edge(p)+.01),line(p),p),(sign*(edge(p)-.017),line(p)-.06,p),(sign*(edge(p)-.041),.34,p)] for p in samples[exposed[-1]:aft[0]+1]],trim,(-sign,0,0))
        def skinFinish(i,j):
            if duct:return duct.finish((samples[i]+samples[i+1])/2,j,paint)
            return skirt if ae and j>=8 and archDist(samples[i])>arch-.018 else paint
        o.patch(flanks,skinFinish,(sign,0,0))
        o.patch([[(sign*side(p,floor(p)),floor(p),p),(sign*(w-.29),floor(p)-.014,p)] for p in samples if p<half-.158],shadow,(0,-1,0))
        for wz in (-axle,axle):
            coachwork.wheelhouse(o,sign,wz,r,arch,side,paint,ae)
            coachwork.inner_tub(o,sign,w-.289,wz,r,arch)
        # Sills, door cut lines, handles and the bright crease below the belt.
        outer=w-(.033 if angular else .05)
        o.box((sign*outer,.195,0),(.089,.105,axle*2-arch*2-.058),skirt,bevel=.022)
        o.box((sign*(outer+.002),.145,0),(.091,.023,axle*2-arch*2-.019),trim,bevel=.008)
        # Trace one continuous gap around each opening. The second Evo door
        # follows its rear arch and shares the upright seam with the front door.
        left=.305 if not nsx else .304
        if fd:left=.351
        right=.629 if ae else .521 if evo else .587 if nsx or supra else .631 if fd else .617
        # Sample the actual stamped flank, including the additional flare at
        # each wheel opening. Straight cuts can dip below the curved sheet.
        def skin(p,y):
            i=max(1,min(len(samples)-1,bisect_right(samples,p)))
            def along(j):
                v=flanks[j]
                for a,b in zip(v,v[1:]):
                    if b[1]<=y:
                        return sign*lerp(a[0],b[0],remap(y,a[1],b[1]))
                return sign*v[-1][0]
            return lerp(along(i-1),along(i),remap(p,samples[i-1],samples[i]))
        def rollOff(tt):
            # Carry the shut line across the rolled shoulder right up to
            # the belt seal, hugging the cross section of the sheet metal.
            p=z(tt)
            i=max(1,min(len(samples)-1,bisect_right(samples,p)))
            f=remap(p,samples[i-1],samples[i])
            path=[blend(a,b,f) for a,b in zip(upper[i-1][-4:],upper[i][-4:])][::-1]
            path=[(x+.00164*sign,y+.00235,p) for x,y,_ in path]
            path[-1]=(sign*(edge(p)+.023),line(p)+.001,p)
            if abs(p-z(cowl))<.058 or t(p)<cowl:
                path[-1]=(sign*edge(p)*.846,deck(p,.846)+.00176,p)
            else:path.append((sign*(edge(p)+.021),line(p)+.013,p))
            return path[1:]
        def crack(tt,q):
            p=z(tt)
            y=lerp(shoulder(p),max(.215,floor(p)+.021),q)
            face=skin(p,y)
            if y<.245:face=max(outer+.044,face)
            return (sign*(face+.0016),y,p)
        pieces=[(left+.002,0),(left,.173),(left-.003,.54),(left,.863),(left+.007,.951),(left+.016,.985)]
        pieces.extend([(lerp(left+.016,right-.025,i/16),.985) for i in range(1,17)])
        for tt,depth in ([(right-.005,.986),(right,.913),(right,.82),(right,.62),(right,.41),(right,.22),(right,0)]
                     if evo else [(right-.016,.969),(right-.009,.919),(right-.005,.784),(right-.001,.422),(right,0)]):
            pieces.append((tt,depth))
        joint=rollOff(left+.002)[::-1]
        for a,b in zip(pieces,pieces[1:]):
            count=max(1,int(abs(a[1]-b[1])*53+abs(a[0]-b[0])*151))
            joint.extend(crack(*blend(a,b,j/count)) for j in range(count))
        joint.append(crack(*pieces[-1]))
        joint.extend(rollOff(right))
        o.pipe(joint,.00244,mat(0x18191d,.636,.158),6)
        rearGap=[]
        if evo:
            # The rear door starts at the corner of the driver's door. Its
            # trailing edge follows a concentric arc above the wheel flare.
            low=crack(right-.005,.986)
            start=low[2]
            hinge=axle-arch-.087
            run=arch+.061
            for i in range(19):
                p0=lerp(start,hinge,i/18)
                rearGap.append(crack(t(p0),.986))
            def seam(p0,h):
                x=skin(p0,h)
                if h<.245:x=max(x,outer+.044)
                return (sign*(x+.00163),h,p0)
            for i in range(1,9):
                u=i/8
                rearGap.append(seam(lerp(hinge,axle-run,smooth(u)),lerp(rearGap[18][1],r,u)))
            high=z(.731)
            theta=acos((axle-high)/run)
            for i in range(1,32):
                angle=theta*i/31
                p0=axle-run*cos(angle)
                y=r+run*sin(angle)
                rearGap.append(seam(p0,y))
            y0=rearGap[-1][1]
            for i in range(1,16):
                rearGap.append(seam(high,lerp(y0,shoulder(high),i/15)))
            rearGap.extend(rollOff(.731))
            o.pipe(rearGap,.00252,shadow,6)
        if ae or evo or gtr:
            split=[]
            for contour in (joint,rearGap):
                for a0,b0 in zip(contour,contour[1:]):
                    if min(a0[1],b0[1])<.461<=max(a0[1],b0[1]):
                        split.append(lerp(a0[2],b0[2],remap(.461,a0[1],b0[1])))
            coachwork.belt(o,name,sign,paint,skin,half,axle,r,arch,sorted(split))
        if not fd and not nsx:
            for hp in ([z(.493),z(.699)] if evo else [z(right-.034)]):
                hy=(.717+.022*hp) if evo else shoulder(hp)-.07
                coachwork.pull(o,name,sign,skin,hp,hy,paint,not evo or hp<0)
        hp=z(left)-(.098 if fd else .069)
        lampY=shoulder(hp)-(.077 if fd else .106 if ae else .144 if evo else .119)
        safe=r+sqrt(max(0,(arch+.057)**2-max(0,hp+axle-.032)**2))
        coachwork.indicator(o,name,sign,skin,hp,max(lampY,safe),amber,clearLens)
        if duct:duct.fins(o,sign,shoulder,skin)
        if sign==(1 if ae or evo or gtr else -1):
            p=z(.852);y=shoulder(p)-.074
            outline=[]
            for i in range(49):
                a=i*tau/48
                def shapeAt(k):
                    return (-1 if k<0 else 1)*abs(k)**(.292 if ae or evo else 1.)
                zz=p+shapeAt(cos(a))*(.084 if evo or fd else .069)
                yy=y+shapeAt(sin(a))*.064
                outline.append((sign*(skin(zz,yy)+.0017),yy,zz))
            o.pipe(outline,.0022,shadow,6)
    running_gear.floor_pan(o,spec)
    # Continuous roof, windscreen, rear glass and the sheet metal around the quarter lights.
    def glassY(tt):
        if angular:
            # The windscreen and rear light run nearly straight. Blend them
            # tangentially into a low, continuous arch across the roof.
            radius=.058 if ae else .126 if gtr else .119
            k=(tt-wind)/(roof-wind)
            y=h-crown+.013-.056*(k-.5)**2
            if k<.5:
                f=(tt-cowl)/(wind-cowl)
                plane=lerp(line(z(cowl))-.008,h-crown,f)+sin(pi*f)*(.01 if ae else .032)
            else:
                f=(back-tt)/(back-roof)
                plane=lerp(line(z(back))+.003,h-crown,f)+sin(pi*f)*(.013 if ae else .029)
            return min(y,plane)-radius*.25*max(0,1-abs(y-plane)/radius)**2
        if tt<wind:
            k=remap(tt,cowl,wind)
            return lerp(line(z(cowl))-.008,h-crown,k)+sin(pi*k)*(.018 if angular else .072)
        if tt>roof:
            k=remap(tt,roof,back)
            return lerp(h-crown,line(z(back))+.003,k)+sin(pi*k)*(.02 if angular else .058)
        return h-crown+sin(pi*remap(tt,wind,roof))*(.013 if angular else .021)
    def glassW(tt):
        k=remap(glassY(tt),line(z(tt)),h-crown)
        return w*lerp(.859 if fd else .89,cabin,k)
    def crownPos(tt,u):
        p=z(tt)
        k=clamp(min(remap(tt,cowl,wind),remap(tt,back,roof)))
        bend=lerp(-.026 if angular else -.068,.044 if angular else .104,
                  smooth(remap(tt,wind-.009,roof+.036)))
        cap=max(0.,1.-u*u)**(.93 if angular else .81)
        return (glassW(tt)*u,glassY(tt)+(crown-.013)*cap+.004*k,p+bend*cap)
    cuts=[]
    for start,end,n in ((cowl,wind,32),(wind,roof,19),(roof,back,35)):
        cuts.extend([lerp(start,end,i/n) for i in range(n)])
    cuts.append(back)
    def roofMat(i,j):
        tt=(cuts[i]+cuts[i+1])/2
        side=abs((ks[j]+ks[j+1])*.5)
        if fd and tt>.59 and side>.92:
            return rearGlass if .626<tt<.839 else black
        if side>.957:return black if nsx else paint
        if wind<=tt<=roof:return black if nsx else paint
        if side>.92 or min(abs(tt-u) for u in (cowl,wind,roof,back))<.0096:return black
        return glass if tt<wind else rearGlass
    ks=sorted(set([i*.05 for i in range(-18,19)]+[1,-1,.982,-.982,.957,-.957,.92,-.92]))
    chart=[[(u,remap(tt,cowl,wind) if tt<=wind else 2.+remap(tt,roof,back)) for u in ks] for tt in cuts]
    o.patch([[crownPos(tt,u) for u in ks] for tt in cuts],roofMat,(0,1,0),uv=chart)
    def seal(tt,u,lift):
        x,y,p=crownPos(tt,u)
        return x,y+lift*.733,p+(-1 if tt<wind else 1)*lift*.666
    for edgeT in [cowl+.009,wind-.009,roof+.009,back-.009]:
        o.pipe([seal(edgeT,u,.0017) for u in ks if abs(u)<=.944],.0052,black,6)
    # Screen-printed heating elements use the curved rear pane's UVs.
    # Only the bus bars at the edges are thick enough to need a solid.
    for sign in (-1,1):
        if not fd:
            o.pipe([seal(lerp(roof+.017,back-.018,i/24),sign*.903,.0015) for i in range(25)],.0022,trim,5)
    # Longitudinal sections keep the window gasket a constant distance from the
    # stamped roof edge. The lower line, quarter-light and rear post have individual profiles.
    qstart,qend,rail,upturn,pillar,pillar_width={
        'ae86':(.627,.819,.022,.029,.628,.044),
        'fd':(.561,.66,.028,.087,.632,.043),
        'r32':(.619,.748,.025,.041,.619,.032),
        'evo':(.644,.741,.034,.039,.522,.054),
        'nsx':(.554,.665,.026,.096,.566,.034),
        's15':(.625,.752,.032,.066,.613,.032),
        'supra':(.575,.739,.032,.044,.58,.023)
    }[name]
    for s in (-1,1):
        def sideGlass(tt,v,offset=0):
            p=z(tt)
            low=line(p)-.012
            x=lerp(edge(p)+.022,glassW(tt),v)
            return (s*(x+.017*sin(pi*v)+offset),lerp(low,crownPos(tt,s)[1],v),p)
        def windowProfile(tt):
            a=glassY(tt)
            low=line(z(tt))-.012
            span=max(.002,a-low)
            rise=remap(tt,pillar,qend)
            upper=remap(tt,qstart,qend)
            curve=(rise**2.71 if ae or evo else .28*rise+.72*rise*rise)
            base=(rail+upturn*curve)/span
            shoulder=.022/span if angular else .032/span
            # A steeper C pillar on the sedans. The FD's door glass curves into the latch.
            curveFactor=upper**(3.285 if fd else 2.13 if evo else 6.369 if ae else 2.731 if gtr else 3.926)
            cap=lerp(1-shoulder,base,curveFactor)
            opening=clamp((tt-cowl-.016)*165)
            if not ae:
                opening*=smooth(remap(tt,cowl+.015,cowl+.052))
                cap-=.022*abs(sin(upper*pi))
            b=clamp(base)
            top=lerp(b,clamp(cap,b,1),opening)
            gasket=min(.016/span,.45*(top-b))
            return [0,b,b+gasket,lerp(b,top,.204) if gasket<.204*(top-b) else b+gasket,
                lerp(b,top,.528),top-gasket,top,1]
        sections=sorted(set([cowl,wind,roof,back,qstart,qend,pillar,cowl+.016,cowl+.029]+
            [lerp(cowl,back,j/81) for j in range(82)]))
        def hatch(tt):
            # The rotary coupe's rear screen turns down to the tops of the
            # rear fenders. Its curved base sweeps back into the tail.
            u=smooth(remap(tt,.604,.743))*smooth(remap(tt,.855,.778))
            return 1-.798*u
        def sidePanel(tt):
            profile=windowProfile(tt)
            if fd:
                frame=hatch(tt)
                if tt>=qend:profile[1:7]=[frame*k/7 for k in range(1,7)]
                frame=max(profile[6],frame)
                profile[7:]=[frame,lerp(frame,1,.149),1]
            # Close the window channel as the two seals meet. Letting the
            # inset continue through a solid pillar folds the face onto itself.
            inset=lerp(.001,-.0053,smooth(remap(profile[6]-profile[1],0,.18)))
            if fd and tt>=qend:inset=.001
            return [sideGlass(tt,v,.001 if k in (1,6,7) else inset if 1<k<6 else 0)
                    for k,v in enumerate(profile)]
        def window(i,j):
            u=(sections[i]+sections[i+1])/2
            if fd and j>=7:return black if j==7 or u<.629 or u>.84 else rearGlass
            if j==0 or j==6:return black if nsx and (j==6 or u>pillar) else paint
            if u<cowl+.022 or u>=qend-.003:return black if nsx else paint
            if j==1 or j==5:return black
            if abs(u-pillar)<pillar_width/length:return paint if ae else black
            return glass
        # The door glass slides down its guides. Measure from the sloping
        # top edge so the whole pane travels the same distance, including
        # the small triangular opening at the foot of the A pillar.
        rows=[sidePanel(tt) for tt in sections]
        stroke=max(row[5][1]-row[2][1] for tt,row in zip(sections,rows) if tt<pillar)+.002
        uv=[]
        for tt,row in zip(sections,rows):
            uv.append([(-2-stroke,min(0.,(p[1]-row[5][1])/stroke)) if tt<=pillar and 2<=k<=5 else (0,0)
                       for k,p in enumerate(row)])
        start=len(o.f)
        o.patch(rows,window,(s,0,0),uv=uv)
        for i in range(start,len(o.f)):
            if o.m[i] is not glass:o.uv[i]=[(0.,0.)]*len(o.f[i])
        def rimLine(k,width,m):
            pts=[sideGlass(tt,windowProfile(tt)[k],.0038) for tt in sections if cowl+.016<=tt<=qend]
            o.pipe(pts,width,m,6)
        rimLine(1,.0092 if ae else .0077,trim)
        rimLine(6,.009 if angular else .007,black)
        o.pipe([crownPos(tt,s*.98) for tt in cuts if not fd or tt<=.598],.012 if angular else .009,black if nsx else paint,8)
        if fd:
            o.pipe([sideGlass(tt,hatch(tt),.006) for tt in sections if tt>=.596],.009,black,7)
        # The pillar leans slightly, and the rubber seals return into the window channel.
        for sideSign in (-1,1):
            pts=[]
            for i in range(17):
                t0=1-i/16
                tt=pillar+sideSign*(pillar_width*.5+.005)/length+(.001 if ae else .011)*(t0-.5)
                fractions=windowProfile(tt)
                pts.append(sideGlass(tt,lerp(fractions[1],fractions[6],t0),.0042))
            o.pipe(pts,.0082,black,6)
        if ae or evo or fd:
            fractions=windowProfile(pillar)
            rows=[]
            for j in range(11):
                u=j/10
                g=lerp(fractions[1],fractions[6],u)
                tt=pillar+(.001 if ae else .011)*(u-.5)
                rows.append([sideGlass(tt+f*pillar_width/length,g,.0056+.002*(1-abs(f))) for f in (-.5,-.375,0,.375,.5)])
            o.patch(rows,black if fd or evo else paint,(s,0,0))
        mp=z(cowl+.062)
        door_mirrors.build(o,name,s,w,mp,line(mp),paint,sideGlass,windowProfile,cowl)
        if nsx or fd:
            def paneSurface(p,y):
                tt=t(p)
                v=remap(y,line(p)-.012,crownPos(tt,s)[1])
                return s*sideGlass(tt,v)[0]
            coachwork.pillar_latch(o,s,fd,z(.642 if fd else .571),.901 if fd else .851,paneSurface)
    o.wipers=wipers.blades(spec,crownPos,cowl,wind)
    startSeam=popups.shut_line(name)/length if name in popups.sizes else .035
    for s in (-1,1):
        o.pipe([(s*edge(z(k))*.83,deck(z(k),.83)+.002,z(k)) for k in [lerp(startSeam,cowl,i/15) for i in range(16)]],.0037,black,4)
    if not nsx:
        def rear(t,lift):
            return seal(lerp(back-.027,back-.071,t),lerp(.026,-.714,t),lift)
        o.rod(seal(back-.015,.106,-.009),seal(back-.015,.106,.028),.021,trim,11,.013)
        o.pipe([seal(back-.015,.106,.024),seal(back-.02,-.048,.032),rear(.46,.038)],.009,black,6)
        o.pipe([rear(i/21,.0067) for i in range(22)],.0053,rubber,6)
        for j in [-1,1]:
            o.pipe([rear(.46,.034),rear(.46+j*.23,.025),rear(.46+j*.39,.012)],.0048,trim,5)
    # Dashboard, right-hand-drive cockpit, bolsters, head restraints and rear shelf.
    furniture=len(o.f)
    saloon.shell(o,spec,index,z(cowl),z(back),line)
    for s in (-1,1):
        seats.seat(o,spec,index,s)
    # Four concertina folds on the gaiter, cup and leather shift knob.
    shiftStart=len(o.v)
    o.box((0,.612,-.188),(.171,.048,.231),black,bevel=.014)
    o.box((0,.631,-.188),(.151,.014,.184),steel,bevel=.006)
    boot=len(o.f)
    o.profile((0,.635,-.188),(0,1,0),[(0,.074),(.009,.064),(.011,.053),
      (.017,.057),(.021,.046),(.026,.049),(.029,.034),(.035,.039),(.038,.017)],trim,19)
    o.rod((0,.667,-.188),(0,.688,-.188),.013,chrome,14)
    o.oval((0,.702,-.188),(.029,.034,.026),black,20,9)
    o.oval((0,.729,-.188),(.019,.009,.018),steel,18,8)
    for i in range(boot,len(o.f)):
        o.m[i]=o.m[i]._replace(kind=102)
        o.uv[i]=[(smooth(remap(o.v[j][1],.635,.692)),0) for j in o.f[i]]
    for i in range(shiftStart,len(o.v)):
        x,y,p=o.v[i]
        o.v[i]=(x,y+spec['seat']['y']-1.225,p+spec['seat']['z']-.08)
    saloon.controls(o,spec,index)
    o.box((0,h-.125,z(wind)+.028),(.214,.056,.036),black,bevel=.012)
    o.box((0,h-.125,z(wind)+.049),(.196,.045,.005),steel)
    o.pipe([(0,h-.015,z(wind)+.03),(0,h-.125,z(wind)+.02)],.01,black)
    for i in range(furniture,len(o.f)):
        if o.m[i].kind==0:o.m[i]=o.m[i]._replace(kind=214)
    # Driver, torso harness and helmet sit below the roof on each chassis.
    dx=.354 if not nsx else -.354
    suit_start=len(o.f)
    eyeY=min(spec['seat']['y'],h-.211)
    suit=mat(0x242934,.846)
    web=helmet.build(o,index,dx,eyeY)
    helmet.suit(o,spec,dx,eyeY,web)
    for ss in (-1,1):
        hip=spec['seat']['y']-.632
        o.rod((dx+ss*.093,hip,.038),(dx+ss*.096,hip-.034,-.362),.072,suit,14,.063)
        o.rod((dx+ss*.096,hip-.034,-.362),(dx+ss*.09,.213,-.671),.064,suit,14,.046)
    # Parked cars share the shell without retaining the driver.
    for j in range(suit_start,len(o.f)):
        if o.m[j].kind not in (100,101):o.m[j]=o.m[j]._replace(kind=150)
    # Loft each apron around its corner. The sectional seams are separate so
    # the sill and the bumper retain distinct specular highlights.
    f=line(-half);b=line(half)
    for s in (-1,1):
        p=s*half;sy=shoulder(p);top=line(p)
        core=side(p,sy)
        # Tangential closure follows the deck crown and both flanks. Keep the
        # painted portions in front of the end caps free of any box seams.
        rail=upper[0 if s<0 else -1]
        end=[]
        endSections=[(0,0,0),(.012,.004,.009),(.043,.016,.013),
                         (.102,.028,.014),(.191,.043,.011),(.338,.038,.007),
                         (.481,.031,.003),(.547,.022,.002),(.66,.014,0),(.815,0,0),(1,0,0)]
        if evo and s>0:
            endSections=[blend(a1,b1,i/11) for a1,b1 in zip(endSections,endSections[1:]) for i in range(11)]+[endSections[-1]]
        for v,drop,d in endSections:
            row=[]
            for x,y,pt in rail:
                k=x/core
                h0=lerp(y,.181,v)-drop*(1-k**14)
                fixed=side(p,h0)
                r0=x+(fixed-side(p,y))*k**3
                flange=return_amount(p,h0)
                depth=d*(1-k**8)-.049*flange
                if s<0:
                    # The upper closing panel turns back under the bumper
                    # and behind the matrix at the bottom of the air inlet.
                    depth-=.145*smooth(remap(h0,ymax+.004,ymax-.044))*(1.-smooth(remap(k,.731,.997)))
                else:
                    if evo:depth=bodywork.press(r0,h0,name,depth)
                    elif not ae:depth-=.093*smooth(remap(abs(r0),.42,.296))*smooth(remap(h0,ymax+.006,ymax-.038))
                row.append((r0-.054*flange*k**3,h0,p+s*depth))
            closing=[(-x,y,q) for x,y,q in row[:0:-1]]+row
            if s>0:closing=[(x,y,q-.174*bodywork.clear_outlet(x,y,name)) for x,y,q in closing]
            end.append(closing)
        coachwork.closing_panel(o,end,flanks[0 if s<0 else -1],paint,s)
        lower=.151 if evo else .167 if ae else .18 if fd or supra else .189
        sections=[
            (lower-.012,-.111,.864),(lower,-.003,.896),(lower+.028,.021,.931),
            (lower+.043,.012,.931),(lower+.053,.032,.943),
            (lerp(lower,ymax,.49),.048,.96),(ymax-.093,.051,.973),
            (ymax-.047,.047,.976),(ymax-.025,.036,.971),
            (ymax-.011,.016,.966),(ymax,-.005,.951),(ymax+.001,-.039,.917),
        ]
        rows=[]
        # Keep the swage line tangent to both wings. From the corner back
        # to the wheel cut, the moulding follows the change of section of
        # the quarter panel and rolls inward around a short fixing flange.
        offsets=(-.066,-.023,-.008,-.013,-.003,.008,.019,.017,.013,.008,.001,-.023)
        moulded=s>0 and (fd or s15 or supra or nsx)
        if moulded:
            sill=.542 if nsx else .593 if s15 else .582 if supra else .574
            # Mould the entire ledge beneath the lamps in one pass, with a
            # smooth turn at the top and a return under the lamp housings.
            sections=sections[:5]+[(.307,.048,1),(.391,.053,1),(.438,.053,1)]
            sections.extend([(sill-.082,.052,1),(sill-.058,.05,1),
                (sill-.041,.044,1),(sill-.029,.031,1),(sill-.023,.021,1),
                (sill-.012,.012,1),(sill-.003,.008,1),(sill,.006,1),(sill+.001,-.009,1)])
            offsets=offsets[:5]+(.008,.014,.014,.013,.011,.009,.008,.006,.005,.004,.002,-.009)
        radius=roundoff(p)
        cr=radius+(.022 if angular else .029)
        limit=axle+arch+.031
        def width_at(q,y,off):
            return side(q,y)+off+.007*swell(q)
        for j,(y,d,width) in enumerate(sections):
            off=offsets[j]
            corner=s*(half+d-cr)
            ar=width_at(corner,y,off)
            pts=[(ar-cr+cr*sin(i*pi/20),y,p+s*(d-cr*(1-cos(i*pi/20)))) for i in range(11)]
            mid=lerp(abs(corner),limit,.51)
            pts.extend([(width_at(mid*s,y,off),y,mid*s),(width_at(limit*s,y,off*.371-.004),y,limit*s)])
            rows.append([(-x,y,z1) for x,y,z1 in pts[::-1]]+[((ar-cr)*i/12,y,p+s*d) for i in range(-11,12)]+pts)
        for sign in (1,-1):
            outer=[row[-1 if sign>0 else 0] for row in rows]
            inner=[(x-.036*sign,y,q+.008*s) for x,y,q in outer]
            o.patch([outer,inner],trim,(0,0,-s))
        def apron(i,j):
            if i==0 or i==2 and (ae or evo or gtr):return dark
            return skirt
        def apronNormal(i,j):
            return (-1 if j<11 else 1 if j>=37 else 0,0,s)
        if s>0:
            bodywork.bumper(o,name,rows,paint,apron,apronNormal,half)
        elif ae:
            fascia.trueno(o,rows,paint,skirt)
        else:
            fascia.builders[name](o,rows,paint)
        gaps=[(x*(1+.0019*(abs(x)/w)**7),y+.0046,q+s*.003) for x,y,q in rows[-3]]
        if not moulded:o.pipe(gaps,.00273,trim,6)
        if ae and s==1:
            for y,d,m in ((.415,.0039,paint),(.446,.017,dark),(.469,.011,trim)):
                o.pipe([(x,y,p1+s*.005) for x,_,p1 in rows[6]],d,m,7)
        if s==1:bodywork.undertray(o,name,lower,half)
    # Patches formed on the same die share their boundary vertices. UVs
    # and material changes still belong to individual loops in Blender.
    o.welded=True
    joins={}
    for face,m,shaded in zip(o.f,o.m,o.s):
        if not shaded or m not in (paint,skirt):continue
        for j,i in enumerate(face):
            key=tuple(round(f,6) for f in o.v[i])
            face[j]=joins.setdefault(key,i)
    if supra or s15:
        import projectors
        projectors.build(o,half,supra,paint)
    if gtr or evo:
        for s in (-1,1):
            lamps.unit(o,half,evo,s)
        lamps.grille(o,half,evo,paint)
        if evo:lamps.outlet(o,half,deck,edge,paint)
    details=len(o.v)
    def optical_uv(start,x,y,rx,ry):
        for k in range(start,len(o.f)):
            if o.m[k].kind in (3,4,5,75,76):
                o.uv[k]=[(.5+.5*(o.v[j][0]-x)/rx,.5+.5*(o.v[j][1]-y)/ry) for j in o.f[k]]
    def endbox(x,y,width,height,depth,m,rear=True,thick=.022,bev=.008):
        start=len(o.f)
        if width<.112:
            o.box((x,y,(half+depth-thick/2)*(1 if rear else -1)),(width,height,thick),m,bevel=bev)
        else:
            sign=1 if rear else -1
            W,H=width/2,height/2
            n=max(3,int(width/.052))
            r=min(bev,W*.952,H*.952)
            d=min(r,thick*.69)
            rows=[]
            for off,shrink in [(-thick,r*.171),(-d,0),(-d*.32,r*.094),(0,r*.344)]:
                row=[]
                for j in (1,-1):
                    for i in range(n):
                        row.append((x+j*(W-r)*(2*i/n-1),y+j*(H-shrink),sign*(half+depth+off)))
                    for i in range(8):
                        a=i*pi/6 if i<4 else (i-1)*pi/6
                        row.append((x+j*(W-r+(r-shrink)*sin(a)),y+j*((1 if i<=3 else -1)*(H-r)+(r-shrink)*cos(a)),sign*(half+depth+off)))
                rows.append(row)
            o.patch(rows,m,(0,0,sign),wrap=True)
            points=rows[-1][:n+4]
            center=[(x1,2*y-y1,z1) for x1,y1,z1 in points]
            o.patch([points,center],m,(0,0,sign))
            # Close the two half fillets at the inner end.
            o.patch([[(2*x-x1,y1,z1) for x1,y1,z1 in points[-4:]],
                     [(2*x-x1,y1,z1) for x1,y1,z1 in center[-4:]]],m,(0,0,sign))
        if m.kind in (3,4,5,75,76):optical_uv(start,x,y,width*.5,height*.5)
    def label(x,y,width,height,depth,tile,rear=True,glow=0):
        sign=1 if rear else -1
        if lettering.applique(o,tile,x,y,(half+depth)*sign,width,height,sign):
            return
        n=max(4,int(width/.044))
        us=[i/n for i in range(n+1)]
        uv=[[(tile%8/8+.0007+u*.1236,tile//8/16+.0007+j*.0611) for u in us] for j in range(2)]
        o.patch([[(x+sign*width*(u-.5),y+height*(.5-v),(half+depth)*sign) for u in us] for v in (0,1)],
            mat(0xffffff,.36,.255,14,glow),(0,0,sign),True,uv)
    def disc(x,y,rad,depth,m,rear=True):
        d=1 if rear else -1
        o.rod((x,y,d*(half+depth-.009)),(x,y,d*(half+depth)),rad,m,32)
    # Curved wrap-around polycarbonate lamp lenses. Each outline follows its
    # own stamped surround, reflector and raised lip.
    def lens(sign,path,m,depth,thickness=.033,fillet=.146,rear=True):
        d=1 if rear else -1
        side=sign if rear else -sign
        slots=[]
        for j in range(len(path)):
            p0=Vector(path[j-1]);p1=Vector(path[j]);p2=Vector(path[(j+1)%len(path)])
            a=p1.lerp(p0,fillet);c=p1.lerp(p2,fillet)
            for k in (0,.25,.5,.75,1):
                q=a.lerp(p1,k).lerp(p1.lerp(c,k),k)
                slots.append(q)
        center=sum(slots,Vector((0,0)))/len(slots)
        def at(a,b):
            return [(side*x,y,d*(half+depth+b)) for x,y in (center.lerp(q,a) for q in slots)]
        rings=[at(.931,-thickness),at(1,-thickness*.39),at(.993,-.005),at(.967,-.0015),at(.924,0)]
        rings.extend(at(k,.0038*(1-k*k)) for k in (.76,.58,.4,.21,.014))
        start=len(o.f)
        o.patch(rings,m,(0,0,d),wrap=True)
        o.panel(rings[-1],m,(0,0,d))
        rx=max(abs(q.x-center.x) for q in slots)
        ry=max(abs(q.y-center.y) for q in slots)
        optical_uv(start,side*center.x,center.y,rx,ry)
    def roundLamp(x,y,r,depth,mat1):
        start=len(o.f)
        # Stepped reflector, two Fresnel rings, a central reflector cap and
        # translucent cover. The fluting also modulates the stop lights.
        bezel=mat(0x553b3a,.243,.65) if mat1 in (red,stop) else steel
        o.profile((x,y,half),(0,0,1),[(depth-.02,r*.968),(depth-.004,r),(depth+.001,r*.97),
            (depth+.003,r*.925),(depth,r*.896),(depth+.002,r*.86),(depth+.003,r*.688),
            (depth+.002,r*.664),(depth+.004,r*.627),(depth+.006,r*.411),
            (depth+.004,r*.378),(depth+.005,r*.354),(depth+.008,r*.153),(depth+.009,r*.007)],
            lambda i,j:smoke if i in (0,1) else bezel if i in (2,3) else mat1,40,True)
        optical_uv(start,x,y,r,r)
        # The upper half of U selects the concentric reflector optics.
        for k in range(start,len(o.f)):
            if o.m[k].kind in (3,4,75):
                o.uv[k]=[(u+2,v) for u,v in o.uv[k]]
        cap=len(o.f)
        o.profile((x,y,half),(0,0,1),[(depth+.002,r*.951),(depth+.0064,r*.914),(depth+.0093,r*.86),
            (depth+.0116,r*.738),(depth+.0136,r*.57),(depth+.0154,r*.286),(depth+.016,r*.006)],tintLens if mat1!=reverseLamp else clearLens,48)
        for k in range(cap,len(o.f)):
            o.uv[k]=[(2.5+.5*(o.v[j][0]-x)/r,.5+.5*(o.v[j][1]-y)/r) for j in o.f[k]]
        if gtr:
            for radius,offset,m in ((.953,.0056,trim),(.986,.0014,smoke),(.895,.0077,bezel)):
                o.profile((x,y,half),(0,0,1),[(depth+offset-.002,r*(radius+.012)),(depth+offset,r*radius),(depth+offset-.002,r*(radius-.013))],m,52)
    for s in (-1,1):
        if ae:
            endbox(s*.448,.523,.45,.089,.027,black,False,.022,.006)
            for h in (.493,.506,.519,.532,.545):
                endbox(s*.405,h,.328,.004,.033,trim,False,.008,.0009)
            endbox(s*.645,.518,.193,.069,.037,trim,False,.03,.006)
            endbox(s*.645,.518,.169,.052,.04,amber,False,.014,.004)
            for i in range(-6,7):
                x=s*(.645+i*.012)
                o.rod((x,.5,-half-.043),(x,.536,-half-.043),.0011,alloy,4)
            endbox(s*.645,.518,.178,.055,.045,clearLens,False,.009,.004)
    if ae or gtr:
        if ae:
            endbox(0,.528,.524,.085,.032,trim,False)
            endbox(0,.409,.194,.058,.061,black,False,.008,.003)
            label(0,.41,.167,.042,.063,233,False)
        else:label(-.103,.565,.091,.057,.054,12,False)
    elif not evo:
        p=-half+(.079 if fd or supra else .057)
        y=deck(p,0)+.005
        o.oval((0,y,p),(.043,.006,.032),chrome,22,8)
        o.oval((0,y+.002,p),(.035,.006,.025),trim,20,8)
        o.oval((0,y+.005,p),(.021,.006,.02),steel,20,8)
    # Each assembly is fitted to the wrapping panel. On the FD and NSX a
    # common, slightly tinted cover spans both sets of optical elements.
    def lock(x,y,depth):
        o.profile((x,y,half+depth),(0,0,1),[(-.009,.0138),(-.004,.0149),
           (-.002,.0153),(.0009,.014),(.0018,.012),(.0007,.0093),(.0008,.0088)],
            lambda i,j:(black,black,steel,chrome,steel,alloy)[i],24,True)
        o.box((x,y,half+depth+.0015),(.0031,.0126,.001),shadow)
        o.box((x+.0003,y+.0017,half+depth+.0018),(.0049,.003,.0011),shadow)
    def badge(x,y,width,height,depth):
        for size,delta,m in ((1,0,chrome),(.852,.001,smoke)):
            o.oval((x,y,half+depth+delta),(width*size,height*size,.0037),m,21,8)
    if ae:
        endbox(0,.621,1.502,.222,.019,black,True,.07,.014)
        endbox(0,.713,1.492,.047,.027,trim,True,.025,.005)
        endbox(0,.727,1.505,.004,.029,steel,True,.01,.001)
        for s in (-1,1):
            endbox(s*.481,.609,.517,.148,.027,smoke,True,.046,.013)
            for x,cw,m in ((.286,.105,reverseLamp),(.406,.116,stop),(.534,.131,stop),(.669,.128,amber)):
                endbox(x*s,.598,cw,.078,.034,m)
                for j in range(3):endbox(x*s,.569+j*.026,cw,.0019,.035,smoke,True,.003,.001)
            endbox(s*.487,.66,.495,.033,.036,red)
            endbox(s*.484,.611,.531,.147,.042,tintLens,True,.018,.01)
            endbox(s*.738,.608,.018,.119,.036,red)
        lock(0,.764,.022)
        label(0,.712,.149,.034,.033,227)
        label(-.508,.786,.227,.043,.022,8)
        label(.538,.786,.19,.044,.022,9)
    elif fd:
        endbox(0,.731,.894,.08,.022,smoke,True,.042,.023)
        endbox(0,.736,.644,.055,.036,tintLens,True,.023,.017)
        for s in (-1,1):
            outline=[(.167,.764),(.42,.782),(.556,.786),(.683,.779),(.753,.765),(.811,.721),
                     (.833,.672),(.806,.625),(.719,.601),(.588,.589),(.372,.591),(.328,.612),(.297,.683),(.166,.699)]
            lens(s,outline,smoke,.022,.062,.38)
            for j in range(2):
                x=s*(.408+.164*j)
                roundLamp(x,.683+.002*j,.071,.027,stop)
            lens(s,[(.668,.644),(.693,.711),(.77,.697),(.802,.653),(.76,.623),(.678,.624)],red,.031,.018,.42)
            lens(s,outline,tintLens,.043,.034,.38)
            lens(s,[(.463,.357),(.718,.357),(.762,.344),(.718,.3),(.5,.297),(.471,.312)],trim,.055,.035,.394)
            lens(s,[(.564,.349),(.736,.346),(.71,.313),(.558,.309)],red,.059,.024,.267)
            endbox(s*.521,.328,.064,.037,.061,reverseLamp)
        label(-.211,.627,.146,.039,.019,10)
        lock(0,.587,.019)
        badge(0,.639,.033,.027,.018)
        o.pipe([(.022*sin(a*pi/8),.642+.015*cos(a*pi/8),half+.024) for a in range(17)],.0031,chrome,5)
    elif gtr:
        # The lens surround shares the same stamped shoulder as the boot.
        endbox(0,.701,.647,.006,.016,trim,True,.011,.001)
        endbox(0,.571,1.566,.008,.014,dark)
        endbox(0,.545,1.572,.013,.011,paint)
        tails.swage(o,half,paint)
        for s in (-1,1):
            path=[(.293,.763),(.339,.798),(.405,.807),(.736,.805),(.777,.785),(.793,.74),(.79,.642),(.748,.596),(.38,.595),(.326,.61),(.284,.659),(.277,.709)]
            lens(s,path,trim,.012,.05,.389)
            lens(s,[(.5+(x-.5)*.982,.7+.966*(y-.7)) for x,y in path],paint,.016,.023,.389)
            for j in range(2):
                x=s*(.398+.239*j)
                disc(x,.701,.098,.022,dark)
                roundLamp(x,.701,.093,.023,stop)
            # Clear lamps inset into the bumper recess on either side of the plate.
            endbox(s*.517,.701,.052,.089,.021,trim,True,.012,.003)
            endbox(s*.517,.7,.046,.081,.024,mat('686050',.362,.527),True,.01,.002)
            for j in range(-4,5):endbox(s*.517,.701+j*.008,.046,.003,.026,trim,True,.003,.0006)
            endbox(s*.517,.7,.046,.081,.027,tintLens,True,.01,.002)
            endbox(s*.216,.319,.05,.091,.02,trim,True,.044,.009)
            endbox(s*.216,.319,.04,.079,.023,reverseLamp,True,.014,.007)
            for j in range(-2,3):endbox(s*.216,.319+j*.013,.037,.0018,.025,steel,True,.004,.0006)
        label(.208,.756,.069,.061,.019,12)
        label(-.531,.846,.152,.034,.017,228)
        badge(0,.76,.021,.019,.019)
        lock(0,.758,.026)
    elif evo:
        for s in (-1,1):
            outline=[(.434,.826),(.624,.863),(.709,.801),(.759,.731),(.796,.64),(.77,.586),(.346,.579)]
            lens(s,outline,smoke,.019,.063,.162)
            lens(s,[(.442,.821),(.622,.854),(.706,.796),(.753,.723),(.784,.642),(.76,.596),(.361,.593)],red,.026,.028,.223)
            lens(s,[(.389,.671),(.695,.678),(.741,.605),(.368,.606)],stop,.034)
            lens(s,[(.526,.761),(.685,.752),(.74,.691),(.502,.689)],amber,.032)
            lens(s,[(.419,.754),(.526,.757),(.507,.689),(.395,.682)],reverseLamp,.034)
            lens(s,outline,clearLens,.04,.022,.214)
            o.pipe([(s*x,y,half+.045) for x,y in ((.519,.834),(.479,.766),(.452,.699),(.423,.591))],.0043,black,6)
            o.pipe([(s*.423,.591,half+.045),(s*.423,.591,half+.004)],.0033,trim,5)
        label(.283,.828,.167,.043,.021,230)
        label(-.297,.825,.163,.04,.021,229)
        label(.581,.55,.231,.035,.022,13)
        endbox(0,.833,.282,.028,.018,stop)
        lock(0,.793,.022)
    elif s15:
        for s in (-1,1):
            outline=[(.158,.621),(.255,.708),(.372,.774),(.504,.794),(.718,.791),(.804,.76),(.793,.642),(.738,.609),(.205,.6)]
            lens(s,outline,smoke,.021,.066,.317)
            lens(s,[(.266,.705),(.373,.769),(.506,.787),(.715,.784),(.793,.754),(.789,.712),(.608,.702)],red,.03,.023,.314)
            lens(s,[(.308,.714),(.4,.758),(.721,.774),(.787,.743),(.767,.712)],amber,.034,.021,.36)
            lens(s,[(.249,.692),(.784,.698),(.762,.628),(.629,.62),(.186,.613)],stop,.032,.029,.235)
            lens(s,[(.26,.683),(.35,.682),(.339,.633),(.221,.632)],reverseLamp,.038,.017,.209)
            lens(s,outline,clearLens,.047,.024,.317)
        label(0,.653,.204,.031,.019,231)
        label(-.48,.811,.118,.028,.019,228)
        lettering.stamp(o,'SPEC',.487,.812,half+.019,.078,.014,lettering.silver,.19,.208,.374)
        lettering.stamp(o,'R',.543,.811,half+.019,.023,.019,lettering.inlay,.139,.25,.431,rim=lettering.lip)
        lock(.124,.703,.02)
        badge(0,.745,.036,.028,.019)
        endbox(0,.745,.078,.013,.029,steel)
    elif nsx:
        endbox(0,.647,1.642,.226,.016,smoke,True,.061,.037)
        endbox(0,.645,1.609,.202,.023,red,True,.049,.022)
        endbox(0,.702,1.597,.008,.03,smoke)
        endbox(0,.724,1.556,.026,.032,stop)
        for s in (-1,1):
            lens(s,[(.284,.687),(.74,.69),(.8,.575),(.711,.56),(.273,.565)],stop,.029,.025)
            endbox(s*.206,.623,.083,.074,.032,reverseLamp)
            endbox(s*.722,.624,.08,.087,.033,red)
            endbox(s*.268,.62,.006,.128,.035,smoke)
        endbox(0,.651,1.634,.21,.041,tintLens,True,.026,.026)
        label(0,.624,.194,.04,.045,15)
        label(.557,.486,.118,.024,.055,232)
    else:
        for s in (-1,1):
            path=[(.189,.66),(.244,.73),(.369,.764),(.608,.789),(.744,.781),(.803,.749),
                  (.817,.677),(.775,.624),(.698,.601),(.371,.589),(.257,.598)]
            lens(s,path,smoke,.019,.062,.365)
            for j,m in enumerate((reverseLamp,stop,stop,amber)):
                x=s*(.288+j*.139);y=.664+.011*j
                roundLamp(x,y,.061 if j==0 else .067,.026,m)
            lens(s,path,tintLens,.041,.022,.394)
        label(.32,.805,.148,.036,.026,16)
        badge(0,.733,.041,.028,.018)
        endbox(0,.789,.312,.028,.023,highStop)
    tails.trunk(o,end,name,trim)
    # Stamped plate, bolts and mufflers.
    plateY=bodywork.height[name]
    for rear in (True,False):
        y=plateY if rear else .408 if fd else .284 if ae else .401 if evo else .339 if gtr else .32
        depth=(.041 if ae else -.009) if rear else .071
        if rear and not ae:
            endbox(0,y,.365,.182,-.021,trim,True,.018,.008)
        endbox(0,y,.345,.171,depth-.004,black,rear,.018)
        label(0,y,.324,.161,depth,index,rear,.148 if rear else .029)
        if rear:
            lampDepth=.037 if ae else .008 if evo else .023
            for u in (-1,1):
                endbox(u*.111,y+.096,.075,.013,lampDepth,black,True,.027,.004)
                endbox(u*.111,y+.092,.056,.006,lampDepth+.001,mat(0xfff9db,.36,.11,21,.857),True,.013,.002)
        for a in (-1,1):
            x=a*.118
            cap=.0108 if a<0 and rear else .0067
            disc(x,y+.056,cap,depth+.004,steel,rear)
            disc(x,y+.056,cap*.62,depth+.005,chrome,rear)
    endDetails=len(o.v)
    for sign in (-1,1):
        if fd or nsx:tails.flank_marker(o,sign,half,rows,name,red,clearLens)
        tails.quarter(o,sign,half,roundoff(half),side,shoulder,smoke,red,amber,
                      tintLens if ae else clearLens,paint,trim,name)
    # Sweep one continuous airfoil, including the return into the rear
    # quarters. Stations store span, height, setback, half chord and camber.
    stations={
       'ae86':[(0,.905,.048,.077,.017),(.363,.904,.049,.078,.017),(.599,.899,.055,.077,.018),
           (.665,.894,.068,.074,.019),(.689,.885,.078,.069,.017),(.698,.863,.096,.054,.014),(.697,.844,.11,.044,.011)],
       'nsx':[(0,.919,.103,.111,.021),(.359,.916,.1,.114,.021),(.627,.906,.097,.123,.022),
           (.723,.897,.087,.129,.025),(.752,.886,.083,.13,.027),(.768,.866,.088,.144,.033),
           (.781,.839,.128,.179,.043),(.785,.818,.163,.21,.054),(.781,.79,.193,.223,.068),(.756,.772,.213,.243,.071)],
       'supra':[(0,1.184,.118,.137,.021),(.348,1.173,.109,.143,.022),(.574,1.151,.061,.151,.022),
           (.665,1.133,.036,.149,.025),(.696,1.118,.044,.144,.029),(.715,1.082,.078,.148,.031),
           (.727,1.011,.163,.156,.038),(.737,.952,.244,.158,.047),(.738,.906,.302,.17,.056),
           (.728,.872,.329,.181,.061),(.701,.835,.337,.182,.054)],
       'fd':[(0,.976,.094,.101,.019),(.36,.981,.087,.098,.018),(.601,.994,.062,.112,.02),
           (.702,1.01,.042,.119,.022),(.73,1.009,.049,.121,.025),(.732,.989,.068,.124,.027),
           (.717,.939,.124,.137,.035),(.683,.889,.172,.145,.042),(.651,.851,.2,.166,.051),(.645,.825,.22,.172,.055)],
       'evo':[(0,1.195,.106,.122,.019),(.321,1.195,.103,.124,.021),(.586,1.187,.082,.139,.021),
           (.634,1.182,.074,.146,.024),(.652,1.17,.08,.144,.026),(.661,1.14,.109,.145,.026),
           (.677,1.081,.161,.144,.033),(.694,.991,.211,.149,.043),(.693,.949,.233,.167,.05),(.682,.921,.25,.171,.052)],
       'r32':[(0,1.014,.136,.129,.024),(.406,1.013,.123,.132,.025),(.636,1.008,.107,.139,.027),
           (.687,1.006,.099,.146,.029),(.707,.996,.102,.143,.031),(.724,.969,.116,.15,.036),
           (.737,.944,.129,.159,.041),(.745,.92,.15,.174,.049),(.745,.893,.164,.181,.053),(.725,.863,.186,.184,.058)]
    }.get(name)
    if stations:
        n=(len(stations)-1)*6
        columns=list(zip(*stations))
        def profileAt(u):
            return [spline(column,u) for column in columns]
        rows=[]
        for i in range(-n,n+1):
            f=abs(i)/n
            s=-1 if i<0 else 1
            x,y,setback,chord,thickness=profileAt(f)
            prev=profileAt(f-.001);nxt=profileAt(f+.001)
            dx=nxt[0]-prev[0]
            dy=nxt[1]-prev[1] if i else 0
            normal=unit((-dy,dx,0))
            row=[]
            for chordPosition,v in [(-1,.05),(-.989,.307),(-.948,.562),(-.854,.802),(-.671,.971),
                   (-.439,1.04),(-.073,1.048),(.41,1.01),(.744,.956),(.903,.894),(.975,.737),
                   (1,.541),(1,-.204),(.976,-.398),(.821,-.424),(.32,-.479),(-.064,-.528),
                   (-.497,-.671),(-.758,-.663),(-.894,-.53),(-.973,-.299)]:
                shift=thickness*v+chordPosition*(.019 if ae else .007 if nsx else .012)
                row.append((s*(x+shift*normal.x),y+shift*normal.y,half-setback+chord*chordPosition))
            rows.append(row)
        o.patch(rows,dark if ae else paint,wrap=True)
        for row in (rows[0],rows[-1]):o.panel(row,dark if ae else paint,(0,-1,0))
        if evo:
            # Single thin center stay. A second tail lamp lives in the deck.
            o.box((0,1.052,half-.172),(.026,.3,.151),paint,(.396,0,0),.012)
        if nsx or gtr:
            width=.743 if nsx else .394
            xx,yy,setback,chord,dy=stations[0]
            o.box((0,yy+.013,half-setback+chord-.004),(width+.018,.026,.015),dark,bevel=.006)
            o.box((0,yy+.013,half-setback+chord+.003),(width,.016,.008),highStop,bevel=.003)
    # Rubber door seals, side repeaters and the pressed line around the hatch.
    seam=mat(0x242328,.39,.38)
    for s in (-1,1):
        for j in (0,1):
            pts=[]
            for i in range(19):
                pos=lerp(z(roof+.016),z(back),i/18)
                x,y,p=crownPos(t(pos),s*(.937-.025*j))
                pts.append((x,y+.0035,p))
            if not fd:o.pipe(pts,.0035 if j==0 else .0048,seam,6)
        o.pipe([(x,y+.003,p) for x,y,p in (crownPos(k,s*.955) for k in cuts[:33])],.0056,trim,6)
        for wz in (-axle,axle):
            pos=wz+arch+.048
            o.box((s*(w-.103),.183,pos),(.142,.149,.017),trim,(.096,0,0),.007)
    # Fold a subtle camber into each fascia, lights and trim in one operation.
    # The wheelbase and tyre seat remain unchanged.
    rearBend={'ae86':.032,'r32':.069,'evo':.073,'nsx':.143,'fd':.176,'s15':.147,'supra':.18}[name]
    frontBend={'ae86':.058,'r32':.114,'evo':.119,'nsx':.22,'fd':.216,'s15':.191,'supra':.214}[name]
    def formed(i,point):
        x,y,p=point
        u=abs(x)/w
        end=smooth(remap(abs(p),axle+arch+.048,half-.048))
        if details<=i<endDetails and (p>0 or p<-half-.015):
            face=half if p>0 else -half
            r0=roundoff(face)
            wrap=clamp((abs(x)-spread(face))/r0,0,.976)
            recessed=1 if p>0 else smooth(remap(-p,half+.015,half+.049))
            if p<0 and y>.491 and (s15 or supra):
                recessed=0
            p-=(1 if face>0 else -1)*r0*(1.-sqrt(1.-wrap*wrap))*recessed
        if p<0:
            p+=end*frontBend*(u**2.68)
        else:
            p-=end*rearBend*(u**2.78)
            y+=end*(.088 if ae or nsx or fd else .053)*(1-smooth(remap(y,.114,.451)))
        return x,y,p
    o.v=[formed(i,p) for i,p in enumerate(o.v)]
    # Fit round metal pipes after forming the compound curve of the fascia.
    bodywork.exhaust(o,name,w,half)
    if name in popups.sizes:
        def bend(x,p):
            return smooth(remap(abs(p),axle+arch+.048,half-.048))*frontBend*(x/w)**2.68
        popups.build(o,name,w,half,upper,samples,bend,paint)
    return o
