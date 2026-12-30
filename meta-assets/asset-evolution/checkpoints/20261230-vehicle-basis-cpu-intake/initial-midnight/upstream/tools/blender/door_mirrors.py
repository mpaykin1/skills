"""Door mounted mirrors. Profiles are in the frame of the glass."""
from mesh import mat, cos, sin, smooth, remap, tau, lerp

seal=mat('17191c',.563,.096)
rubber=mat('222328',.672,.107)
base=mat('131417',.321,.167)
chrome=mat('aab0ad',.236,.789)
edge=mat('4e605e',.146,.503)
pane=mat('dce6eb',.042,.936,180)
cavity=mat('08090b',.844)
# Half width and height, distance from the belt, width of the standoff,
# depth, corner profiles, outward rise, taper at the pivot, yaw of glass.
bodies={
 'ae86':(.102,.061,.101,.091,.114,.337,.356,-.002,.061,.249),
 'fd':  (.111,.064,.092,.082,.133,.927,.781,-.004,.154,.218),
 'r32': (.111,.066,.104,.078,.127,.693,.417,.003,.154,.252),
 'evo': (.104,.064,.111,.085,.123,.762,.503,.004,.179,.247),
 'nsx': (.114,.059,.091,.088,.134,.898,.659,.003,.148,.223),
 's15': (.107,.064,.097,.083,.127,.796,.637,.003,.187,.246),
 'supra':(.111,.067,.101,.082,.128,.853,.732,-.003,.139,.223)
}

def build(o,name,s,w,p,y,paint,window,frame,cowl):
    a,b,rise,off,length,top,bottom,roll,cinch,angle=bodies[name]
    ae=name=='ae86'
    fd=name=='fd'
    nsx=name=='nsx'
    finish=base if ae else paint
    near=s==(-1 if nsx else 1)
    radius=1.41 if near else 1.052
    turn=angle+(0 if near else .117)
    ca=cos(turn);sa=sin(turn)
    yc=y+rise
    xc=w+off
    zc=p+.039
    def at(x,h,d):
        return s*(xc+ca*x-sa*d),yc+h+.014*d,zc+sa*x+ca*d
    def signpow(x,k):
        return (1 if x>=0 else -1)*abs(x)**k
    def profile(theta,scale):
        sh=sin(theta);ch=cos(theta)
        e=top if sh>0 else bottom
        u=signpow(ch,e)
        v=signpow(sh,e)
        x=a*(u-.053*max(0,v)*max(0,u)**3+.028*sh*sh)
        h=b*v*(1.-cinch*max(0,-u)**2)+roll*u
        if fd or nsx:
            h-=.006*max(0,u)**3
            x-=.003*max(0,-v)**3
        return x*scale,h*scale
    # Each row runs around the cap. The recessed clip seam separates
    # the painted moulding from the return edge of the glass cartridge.
    cuts=40
    ring=[s*tau*j/cuts for j in range(cuts)]
    def housing(scale,q,dy,dx):
        return [at(x+dx,h+dy,q*length+.006*(x/a)**2*(1-q))
            for x,h in (profile(theta,scale) for theta in ring)]
    sections=[
        (.026,-1., .003,-.022),(.254,-.979,.001,-.021),
        (.465,-.928,-.001,-.019),(.636,-.833,-.002,-.015),
        (.778,-.704,-.002,-.009),(.89,-.537,-.001,-.005),
        (.967,-.352,0,-.002),(.988,-.269,0,-.001),
        (.988,-.245,0,-.0006),(.969,-.242,0,0),
        (.969,-.224,0,0),(.992,-.219,0,0),
        (1,-.135,0,0),(.996,-.058,0,0),(.991,-.024,0,0),
        (.974,.008,0,0),(.943,.018,0,0),
        (.914,.013,0,0),(.891,-.026,0,0),(.879,-.126,0,0),
        (.807,-.136,0,0)
    ]
    shell=[housing(*q) for q in sections]
    o.patch(shell,lambda i,j:finish if i<8 else seal if i==8 else cavity if i<11 or i>=18 else base,wrap=True)
    o.panel(shell[0],finish,(0,0,-1))
    o.panel(shell[-1],cavity,(0,0,1))
    # A spherical section gives a continuous reflection over the pane.
    # The inside edge and backing have their own sharp change in normal.
    rim=[]
    for k,d in ((.854,-.008),(.873,-.004),(.873,-.0015),(.856,.0),(.837,.0001)):
        rim.append([at(x,h,d-(x*x+h*h)/(2*radius)) for x,h in
                    (profile(theta,k) for theta in ring)])
    o.patch(rim,lambda i,j:base if i<3 else edge,wrap=True)
    rows=[];uv=[]
    for k in (.844,.765,.654,.536,.4,.262,.112,.014):
        xy=[profile(theta,k) for theta in ring]
        rows.append([at(x,h,-(x*x+h*h)/(2*radius)) for x,h in xy])
        uv.append([(x/a,h/b) for x,h in xy])
    o.patch(rows,pane,uv=uv,wrap=True)
    o.panel(rows[-1],pane,(-s*sa,0,ca),uv[-1])
    # Form a triangular shoe within the rubber window channel. Its curved
    # outer face and return lip follow the rake of this particular door.
    shoe=[]
    for j in range(17):
        u=j/16
        t=cowl+lerp(.024,.09,u)
        k=frame(t)
        high=lerp(.89,.07,smooth(remap(u,.863,1)))
        shoe.append([window(t,lerp(k[1],k[6],v*high),d)
                      for v,d in ((0,.006),(.05,.01),(.36,.016),(.76,.015),(.95,.012),(1,.005))])
    o.patch(shoe,lambda i,j:base if 0<j<4 else seal,(s,0,0))
    o.pipe(shoe[-1],.0048,seal,7)
    o.pipe([r[-1] for r in shoe],.0037,rubber,7)
    neck=paint if fd or nsx or name in ('s15','supra') else base
    # Sweep a flattened arm out from the door. The folded joint lies just
    # inboard of the shell and has a thin witness line around it.
    root=abs(window(cowl+.067,.237)[0])
    stem=[]
    for u,height,back,ry,rz in ((-.18,.0,.009,.038,.071),(0,.0,.006,.038,.064),
            (.088,-.003,.004,.036,.058),(.227,-.008,-.001,.028,.044),
            (.407,-.012,-.004,.02,.036),(.539,-.01,-.006,.018,.036),
            (.572,-.008,-.006,.017,.034),(.594,-.007,-.006,.02,.035),
            (.724,.001,-.012,.023,.037),(.894,.013,-.016,.026,.035),
            (1.,.029,-.024,.03,.039)):
        x=lerp(root,w+off*.629,u)
        stem.append([(s*(x-.004*sin(theta)),y+.044+height+ry*signpow(cos(theta),.732),
                      p-.024+back+rz*signpow(sin(theta),.667)) for theta in [s*tau*i/14 for i in range(14)]])
    o.patch(stem,lambda i,j:rubber if i==0 else base if i<3 else cavity if i in (5,6) else neck,wrap=True)
    for x in (-.044,.041):
        pt=at(x,-b*.993,-.043)
        o.rod(pt,(pt[0],pt[1]+.011,pt[2]),.0046,seal,10)
        o.rod((pt[0],pt[1]-.0006,pt[2]),pt,.003,chrome,8)
