"""Stamped bumper openings and return flanges in front of the radiator."""
from mesh import *
from projectors import path
from bisect import bisect
from math import ceil

seal=mat('11151a',.619,.071)
cavity=mat('080b10',.957)
mesh=mat('31373e',.406,.44)
metal=mat('73787a',.423,.672)
brass=mat('957949',.405,.492)
satin=mat('242528',.493,.23)
chrome=mat('d7d8d5',.182,.916)
reflector=mat('b0afa9',.273,.654)
optic=mat('83959a',.076,.194,63)
fog=mat('ebd9b7',.176,.41,76,.312)
parking=mat('f1f1dc',.185,.33,76,.075)
direction=mat('e6842a',.29,.416,4,.036)

def axis(start,end,extra=(),pitch=.032):
    # Share all stations at the joint with the adjacent panel.
    count=max(1,ceil((end-start)/pitch))
    return sorted(set([start,end]+[lerp(start,end,t/count) for t in range(1,count)]+
                      [x for x in extra if start<x<end]))

def determinant(a,b):
    return a[0]*b[1]-a[1]*b[0]

class Die:
    def __init__(self,o,rows,paint,xmax):
        self.o=o
        self.paint=paint
        self.ys=[row[0][1] for row in rows]
        self.edges=[]
        # Work in the plane of the stamping tool. Sample the original quarter
        # panel seam so each pressing continues around the wing without a step.
        for j,row in enumerate(rows):
            edge=row[24:47]
            if j in range(1,10) and not edge[-1][0]>xmax:raise ValueError(('Inlet is outside wing',edge[-1],xmax))
            self.edges.append(edge)
        self.limit=xmax
        self.floor=self.ys[1]
        self.top=self.ys[-3]
        self.press=None
        self.positions={}
    def station(self,x,j):
        edge=self.edges[j]
        for a,b in zip(edge,edge[1:]):
            if b[0]>=x:return lerp(a[2],b[2],remap(x,a[0],b[0]))
        return edge[-1][2]
    def at(self,x,y,depth=0):
        key=abs(x),y
        if key not in self.positions:
            i=min(len(self.ys)-2,max(0,bisect(self.ys,y)-1))
            t=remap(y,self.ys[i],self.ys[i+1])
            q=lerp(self.station(abs(x),i),self.station(abs(x),i+1),t)
            if self.press:
                border=min(self.limit-abs(x),y-self.floor,self.top-y)
                q+=self.press(abs(x),y)*smooth(remap(border,0,.048))
            self.positions[key]=q
        return x,y,self.positions[key]+depth
    def fill(self,x0,x1,y0,y1,m=None,extra=()):
        X=axis(x0,x1,extra)
        Y=axis(y0,y1,self.ys)
        self.o.patch([[self.at(x,y) for x in X] for y in Y],m or self.paint,(0,0,-1))
    def close(self):
        o=self.o
        for s in (1,-1):
            # Clip the first row of the side return at the tooling boundary.
            rows=[]
            for i,(ys,edges) in enumerate(zip(self.ys,self.edges)):
                points=[e for e in edges if e[0]>self.limit+.0001]
                rows.append([self.at(s*self.limit,ys)]+[(s*x,y,z) for x,y,z in points])
            for i in range(1,len(rows)-3):
                a,b=rows[i],rows[i+1]
                n=max(len(a),len(b))
                # Triangles at the very end of each row share the same nose seam.
                a=a[:1]*int(n-len(a))+a
                b=b[:1]*int(n-len(b))+b
                for j in range(n-1):
                    points=[a[j],a[j+1],b[j+1],b[j]]
                    points=list(dict.fromkeys(points))
                    if len(points)>=3:o.face([o.vert(p) for p in points],self.paint,(s,0,-1),True)
    def draw(self,x0,x1,y0,y1,outline,depth=.062,m=None,fill=cavity,extra=(),bead=.009):
        # Project rays from the centre of the opening onto a cubic outline.
        # The outer control cage and aperture have exactly the same topology.
        X=axis(x0,x1,extra,.026)
        Y=axis(y0,y1,self.ys,.019)
        border=[(x,y0) for x in X[:-1]]+[(x1,y) for y in Y[:-1]]+[(x,y1) for x in X[:0:-1]]+[(x0,y) for y in Y[:0:-1]]
        center=Vector((sum(x for x,_ in outline),sum(y for _,y in outline)))/len(outline)
        contour=list(path(outline,9))
        def project(p):
            ray=Vector(p)-center
            best=1e9
            for i,a in enumerate(contour):
                step=contour[i-1]-a
                det=determinant(ray,step)
                if abs(det)<1e-10:continue
                t=determinant(a-center,step)/det
                u=determinant(a-center,ray)/det
                if t>0 and -.0001<=u<=1.0001:best=min(best,t)
            if best>=1.002:raise ValueError(('Outside panel',tuple(p),best,tuple(center)))
            return center+ray*best
        aperture=[project(p) for p in border]
        rows=[]
        for t in (.0,.266,.537,.814,.94):
            rows.append([self.at(*Vector(a).lerp(b,t),-.0021*smooth(t)) for a,b in zip(border,aperture)])
        for offset,d in [(0.,-.0018),(.17,.0004),(.372,.0043),(.593,.0119),(.883,.025),(1.,depth*.712),(1.07,depth)]:
            rows.append([self.at(*(p+(center-p).normalized()*(offset*bead)),d) for p in aperture])
        self.o.patch(rows,lambda i,j:(m or self.paint) if i<8 else seal if i==8 else satin if i==9 else cavity,(0,0,-1),wrap=True)
        if fill:
            # Follow the turned face into the intake, including its curvature.
            substrate=[rows[-1]]
            for t in (.23,.46,.69,.91):
                substrate.append([self.at(*p.lerp(center,t),depth+.002*sin(t*pi)) for p in aperture])
            self.o.patch(substrate,fill,(0,0,-1),wrap=True)
            self.o.panel(substrate[-1],fill,(0,0,-1))
        return aperture
    def cover(self,rim,bulge=.009,m=optic,offset=-.00073):
        center=Vector((sum(x for x,_ in rim),sum(y for _,y in rim)))/len(rim)
        self.o.patch([[self.at(*p.lerp(center,t),offset-bulge*sin(.5*pi*t)) for p in rim]
                      for t in (0,.069,.171,.341,.487,.681,.869,.949,.998)],m,(0,0,-1),wrap=True)
    def bar(self,x0,x1,y,z,r,m):
        self.o.pipe([self.at(x,y,z) for x in axis(x0,x1,pitch=.047)],r,m,5)
    def cooler(self,w,h,y,finish=metal):
        # Recessed louver stack, vertical stone guards and corner screws.
        o=self.o
        for j in range(13):
            v=j/6-1
            width=w*(1.-.207*v**6)
            self.bar(-width,width,y+v*h,.053,.00186,finish)
        for i in range(-24,25):
            u=i/24
            x=u*(w-.012)
            height=h*(1.-.271*u**6)
            o.rod(self.at(x,y-height,.047),self.at(x,y+height,.047),.00132,mesh,4)
        for s in (-1,1):
            x=s*w*.58
            o.rod(self.at(x,y-h,.038),self.at(x,y+h,.038),.0069,satin,6)
            for sign in (-1,1):
                q=Vector(self.at(x,y+sign*h*.77,.036))
                o.rod(q,q-Vector((0,0,.006)),.0034,metal,7)
    def optic(self,x,y,r,d,b=1,glow=parking):
        o=self.o
        ring=len(o.f)
        rows=[]
        profile=[(.985,.018),(.986,.003),(.939,-.001),(.886,.001),(.841,.011),
                 (.774,.022),(.53,.029),(.431,.031),(.37,.023),(.25,.012),(.15,.01),(.009,.009)]
        for a,t in profile:
            rows.append([self.at(x+r*a*cos(tau*j/28),y+r*b*a*sin(tau*j/28),d+t*r/.063) for j in range(28)])
        surface=[seal,metal,chrome,seal,reflector,chrome,reflector,mesh,chrome,glow,glow]
        o.patch(rows,lambda i,j:surface[i],(0,0,-1),wrap=True)
        for i in range(ring,len(o.f)):
            if o.m[i].kind==76:o.uv[i]=[(.5+.5*(o.v[k][0]-x)/r,.5+.5*(o.v[k][1]-y)/(r*b)) for k in o.f[i]]

