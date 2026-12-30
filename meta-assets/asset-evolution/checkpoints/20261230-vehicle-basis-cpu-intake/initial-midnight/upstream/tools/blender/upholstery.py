"""The lower cabin, doors, headlining and transmission tunnel."""
from mesh import *

seal=mat(0x131518,.761)
vinyl=mat(0x26292d,.569,.036,70)
leather=mat(0x212328,.481,.063,70)
suede=mat(0x393b40,.874,.019,120)
trim=mat(0x323236,.471,.039,70)
handle=mat(0x57585b,.356,.293)
black=mat(0x0c0c0f,.793,.052)
edgeLight=mat(0x9e9b94,.273,.832)
nickel=mat(0xc4c8ca,.284,.715)
polycarb=mat(0x8c9fab,.113,.263,121)
sill=mat(0x606266,.418,.207)
thread=mat(0x818081,.756,.032)
carmine=mat(0x8e2726,.841,.011,120)
amber=mat(0xde8c51,.413,.079,0,.689)
screen=mat(0x252829,.686,.082,122)

def tunnel(o,dx,index):
    x=-dx
    # The centre stack continues down to a raised transmission tunnel.
    floor=mat([0x292727,0x24292c,0x212329,0x32323b,0x6c2c29,0x262528,0x222027][index],.876,.011,120)
    o.box((x,-.874,-.172),(1.831,.113,2.01),floor)
    o.box((x,-.629,-.842),(1.701,.63,.138),floor,(.18,0,0))
    o.box((x,-.773,-.242),(.301,.314,1.372),leather,bevel=.062)
    o.box((x,-.691,-.218),(.288,.083,1.22),trim,bevel=.039)
    for sign in (-1,1):
        ox=x+sign*.378
        o.box((ox,-.813,-.547),(.377,.019,.479),floor,bevel=.019)
        o.pipe([(ox+u*.173,-.801,-.557+v*.225) for u,v in [(-1,1),(-1,-1),(1,-1),(1,1)]],.0026,trim)
        for i in range(24):
            o.box((ox,-.803,-.767+i*.015),(.277,.007,.005),sill if i%6==0 else seal)
        o.box((x+sign*.122,-.65,-.215),(.006,.005,.678),sill,bevel=.002)
        o.box((x+sign*.129,-.649,-.104),(.009,.01,.708),leather,bevel=.004)
    o.box((x,-.646,-.483),(.257,.069,.121),vinyl,bevel=.023)
    o.box((x,-.607,-.487),(.214,.047,.115),black,bevel=.013)
    o.box((x,-.586,-.506),(.198,.018,.113),vinyl,(-.125,0,0),.006)
    o.box((x,-.577,-.453),(.193,.009,.005),handle)
    # Handbrake ratchet, padded console and seat-belt tongues.
    s=1 if dx>0 else -1
    o.rod((x+.1*s,-.626,-.015),(x+.1*s,-.526,-.253),.019,leather,16,.016)
    o.rod((x+.1*s,-.526,-.253),(x+.1*s,-.521,-.264),.011,nickel,16)
    for sign in (-1,1):
        o.box((x+sign*.159,-.622,.082),(.035,.146,.057),vinyl,(-.282,0,0),.008)
        o.box((x+sign*.159,-.553,.062),(.027,.013,.036),carmine,(-.282,0,0),.003)
    o.box((x,-.61,.171),(.23,.191,.299),vinyl,bevel=.037)
    o.box((x,-.516,.153),(.232,.067,.309),leather,bevel=.03)
    # Hand-stitched shift boot. Blend weights follow the H-pattern linkage.
    origin=Vector((x,-.655,-.268))
    o.box(origin,(.183,.026,.213),handle,bevel=.01)
    o.box(origin+Vector((0,.009,0)),(.169,.023,.197),seal,bevel=.008)
    start=len(o.f)
    rows=[]
    def raised(v):
        return (1 if v>0 else -1)*abs(v)**.589
    for j,(h,r) in enumerate([(.014,.078),(.023,.078),(.031,.068),(.044,.063),(.041,.049),(.057,.054),(.063,.046),(.076,.027),(.084,.022),(.102,.018)]):
        ring=[]
        for i in range(36):
            a=i*tau/36
            w=(1+.061*sin(5*a+j*.54)+.114*cos(4*a-j*.68))
            ring.append(origin+Vector((raised(cos(a))*r*w,h+.0027*sin(a*2+j*.41),raised(sin(a))*r*w*1.128)))
        rows.append(ring)
    o.patch(rows,lambda i,j:suede if j%9==0 else leather,wrap=True)
    o.profile(origin,(0,1,0),[(.088,.014),(.099,.017),(.103,.019),(.111,.019),(.112,.016),(.115,.016)],lambda i,j:nickel if i in [2,3] else trim,21)
    o.oval(origin+Vector((0,.119,0)),(.028,.044,.031),leather,24,13)
    o.oval(origin+Vector((0,.151,0)),(.023,.012,.024),handle if index==1 else trim,21,10)
    for k in range(-1,2):
        o.rod(origin+Vector((.01*k,.162,-.012)),origin+Vector((.01*k,.162,.009)),.0011,nickel,5)
    o.rod(origin+Vector((-.01,.163,0)),origin+Vector((.01,.163,0)),.00085,nickel,5)
    for f in range(start,len(o.f)):
        o.m[f]=o.m[f]._replace(kind=102)
        o.uv[f]=[(smooth(remap(o.v[i][1],-.638,-.529)),0.) for i in o.f[f]]

