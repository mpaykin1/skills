"""Retractable sealed beams, measured in the coordinate system of the raised car."""
from mesh import *
from bisect import bisect_right

# Half width of the door, distance of leading edge from the nose, hinge
# spacing, transverse position, half width and height of the glass face.
sizes={
    'ae86':(.155,.098,.338,.618,.105,.062),
    'fd':(.141,.137,.33,.606,.102,.057),
    'nsx':(.155,.12,.354,.633,.105,.058),
}
angle=.657
sina,cosa=sin(angle),cos(angle)
trim=mat('18191d',.32,.21,60)
inner=mat('0d1013',.521,.087,60)
shell=mat('303337',.345,.267,60)
clip=mat('929899',.364,.71,62)
silver=mat('d1cfca',.162,.864,62)
bowl=mat('d6d3c6',.208,.727,61,.856)
nickel=mat('948e82',.301,.533,61,.273)
filament=mat('fff2d3',.151,.326,61,4.32)
lens=mat('a3b5ba',.08,.193,137)

def shut_line(name):
    w,start,length,*_=sizes[name]
    return start+length+.0012

def build(o,name,width,half,loft,samples,bend,paint):
    span,start,length,center,rx,ry=sizes[name]
    ae=name=='ae86'
    for side in (-1,1):
        first=len(o.f)
        lid=paint._replace(kind=59)
        def skin(x,z):
            i=max(1,bisect_right(samples,z))
            def surface(j):
                for a,b in zip(loft[j],loft[j][1:]):
                    if b[0]>=x:return lerp(a[1],b[1],remap(x,a[0],b[0]))
                return loft[j][-1][1]
            return lerp(surface(i-1),surface(i),remap(z,samples[i-1],samples[i]))
        def cover(u,t):
            # The eyelid follows the metal right up to its shut line. Move
            # the outside rear corner inboard with the sweep of the wing.
            x=center*width+span*u*(1.-t*.052)-t*(.011 if ae else .021)
            z=start-half+t*length+.0041*u*u-.013*u*(not ae)
            return side*x,skin(x,z)+.00284,z+bend(x,z)
        _,hy,hz=cover(0,1.)
        def rotate(p,s):
            x,y,z=p
            return (x,hy+(y-hy)*cosa-s*(z-hz)*sina,hz+(z-hz)*cosa+s*(y-hy)*sina)
        L=20
        top=[[cover(i*2/L-1,j/16) for i in range(L+1)] for j in range(17)]
        o.patch(top,lid,(0,1,0))
        for k in (0,-1):
            line=[row[k] for row in top]
            o.pipe(line,.0021,inner,6)
            fold=[(x-side*.002*(1 if k else -1),y-.0059,z) for x,y,z in line]
            o.patch([line,fold],lid,(side*(1 if k else -1),0,0))
            floor=[(x-side*(1 if k else -1)*.005,
                    y-.018-(1-j/16)*.147,z+.109*(1-j/16)) for j,(x,y,z) in enumerate(line)]
            o.patch([fold,floor],trim,(side*(1 if k else -1),0,0))
        o.pipe(top[-1],.00219,inner,5)
        o.pipe(top[0],.00197,lid,6)
        o.pipe([(x,y-.0033,z) for x,y,z in top[0]],.00199,trim,6)
        # The lamp and its aiming frame have a rigid transverse axis.
        # Its upper lip takes up the difference in the height of the lid.
        front=[rotate(p,1) for p in top[0]]
        x0=abs(front[L//2][0])
        y0=sum(p[1] for p in front)/len(front)-ry-.0286
        z0=sum(p[2] for p in front)/len(front)+.0055
        toe=(front[-1][2]-front[0][2])/(2*span)
        def at(x,y,d=0):
            px,py,pz=rotate((side*(x0+x),y0+y,z0+d+toe*x),-1)
            # Trim the bracket to the underside of the door. The crest of
            # the wing passes over the outside corner with the lamp folded.
            q=pz-bend(abs(px),pz)
            for _ in range(3):q=pz-bend(abs(px),q)
            return px,min(py,skin(abs(px),q)-.0048),pz
        normal=(0,-sina,-cosa)
        lip=[at(span*(i*2/L-1),ry+.015,.001) for i in range(L+1)]
        o.patch([top[0],lip],trim,normal)
        o.patch([[at(span*(i*2/L-1),-ry-h,d) for i in range(L+1)]
                 for h,d in [(.021,.006),(.027,.007),(.033,.009),(.075,.026)]],inner,normal)
        for k,sign in [(0,-1),(-1,1)]:
            o.panel([top[0][k],lip[k],at(sign*span,-ry-.027,.003),at(sign*span,-ry-.078,.025),
                     (top[0][k][0],top[0][k][1]-.183,top[0][k][2]+.125)],trim,(side*sign,0,0))
        def rim(w,h,r,d):
            return [at(u*(w-r)+r*cos(phi),v*(h-r)+r*sin(phi),d)
                    for i,(u,v) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
                    for phi in ((i+j/6)*pi*.5 for j in range(7))]
        housing=[(span,ry+.026,.009,.006),(span-.002,ry+.023,.009,.001),
                 (span-.007,ry+.018,.009,-.001),(rx+.013,ry+.011,.024,-.002),
                 (rx+.009,ry+.008,.021,-.001),(rx+.007,ry+.005,.018,.004),
                 (rx+.006,ry+.005,.018,.01),(rx+.005,ry+.004,.018,-.0005),
                 (rx+.001,ry+.001,.017,-.001),(rx-.001,ry-.001,.016,.003)]
        ringColors=(inner,trim,shell,trim,inner,inner,silver,clip,silver)
        o.patch([rim(*r) for r in housing],lambda i,j:ringColors[i],normal,wrap=True)
        # A flared rectangular reflector surrounds a much smaller circular
        # light source. The two lamp units use the same casting and flutes.
        o.patch([rim(rx*t,ry*t,.017*t,.003+.027*(1-t*t)) for t in (1,.97,.92,.79,.63,.46,.31,.183,.027)],
            lambda i,j:clip if i==0 else nickel if i==1 else bowl if i<6 else filament,normal,wrap=True)
        def shield(u,v):
            x=rx*u*(1-.057*v**8)
            y=ry*v*(1-.113*u**10)
            return at(x,y,-.0017-.0069*(1.-.59*u*u-.41*v*v))
        o.patch([[shield(i/12-1,j/7-1) for i in range(25)] for j in range(15)],lens,normal)
        for i in range(-7,8):
            u=i/8
            o.pipe([shield(u,j*.194) for j in range(-5,6)],.00051,silver,4)
        for j in (-1,0,1):
            o.pipe([shield(i*.123,j*.484) for i in range(-8,9)],.00045,clip,4)
        for s in (-1,1):
            for h in (-.71,.71):
                x=(span+rx)*.5*s
                y=ry*h
                o.rod(at(x,y,0),at(x,y,-.0034),.0052,inner,10)
                o.rod(at(x,y,-.0036),at(x,y,-.0041),.0037,clip,8)
                o.rod(at(x-.0027,y,-.0043),at(x+.0027,y,-.0043),.00064,inner,4)
        for i in range(first,len(o.f)):
            o.uv[i]=[(hy,hz)]*len(o.f[i])
        if side==1:print('Sealed beam',name,tuple(round(f,5) for f in (x0,y0,z0)))