def split(o,rows,paint,width):
    # Only the outer skin is removed. Retain the short fixing flange,
    # lower valance and the return into the wheel arch on either side.
    stamp=Die(o,rows,paint,width)
    for i in (0,9,10):
        o.patch(rows[i:i+2],seal if i==0 else paint,(0,0,-1))
    o.patch([row[:3] for row in rows[1:10]],paint,(-1,0,0))
    o.patch([row[46:] for row in rows[1:10]],paint,(1,0,0))
    stamp.close()
    return stamp

def splitter(o,rows,amount,finish=seal):
    edges=[]
    for h,z in ((.009,.018),(.003,.002),(-.011,-.003),(-.02,-amount),(-.028,-amount+.003),(-.034,-amount+.022),(-.011,.071)):
        line=[]
        for j,(x,y,p) in enumerate(rows[1]):
            fade=smooth(remap(abs(j-24),24.,15.))
            line.append((x*(1-.006*(1.-fade)),y+h-.001*fade,p+z*fade))
        edges.append(line)
    o.patch(edges,finish,(0,0,-1))

def infini(o,rows,paint):
    d=split(o,rows,paint,.742)
    # Rounded upper edge and a short lower return. The middle is pierced by
    # one main opening, two brake ducts and two compound parking light shields.
    w=d.limit
    floor=d.floor
    top=d.top
    sep=.369
    h=.473
    d.press=lambda x,y:.0056*smooth(remap(x,.35,.679))*smooth(remap(y,top,.341))
    outline=[(-.451,.283),(-.417,.251),(-.316,.238),(0,.231),(.316,.238),(.417,.251),(.451,.283),
        (.419,.32),(.355,.343),(.192,.354),(0,.357),(-.192,.354),(-.355,.343),(-.419,.32)]
    d.draw(-h,h,floor,sep,outline,.078,bead=.017)
    d.cooler(.398,.047,.292,mesh)
    d.fill(-.39,.39,sep,top)
    splitter(o,rows,.071)
    for s in (-1,1):
        def span(a,b):
            return (a,b) if s==1 else (-b,-a)
        def side(points):return [(s*x,y) for x,y in points]
        aux=side([(.527,.253),(.637,.249),(.701,.259),(.715,.293),(.711,.321),(.654,.326),(.539,.326),(.503,.309)])
        d.draw(*span(h,w),floor,sep,aux,.052,bead=.013)
        for y in (.267,.287,.309):d.bar(*span(.524,.687),y,.039,.0026,seal)
        d.optic(s*.327,.291,.043,.031,.958,fog)
        line=side([(.433,.405),(.481,.427),(.58,.445),(.683,.451),(.717,.436),(.701,.399),
                   (.647,.39),(.526,.389),(.451,.39)])
        rim=d.draw(*span(.39,w),sep,top,line,.045,bead=.0061)
        d.optic(s*.495,.41,.029,.009,.488)
        d.optic(s*.57,.416,.034,.011,.619)
        d.optic(s*.651,.419,.036,.009,.612,direction)
        for i in range(25):
            x=.473+i*.009
            u=remap(x,.473,.691)
            lo=.395+.007*u*u
            hi=.421+.017*sin(pi*u*.717)
            o.rod(d.at(s*x,lo,.0049),d.at(s*x,hi,.0052),.00062,reflector,4)
        d.cover(rim,.0041)
        # Small turn signal integrated into the side of the nose.
        q=rows[6][2 if s<0 else -3][2]
        x=abs(rows[6][2][0])
        o.oval((s*(x+.001),.354,q+.061),(.008,.022,.075),seal,21,9)
        o.oval((s*(x+.005),.354,q+.061),(.008,.018,.072),direction,21,9)
        for j in (-1,1):
            o.rod((s*(x+.009),.355,q+.061+.056*j),(s*(x+.014),.355,q+.061+.056*j),.0027,metal,7)

