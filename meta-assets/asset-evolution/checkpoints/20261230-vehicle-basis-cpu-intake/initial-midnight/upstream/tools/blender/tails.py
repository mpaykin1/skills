"""Quarter lights pressed around the actual corner radius of the body."""
from mesh import lerp,clamp,sin,cos,pi,mat,remap,smooth

def quarter(o,sign,half,radius,side,top,base,stop,turn,cover,paint,trim,name):
    # The pieces pass through the tangent point rather than ending on two
    # separate planes. A lens follows the body curvature all the way round.
    core=side(half,.62)
    r=radius
    def band(x,end,lo,hi,bow,h,material,taper=.34,shape=0):
        left=max(.003,core-x)
        arc=r*pi*.5
        length=left+arc+max(.001,end-r)
        path=[left*j/5 for j in range(5)]
        path.extend(left+arc*j/20 for j in range(20))
        path.extend(left+arc+(end-r)*j/14 for j in range(15))
        rows=[];uv=[]
        for k in path:
            t=k/length
            theta=clamp((k-left)/arc)*pi/2
            a=sin(theta)
            b=cos(theta)
            q=half-r*(1-b)-max(0,k-left-arc)
            shrink=smooth(remap(t,1-taper,1))
            taper_end=.967 if name=='evo' else .652 if name=='nsx' else .508 if name=='s15' else .565
            extent=1-shape*smooth(remap(t,.091,.913))-(taper_end-shape)*shrink**2.18
            tip=smooth(remap(t,.94,1))
            yy=(lo+hi)*.5+bow*t*t
            row=[];chart=[]
            for v,lift in ((-.5,-.004),(-.468,-.001),(-.371,0),(0,.0015),(.369,0),(.472,-.001),(.5,-.004)):
                y=yy+v*extent*(hi-lo)
                off=(h+lift-.004*shrink**3)*(1.-tip*.582)
                crown=max(0,y-top(q))
                xx=side(q,y)-max(0,left-k)+a*off-.575*crown
                row.append((sign*xx,y,q+b*(.008+off)-.006*crown))
                chart.append((t,.5+v))
            rows.append(row)
            uv.append(chart)
        def normal(i,j):
            theta=clamp((path[i]-left)/arc)*pi/2
            return sign*sin(theta),0,cos(theta)
        o.patch(rows,material,normal,True,uv)
        o.patch([rows[-1],[(x-.015*sign,y,z) for x,y,z in rows[-1]]],base,(0,0,-1))
        if material==base:
            for i in (0,-1):
                edge=[row[i] for row in rows]
                rim=[]
                for point,d in zip(edge,path):
                    x,y,z=point
                    a=clamp((d-left)/arc)*pi/2
                    rim.append((x-.026*sin(a)*sign,y,z-.027*cos(a)))
                o.patch([edge,rim],base,(0,1 if i else -1,0))
    if name=='ae86':
        band(.711,.249,.517,.701,-.003,.012,base,.137,.127)
        band(.717,.235,.553,.637,.009,.024,turn,.173,.235)
        band(.715,.237,.643,.676,-.007,.023,stop,.165,.118)
        band(.72,.244,.539,.687,.003,.029,cover,.147,.189)
    elif name=='r32':
        band(.721,.143,.596,.802,-.003,.003,trim,.24,.101)
        band(.722,.14,.6,.798,-.004,.005,paint,.25,.109)
    elif name=='evo':
        band(.703,.177,.588,.748,.008,.012,base,.625,.372)
        band(.701,.171,.593,.746,.009,.021,stop,.669,.383)
        band(.708,.118,.682,.72,.0,.023,turn,.683,.546)
        band(.705,.177,.592,.746,.008,.028,cover,.621,.344)
    elif name=='nsx':
        band(.768,.127,.549,.729,-.007,.012,base,.317,.346)
        band(.762,.119,.563,.719,-.008,.018,stop,.321,.362)
        band(.766,.127,.553,.725,-.007,.026,cover,.35,.355)
    elif name=='s15':
        band(.73,.226,.608,.766,.016,.012,base,.342,.286)
        band(.739,.209,.627,.7,.026,.021,stop,.427,.285)
        band(.737,.221,.707,.756,.002,.021,turn,.388,.269)
        band(.743,.224,.619,.764,.013,.028,cover,.411,.216)

