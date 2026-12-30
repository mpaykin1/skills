"""Pressed wheel openings, belt mouldings and door fittings."""
from mesh import mat,cos,sin,pi,lerp,smooth,remap,sqrt

underseal=mat('111215',.842,.027)
liner=mat('18191b',.799,.033)
rubber=mat('1c1e21',.516,.062)
lip=mat('242427',.328,.166)


def wheelhouse(o,side,wheel,hub,radius,x_at,finish,angular):
    # A turned-in flange also covers the leading and trailing vertical
    # edges. Extend the liner around the wheel rather than letting the
    # exposed cut edge catch the light above the tyre.
    steps=56
    coords=[(0.,k/8) for k in range(8)]
    coords.extend((i*pi/steps,1.) for i in range(steps+1))
    coords.extend((pi,i/8) for i in range(7,-1,-1))
    rows=[]
    for theta,up in coords:
        row=[]
        for panel,(width,offset) in enumerate(((.049,-.009),(.033,.001),(.021,.009),
                (.013,.013),(.007,.014),(.002,.013),(-.001,.011),
                (-.004,.004),(-.005,-.017),(-.004,-.054),(-.009,-.14),(-.018,-.264))):
            normal=radius+width+.026*(1-up)
            p=wheel+normal*cos(theta)
            y=lerp(.184,hub,up)+normal*sin(theta)
            fade=.55+.45*smooth(remap(up,0,.78))
            face=x_at(p,y)+(.005+.004*up)+offset*fade
            if panel>=8:face=x_at(p,y)+offset
            inset=smooth(remap(up,.33,0))*.018
            row.append((side*(face-inset),y,p))
        rows.append(row)
    def front(i,j):
        theta=.5*(coords[i][0]+coords[i+1][0])
        return (side,0,0) if j<6 else (side*.117,-sin(theta),-cos(theta))
    def color(i,j):
        if j>=9:return liner if j==9 else underseal
        if j>=7:return rubber
        return lip if angular else finish
    o.patch(rows,color,front)
    for k in (0,-1):o.panel(rows[k],underseal,(0,-1,0))

steel=mat('aeafac',.254,.814)
rim=mat('bcb6a7',.163,.971)
satin=mat('232324',.431,.214)
grip=mat('0d0c10',.567,.071)


def insert(o,s,surface,center,height,w,h,exponent,levels,materials,uv=False):
    # The outline follows the actual stamping on a door, including the
    # longitudinal flare over the rear wheel. Each ring has its own depth.
    rows=[];chart=[]
    for k,d,dy in levels:
        row=[];coords=[]
        for j in range(32):
            a=-2*pi*s*j/32
            x,y=cos(a),sin(a)
            u=(1 if x>=0 else -1)*abs(x)**exponent
            v=(1 if y>=0 else -1)*abs(y)**exponent
            p=center+u*w*k
            q=height+v*h*k+dy
            row.append((s*(surface(p,q)+d),q,p))
            coords.append((.5+.5*u*k,.5+.5*v*k))
        rows.append(row);chart.append(coords)
    o.patch(rows,lambda i,j:materials[i],uv=chart if uv else None,wrap=True)
    o.panel(rows[-1],materials[-1],(s,0,0),chart[-1] if uv else None)

def indicator(o,name,s,skin,p,y,amber,cover):
    if name=='nsx':return
    width,height,profile={
        'ae86':(.036,.015,.382),'fd':(.037,.019,.617),'r32':(.041,.018,.443),
        'evo':(.034,.021,.739),'s15':(.037,.018,.927),'supra':(.039,.018,.716)
    }[name]
    k=mat('8a360c',.254,.347)
    insert(o,s,skin,p,y,width,height,profile,
        [(1.055,-.003,0),(1.07,.002,0),(1.037,.004,0),(.981,.005,0),(.921,.0055,0),(.901,.0063,0),(.537,.0078,0),(.05,.008,0)],
        [liner,rubber,rubber,k,rim,amber,amber],True)
    # A serrated reflector with a chromed rim under a smooth clear cap.
    for j in range(-5,6):
        h=height*.72*(1.-abs(j/6)**(2/profile))**(profile*.5)
        z=p+j*width*.143
        x=s*(skin(z,y)+.0083)
        o.rod((x,y-h,z),(x,y+h,z),.00058,k,4)
    insert(o,s,skin,p,y,width,height,profile,
        [(.971,.002,0),(.989,.0074,0),(.941,.0091,0),(.763,.011,0),(.351,.0128,0),(.01,.013,0)],
        [cover]*5,True)