def rounded(x,y,w,h,r):
    # Extra points along the flats keep the corner fillet tangent and keep
    # the stamped channel rectangular along its whole length.
    corners=[]
    for i,(u,v) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        corners.append([(x+u*(w-r)+r*cos(a),y+v*(h-r)+r*sin(a))
            for a in [(i+j/3)*pi*.5 for j in range(4)]])
    result=[]
    for i in range(4):
        c=corners[i]
        result.extend(c)
        a,b=c[-1],corners[(i+1)%4][0]
        result.extend([blend(a,b,t) for t in (.083,.33,.67,.917)])
    return result

def shield(d,x,y,w,h,finish=reflector,dye=parking,z=.015):
    # Spread light from a small filament across a rectangular reflector. The
    # ribs are on the inside face of the moulded lens, under a smooth cover.
    o=d.o
    frame=[]
    for t,k in [(1.07,.002),(1.03,.0001),(1.,-.001),(.992,.0001),(.967,.002),(.937,.003),(.813,.008),(.594,.013),(.331,.016),(.13,.017),(.009,.016)]:
        frame.append([d.at(a,b,z+k) for a,b in rounded(x,y,w*t,h*t,.37*h*t)])
    skin=(seal,metal,chrome,metal,mesh,finish,dye,finish,dye,dye)
    face=len(o.f)
    o.patch(frame,lambda i,j:skin[i],(0,0,-1),wrap=True)
    for i in range(face,len(o.f)):
        o.uv[i]=[(.5+.5*(o.v[k][0]-x)/w,.5+.5*(o.v[k][1]-y)/h) for k in o.f[i]]
    for i in range(-8,9):
        u=i/9
        a=x+u*w
        r=h*(.883-.15*u**6)
        o.rod(d.at(a,y-r,z+.0019),d.at(a,y+r,z+.0019),.00081,reflector,4)
    d.bar(x-w*.917,x+w*.917,y,z+.0019,.00068,metal)

