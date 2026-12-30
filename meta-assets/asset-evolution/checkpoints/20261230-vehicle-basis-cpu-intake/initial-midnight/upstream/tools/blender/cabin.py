"""Near-camera dashboard, switchgear, stitched surfaces and driver's hands.
The local origin is the driver's eye. Distances are in metres."""
from mesh import *
from vehicles import shape, spline
from upholstery import tunnel,door_card,companion,headliner
from math import asin

rubber=mat(0x16191d,.733)
fabric=mat(0x343439,.819,0,70)
plastic=mat(0x27292c,.523,.086,70)
rim=mat(0x181a1c,.493,.02,70)
recess=mat(0x08090c,.73)
shadow=mat(0x0d1015,.89)
lip=mat(0x48494a,.39,.19)
shaft=mat(0x343537,.328,.346)
nickel=mat(0xa3a5a5,.316,.86)
silver=mat(0xd8d9d5,.32,.72)
satin=mat(0x94958f,.31,.613)
ink=mat(0xd2d3c8,.625,.09,0,.318)
badge=mat(0x992d1b,.427,.22)
bulb=mat(0xc94826,.337,.158,0,1.42)

def annulus(o,x,y,z,r,wall,thickness,m,n=36):
    o.profile((x,y,z),(0,0,1),[(-thickness,r),(0,r),(.0013,r-.0012),
      (.0013,r-wall),(-thickness,r-wall)],m,n)

def vent(o,x,y,z,w,h,round=False):
    if round:
        r=w*.5
        o.rod((x,y,z-.018),(x,y,z+.004),r,recess,32)
        annulus(o,x,y,z+.011,r+.005,.009,.013,shaft)
        annulus(o,x,y,z+.012,r-.003,.002,.009,lip)
        for i in range(-3,4):
            k=r*i*.234
            length=2*sqrt((r-.006)**2-k*k)
            o.box((x,y+k,z+.006),(length,.003,.011),plastic,(.24,0,0))
    else:
        o.box((x,y,z),(w+.011,h+.011,.022),rim,bevel=.011)
        o.box((x,y,z+.008),(w,h,.012),recess,bevel=.0057)
        for j in range(6):
            o.box((x,y+h*(j-2.5)*.15,z+.015),(w-.005,.003,.013),plastic,(.29,0,0))
        for j in [-1,0,1]:
            o.box((x+j*w*.286,y,z+.012),(.002,h-.009,.008),lip)
    o.box((x+.009,y-.003,z+.018),(.027,.007,.008),shaft,bevel=.002)
    o.box((x+.009,y-.002,z+.023),(.018,.001,.002),nickel)

