"""Pressed glass, headlamp bowls and upper grille details on the two fixed-lamp cars."""
from mesh import *
from projectors import path
from fascia import rounded,chrome,seal,metal,cavity,mesh,optic

polished=mat('e2e2d8',.241,.692,76,.048)
rib=mat('b5b5ac',.194,.748,76,.123)
cast=mat('7e8489',.327,.471)
quartz=mat('f8f3de',.163,.254,76,.758)
crystal=mat('b8ced7',.145,.57,76,.294)
ceramic=mat('5e6a75',.193,.66)
amber=mat('e47610',.201,.307,4,.097)
orange=mat('f59823',.273,.197,4,.197)
pale=mat('ffca5e',.197,.463,4,.214)
anodized=mat('393630',.362,.724)
glass=mat('b9d2db',.079,.152,63)
vermillion=mat('c52d2c',.25,.59,123)
forward=(0,0,-1)

# Both outlines sit above the same pressed bumper. They differ in the
# height of the inner corner and the side of the wing that the lamp meets.
main={
    'r32':[(.229,.578),(.248,.618),(.29,.628),(.48,.633),(.547,.627),(.572,.614),
           (.561,.519),(.537,.502),(.341,.501),(.26,.505),(.233,.513)],
    'evo':[(.283,.64),(.304,.664),(.456,.669),(.578,.662),(.603,.651),
           (.616,.545),(.592,.533),(.356,.538),(.32,.546),(.296,.602)]}
sideLamp={
    'r32':[(.559,.524),(.573,.614),(.61,.626),(.658,.614),(.715,.588),(.782,.555),(.798,.538),
           (.774,.517),(.66,.504),(.581,.503)],
    'evo':[(.598,.648),(.639,.66),(.704,.654),(.741,.632),(.78,.558),
           (.769,.535),(.668,.529),(.621,.536)]}

def coordinates(o,k,x,y,w,h):
    for j in range(k,len(o.f)):
        o.uv[j]=[(.5+.5*(abs(o.v[i][0])-x)/w,.5+.5*(o.v[i][1]-y)/h) for i in o.f[j]]

def unit(o,half,evo,sign):
    name='evo' if evo else 'r32'
    mid=.599 if evo else .564
    def at(x,y,d=0):
        # Leave the plan curvature to the common final press in vehicles.py.
        sweep=.062*smooth(remap(x,.554,.801))
        return (sign*x,y,-half-.056+sweep+.078*(y-mid)+d)
    def glasswork(points,turn):
        contour=list(path(points,5))
        anchor=sum(contour,Vector((0,0)))/len(contour)
        glow=orange if turn else cast
        def ring(scale,depth):
            return [at(*anchor.lerp(p,scale),depth) for p in contour]
        rim=[(1.056,.054),(1.061,.019),(1.055,.009),(1.023,.006),(1,.005),(.998,.008),
             (.984,.014),(.967,.024),(.911,.032),(.54,.035),(.01,.039)]
        surface=[cavity,seal,seal,mesh,seal,metal,chrome,amber if turn else polished,glow,glow]
        o.patch([ring(f,t) for f,t in rim],lambda i,j:surface[i],forward,wrap=True)
        shield=[]
        for r in (1,.986,.954,.89,.76,.58,.38,.21,.063,.007):
            shield.append(ring(r,.005-.0093*sqrt(max(0,1-r*r))))
        first=len(o.f)
        o.patch(shield,glass,forward,wrap=True)
        o.panel(shield[-1],glass,forward)
        for i in range(first,len(o.f)):
            # Negative U selects the fluting inside this lens.
            o.uv[i]=[(-2 if turn else -1,(o.v[k][1]-mid)*7.) for k in o.f[i]]
    glasswork(main[name],False)
    glasswork(sideLamp[name],True)
    def reflector(x,y,w,h,square=False):
        k=len(o.f)
        rows=[]
        for t,d in ((1.03,.021),(1.019,.008),(1,.007),(.981,.009),(.957,.012),
                    (.872,.016),(.71,.021),(.47,.026),(.252,.028),(.151,.021),(.079,.015),(.005,.014)):
            radius=(.43 if square else .737)*min(w,h)*t
            rows.append([at(a,b,d) for a,b in rounded(x,y,w*t,h*t,radius)])
        surfaces=(mesh,chrome,metal,chrome,polished,rib,polished,rib,metal,quartz,quartz)
        o.patch(rows,lambda i,j:surfaces[i],forward,wrap=True)
        # Flat flutes pick up moving highlights inside the reflector.
        for j in range(-7,8):
            u=j/8
            l=h*(.851-.305*u**6)
            a=x+u*w
            o.pipe([at(a,y+l*t/5,.012+.014*(1.-u*u)*(1.-t*t/25)) for t in range(-5,6)],.00092,chrome,4)
        coordinates(o,k,x,y,w,h)
    if evo:
        reflector(.424,.60,.105,.055,True)
        reflector(.563,.598,.035,.051,True)
        lower,upper=.331,.593
    else:
        reflector(.329,.566,.076,.055)
        x=.483
        k=len(o.f)
        rows=[]
        for r,d in ((.069,.022),(.066,.009),(.062,.007),(.057,.009),(.054,.017),(.049,.02),
                    (.046,.011),(.044,.008),(.041,.01),(.036,.014),(.032,.008),(.024,.004),(.013,.002),(.0003,.001)):
            rows.append([at(x+r*cos(a*tau/36),mid+r*.912*sin(a*tau/36),d) for a in range(36)])
        surfaces=(cast,chrome,anodized,chrome,ceramic,metal,chrome,seal,ceramic,crystal,crystal,crystal,crystal)
        o.patch(rows,lambda i,j:surfaces[i],forward,wrap=True)
        coordinates(o,k,x,mid,.053,.053)
        lower,upper=.252,.397
    for i in range(20):
        x=lerp(lower,upper,i/19)
        o.rod(at(x,mid-.049,.0051),at(x,mid+.052,.0051),.00074,metal if i%4 else chrome,5)
    for h in (-.041,-.012,.017,.044):
        o.pipe([at(lerp(lower,upper,i/9),mid+h,.0058) for i in range(10)],.00059,silverTone,4)
    # The corner lamp wraps onto the return. Ribbing is behind the clear lens.
    a,b=(.623,.753) if evo else (.584,.758)
    for j in range(21):
        u=j/20
        x=lerp(a,b,u)
        low=mid-(.051 if evo else .05)+.009*u
        high=mid+(.041-.058*u**3 if evo else .047-.068*u**1.4)
        o.rod(at(x,low,.009),at(x,high,.009),.00289,amber if j%4 else pale,5)
    x=.675 if evo else .636
    for j in range(3):
        y=mid-.013+j*.01
        o.rod(at(x-.026,y,.007),at(x+.026,y,.007),.0027,orange,5)
    o.pipe([at(a-.013,mid-.061,.007),at(a-.014,mid,.005),at(a-.02,mid+.049,.007)],.0027,seal,6)