def trueno(o,rows,paint,skirt):
    d=split(o,rows,skirt,.684)
    top=d.top
    ridge=.366
    w=.376
    d.draw(-w,w,d.floor,ridge,rounded(0,.267,.348,.068,.021),.059,bead=.009)
    d.cooler(.321,.056,.267,mesh)
    d.fill(-w,w,ridge,top)
    d.bar(-w,w,.405,-.001,.0026,seal)
    d.bar(-w,w,.449,-.0004,.0024,satin)
    # Slotted upper grille and yellow auxiliary lamps.
    for j in range(-10,11):
        x=j*.032
        o.rod(d.at(x,.211,.019),d.at(x,.318,.019),.004,seal,5)
        o.rod(d.at(x,.384,-.002),d.at(x,.444,-.002),.0032,satin,5)
    amber=mat('ed8222',.231,.358,4,.083)
    iodine=mat('f8b432',.128,.353,76,.383)
    gold=mat('c08822',.235,.482,76,.185)
    for s in (-1,1):
        a,b=sorted((s*w,s*d.limit))
        fogX=s*.499
        d.draw(a,b,d.floor,ridge,rounded(fogX,.245,.114,.061,.013),.049,bead=.007)
        shield(d,fogX,.247,.093,.046,gold,iodine,-.017)
        d.cover([Vector(p) for p in rounded(fogX,.247,.096,.046,.015)],.0048,offset=-.017)
        for k in (-1,1):
            x=fogX+k*.095
            o.rod(d.at(x,.245,-.019),d.at(x,.245,-.024),.0039,metal,7)
        signal=s*.493
        cover=d.draw(a,b,ridge,top,rounded(signal,.409,.093,.036,.01),.031,bead=.005)
        shield(d,signal,.409,.078,.027,amber,amber,.006)
        d.cover(cover,.0024)
        # Continue the narrow painted rubbing strip around the return.
        line=[r for r in rows[6] if (s*r[0])>.591]
        stripe=[]
        for h in (.389,.3915,.427,.4295):
            stripe.append([(x+.002*s,h,z-.0042) for x,_,z in line])
        o.patch(stripe,lambda i,j:paint if i==1 else seal,(s,0,-.3))
    splitter(o,rows,.036,skirt)