def swage(o,half,paint):
    # Shallow strokes of a stamped wordmark. Curving the face of each
    # stroke picks up both a lit bevel and its narrow lower shadow.
    alphabet={
        'S':[[(.96,.95),(.1,.95),(.03,.57),(.91,.45),(.97,.08),(.03,.08)]],
        'K':[[(.04,0),(.04,1)],[(.04,.42),(.96,.99)],[(.415,.637),(.991,.02)]],
        'Y':[[(0,1),(.5,.49),(1,1)],[(.5,.49),(.5,0)]],
        'L':[[(.04,.99),(.04,.063),(.98,.063)]],
        'I':[[(.5,1),(.5,0)]],
        'N':[[(.039,.014),(.039,.951),(.96,.052),(.96,.992)]],
        'E':[[(.972,.954),(.04,.954),(.04,.051),(.972,.051)],[(.046,.502),(.821,.502)]]}
    for i,glyph in enumerate('SKYLINE'):
        for path in alphabet[glyph]:
            def point(x,y,d):
                return ((i-3)*.061+(x-.5)*.039,.637+(y-.5)*.028,half+d)
            o.pipe([point(x,y-.035,.0119) for x,y in path],.00329,mat('333035',.476,.736),6)
            o.pipe([point(x,y,.0141) for x,y in path],.00267,paint,8)

def trunk(o,die,name,trim):
    # Sample the pressed metal in the same coordinates as the lamp recess.
    # The joints between the lenses land on the boot lid, above the bumper.
    def depth(x,y):
        def point(row):
            for a,b in zip(row,row[1:]):
                if a[0]<=x<=b[0]:
                    t=remap(x,a[0],b[0])
                    return lerp(a[1],b[1],t),lerp(a[2],b[2],t)
            raise ValueError('Tail detail outside body')
        prev=point(die[0])
        for row in die[1:]:
            cur=point(row)
            if cur[0]<=y:
                return lerp(prev[1],cur[1],remap(y,prev[0],cur[0]))
            prev=cur
        return prev[1]
    outline={
        'r32':[(.307,.621),(.331,.594),(.354,.581),(.375,.574),(.501,.573),(.729,.574)],
        'evo':[(.423,.591),(.415,.566),(.409,.548),(.397,.535),(.382,.529),(.334,.527),(0,.525)],
        'supra':[(.226,.661),(.203,.681),(.192,.686),(.179,.688),(0,.688)],
        's15':[(.233,.684),(.186,.63),(.175,.618),(.162,.612),(.145,.61),(0,.61)]
    }.get(name)
    if not outline:return
    for s in (-1,1):
        pts=[]
        for (x,y),(x1,y1) in zip(outline,outline[1:]):
            n=max(2,int((abs(x-x1)+abs(y-y1))/.009))
            pts.extend((s*lerp(x,x1,i/n),lerp(y,y1,i/n)) for i in range(n))
        pts.append((s*outline[-1][0],outline[-1][1]))
        o.pipe([(x,y,depth(x,y)+.0015) for x,y in pts],.00239,trim,6)

def flank_marker(o,s,half,apron,name,red,cover):
    # Sample the bumper overhang. Its surface is several centimetres
    # outside the metal quarter and the lens is slightly recessed.
    import coachwork
    nsx=name=='nsx'
    p=half-(.267 if nsx else .294)
    y=.416 if nsx else .379
    w=.081 if nsx else .078
    h=.021 if nsx else .023
    def shell(p,y):
        def x(row):
            for a,b in zip(row[-13:],row[-12:]):
                if a[2]>=p>=b[2]:return lerp(a[0],b[0],remap(p,a[2],b[2]))
            return row[-1][0]
        for a,b in zip(apron,apron[1:]):
            if a[0][1]<=y<=b[0][1]:return lerp(x(a),x(b),remap(y,a[0][1],b[0][1]))
        raise ValueError('No face behind marker on '+name)
    trim=mat('47151b',.432,.111)
    coachwork.insert(o,s,shell,p,y,w,h,.673,
        [(1.07,-.006,0),(1.067,.002,0),(.991,.0032,0),(.924,.0036,0),(.843,.0041,0),(.052,.0049,0)],
        [trim,trim,trim,red,red],True)
    coachwork.insert(o,s,shell,p,y,w,h,.673,
        [(.982,.001,0),(.968,.0056,0),(.883,.0069,0),(.135,.0088,0)],
        [cover]*3,True)
