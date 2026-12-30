"""Pressed number plate wells and fabricated exhaust assemblies."""
from mesh import *
from pathlib import Path
from math import ceil
import json
outlets=json.loads((Path(__file__).resolve().parents[2]/'src/sim/tailpipes.json').read_text())


brushed=mat("595853",.416,.88)
stainless=mat("b8b4ae",.237,.914)
dark=mat("1a1716",.396,.46)
carbon=mat("0d0d10",.714,.12)
weld=mat("5e4631",.448,.737)
oxide=mat("483e48",.373,.881)
rubber=mat("16181a",.744)
bronze=mat("756759",.428,.84)

height=dict(ae86=.584,evo=.693,fd=.336,r32=.311,nsx=.312,s15=.325,supra=.338)
width=dict(ae86=.187,evo=.21,fd=.221,r32=.252,nsx=.196,s15=.227,supra=.251)

def press(x,y,id,z):
    # Deep drawn sheet metal with a small die radius around the mouth and
    # a more gradual return at the bottom to let water out.
    q=y-height[id]
    size=width[id]
    u=abs(x)/(size-q*(.129 if id in ('fd','supra') else -.108))
    v=abs(q)/(.106 if q>0 else .097)
    t=(u**12+v**12)**(1/12)
    fall=smooth(remap(t,.872,lerp(1.358,1.171,smooth(remap(q,-.058,.043)))))
    return lerp(-.043,z,fall)

def clear_outlet(x,y,id):
    # Push the inner closure behind the shaped opening, including both
    # sides of each shared edge. This keeps body paint out of the bore.
    a=outlets[id]
    q=min(abs(x-u) for u in a['centres'])-a['spacing']*.5
    h=a['edge']+a['radius']
    w=a['radius']
    return smooth(remap(q,w+.191,w+.027))*smooth(remap(y,h+.133,h+.016))

def diffuser_width(id):
    a=outlets[id]
    return min(.495,min(abs(x) for x in a['centres'])-a['radius']-.5*a['spacing']-.032)

def shape_lower_edge(o,id,line,finish,normal,half):
    # Cut the swept profile of a hot tailpipe into the return of the
    # valance. Refine only the columns close to an outlet. Keep the
    # original corners, lip and junction with the quarter panel.
    layout=outlets[id]
    centre=layout['edge']
    h0=line[0][0][1]
    radius=layout['radius']+.018
    step=layout['spacing']*.5
    width=radius+step+.049
    probes=line[:5]
    spans=[]
    for j in range(len(line[0])-1):
        l=min(row[j][0] for row in probes)
        r=max(row[j+1][0] for row in probes)
        detail=any(l<u+width and r>u-width for u in layout['centres'])
        n=max(1,ceil(max(abs(row[j+1][0]-row[j][0]) for row in probes)/.0068)) if detail else 1
        spans.extend((j,k/n) for k in range(n))
    spans.append((len(line[0])-2,1))
    def shape(row,j,f):
        x,y,z=blend(row[j],row[j+1],f)
        dx=min(abs(x-u) for u in layout['centres'])
        # The inside of a paired opening has a straight bridge between
        # the two radiused ends. Two run-outs blend into the lower lip.
        d=max(0.,dx-step)
        if d>radius+.026 or y>.402:return (x,y,z)
        crown=sqrt(max(0.,radius**2-min(d,radius*.943)**2))
        arch=(centre-h0+crown)*smooth(remap(d,radius+.026,radius*.911))
        scale=(1-clamp((y-h0)/(.402-h0)))**1.263
        return (x,y+arch*scale,z-.106*arch*scale)
    # A dense set of sections keeps the flare smooth even when the rest
    # of an angular bumper has only a handful of crease lines.
    sections=[]
    strip=[]
    for i,(row,below) in enumerate(zip(line,line[1:])):
        count=max(1,ceil((below[0][1]-row[0][1])/.017)) if row[0][1]<.341 else 1
        for s in range(count):
            sample=row if not s else [blend(a,b,s/count) for a,b in zip(row,below)]
            sections.append([shape(sample,j,t) for j,t in spans])
            strip.append(i)
    sections.append([shape(line[-1],j,t) for j,t in spans])
    o.patch(sections,lambda i,j:finish(strip[i],spans[j][0]),lambda i,j:normal(strip[i],spans[j][0]))
    # A separate backing strip folds away from the exposed blade.
    for u in layout['centres']:
        rim=[p for p in sections[1] if abs(p[0]-u)<width+.015]
        if len(rim)<5:continue
        def backing(i,d,h):
            x,y,z=rim[i]
            a,b=rim[max(i-1,0)],rim[min(i+1,len(rim)-1)]
            dx,dz=b[0]-a[0],b[2]-a[2]
            s=d/max(.00001,sqrt(dx*dx+dz*dz))
            return x+s*dz,y-h,z-s*dx
        o.patch([[backing(i,d,h) for i in range(len(rim))]
            for d,h in ((.004,.002),(.022,.005),(.049,.002))],rubber,(0,-1,0))
        o.pipe([backing(i,.006,.003) for i in range(len(rim))],.0028,dark,6)

