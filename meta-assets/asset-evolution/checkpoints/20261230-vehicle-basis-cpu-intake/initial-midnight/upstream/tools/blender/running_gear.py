"""Pressed floor, carriers and sprung running gear visible from the road."""
from mesh import Vector,mat,clamp,lerp,tau,sin,cos

coating=mat('15161a',.68,.135)
primer=mat('2b2b2f',.569,.364)
edge=mat('454346',.385,.44)
rubber=mat('101112',.763,.07)
alloy=mat('726d64',.488,.578)
brass=mat('876b46',.41,.69)
anodized=mat('342820',.453,.511)
chrome=mat('a3a095',.237,.884)

def floor_pan(o,spec):
    length=spec['length']
    half=length*.5
    w=spec['width']*.5
    axle=spec['wheelbase']*.5
    tire=spec['radius']
    track=spec['track']*.5
    mid=spec['id']=='nsx'
    solid=spec['id']=='ae86'
    all_wheel=spec['id'] in ('r32','evo')
    # A folded pan with material pulled up around the axle and transmission.
    sections=[(-half+.137,.592,.159),(-half+.244,.692,.143),(-axle-.39,.614,.14),
       (-axle-.256,.55,.194),(-axle,.542,.427),(-axle+.239,.55,.241),(-axle+.378,.627,.169),
       (-axle+.48,.871,.16),(-.373,.919,.136),(.454,.907,.137),
       (axle-.482,.869,.152),(axle-.357,.636,.189),(axle-.241,.549,.263),
       (axle,.517,.419),(axle+.231,.521,.311),(axle+.388,.647,.17),
       (half-.242,.704,.156),(half-.151,.612,.169)]
    for s in (-1,1):
        rows=[]
        for z,outer,y in sections:
            shoulder=max(.172,y)
            profile=[(0,.294),(.096,.313),(.124,.235),(.157,.157),
                     (.226,.137),(.252,.146),(.267,.133),(.36,.132),
                     (.381,.143),(.392,.151),(w*outer-.034,.155),(w*outer,.185),
                     (w*outer,.24),(w*outer-.029,.316),(0,.381)]
            rows.append([(s*x,max(t,y if i<9 else shoulder),z) for i,(x,t) in enumerate(profile)])
        o.patch(rows,lambda i,j:primer if j in (4,5,8,9) else coating,(0,-1,0))
        for end in (rows[0],rows[-1]):
            o.panel([end[j] for j in (0,3,5,7,11,13,14)],coating)
        rail=s*(w-.147)
        o.box((rail,.177,0),(.071,.094,2*axle-.963),primer,bevel=.012)
        o.pipe([(rail+s*.035,.139,-axle+.493),(rail+s*.056,.142,-.558),(rail+s*.057,.14,.557),(rail+s*.036,.139,axle-.489)],.007,edge,6)
        for j in (-1,1):
            o.box((rail,.127,j*(axle-.574)),(.103,.027,.138),rubber,bevel=.005)
            o.rod((rail,.119,j*(axle-.574)),(rail,.132,j*(axle-.574)),.024,edge,9)
        for x in (.208,.306,.424):
            o.box((x*s,.14,.03),(.024,.027,1.197),coating,bevel=.004)
        for i in range(2):
            pipe=s*(.396+i*.022)
            o.pipe([(pipe*.746,.17,-axle+.401),(pipe,.136,-.609),
                    (pipe,.128,-.407),(pipe,.128,.526),(pipe*.81,.157,axle-.359)],
                    .0041,alloy if i==0 else primer,5)
    # Engine tray, baffles, towing eye, heat shield and spare-wheel pressing.
    for end in (-1,1):
        a=end*(axle+.295)
        b=end*(half-.133)
        w2=.417 if mid else .404
        o.box((0,.199,(a+b)*.5),(2*w2,.091,abs(a-b)),coating,bevel=.027)
        for j in range(-4,5):
            x=j*.087
            o.rod((x,.158,a),(x,.143,b),.007,primer,5)
        if end<0:
            x=-spec['track']*.269
            path=[(x,.209,b),(x,.138,b-.036),(x,.122,b-.092),
                  (x,.132,b-.128),(x,.181,b-.134),(x,.21,b-.108)]
            o.pipe(path,.0096,edge,7)
        else:
            # Rear tie-down eye, made from one continuous bar returning
            # into the bracket. Route it on the free side of the silencer.
            x=(-1 if spec['id']=='fd' else 1)*w2*.834
            o.box((x,.176,b-.024),(.099,.057,.133),primer,bevel=.014)
            for side in (-1,1):
                pin=x+side*.031
                o.rod((pin,.158,b-.052),(pin,.141,b-.052),.011,alloy,6)
            bent=[(x+.039*cos(tau*j/20),.134-.03*sin(tau*j/20),b+.047*sin(tau*j/20))
                  for j in range(11)]
            o.pipe([(x+.039,.17,b-.019)]+bent+[(x-.039,.17,b-.019)],.0084,edge,8)
    if not mid:
        o.profile((.074,.155,half-.485),(0,1,0),[(-.017,.224),(-.016,.263),
            (-.01,.271),(.007,.287),(.049,.291)],primer,24,True)
    for j in range(3 if mid else 1):
        o.box((0,.176,(-.255 if not mid else .917)+.128*j),(.383,.137,.114),primer,bevel=.014)
    if not mid:
        o.profile((0,.23,.0),(0,0,1),[(-1.014,.054),(-.969,.051),(-.936,.037),
            (-.154,.036),(-.137,.058),(-.092,.058),(-.049,.037),(.794,.035),
            (.906,.054),(axle-.145,.057)],lambda i,j:anodized if i in (0,4,8) else edge,11,True)
    # Gear housing, flange bolts and driveshaft bellows.
    for end in (-1,1):
        wz=end*axle
        driven=end>0 or all_wheel
        if driven:
            y=.281 if not solid else tire
            housing=[(-.253,.067),(-.205,.071),(-.183,.106),(-.116,.121),(-.014,.14),
                     (.078,.137),(.088,.146),(.11,.147),(.117,.128),(.127,.072)]
            o.profile((0,y,wz),(0,0,end),housing,lambda i,j:edge if i in (2,6) else primer,16,True)
            for j in range(9):
                a=tau*(j+.5)/9
                o.rod((.135*cos(a),y+.135*sin(a),wz+.103*end),
                      (.135*cos(a),y+.135*sin(a),wz+.117*end),.009,alloy,6)
        for side in (-1,1):
            slot=(0 if end<0 else 2)+(0 if side<0 else 1)
            def mark(start,weight):
                for i in range(start,len(o.f)):
                    o.m[i]=o.m[i]._replace(kind=124)
                    o.uv[i]=[(slot,clamp(weight(*o.v[j]))) for j in o.f[i]]
            def arm_weight(x,y,z):return (abs(x)-.232)/(track-.306)
            if driven:
                start=len(o.f)
                o.profile((0,tire,wz),(side,0,0),[(.073,.058),(.159,.059),(.178,.05),
                      (track-.189,.042 if solid else .022),(track-.165,.057),(track-.034,.049)],edge,9,True)
                if not solid:
                    for j in (0,1):
                        bellows=[(.01*i,.043+.018*(i%2)-.002*i) for i in range(9)]
                        pos=.139 if j==0 else track-.112
                        o.profile((side*pos,tire,wz),((-1 if j else 1)*side,0,0),bellows,rubber,8)
                mark(start,lambda x,y,z:(abs(x)-.073)/(track-.116))
            start=len(o.f)
            for j in (-1,1):
                inside=(side*.232,.232,wz+.209*j)
                outside=(side*(track-.072),.19,wz+.061*j)
                o.rod(inside,outside,.029,primer,7,.022)
                o.rod((inside[0],inside[1],inside[2]-.042),(inside[0],inside[1],inside[2]+.042),.043,rubber,8)
                o.rod((inside[0],inside[1],inside[2]-.051),(inside[0],inside[1],inside[2]+.051),.018,edge,6)
                o.rod((outside[0],outside[1]-.024,outside[2]),(outside[0],outside[1]+.055,outside[2]),.026,edge,8)
            # The steering knuckle carries the brake and stub axle.
            o.rod((side*(track-.091),.193,wz),(side*(track-.08),tire+.094,wz),.039,primer,7)
            o.rod((side*(track-.142),tire,wz),(side*track,tire,wz),.063,edge,10)
            mark(start,arm_weight)
            # Twin-tube damper and coil. Weight progressively from the
            # upper tower to the lower arm so the coils close under load.
            base=Vector((side*(track-.158),.197,wz-.011))
            top=Vector((side*(track-.203),tire+.287,wz+.051))
            axis=top-base
            start=len(o.f)
            o.profile(base,axis,[(0,.022),(.028,.034),(.167,.034),(.194,.019),(.211,.017)],primer,9)
            mark(start,lambda x,y,z:1)
            o.rod(base+axis*.328,top,.014,chrome,8)
            spring=mat('7b382b' if spec['id'] in ('evo','r32') else '36363b',.419,.391)
            start=len(o.f)
            path=[]
            for j in range(52):
                a=tau*j/9
                path.append(base+axis*lerp(.299,.915,j/51)+Vector((.059*cos(a),0,.059*sin(a))))
            o.pipe(path,.0081,spring,5)
            o.rod(base+axis*.273,base+axis*.301,.079,edge,11)
            o.rod(base+axis*.904,base+axis*.934,.071,edge,11)
            mark(start,lambda x,y,z:(top.y-y)/(.704*axis.y))
    # Shield between the last crossmember and the engine. Leave the
    # wheels and suspension visible through both axle openings.
    o.box((0,.338,0),(1.059,.078,axle*2+.291),coating,bevel=.029)
