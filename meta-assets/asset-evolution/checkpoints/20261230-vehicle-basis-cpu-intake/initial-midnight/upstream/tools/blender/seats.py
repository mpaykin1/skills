"""Seat pans, reclining backs, trimmed shoulder openings and head restraints."""
from mesh import mat,pi,cos,sin,lerp,remap,smooth

welt=mat('1c1b1f',.539,.08,214)
guide=mat('23262a',.417,.16,214)
ring=mat('101214',.722,.05,214)
shank=mat('a9a9a5',.32,.74,214)
rail=mat('242529',.632,.307,214)
buckle=mat('b13522',.546,.14,214)
webbing=mat('19191c',.911,.03,214)
palette=('686663','46474b','4c4c52','954332','83231d','6f7476','3c3c42')
edging=('3a3636','2f2e34','33333b','313037','581a1a','3e4049','26262d')
def profile(table,t):
    for a,b in zip(table,table[1:]):
        if t<=b[0]:
            q=remap(t,a[0],b[0])
            return lerp(a[1],b[1],.72*q+.28*smooth(q))
    return table[-1][1]

def seat(o,spec,index,s):
    start=len(o.v)
    x=s*abs(spec['seat']['x'])
    h=min(spec['height']-.126,spec['seat']['y']+.095)
    racing=index in (2,3,6)
    integrated=racing or index in (1,4)
    shell=mat(edging[index],.654,.068,214)
    cloth=mat(palette[index],.774 if index!=4 else .532,.049,215)
    thread=mat('8f503c' if index in (1,3,4) else '706764',.682,.066,214)
    w=[.203,.211,.224,.226,.211,.213,.228][index]
    top=h if integrated else h-.204
    base=.456
    span=top-base
    rake=.24 if index in (1,4,6) else .198
    # Cross-sections at the hip, lower back, shoulders and neck.
    shape=[(0,.91),(.16,1.002),(.38,.964),(.52,1.001)]
    if integrated:
        shape.extend([(.61,1.12 if racing else .957),(.656,1.103 if racing else .939),
             (.69,.968),(.742,.771),(.79,.704),(.889,.665),(.953,.648),(.981,.585),(1,.392)])
    else:
        shape.extend([(.77,.98),(.904,.903),(.956,.81),(.986,.749),(1,.63)])

    def section(u,t,back=False):
        y=base+span*t
        a=abs(u)
        z=.194+(y-base)*rake+.019*smooth(remap(t,.691,1))
        hem=.022*smooth(remap(t,.945,1))
        lip=smooth(remap(a,.844,1))
        bolster=smooth(remap(a,.413,.841))*(1.-smooth(remap(t,.66,.797)))
        hold=.074+.036*int(racing)
        if back:
            p=z+.074-.024*a*a-.041*lip-hem
        else:
            p=z-.069-.009*a-boost(t)*bolster*hold+.031*lip+hem
        return (x+u*profile(shape,t)*w,y,p)
    def boost(t):
        return profile([(0,.491),(.33,.853),(.421,.765),(.633,1),(.804,.671),(1,.674)],t)
    cols=[0,.092,.149,.24,.374,.485,.576,.643,.693,.754,.834,.896,.944,.983,1.]
    cols=[-q for q in cols[:0:-1]]+cols
    rows=sorted(set([t for t,_ in shape]+[.058,.108,.273,.445,.491,.567,.704,.714,.732,.759,.784,.802,.847,.922,.991]))
    # The openings share their perimeter with the actual panel. Round the
    # two entry lips on the inside of each opening and connect them by a duct.
    a,b,c,d=.092,.643,.704,.802
    for back in (True,False):
        sign=1 if back else -1
        grid=[[o.vert(section(u,t,back)) for u in cols] for t in rows]
        for i in range(len(rows)-1):
            t=.5*(rows[i]+rows[i+1])
            for j in range(len(cols)-1):
                u=abs(.5*(cols[j]+cols[j+1]))
                if racing and a<u<b and c<t<d:continue
                fabric=not back and u<(.485 if integrated else .576) and t<(.656 if integrated else .956)
                m=cloth if fabric else shell
                if back and u>.983:m=welt
                uv=[(index+cols[q]*.371+.5,rows[r]) for r,q in ((i,j),(i,j+1),(i+1,j+1),(i+1,j))]
                o.face([grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]],m,
                    (0,0,sign),True,uv)
    for t in (0,1):
        cap=[section(u,t) for u in cols]
        back=[section(u,t,True) for u in cols]
        crown=[(i[0],i[1]+.006*t,(i[2]+j[2])*.5) for i,j in zip(cap,back)]
        o.patch([cap,crown,back],shell,(0,2*t-1,0))
    for side in (-1,1):
        left=[section(side,t) for t in rows]
        right=[section(side,t,True) for t in rows]
        def arc(f):
            return [(p[0]+.009*side*sin(pi*f),p[1],lerp(p[2],q[2],f)) for p,q in zip(left,right)]
        o.patch([left,arc(.17),arc(.5),arc(.83),right],shell,(side,0,0))
        o.pipe(arc(.21),.0021,welt,6)
        o.pipe([section(side*.576,t) for t in rows if t<=.656],.0017,thread,5)
        if racing:
            ucol=[u for u in cols if a<=u<=b]
            trow=[t for t in rows if c<=t<=d]
            frame=[(u,c) for u in ucol[:-1]]+[(b,t) for t in trow[:-1]]
            frame+=[(u,d) for u in ucol[:0:-1]]+[(a,t) for t in trow[:0:-1]]
            def band(f,offset,blend):
                points=[]
                for u,t in frame:
                    u0=(2*u-b-a)/(b-a);t0=(2*t-d-c)/(d-c)
                    factor=f/(u0**4+t0**4)**.25 if f else 1.
                    p=section(lerp(a,b,.5+.5*u0*factor)*side,lerp(c,d,.5+.5*t0*factor))
                    q=section(lerp(a,b,.5+.5*u0*factor)*side,lerp(c,d,.5+.5*t0*factor),True)
                    points.append((p[0],p[1],lerp(p[2],q[2],blend)+offset))
                return points
            trim=[band(0,0,0),band(.992,0,0),band(.952,-.004,0),band(.893,-.005,0),
                  band(.759,-.005,0),band(.688,.001,0),band(.671,.014,0),band(.671,-.012,1),
                  band(.712,0,1),band(.811,.002,1),band(.948,.002,1),band(0,0,1)]
            o.patch(trim,lambda i,j:shell if i in (0,10) else ring if i in (5,6,7) else guide,wrap=True)

    # Lumbar pads and horizontal tucks in the center panel.
    for j in range(4 if index!=5 else 7):
        t=.203+j*(.098 if integrated else .092)
        pts=[section(u,t) for u in cols if abs(u)<=.485]
        o.pipe([(a,y,z-.0006) for a,y,z in pts],.0021,welt,6)
    if not integrated:
        # Posts with separate collars and a softly rolled pad.
        for sign in (-1,1):
            a,p=x+.062*sign,.195+(top-base)*rake
            o.rod((a,top-.011,p),(a,top+.071,p+.009),.0074,shank,10)
            o.rod((a,top-.003,p),(a,top+.011,p),.015,guide,10,.012)
        rows=[]
        def box(q):return (-1 if q<0 else 1)*abs(q)**.577
        for v,f in [(0,.519),(.074,.868),(.153,.956),(.311,1),(.584,.993),(.861,.953),(.939,.829),(1,.521)]:
            rows.append([(x+box(cos(j*pi/14))*f*.133,top+.033+.171*v,
                         .186+(top-base)*rake+.019*v+.079*f*box(sin(j*pi/14))) for j in range(28)])
        o.patch(rows,shell,wrap=True)
        o.panel(rows[0],welt,(0,-1,0))
        o.panel(rows[-1],shell,(0,1,0))
        for j in (2,5):o.pipe([*rows[j],rows[j][0]],.002,welt,5)
    # Tapered cushion, side pads and the buckle on the transmission side.
    o.box((x,.461,-.033),(2*w,.149,.511),shell,(-.033,0,0),.047)
    o.box((x,.51,-.054),(w*1.43,.083,.419),cloth,(.061,0,0),.032)
    for sign in (-1,1):
        railx=x+sign*w*.776
        o.oval((railx,.521,-.048),(.064,.079,.231),shell,14,9,(.12,0,.083*sign))
        o.box((railx,.401,-.076),(.032,.053,.459),rail,bevel=.008)
        a=x+sign*(w+.004)
        o.rod((a,.485,.125),(a+.021*sign,.485,.125),.047,guide,20,.041)
        o.rod((a+.021*sign,.485,.125),(a+.025*sign,.485,.125),.032,welt,14)
    a=x-s*(w+.012)
    o.pipe([(a,.4,.091),(a,.528,.056),(a,.587,.029)],.019,webbing,7)
    o.box((a,.594,.025),(.044,.078,.056),guide,(-.241,0,0),.009)
    o.box((a,.631,.009),(.032,.007,.029),buckle,(-.241,0,0),.003)
    # Lower the pan into the floor well. The shoulders and head restraint
    # still end at the original station below the curved headlining.
    drop=1.205-spec['seat']['y']
    for i in range(start,len(o.v)):
        x,y,z=o.v[i]
        o.v[i]=(x,y-drop*(1-smooth(remap(y,.618,.918))),z)