def bumper(o,id,rows,paint,apron,apron_normal,half):
    if id=='ae86' or id=='evo':
        shape_lower_edge(o,id,rows,apron,apron_normal,half)
        return
    # Keep the exact vertices on the long returns, sampling the curved
    # perimeter of the press more densely than the straight spans.
    xkeys=[0,.078,.134,.151]+[.164+i*.0061 for i in range(33)]+[.408,.471]
    # Share column indices even where the lip narrows at the bottom.
    limit=min(row[35][0] for row in rows)-.002
    xs=[x for x in xkeys if x<limit]
    line=[]
    first=[]
    for j,(a,b) in enumerate(zip(rows,rows[1:])):
        count=max(1,int((b[0][1]-a[0][1])/.009))
        for n in range(count):
            pts=[blend(p,q,n/count) for p,q in zip(a,b)]
            y=pts[24][1]
            d=pts[24][2]-half
            inner=[(x,y,half+press(x,y,id,d)) for x in xs]
            mid=[(-x,y,z) for x,y,z in inner[:0:-1]]+inner
            first.append(j)
            line.append(pts[:14]+mid+pts[35:])
    pts=rows[-1]
    y=pts[24][1]
    line.append(pts[:14]+[(x,y,pts[24][2]) for x,_,_ in mid]+pts[35:])
    shape_lower_edge(o,id,line,lambda i,j:apron(first[i],j),lambda i,j:(-1 if j<10 else 1 if j>=len(line[0])-11 else 0,0,1),half)