def door_card(o,side,w,dx,cabin,apex,foot,index):
    edge=side*w*.897-dx
    top=side*w*cabin-dx
    classic=index==0
    modern=index in (1,4,6)
    name=[0x626260,0x484448,0x42434a,0x46393a,0x8d8072,0x454651,0x49494a][index]
    main=mat(name,.812,.032,120)
    lining=mat([0x969283,0x696665,0x666768,0x85817e,0x616164,0x727176,0x4c4c52][index],.87,.002,120)
    belt=mat(0x1c1d20,.81,.005,120)
    def at(u,y,z):return (edge-side*u,y,z)
    # Inner panel and the lower returns around the sill.
    o.box(at(-.008,-.553,-.119),(.135,.593,1.527),vinyl,bevel=.028)
    o.box(at(.031,-.508,-.161),(.076,.423,1.279),main,bevel=.031 if modern else .015)
    o.box(at(.035,-.797,-.154),(.189,.134,1.343),seal,bevel=.017)
    o.box(at(.049,-.744,-.168),(.074,.021,1.274),sill,bevel=.009)
    o.box(at(.054,-.338,-.118),(.064,.137,1.336),leather,bevel=.026)
    o.box(at(.001,-.281,-.112),(.124,.094,1.354),vinyl,bevel=.018)
    o.box(at(.029,-.239,-.161),(.014,.012,1.279),seal,bevel=.005)
    o.box(at(.094,-.534,-.088),(.114,.093,.721),vinyl,(.021,0,0),.03)
    o.box(at(.104,-.488,-.084),(.11,.021,.684),leather,bevel=.01)
    path=[at(.072,-.412+.019*sin(t*4),-.676+1.003*t) for t in (i/16 for i in range(17))]
    o.pipe(path,.0034,handle,6)
    o.pipe([Vector(p)+Vector((0,-.012,0)) for p in path],.0011,thread,5)
    # Recessed handle, lock, switch plate, latch and pull strap.
    o.box(at(.08,-.349,-.341),(.028,.087,.192),trim,bevel=.013)
    o.box(at(.092,-.348,-.341),(.021,.065,.162),black,bevel=.009)
    o.box(at(.108,-.352,-.354),(.015,.018,.107),nickel if modern else sill,(.168,side*.108,0),.006)
    o.box(at(.106,-.336,-.286),(.009,.026,.026),handle,bevel=.003)
    o.box(at(.111,-.333,-.277),(.002,.016,.004),carmine)
    o.box(at(.109,-.481,-.248),(.082,.025,.251),trim,bevel=.011)
    for i in range(2 if side*dx<0 else 4):
        z=-.332+.056*i
        o.box(at(.117,-.47,z),(.043,.021,.039),black,bevel=.0031)
        o.box(at(.117,-.462,z),(.035,.016,.032),handle,(.137,0,0),.003)
        o.box(at(.117,-.453,z+.004),(.015,.002,.003),edgeLight)
    o.pipe([at(.082,-.382,-.221),at(.112,-.406,-.182),at(.124,-.467,-.056),at(.122,-.492,-.037)],.0182,vinyl,12)
    o.pipe([at(.126,-.409,-.173),at(.139,-.439,-.104),at(.14,-.466,-.057)],.0039,sill,7)
    if classic:
        o.rod(at(.066,-.456,-.449),at(.11,-.456,-.449),.026,trim,14)
        o.rod(at(.106,-.456,-.449),at(.109,-.509,-.398),.013,handle,12)
        o.rod(at(.11,-.509,-.398),at(.136,-.509,-.398),.018,vinyl,14)
    o.box(at(.086,-.671,-.087),(.074,.131,.702),vinyl,bevel=.018)
    o.box(at(.096,-.611,-.086),(.042,.019,.636),black,bevel=.009)
    o.rod(at(.068,-.653,-.546),at(.087,-.653,-.546),.106,trim,36)
    o.rod(at(.086,-.653,-.546),at(.091,-.653,-.546),.096,screen,38)
    # The side window meets the A-pillar and wraps past the seat.
    shoulder=at(.008,-.238,.562)
    upper=(top,.186,.52)
    corner=tuple(Vector(foot).lerp(Vector(apex),clamp((-.238-foot[1])/(apex[1]-foot[1]))))
    # A second bottom vertex is directly below the top of the A pillar.
    # The glass disappears into the door along a single, level lower seal.
    t=clamp((apex[2]-corner[2])/(shoulder[2]-corner[2]))
    base=tuple(Vector(corner).lerp(Vector(shoulder),t))
    fall=apex[1]-shoulder[1]+.002
    def pane(points,depth):
        o.panel(points,polycarb,(-side,0,0),[(p[2],d/fall) for p,d in zip(points,depth)])
    pane([corner,apex,base],[0,0,apex[1]-base[1]])
    pane([base,apex,upper,shoulder],[apex[1]-base[1],0,0,upper[1]-shoulder[1]])
    o.pipe([corner,apex,upper,shoulder],.022,seal,11)
    o.pipe([(x-side*.014,y-.012,z) for x,y,z in [apex,upper]],.026,lining,11)
    o.pipe([at(.0,-.235,-.877),at(.0,-.236,-.421),at(.0,-.237,.55)],.008,seal,8)
    o.pipe([at(.0,-.231,-.878),at(.0,-.231,.535)],.0019,sill,7)
    o.box(at(.048,-.336,.461),(.159,.998,.176),trim,bevel=.029)
    o.rod(upper,at(.029,-.321,.496),.072,lining,14,.079)
    o.box((top-.064*side,.194,.099),(.176,.083,.844),lining,bevel=.024)
    o.rod((top-.04*side,.139,.351),at(.147,-.36,.24),.015,belt,7)
    # Window grab handle and hinges under the rail.
    x=top-.076*side
    for z in (-.147,.056):
        o.box((x,.148,z),(.061,.033,.043),vinyl,bevel=.012)
    o.pipe([(x,.153,-.148),(x,.114,-.103),(x,.111,.014),(x,.15,.057)],.012,lining,10)