def na1(o,rows,paint):
    d=split(o,rows,paint,.774)
    ridge=.367
    d.press=lambda x,y:.013*smooth(remap(x,.46,.197))*smooth(remap(y,.4,.321))
    outline=[(-.384,.246),(-.335,.239),(0,.236),(.335,.239),(.384,.246),(.399,.266),
             (.419,.328),(.408,.351),(.316,.353),(0,.356),(-.316,.353),(-.408,.351),(-.419,.328),(-.399,.266)]
    d.draw(-.431,.431,d.floor,ridge,outline,.073,bead=.011)
    d.cooler(.365,.051,.294,mesh)
    d.fill(-.326,.326,ridge,d.top)
    splitter(o,rows,.033,paint)
    for s in (-1,1):
        def span(x):return sorted((s*x,s*d.limit))
        def mirror(points):return [(x*s,y) for x,y in points]
        aux=mirror([(.456,.26),(.47,.246),(.563,.245),(.689,.248),(.707,.253),(.728,.331),
            (.719,.345),(.581,.346),(.49,.343),(.465,.331)])
        d.draw(*span(.431),d.floor,ridge,aux,.06,bead=.012)
        shield(d,s*.557,.296,.075,.038,reflector,fog,.012)
        d.cover([Vector(p) for p in rounded(s*.557,.296,.081,.04,.018)],.0039)
        for y in (.264,.288,.312,.333):d.bar(*sorted((s*.651,s*.696)),y,.036,.0032,mesh)
        upper=mirror([(.354,.399),(.375,.42),(.431,.435),(.528,.439),(.713,.439),(.75,.427),
               (.742,.391),(.699,.383),(.521,.383),(.392,.383)])
        rim=d.draw(*span(.326),ridge,d.top,upper,.044,bead=.0051)
        # Independent outer indicator, inner reflector and marker lamp.
        shield(d,s*.512,.411,.093,.021,reflector,parking,.006)
        d.optic(s*.641,.411,.029,.006,.686)
        shield(d,s*.7,.409,.024,.02,direction,direction,.008)
        for x in (.409,.61,.672,.729):
            o.rod(d.at(s*x,.389,.005),d.at(s*x,.43,.005),.0027,seal,5)
        d.cover(rim,.0036)
        x=abs(rows[6][2][0])
        q=rows[6][2][2]
        o.oval((s*(x+.004),.419,q+.057),(.01,.024,.088),seal,15,8)
        o.oval((s*(x+.009),.419,q+.057),(.009,.02,.085),direction,15,8)