def exhaust(o,id,w,half):
    # Pressed silencer, spot-welded seams, hangers and heat-discoloured
    # double wall ends. The two NSX banks have individual runs.
    layout=outlets[id]
    y,r=layout['height'],layout['radius']
    step=layout['spacing']*.5
    for x0 in layout['centres']:
        mount=(x0,y+.041,half-.247)
        first=len(o.v)
        o.profile(mount,(0,0,1),[(-.281,.051),(-.249,.087),(-.241,.096),
          (-.219,.097),(-.215,.089),(.073,.089),(.076,.096),(.088,.097),
          (.103,.087),(.109,.07),(.115,r)],lambda i,j:brushed if i in (1,2,5,6) else bronze,22,True)
        for i in range(first,len(o.v)):
            x,h,z=o.v[i]
            o.v[i]=(lerp(x0,x,1.186 if step else .953),lerp(mount[1],h,.884),z)
        o.pipe([(x0,y+.041,half-.505),(x0*.92,y+.038,half-.649),
                (x0*.641,y+.072,half-.835),(x0*.441,.207,half-1.369)],.036,dark,10)
        o.box((x0,y+.127,half-.296),(.184,.145,.11),rubber,bevel=.013)
        for d in (-1,1):
            off=x0+.064*d
            o.pipe([(off,y-.046,half-.288),(off+.033*d,y+.006,half-.288),
                (off+.023*d,y+.152,half-.301)],.009,brushed,6)
        # A sheet of crimped foil runs over the chamber. Keep the
        # mount and isolator clear of the hot skin.
        width=.147 if step else .122
        for i in range(5):
            z=half-.49+i*.068
            o.pipe([(x0+width*cos(pi*j/10),y+.071+.094*sin(pi*j/10),z)
                for j in range(11)],.0049,brushed,6)
        for mid in ((-step,step) if step else (0,)):
            o.pipe([(x0+mid*.611,y+.041,half-.199),(x0+mid*.976,y+.019,half-.159),
                (x0+mid,y,half-.114)],r*.777,bronze,13)
            # The swage on the two-wall pipe stops short of the rolled edge.
            # Each end has its own stack of rings and a recessed bore.
            a=(x0+mid,y,half+layout['reach']-.062)
            rim=[(-.191,.66),(-.135,.716),(-.108,.89),(-.102,.938),(-.061,.985),
                 (-.053,1.),(-.049,1.036),(-.043,1.033),(-.036,.996),(.044,1.),
                 (.05,1.016),(.058,1.),(.061,.972),(.062,.924),(.057,.892),
                 (.046,.882),(.031,.871),(.026,.823),(.013,.795),(-.05,.778)]
            skins=[dark,brushed,brushed,bronze,oxide,bronze,weld,brushed,
                   stainless,stainless,stainless,brushed,stainless,stainless,
                   brushed,dark,oxide,carbon,carbon]
            o.profile(a,(0,0,1),[(z,r*rx) for z,rx in rim],lambda i,j:skins[i],36)
            o.rod((a[0],y,a[2]-.051),(a[0],y,a[2]-.047),r*.832,carbon,28)

def undertray(o,id,lower,half):
    """Folded rear return with pressed ribs and the fasteners in the lip."""
    span=diffuser_width(id)
    ribbed=id in ('nsx','fd','s15','supra')
    skin=mat('212325',.658,.143)
    clip=mat('343637',.491,.493)
    # The front edge of the pan tucks into the underseal over the rear
    # carrier. The rolled trailing edge hides behind the bumper moulding.
    profile=[(.387,.028),(.351,-.022),(.314,-.043),(.267,-.046),(.217,-.043),
             (.171,-.039),(.124,-.034),(.083,-.026),(.058,-.019),(.049,-.014),
             (.044,.003),(.042,.027),(.063,.039)]
    ribs=[x*span for x in ((-.82,-.476,.476,.82) if ribbed else (-.64,0,.64))]
    coords=sorted({-span,span,-span+.011,span-.011,-span+.024,span-.024}|
        {x+d for x in ribs for d in (-.038,-.027,-.019,-.016,-.009,0,.009,.016,.019,.027,.038)})
    def press(z):
        return smooth(remap(z,.351,.249))*smooth(remap(z,.048,.103))
    def floor(x,p,h):
        d=min(abs(x-i) for i in ribs)
        ridge=smooth(remap(d,.032,.009))*(.016 if ribbed else .008)
        tuck=smooth(remap(abs(x),span-.024,span))
        return (x,lower+h+(.021*tuck-ridge)*press(p),half-p-.031*tuck)
    rows=[[floor(x,p,h) for x in coords] for p,h in profile]
    o.patch(rows,lambda i,j:rubber if i>=9 else skin,(0,-1,.42))
    for j in (0,-1):
        pts=[row[j] for row in rows]
        o.patch([pts,[(x,y+.044,z) for x,y,z in pts]],rubber,(1 if j<0 else -1,0,0))
    for factor in (-.928,-.635,-.309,0,.309,.635,.928):
        x=factor*span
        a=floor(x,.079,-.025)
        o.rod((x,a[1]+.007,a[2]),(x,a[1]-.002,a[2]),.0133,rubber,10)
        o.rod((x,a[1]-.002,a[2]),(x,a[1]-.005,a[2]),.006,clip,6)
    o.pipe([floor(x,.052,-.014) for x in coords],.0036,carbon,6)