def pull(o,name,s,skin,p,y,paint,key):
    # Rolled edge around a finger recess with a separate, sprung lever.
    ae=name=='ae86'
    w,h,shape={
        'ae86':(.074,.025,.274),'r32':(.082,.027,.512),
        'evo':(.084,.025,.579),'s15':(.084,.027,.764),'supra':(.087,.029,.817)
    }[name]
    hardware=satin if ae else paint
    insert(o,s,skin,p,y,w,h,shape,[(1.074,-.003,0),(1.072,.002,0),
        (1.027,.0047,0),(.981,.0064,0),(.941,.0063,0),(.912,.0051,0),
        (.846,.0032,0),(.667,.0023,-.0021),(.331,.002,-.0024),(.032,.002,-.002)],
        [hardware,hardware,hardware,hardware,satin,liner,grip,grip,grip])
    # From the top edge, over the face and into the shadow below the grip.
    rows=[]
    for j in range(23):
        u=j/11-1
        t=smooth(remap(abs(u),.746,1))
        z=p+w*.961*u
        top=y+h*(.854-.199*t)
        row=[]
        for c,d in ((-.02,.002),(0,.007),(.091,.011),(.355,.014),(.77,.015),
                    (.848,.014),(.893,.012),(.991,.007),(1.,.0053)):
            q=top-h*c*(1.-.424*t)
            depth=lerp(d+.0027*(1-u*u),.0043,t)
            row.append((s*(skin(z,q)+depth),q,z))
        rows.append(row)
    o.patch(rows,lambda i,j:hardware if j<6 else rubber,(s,0,0))
    if key:
        z=p+w*.543
        q=y-h*1.373
        x=skin(z,q)
        steps=[(-.001,.0126),(.001,.0137),(.003,.0132),(.004,.0116),
               (.0043,.01),(.0035,.009),(.0034,.0046)]
        o.profile((s*x,q,z),(s,0,0),steps,lambda i,j:(grip,satin,steel,rim,rim,steel)[i],28,True)
        o.box((s*(x+.0039),q,z),(.0012,.0023,.0121),underseal)
        o.box((s*(x+.0041),q+.0011,z-.002),(.0012,.0032,.0031),liner)

def belt(o,name,s,finish,x_at,half,wheel,hub,radius,joints):
    # The three lengths of strip terminate in the wheel moulding. Split
    # the centre one at each door, with a mitred return into the door edge.
    ae=name=='ae86'
    lining=rubber if ae else finish
    high=lip if ae else finish
    if ae:
        section=[(.507,-.007,liner),(.505,.002,satin),(.501,.008,high),
                 (.493,.013,high),(.473,.013,lining),(.467,.012,satin),
                 (.465,.01,finish),(.449,.009,finish),(.448,.011,lip),
                 (.443,.013,lip),(.429,.014,rubber),(.424,.011,liner),
                 (.418,.006,liner),(.416,-.006,liner)]
    elif name=='r32':
        section=[(.486,-.003,liner),(.484,.002,finish),(.479,.008,finish),
                 (.471,.009,finish),(.452,.01,finish),(.447,.008,finish),
                 (.444,.007,satin),(.441,.005,satin),(.436,.002,liner),(.435,-.001,liner)]
    else:
        section=[(.494,-.003,liner),(.488,.002,finish),(.474,.006,finish),
                 (.458,.008,finish),(.438,.004,finish),(.429,.002,finish),
                 (.427,-.003,liner)]
    limit=sqrt((radius+.018)**2-(.461-hub)**2)
    for a,b in [(-half+.021,-wheel-limit),(-wheel+limit,wheel-limit),(wheel+limit,half-.024)]:
        edge=[a]+[z for z in joints if a+.011<z<b-.011]+[b]
        for left,right in zip(edge,edge[1:]):
            start=left+.002 if left!=a else left
            end=right-.002 if right!=b else right
            n=int((end-start)/.047)
            path=[start,start+.002,start+.007]+[lerp(start+.012,end-.012,u/max(n,1)) for u in range(n+1)]+[end-.007,end-.002,end]
            rows=[]
            center=.461
            for p in path:
                row=[]
                taper=smooth(remap(min(end-p,p-start),0,.009))
                for height,depth,_ in section:
                    y=lerp(center,height,.902+.098*taper)
                    cut=limit-(max((radius+.018)**2-(y-hub)**2,0))**.5
                    near=min((abs(p-w) for w in (-wheel,wheel)))
                    offset=cut*smooth(remap(near-limit,.129,0))
                    q=p+offset*(1 if abs(p)<wheel else -1)*(1 if p>0 else -1)
                    x=x_at(q,y)+lerp(-.003,depth,.413+.587*taper)
                    row.append((s*x,y,q))
                rows.append(row)
            o.patch(rows,lambda i,j:section[j][2],(s,0,0))
            for k in (0,-1):
                row=rows[k]
                inward=[(x-s*.018,y,p) for x,y,p in row]
                o.patch([row,inward],liner,(0,0,-1 if k==0 else 1))