def cowl(d,x,y,r,trim,glassRadius=.85):
    # Round pressed collar twisting into the curve of the bumper. The
    # glass is set behind the leading edge to catch the arc of the reveal.
    radii=(1.07,1.037,.997,.94,.9,.848,.81,.796,.751)
    depths=(.032,.009,-.013,-.019,-.02,-.018,-.015,-.007,.006)
    rings=[[d.at(x+r*k*cos(a*tau/40),y+r*k*sin(a*tau/40),z) for a in range(40)]
              for k,z in zip(radii,depths)]
    d.o.patch(rings,lambda i,j:trim if i<5 else mesh if i==5 else metal if i==6 else seal,(0,0,-1),wrap=True)
    d.optic(x,y,r*glassRadius,-.008,1,fog)
    lensRing=[Vector((x+r*glassRadius*cos(tau*i/40),y+r*glassRadius*sin(tau*i/40))) for i in range(40)]
    d.cover(lensRing,.008,offset=-.012)
    for i in range(-5,6):
        col=r*i*.135
        h=sqrt((r*.712)**2-col*col)
        d.o.pipe([d.at(x+col,y+k*h/4,-.012) for k in range(-4,5)],.00071,chrome,4)
    for h in (-.273,.273):
        d.bar(x-r*.68,x+r*.68,y+h*r,-.012,.00081,reflector)

def garnish(d,s,x,y,z,w,h,m=direction):
    # Offset indicator with a cast backing and a pair of tiny retaining screws.
    center=s*x
    shield(d,center,y,w,h,m,m,z)
    d.cover([Vector(p) for p in rounded(center,y,w,h,min(.022,.674*h))],.0034,offset=z-.0022)
    for j in (-1,1):
        a=center+w*.892*j
        d.o.rod(d.at(a,y,z-.004),d.at(a,y,z-.005),.0029,metal,6)

def bnr32(o,rows,paint):
    d=split(o,rows,paint,.79)
    c=.473
    d.press=lambda x,y:-.0087*smooth(remap(x,.392,.158))*smooth(remap(y,.28,.42))
    aperture=[(-.399,.254),(-.373,.243),(-.206,.241),(0,.239),(.206,.241),(.373,.243),(.399,.254),
              (.433,.332),(.436,.376),(.425,.387),(.229,.393),(0,.395),(-.229,.393),
              (-.425,.387),(-.436,.376),(-.433,.332)]
    d.draw(-c,c,d.floor,d.top,aperture,.087,bead=.017)
    d.cooler(.403,.067,.32,metal)
    for s in (-1,1):
        edge=sorted((s*c,s*d.limit))
        # Upper and lower brake cooling ducts share a painted dividing vane.
        opening=[(.506,.268),(.537,.249),(.732,.249),(.75,.262),(.739,.33),
                 (.711,.366),(.671,.37),(.542,.371),(.524,.36)]
        d.draw(*edge,d.floor,.39,[(s*x,y) for x,y in opening],.067,bead=.009)
        for j in (-1,1):d.bar(*sorted((s*.549,s*.72)),.312+j*.025,.041,.004,mesh)
        lo,hi=sorted((s*.502,s*.749))
        o.patch([[d.at(x,.307+k,z) for x in axis(lo,hi,pitch=.012)] for k,z in
                 [(-.013,.043),(-.009,.002),(-.007,-.004),(.005,-.004),(.009,.002),(.012,.043)]],paint,(0,0,-1))
        signal=s*.62
        turn=d.draw(*edge,.39,d.top,rounded(signal,.429,.113,.031,.014),.042,bead=.005)
        shield(d,signal,.429,.1,.022,metal,parking,.009)
        d.cover(turn,.0031)
    splitter(o,rows,.069,seal)