silverTone=mat('c2c4bd',.249,.512)
def grille(o,half,evo,paint):
    def at(x,y,d=0):
        return (x,y,-half-.046+d+.047*x*x)
    if evo:
        outline=[(-.246,.648),(-.143,.648),(0,.648),(.143,.648),(.246,.648),
            (.258,.64),(.227,.588),(.199,.577),(.089,.568),(0,.568),
            (-.089,.568),(-.199,.577),(-.227,.588),(-.258,.64)]
        x0=.25;y=.611
    else:
        outline=rounded(0,.566,.232,.059,.021)
        x0=.215;y=.566
    contour=list(path(outline,4))
    origin=Vector((0,y))
    rings=[[at(*origin.lerp(p,a),d) for p in contour]
            for a,d in ((1.141,.04),(1.111,.011),(1.073,.004),(1.025,.002),
                        (1,.005),(.992,.012),(.98,.022),(.911,.024),(.014,.026))]
    finish=paint if evo else seal
    surfaces=(finish,finish,finish,finish,seal,seal,cavity,cavity)
    o.patch(rings,lambda i,j:surfaces[i],forward,wrap=True)
    for j in range(-12,13):
        x=x0*j/13
        h=.034 if evo else .05
        o.rod(at(x*.889 if evo else x,y-h,.02),at(x,y+h,.02),.0031,mesh,5)
    if evo:
        for s in (1,-1):
            o.panel([at(s*a,b,-.0001) for a,b in [(.132,.57),(.12,.599),(.079,.583),(.066,.57)]],paint,forward)
        for i in range(3):
            u,v=sin(i*tau/3),cos(i*tau/3)
            p=[at(u*d+v*k,y+v*d-u*k,-.0042) for d,k in ((0,0),(.0176,.0107),(.035,0),(.0176,-.0107))]
            o.panel(p,vermillion,forward)
            o.pipe(p+p[:1],.00121,chrome,5)
    else:
        for i in range(-1,2):
            h=y+i*.029
            o.patch([[at(x*x0/12,h+t,d) for x in range(-12,13)] for t,d in
                     [(-.009,.018),(-.005,.005),(-.002,0),(.002,0),(.005,.005),(.008,.021)]],
                    lambda i,j:seal if i!=3 else anodized,forward)
        o.pipe([at(x*x0/12,y+.056,.002) for x in range(-12,13)],.0046,metal,6)

def outlet(o,half,deck,edge,paint):
    # A single recessed mesh outlet follows the transverse crown of the
    # aluminium bonnet. The mounting frame has a soft rolled leading edge.
    mid=-half+.816
    def at(x,p,h=0):
        z=mid+p
        return x,deck(z,abs(x)/edge(z))+h,z
    profile=[(.352,.142,.026,.0016),(.348,.138,.026,.0051),(.339,.134,.024,.0063),
             (.334,.13,.024,.0051),(.331,.126,.024,.0048),(.329,.124,.024,.0032)]
    rings=[[at(x,z,y) for x,z in rounded(0,0,w,d,r)] for w,d,r,y in profile]
    o.patch(rings,lambda i,j:paint if i<=2 else seal,(0,1,0),wrap=True)
    def yspan(x):
        return .124-.007*(x/.333)**12
    o.patch([[at(i/40*.331,j/10*yspan(i/40*.331),.0036) for i in range(-40,41)] for j in range(-10,11)],
            cavity,(0,1,0))
    for j in range(-10,11):
        z=j*.011
        o.pipe([at(i*.0165,z,.0052) for i in range(-20,21)],.0018,anodized,4)
    for i in range(-24,25):
        x=i*.0133
        o.pipe([at(x,j*.0294,.0053) for j in range(-4,5)],.00122,mesh,4)
    for x in (-.265,0,.265):
        for p in (-.128,.128):
            o.rod(at(x,p,.0058),at(x,p,.0077),.0032,metal,8)