def instrument(o,g,tile,chrome):
    x=g['x'];y=g['y'];z=g['z'];r=g['r']
    o.rod((x,y,z-.04),(x,y,z-.002),r+.006,rubber,48)
    annulus(o,x,y,z+.006,r+.005,.004,.017,chrome,48)
    annulus(o,x,y,z+.004,r+.001,.004,.011,rim,48)
    tall=1 if tile>=500 else 2
    # A segmented face avoids square corners breaking the circular bezel.
    for j in range(48):
        angles=[j*tau/48,(j+1)*tau/48]
        points=[(0,0)]+[(cos(a),sin(a)) for a in angles]
        u=(tile%8)/8;v=(tile//8)/16
        o.panel([(x+r*xx,y+r*yy,z) for xx,yy in points],mat(0xffffff,.67,.016,14,1.28),(0,0,1),
            [(u+.0625+.0613*xx,v+tall*(.03125-.03065*yy)) for xx,yy in points])
    o.rod((x,y,z+.001),(x,y,z+.009),r*.121,shaft,22)
    o.rod((x,y,z+.009),(x,y,z+.011),r*.086,rim,18)
    # Slight crown on the gauge cover, with an anti-reflective coating.
    glass=mat(0xbbd6e5,.116,.064,119)
    def point(a,t):return (x+r*.972*cos(a)*t,y+r*.972*sin(a)*t,z+.012+.072*r*(1-t*t))
    radial=[.015,.25,.5,.73,.873,1.]
    uv=[[(cos(j*tau/40)*t,sin(j*tau/40)*t) for j in range(40)] for t in radial]
    o.patch([[point(j*tau/40,t) for j in range(40)] for t in radial],glass,(0,0,1),True,uv,True)
    annulus(o,x,y,z+.012,r+.003,.0047,.01,lip,44)
    annulus(o,x,y,z+.013,r-.0006,.0011,.003,shaft,44)

def drums(o,g):
    x=g['x'];y=g['y']-.483*g['r'];z=g['z'];r=g['r']
    w=.461*r;h=.098*r
    o.panel([(x+w*u,y+h*v,z+.0013) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],
        mat(0xfef8e7,.364,.081,117),(0,0,1),[(0,0),(1,0),(1,1),(0,1)])
    for s in (-1,1):
        o.box((x,y+s*(h+.00025),z+.00194),(2*w,.0005,.0003),shaft)

def warning_strip(o,index):
    # Backlit telltales sit behind separate smoke-grey covers.
    o.box((0,-.317,-.602),(.126,.044,.067),rim,bevel=.013)
    for i,colour in enumerate([0xff492b,0xffb739,0xf44d1c,0xffde85,0x72f5b8]):
        x=(i-2)*.021
        y=-.312
        o.box((x,y,-.575),(.021,.017,.014),recess,bevel=.0027)
        o.panel([(x+u*.0089,y+v*.0076,-.5675) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],
            mat(colour,.237,.123,118),(0,0,1),[(2*i,0),(2*i+1,0),(2*i+1,1),(2*i,1)])

def button(o,x,y,z,w,h,col=plastic):
    o.box((x,y,z),(w,h,.013),recess,bevel=.0026)
    o.box((x,y,z+.004),(w-.002,h-.002,.012),col,bevel=.0023)

def console(o,s,dx,index):
    rounded=index in (1,4,5,6)
    x=-dx
    z=-.579 if rounded else -.605
    sides=(-1,1)
    o.box((x,-.393,z-.047),(.289,.422,.159),plastic,(.047,0,0),.054 if rounded else .014)
    o.box((x,-.396,z+.02),(.262,.375,.056),rim,(.048,0,0),.017)
    for k in sides:
        vent(o,x+k*.064,-.266,z+.057,.09 if rounded else .114,.062,rounded)
    if index==2:
        o.box((x,-.352,z+.034),(.242,.088,.053),recess,bevel=.012)
        o.box((x,-.437,z+.037),(.222,.067,.044),plastic,bevel=.005)
        for i in range(7):
            button(o,x+.029*(i-3),-.449,z+.062,.027,.017)
        o.label([(x+a*.071,-.418+b*.011,z+.061) for a,b in [(-1,1),(1,1),(1,-1),(-1,-1)]],192,(0,0,1),.889)
        return
    o.box((x,-.368,z+.058),(.234,.104,.014),shadow,bevel=.004)
    o.box((x,-.35,z+.063),(.146,.037,.011),rubber,bevel=.004)
    for k in sides:
        o.box((x+.118*k,-.444,z+.061),(.006,.143,.008),lip,bevel=.002)
    for k in sides:
        o.rod((x+k*.092,-.349,z+.061),(x+k*.092,-.349,z+.079),.018,shaft,22)
        o.rod((x+k*.092,-.349,z+.079),(x+k*.092,-.349,z+.082),.014,rim,22)
        o.box((x+k*.093,-.337,z+.083),(.002,.005,.001),ink)
    o.label([(x+a*.067,-.35+b*.014,z+.07) for a,b in [(-1,1),(1,1),(1,-1),(-1,-1)]],192,(0,0,1),1.15)
    for j in range(7):
        tx=x+(j-3)*.029
        button(o,tx,-.391,z+.069,.028,.013)
        o.box((tx,-.391,z+.08),(.005,.0015,.001),ink)
    for j in [-1,0,1]:
        o.rod((x+j*.073,-.463,z+.055),(x+j*.073,-.463,z+.088),.028,rim,26)
        annulus(o,x+j*.073,-.463,z+.084,.029,.003,.009,lip)
        o.box((x+j*.073,-.444,z+.089),(.003,.011,.002),ink)
    for k in sides:
        for i in range(12):
            a=(i-5.5)*.341
            colour=ink if k>0 else (mat(0x387eb1,.49) if i<6 else badge)
            o.box((x+.073*k+.034*sin(a),-.463+.034*cos(a),z+.067),(.004,.004,.004),colour)
    for j in range(4):
        button(o,x+(j-1.5)*.051,-.313,z+.063,.043,.014,badge if j==1 else plastic)
    if s>0:
        o.box((x+.043,-.312,z+.075),(.011,.002,.001),ink)

def rear_view(o,s):
    x=-s*.284;y=.146;z=-.407
    # Three-dimensional bevel, dimming lever and ball-joint mounting stem.
    o.box((x,.216,z-.043),(.085,.046,.067),plastic,bevel=.015)
    o.rod((x,.22,z-.035),(x,y,z-.027),.013,rim,12)
    o.oval((x,y,z-.02),(.023,.023,.019),rubber,16,9)
    o.box((x,y,z),(.248,.078,.033),rim,bevel=.015)
    o.box((x,y,z+.015),(.231,.067,.006),recess,bevel=.002)
    o.box((x,y-.041,z+.008),(.032,.011,.028),plastic,(.13,0,0),.004)
    o.panel([(x+a*.113,y+b*.031,z+.0186) for a,b in [(-1,1),(1,1),(1,-1),(-1,-1)]],
      mat(0xfafafa,.117,.82,71),(0,0,1),[(1,0),(0,0),(0,1),(1,1)])

def dashboard(spec,index,exterior=False):
    o=Model();seat=spec['seat'];dx=seat['x'];w=spec['width']*.5
    s=1 if dx>0 else -1
    cowl,wind,roof,back,cabin,crown,heights,nose,tail=shape[spec['id']]
    base=(.5-cowl)*spec['length']+seat['z']
    metal=nickel if index in (1,4,6) else lip
    upholstery=mat([0x433c39,0x353338,0x38393e,0x34373d,0x373739,0x2e3338,0x302e30][index],.597,.029,70)
    accent=mat([0xaa7046,0x9d453b,0x83878a,0xa63f31,0x735440,0x5d6688,0x7a5c43][index],.594)
    glassHeight=spline(heights,cowl)-seat['y']
    rounded=index in [1,4,5,6]
    # The dash sweeps rearward near the doors. Its top follows the lower edge of the glass.
    def surface(x,t):
        yaw=(abs(x)/w)**2
        well=.067*(1-smooth(remap(abs(x-dx),.178,.275)))*smooth(remap(t,.24,.684))
        return (x-dx,lerp(glassHeight-.007,-.277,t)+sin(t*pi)*.018-.023*yaw-well,
            lerp(-base-.056,-.58,t)+.089*yaw)
    grid=[lerp(-w*.918,w*.918,i/32) for i in range(33)]
    o.patch([[surface(x,k/12) for x in grid] for k in range(13)],upholstery,(0,1,0))
    o.box((-dx,-.493,-.76),(w*1.86,.353,.384),upholstery,bevel=.059 if rounded else .019)
    for t,r,m in [(.94,.008,rim),(.974,.003,accent),(.984,.0012,lip)]:
        o.pipe([surface(x,t) for x in grid],r,m,7)
    for j in range(54):
        x=w*1.186*(j/53-.5)
        p=surface(x,.235)
        o.box((p[0],p[1]+.001,p[2]),(.013,.003,.027),rim)
    # Front bulkhead and roof rail. Outer A-pillars and mirror mounts use
    # the same cowl width as the exterior loft.
    for side in ([] if exterior else [-1,1]):
        edge=side*w*.897-dx
        top=side*w*cabin-dx
        foot=(edge,glassHeight-.027,-base+.071)
        apex=(top,.198,-.332)
        door_card(o,side,w,dx,cabin,apex,foot,index)
        for offset,r,m in [(0,.043,rim),(.026,.037,upholstery),(-.024,.029,shadow)]:
            shift=Vector((-side*offset,0,0))
            o.rod(Vector(foot)+shift,Vector(apex)+shift,r,m,12,r*.879)
        # Door cap, window channel and wing mirror housing.
        mirrorX=side*(w+.046)-dx
        mirrorZ=-.563
        mirrorHeight=-.193
        o.box((edge,-.301,-.46),(.106,.112,.944),rim,bevel=.021)
        o.pipe([(edge-side*.046,-.247,-.867),(edge-side*.041,-.249,-.308),(edge-side*.042,-.253,.081)],.009,lip)
        o.rod((edge,-.254,-.65),(mirrorX,-.219,mirrorZ),.025,plastic,10)
        o.box((mirrorX,mirrorHeight,mirrorZ),(.224,.118,.101),rim,bevel=.049)
        o.box((mirrorX,mirrorHeight,mirrorZ+.045),(.204,.102,.029),rubber,bevel=.012)
        # Encode the side in the UVs. Each glass has a separate viewpoint.
        for j in range(32):
            a=j*tau/32;b=(j+1)*tau/32
            def lens(t):return (1 if t>=0 else -1)*abs(t)**(.59 if rounded else .453)
            points=[(0,0)]+[(lens(cos(t)),lens(sin(t))) for t in (a,b)]
            o.panel([(mirrorX+x*.094,mirrorHeight+y*.045,mirrorZ+.061) for x,y in points],
                mat(0xffffff,.147,.87,71),(0,0,1),[(3.5+side-.5*x,.5-.5*y) for x,y in points])
        o.box((edge,-.47,-.383),(.115,.416,1.08),plastic,bevel=.026)
        o.pipe([(edge-side*.029,-.281,-.638),(edge-side*.033,-.297,-.22),(edge-side*.032,-.286,-.011)],.013,rim)
        o.box((edge-side*.049,-.37,-.301),(.015,.037,.132),shadow,bevel=.006)
        o.box((edge-side*.054,-.365,-.295),(.019,.016,.118),nickel,bevel=.006)
        o.box((edge,-.322,-.511),(.111,.162,.271),upholstery,bevel=.046)
        vent(o,edge-side*.08,-.241,-.542,.076 if rounded else .092,.063,rounded)
        o.box((top*.59-dx*.41,.196,-.25),(.453,.041,.216),fabric,(.213,0,0),.019)
    if not exterior:
        o.box((-dx,.223,-.214),(w*1.86,.083,.344),fabric,bevel=.039)
        o.pipe([(-dx+u*w*.766,.197-u*u*.009,-.339+.018*u*u) for u in [j/10 for j in range(-10,11)]],.018,rim,10)
        headliner(o,dx,w,index)
        companion(o,s,dx,index)
        tunnel(o,dx,index)
        rear_view(o,s)
    else:
        for side in (-1,1):
            vent(o,side*(w*.897-.08)-dx,-.241,-.542,.076 if rounded else .092,.063,rounded)
    console(o,s,dx,index)
    # A recessed binnacle with a curved sun hood and a rolled lip.
    shell=[]
    for z in [-.826,-.783,-.724,-.647,-.626]:
        row=[]
        for i in range(45):
            t=i/44;angle=pi*t
            curve=.647 if rounded else .368
            x=-cos(angle)
            x=(1 if x>=0 else -1)*abs(x)**curve
            y=-.316+sin(angle)**curve*(.176-(.005 if index==0 else 0))
            row.append((x*.227,y+(z+.626)*.13,z+.018*x*x))
        shell.append(row)
    o.patch(shell,plastic,(0,1,0))
    o.panel([(x,y,z-.088) for x,y,z in shell[-1]],recess,(0,0,1))
    o.pipe(shell[-1],.007,rim,9)
    o.pipe(shell[-2],.003,lip,6)
    o.box((0,-.384,-.62),(.428,.125,.102),plastic,bevel=.019)
    for name,baseTile in [('tach',160),('speed',176)]:
        instrument(o,seat[name],baseTile+index,metal)
    drums(o,seat['speed'])
    for g in seat['dials']:
        if index==5 and g['kind']=='boost':
            p=Vector((g['x'],g['y'],g['z']))
            o.profile(p,(0,0,1),[(-.132,.023),(-.071,.037),(-.061,.045),(-.058,.046),(.008,.046)],
                rim,32,False)
            o.rod(p+Vector((.027,-.021,-.046)),p+Vector((.094,-.092,-.061)),.021,plastic,12,.038)
        instrument(o,g,g['tile'],lip)
    warning_strip(o,index)
    o.box((0,-.399,-.644),(.141,.151,.163),rim,(-.156,0,0),.032)
    for k in [-1,1]:
        o.rod((.045*k,-.316,-.642),(.161*k,-.311,-.588),.014,rim,12)
        # Perforated door speaker grille.
        for j in range(12):
            x=-dx+k*(w*.513+.0046*j)
            if abs(x)<.282:continue
            o.box((x,-.277,-.692+.002*j),(.002,.007,.036),shadow)
    # Column, stalks, rotary controls and hazard switch.
    o.rod((0,-.378,-.655),(0,-.413,-.536),.052,rubber,26)
    for sign in [-1,1]:
        o.rod((sign*.04,-.332,-.561),(sign*.178,-.292,-.511),.009,plastic,9)
        o.rod((sign*.154,-.297,-.511),(sign*.218,-.284,-.492),.016,rim,14,.02)
        o.label([(sign*.185+a*.025,-.288+b*.008,-.477+a*.006*sign+b*.004) for a,b in [(-1,1),(1,1),(1,-1),(-1,-1)]],
          510 if sign==-s else 511,(0,0,1),.192)
        for j in range(7):
            a=Vector((sign*.154,-.297,-.511));b=Vector((sign*.218,-.284,-.492))
            o.rod(a.lerp(b,j/7),a.lerp(b,j/7+.015),.0166+j*.00061,ink if j==4 else shaft,11)
    return o

def steering(spec,index):
    o=Model()
    leather=mat(0x222227,.511,.056,70)
    red=mat(0xb23527,.563,.033,70)
    contrast=red if index in [1,3,4,5] else lip
    r=[.179,.174,.181,.177,.182,.174,.179][index]
    def at(a,offset=0,z=0):
        return ((r+offset)*cos(a),(r+offset)*sin(a),z)
    # A wrapped rim with a flattened leather cross-section and thumb rests.
    rows=[]
    for j in range(113):
        a=tau*j/112
        bulge=1+.287*max(0,cos(a*4-1.01))**3
        rows.append([at(a,.0166*cos(tau*i/14)*bulge,.0197*sin(tau*i/14)) for i in range(14)])
    o.patch(rows,lambda i,j:contrast if index in (1,3,5) and i in [27,28] else leather,wrap=True)
    for j in range(136):
        a=j*tau/136
        o.rod(at(a,-.012,.014),at(a+.032,-.016,.011),.0009,contrast,4,caps=False)
    o.profile((0,0,0),(0,0,1),[(-.084,.046),(-.044,.059),(-.026,.067),(.004,.061)],plastic,32,True)
    if index in (0,1,3,5):
        for a in [.023,pi-.023,pi*1.5]:
            o.box(at(a,-r+.098,-.007),(.139,.046,.021),shaft if index==1 else rim,(0,0,a),.009)
            o.box(at(a,-r+.109,.004),(.069,.019,.006),recess,(0,0,a),.002)
            if index in (1,5):
                for j in range(3):
                    x,y,z=at(a,-r+.087+j*.022,.005)
                    o.rod((x,y,z),(x,y,z+.003),.007,nickel,12)
                    o.rod((x,y,z+.003),(x,y,z+.004),.005,recess,12)
        o.rod((0,0,0),(0,0,.012),.057,plastic,28)
        o.rod((0,0,.01),(0,0,.02),.041,rim,28)
        for j in range(6):
            x,y=.049*cos(tau*j/6),.049*sin(tau*j/6)
            o.rod((x,y,.012),(x,y,.014),.003,satin,7)
    else:
        for sign in (-1,1):
            o.box((sign*.104,.005,0),(.117,.055,.022),rim,(0,0,sign*.061),.01)
            o.box((sign*.061,-.091,-.005),(.038,.151,.021),rim,(0,0,sign*.376),.01)
        o.box((0,-.023,.007),(.183,.137,.056),leather,bevel=.025)
    z=.037 if index in (2,4,6) else .021
    o.label([(.038*a,.016*b,z+.0006) for a,b in [(-1,1),(1,1),(1,-1),(-1,-1)]],193+index,(0,0,1),.291)
    return o

def gloves():
    o=Model()
    suit=mat(0x232634,.73,.037,70);welt=mat(0x505668,.73,.032,70)
    white=mat(0xd6d1be,.69,.008,70);seam=mat(0x953721,.52)
    palm=mat(0x242328,.582,.022,70);knuckle=mat(0x353439,.713,.048,70)
    for s in [-1,1]:
        # Finger joints follow the arc of the rim, with a folded thumb and
        # reinforced palm. The sleeve is skinned to the hand and elbow.
        o.oval((s*.184,.024,.023),(.038,.053,.027),palm,20,9,(0,0,-s*.132))
        for j in range(4):
            y=.061-j*.021
            x=s*(.175-y*y*2.589)
            o.oval((x+s*.021,y,.009),(.019,.0123,.023),knuckle,11,7,(0,s*.32,0))
            o.oval((x+s*.016,y,-.01),(.013,.011,.019),palm,10,7,(0,s*.138,0))
            o.oval((x+.003*s,y,-.019),(.018,.011,.011),palm,10,7)
            o.pipe([(x+.009*s,y,.037),(x+.024*s,y+.001,.027),(x+.035*s,y,.015)],.0011,welt)
        o.oval((s*.159,.028,.031),(.017,.033,.017),knuckle,14,8,(.081,-s*.183,s*.43))
        o.oval((s*.146,.046,.02),(.014,.022,.016),palm,13,7,(.074,-s*.182,s*.49))
        o.oval((s*.187,.013,.043),(.021,.029,.008),knuckle,15,6)
        for i in range(3):
            x=s*(.175+i*.009)
            o.pipe([(x,.034,.048),(x+s*.001,.019,.052),(x+s*.005,.007,.051)],.0014,white,5)
        import sleeves
        sleeves.dress(o,s)
    return o

def pointer():
    o=Model()
    o.panel([(-.036,-.193,0),(.036,-.193,0),(.012,.919,0),(-.013,.919,0)],mat(0xff4922,.37,.08,0,1.78),(0,0,1))
    o.panel([(-.009,.045,.001),(.009,.045,.001),(.004,.882,.001),(-.004,.882,.001)],mat(0xffae6c,.37,.08,0,1.91),(0,0,1))
    return o

def wiper():
    o=Model()
    o.rod((0,0,0),(0,.019,0),.015,plastic,9)
    o.pipe([(0,.011,0),(-.143,.027,0),(-.325,.033,0),(-.445,.023,0)],.008,rim)
    o.box((-.44,.016,0),(.062,.016,.018),rim,bevel=.006)
    o.box((-.439,.004,0),(.507,.011,.012),rim,bevel=.004)
    o.box((-.439,-.002,0),(.507,.004,.009),recess)
    for s in [-1,1]:
        o.pipe([(-.44,.021,0),(-.44+s*.092,.016,0),(-.44+s*.158,.006,0)],.005,shaft)
    return o
