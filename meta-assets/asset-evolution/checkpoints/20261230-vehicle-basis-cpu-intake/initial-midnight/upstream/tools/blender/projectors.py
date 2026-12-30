"""Aperture, stamped returns, reflector bowls and glazed shields for the two swept lamps."""
from mesh import *
from mathutils.bvhtree import BVHTree
from math import hypot

rim=mat('242423',.245,.451)
chrome=mat('eee8d9',.171,.941)
aluminium=mat('9ba1a4',.291,.779)
black=mat('0d1017',.417,.18)
reflector=mat('656670',.201,.673)
reflective=mat('99978a',.185,.879)
glas=mat('8ba4aa',.072,.113,63)
focus=mat('9eafba',.106,.678,76,.137)
lamp=mat('d1d2b1',.115,.558,76,.291)
side=mat('cd8022',.235,.51,4,.037)

# Project along a fixed vector across both the curved bonnet and the front
# closing panel. The tool coordinates are lateral distance and y + .56 z.
silvia=[(.207,.492),(.257,.487),(.396,.485),(.558,.491),(.67,.515),
        (.736,.572),(.789,.69),(.795,.743),(.762,.764),(.677,.754),
        (.55,.71),(.398,.649),(.294,.596),(.239,.541)]
supra=[(.247,.505),(.259,.469),(.332,.461),(.496,.472),(.591,.492),
       (.667,.532),(.721,.598),(.745,.707),(.735,.801),(.67,.827),
       (.557,.793),(.414,.732),(.326,.674),(.264,.584)]

def path(controls,n=7):
    pts=[Vector(q) for q in controls]
    for i,b in enumerate(pts):
        a=pts[i-1];c=pts[(i+1)%len(pts)];d=pts[(i+2)%len(pts)]
        for k in range(n):
            t=k/n
            yield b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))

def cut(model,outline,half):
    rows=[]
    for i,b in enumerate(outline):
        x,q=outline[i-1]
        dx,dq=b.x-x,b.y-q
        length=hypot(dx,dq)
        rows.append((x,q,dx/length,dq/length))
    # Thin triangles along the top face are far smaller than the rolled lip.
    # Interpolate a single intersection per shared edge so the mesh stays welded.
    cache={}
    def edge_value(i):
        if i in cache:return cache[i]
        x,y,z=model.v[i];x=abs(x);q=y+.56*(z+half)
        if z> -half+.471 or x<.081 or y<.192 or q>1.1:return 1
        inside=min(a*(q-v)-b*(x-u) for u,v,a,b in rows)
        cache[i]=.004-inside
        return cache[i]
    old=model.f,model.m,model.s,model.uv
    model.f=[];model.m=[];model.s=[];model.uv=[]
    pairs={}
    for indices,m,shaded,uv in zip(*old):
        values=[edge_value(i) for i in indices]
        if min(values)>=0:
            model.face(indices,m,None,shaded,uv)
        elif max(values)>0:
            verts=[];coords=[]
            for j,i in enumerate(indices):
                u,v=values[j-1],values[j]
                if (u>=0)!=(v>=0):
                    t=u/(u-v)
                    k=indices[j-1]
                    key=min(i,k),max(i,k)
                    if key not in pairs:pairs[key]=model.vert(blend(model.v[k],model.v[i],t))
                    verts.append(pairs[key])
                    coords.append(blend(uv[j-1],uv[j],t))
                if v>=0:
                    verts.append(i);coords.append(uv[j])
            if len(verts)>2:model.face(verts,m,None,shaded,coords)