def specR(o,rows,paint):
    d=split(o,rows,paint,.745)
    c=.428
    hole=[(-.389,.243),(-.357,.236),(0,.233),(.357,.236),(.389,.243),(.402,.277),(.396,.316),
          (.356,.366),(.294,.385),(.19,.393),(0,.397),(-.19,.393),(-.294,.385),
          (-.356,.366),(-.396,.316),(-.402,.277)]
    d.draw(-c,c,d.floor,d.top,hole,.079,bead=.016)
    d.cooler(.354,.062,.309,reflector)
    for s in (-1,1):
        opening=[(.446,.265),(.465,.249),(.522,.24),(.65,.243),(.697,.256),(.722,.304),
                 (.713,.353),(.67,.39),(.584,.392),(.526,.385),(.477,.344)]
        d.draw(*sorted((s*c,s*d.limit)),d.floor,d.top,[(s*x,y) for x,y in opening],.066,bead=.014)
        cowl(d,s*.587,.316,.079,seal,.744)
        for j in range(-1,2):
            d.bar(*sorted((s*.648,s*.699)),.311+.026*j,.044,.005,mesh)
    splitter(o,rows,.037,paint)

def rz(o,rows,paint):
    d=split(o,rows,paint,.773)
    c=.479
    d.press=lambda x,y:.023*smooth(remap(x,.46,.617))*smooth(remap(y,.4,.323))
    hole=[(-.389,.207),(-.29,.206),(0,.205),(.29,.206),(.389,.207),(.427,.224),(.449,.299),
          (.451,.358),(.425,.378),(.233,.381),(0,.383),(-.233,.381),(-.425,.378),(-.451,.358),(-.449,.299),(-.427,.224)]
    d.draw(-c,c,d.floor,d.top,hole,.083,bead=.013)
    d.cooler(.409,.071,.294,mesh)
    for s in (-1,1):
        opening=[(.517,.22),(.54,.212),(.669,.226),(.703,.241),(.738,.312),(.741,.376),(.713,.395),
                 (.62,.389),(.56,.366),(.53,.314)]
        d.draw(*sorted((s*c,s*d.limit)),d.floor,d.top,[(s*x,y) for x,y in opening],.068,bead=.012)
        # The return at the inboard edge of the vent is painted all the way
        # around to the deep air channel. Indicator sits on the outer wall.
        rows2=[]
        for i in range(9):
            t=i/8
            row=[]
            for j in range(12):
                u=j/11
                x=lerp(.523+.028*t,.599+.027*t,u)
                y=.215+t*(.141+.012*u)
                row.append(d.at(s*x,y,.002+.064*u*u))
            rows2.append(row)
        o.patch(rows2,paint,(0,0,-1))
        garnish(d,s,.679,.342,.013,.044,.026)
        for j in range(3):
            d.bar(*sorted((s*.61,s*.692)),.251+j*.022,.049,.0031,seal)
    splitter(o,rows,.043,seal)

def evolution(o,rows,paint):
    d=split(o,rows,paint,.755)
    c=.403
    # An exposed intercooler flanked by the two large auxiliary reflectors.
    hole=[(-.363,.212),(-.245,.209),(0,.209),(.245,.209),(.363,.212),(.379,.235),(.378,.401),
          (.343,.431),(.227,.438),(0,.439),(-.227,.438),(-.343,.431),(-.378,.401),(-.379,.235)]
    d.draw(-c,c,d.floor,d.top,hole,.086,bead=.011)
    d.cooler(.362,.105,.324,metal)
    for s in (-1,1):
        edge=sorted((s*c,s*d.limit))
        contour=[(.416,.282),(.453,.235),(.543,.214),(.652,.213),(.696,.223),(.732,.332),
                 (.728,.425),(.694,.445),(.602,.459),(.531,.462),(.466,.433),(.424,.382)]
        d.draw(*edge,d.floor,d.top,[(s*x,y) for x,y in contour],.065,bead=.014)
        cowl(d,s*.533,.336,.134,paint,.763)
        for j in range(-2,3):
            x=.689
            d.bar(*sorted((s*(x-.04),s*(x+.017))),.339+j*.036,.031,.0039,mesh)
    splitter(o,rows,.094,paint)

builders={'r32':bnr32,'evo':evolution,'fd':infini,'nsx':na1,'s15':specR,'supra':rz}