def companion(o,s,dx,index):
    # Adjacent seat, stitched side bolsters, head restraint and seat slide.
    x=-2*dx
    cover=mat([0x545359,0x37373d,0x43434a,0x7b2723,0x8a2723,0x474851,0x36373a][index],.765,.016,120)
    bolster=leather if index!=4 else carmine
    o.box((x,-.688,.073),(.412,.178,.518),cover,bevel=.055)
    o.box((x,-.39,.291),(.428,.723,.153),cover,(-.207,0,0),.071)
    for side in (-1,1):
        o.oval((x+side*.166,-.629,.036),(.059,.068,.259),bolster,18,11)
        o.oval((x+side*.168,-.38,.243),(.068,.337,.112),bolster,23,14,(-.221,0,.037*side))
        o.rod((x+side*.056,-.105,.343),(x+side*.056,.014,.361),.007,edgeLight,10)
        for j in range(6):
            o.box((x+side*.053,-.531+.053*j,.186+.011*j),(.119,.004,.006),trim)
    o.box((x,.031,.337),(.244,.168,.137),cover,(-.173,0,0),.06)
    # Glove compartment door and lower knee bolster.
    o.box((x,-.449,-.71),(.487,.299,.184),vinyl,bevel=.039)
    o.box((x,-.435,-.606),(.435,.227,.041),black,bevel=.016)
    o.box((x,-.438,-.606),(.425,.216,.049),trim,bevel=.013)
    o.box((x,-.375,-.579),(.151,.047,.017),seal,bevel=.007)
    o.box((x,-.364,-.565),(.101,.014,.021),handle,bevel=.006)
    o.rod((x-.06*s,-.377,-.575),(x-.06*s,-.377,-.558),.012,nickel,11)
    o.box((x-.06*s,-.377,-.558),(.002,.01,.001),black)
    o.box((x,-.589,-.646),(.449,.112,.149),leather,bevel=.028)

def headliner(o,dx,w,index):
    warm=index in (0,3,5)
    lining=mat(0x797670 if warm else 0x515156,.931,0,120)
    o.box((-dx,.252,.089),(1.541,.121,.883),lining,bevel=.044)
    for side in [-1,1]:
        cx=side*w*.406-dx
        o.box((cx,.17,-.215),(.387,.042,.171),lining,(.134,0,0),.018)
        o.box((cx,.153,-.191),(.207,.019,.108),trim,(.134,0,0),.009)
        o.box((cx,.144,-.19),(.195,.017,.094),lining,(.134,0,0),.008)
        for j in (-1,1):
            o.box((cx+j*.166,.181,-.271),(.022,.051,.04),leather,bevel=.005)
            o.rod((cx+j*.151,.156,-.288),(cx+j*.18,.156,-.288),.004,handle)
        o.rod((cx-.094,.133,-.18),(cx+.094,.133,-.18),.0016,thread)
    o.box((-dx,.166,-.103),(.184,.067,.166),trim,bevel=.025)
    for s in (-1,1):
        o.box((-dx+s*.037,.135,-.121),(.064,.023,.076),screen,bevel=.011)
        o.box((-dx+s*.037,.127,-.067),(.037,.016,.016),seal,bevel=.004)