def build(model,half,wide,paint):
    # Keep the original pressed sheet as the die for the new return. Only
    # the seating land touches the paint. The reflector bowls sink behind it.
    outline=list(path(supra if wide else silvia))
    bvh=BVHTree.FromPolygons(model.v,[f for f,m in zip(model.f,model.m) if m.kind==1])
    relief={}
    def sheet(x,q):
        key=x,q
        if key not in relief:
            p=bvh.ray_cast((x,q+.28,-half-.5),(0,-.56,1.))[0]
            if not p:raise ValueError(f'Lamp misses fender at {key}')
            relief[key]=p.z+half
        return relief[key]
    cut(model,outline,half)
    mid=Vector((.497,.605 if wide else .598))
    normal=(0,.53,-.85)
    for s in (-1,1):
        def at(x,q,z):return s*x,q-.56*z,z-half
        def section(a,d):
            return [at(x,q,sheet(x,q)+d) for x,q in (mid.lerp(p,a) for p in outline)]
        # Stamped land, thin weather seal and an inset chrome reveal.
        form=[(1.117,.009),(1.082,-.001),(1.043,-.004),
              (1.018,-.004),(1.002,.001),(.994,.011),(.988,.034),
              (.972,.057),(.945,.133),(.88,.16),(.05,.161)]
        model.patch([section(a,d) for a,d in form],
                    lambda i,j:paint if i<4 else [black,rim,chrome,rim,black,black][i-4],
                    normal,wrap=True)
        model.panel(section(.054,.165),black,normal)
        # The clear shield bows out over the lamp; a soft blend below the
        # shoulder smooths the change in curvature into the leading edge.
        cover=[]
        for a in [1,.981,.958,.93,.895,.85,.794,.726,.65,.57,.49,.411,.33,.25,.171,.097,.041,.004]:
            row=[]
            for x,q in (mid.lerp(p,a) for p in outline):
                d=sheet(x,q)
                h=.056*(1-a*a)
                softened=.545*d+.2275*(sheet(x,q+h)+sheet(x,q-h))
                depth=softened-.004-.021*(1.-a*a)
                row.append(at(x,q,depth))
            cover.append(row)
        model.patch(cover,glas,normal,wrap=True)
        model.panel(cover[-1],glas,normal)
        # Rotationally symmetric optics inside a tilted elliptical bezel.
        eyes=[(.349,.562,.078,.084),(.495,.594,.069,.092),(.629,.667,.066,.105)] if wide else [
            (.357,.554,.079,.061),(.502,.585,.069,.079),(.636,.62,.056,.086)]
        for j,(x,q,rx,ry) in enumerate(eyes):
            pitch=.576 if wide else .511
            curvature=.016+.253*max(0.,(x-.457)/.19)
            def direction(theta,r):return cos(theta)*r,sin(theta)*r
            def plane(u,v):return pitch*ry*v+curvature*rx*u
            samples=[direction(i*tau/40,1) for i in range(40)]
            z=max(sheet(x+u*rx,q+v*ry)-plane(u,v) for u,v in samples)+.011
            def point(u,v,off=0):
                return at(x+rx*u,q+ry*v,z+plane(u,v)+off)
            def shell(steps,m):
                rows=[];coords=[]
                for r,d in steps:
                    profile=[direction(i*tau/40,r) for i in range(40)]
                    rows.append([point(u,v,d) for u,v in profile])
                    coords.append([(.5+.5*u,.5+.5*v) for u,v in profile])
                model.patch(rows,lambda i,j:m[i],normal,True,coords,True)
            shell([(1.038,.091),(1.032,.038),(.992,.007),(.968,.002),
                    (.932,0),(.871,.004),(.846,.008),(.79,.013),(.635,.031),(.499,.042),
                    (.361,.052),(.275,.05),(.149,.044),(.003,.042)],
                    [rim,black,aluminium,chrome,reflector,chrome,black,reflective,chrome,
                     aluminium,reflector,chrome,reflector])
            if j==1 or (not wide and j==0):
                shell([(.744,.021),(.699,.011),(.635,.008),(.608,.005),
                       (.54,.003),(.422,-.003),(.342,-.006),(.261,-.008),(.115,-.009),(.002,-.0093)],
                       [rim,chrome,black,reflector,focus,focus,lamp,lamp,lamp])
            else:
                for k in range(29):
                    theta=k*tau/29
                    model.pipe([point(*direction(theta,r),d) for r,d in [(.32,.046),(.626,.028),(.799,.01)]],
                            .00117,aluminium,4)
                shell([(.476,.056),(.344,.03),(.179,.008),(.098,.007),(.003,.006)],
                      [black,chrome,lamp,lamp])
        if not wide:
            # Amber side marker in the tip of the clear lens.
            for k in range(10):
                x=.705+k*.0049
                a=.597+k*.0043;b=.731-k*.0017
                model.pipe([at(x,q,sheet(x,q)+.015) for q in [lerp(a,b,i/9) for i in range(10)]],.00219,side,5)