def closing_panel(o,skin,flank,finish,direction):
    """Zip the outermost ring onto the quarter panel at its actual vertices."""
    o.patch([line[1:-1] for line in skin],finish,(0,.021,direction))
    def blend_column(a,b):
        # Pair by vertical distance along each edge. Keep every original
        # vertex so the tangents join across different sampling densities.
        i=j=0
        def height(edge,i):
            if i>=len(edge):return 2.
            return remap(edge[i][1],edge[0][1],edge[-1][1])
        while i<len(a)-1 or j<len(b)-1:
            if height(a,i+1)<height(b,j+1):
                yield a[i],b[j],a[i+1]
                i+=1
            else:
                yield a[i],b[j],b[j+1]
                j+=1
    for s in (-1,1):
        outer=[(s*x,y,z) for x,y,z in flank]
        inner=[row[-2 if s>0 else 1] for row in skin]
        for face in blend_column(inner,outer):
            o.face([o.vert(p) for p in face],finish,(s*.043,0,direction),True)

def pillar_latch(o,sign,fd,center,height,surface):
    """Inset vertical pull fitted into the swept trailing edge of the glass."""
    w,h=(.048,.089) if fd else (.031,.104)
    def point(u,v,depth):
        p=center+u*w-v*h*(.183 if fd else .307)
        y=height+v*h
        return (sign*(surface(p,y)+depth),y,p)
    shell=[]
    for k,d in ((1.108,-.003),(1.08,.006),(1,.011),(.937,.013),(.846,.012),
            (.769,.009),(.72,.004),(.569,.002),(.119,.002)):
        row=[]
        for j in range(28):
            a=j*2*pi/28
            def shaping(x):
                return (1 if x>=0 else -1)*abs(x)**(.672 if fd else .461)
            v=shaping(sin(a))*k
            row.append(point(k*shaping(cos(a))*(1-.146*v),v,d))
        shell.append(row)
    o.patch(shell,lambda i,j:lip if i<4 else underseal,(sign,0,0),wrap=True)
    o.panel(shell[-1],underseal,(sign,0,0))
    blade=[]
    for j in range(17):
        v=-.843+1.686*j/16
        amt=smooth(remap(abs(v),.45,.898))
        row=[]
        for u,d in ((-.306,.0),(-.336,.005),(-.238,.008),(.118,.009),
                (.289,.007),(.323,.003),(.316,-.004)):
            row.append(point(.446+u*(1-.373*amt),v,.012+d-.004*amt))
        blade.append(row)
    o.patch(blade,lambda i,j:satin if j!=1 else steel,(sign,0,0))

def inner_tub(o,side,rail,wz,hub,radius):
    # The splash guard ends on the side rail. Leave a window for the damper
    # and half shaft, with a folded lip above each lower control arm.
    def ring(i,style):
        angle=pi*i/32
        depth,arc=style
        y=hub+arc*sin(angle)
        q=wz+arc*cos(angle)
        return side*(rail+depth),y,q
    curve=[(.024,radius+.034),(.016,radius+.023),(.006,radius+.019),
           (-.014,radius+.008),(-.017,radius-.006),(-.018,radius-.049),
           (-.022,.183),(-.031,.158),(-.061,.143)]
    profile=[[ring(i,d) for i in range(33)] for d in curve]
    o.patch(profile,lambda i,j:lip if i==3 else liner if i==6 else underseal,(side,0,0))
    for d in (-1,1):
        end=[row[0 if d>0 else -1] for row in profile]
        o.patch([end,[(x,y-.046,q) for x,y,q in end],
            [(x-.019*side,.182,q+d*.018) for x,y,q in end]],underseal,(side,0,0))
        o.pipe([(side*(rail-.016),.211,wz+d*.169),(side*(rail-.014),hub,wz+d*.161),
            (side*(rail-.01),hub+.067,wz+d*.152)],.0065,liner,6)
        for offset in (.214,.271):
            x=rail-.019
            o.rod((side*x,hub+.022,wz+d*offset),(side*(x+.013),hub+.022,wz+d*offset),.009,lip,6)
