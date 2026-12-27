"""Lantern Wood. Dimensions use the same metre-high puppet as the sunlit meadow."""
from loom import *
BULB,BELL,CAP,STIPE,GILL,EMBER,DOT,MOSS,LOG,BARK,STAR,DOOR,WINDOW,FIRE,SPROUT,MOTH,MOON,FERN,RAINDROP,VEIN,DOWN=range(22,43)
s=Loom("Grove")
bulbs=[]
seats=[]
preview='--proof' in sys.argv
hair=0.18 if preview else 1.
def nap(d=500,h=.046,w=.0024,l=.20,steps=6,**opts):
    return dict(density=d*hair,length=h,width=w,lift=l,steps=steps,**opts)
def puff(*a,**kw):return s.puff(*a,**kw)
def tube(*a,**kw):return s.tube(*a,**kw)
def cord(*a,**kw):return s.cord(*a,**kw)
def curve(points,r,col,k=CORD,n=20,**opts):
    return tube(spline(points,n),r,col,k,**opts)
def filament(xyz,power,reach):
    bulbs.append([*xyz,power,reach])
def save():
    s.export()
    np.savetxt('Work/Lantern/Lights.txt',np.array(bulbs),fmt='%.6f')
    np.savetxt('Work/Lantern/Seats.txt',np.asarray(seats),fmt='%.8f')
    print('Lights',len(bulbs),'petal anchors',len(seats),flush=True)
def pin(x,y,z,rad,w):
    return (x,y,z,rad,w)
# A log covered in moss. The trail and the soles read the very same surface.
KNOTS=np.array([
 pin(-1.25,-4.1,.02,.83,.51),pin(-.88,-2.45,.043,.93,.57),
 pin(-.41,-1.,.031,.81,.49),pin(0.,0.,.0,.703,.45),
 pin(.526,1.12,-.059,.605,.383),pin(1.074,2.435,-.146,.512,.308),
 pin(1.701,3.86,-.185,.493,.282),pin(2.232,5.07,-.092,.491,.286),
 pin(2.765,6.31,.086,.537,.334),pin(3.22,7.38,.273,.604,.395),
 pin(3.813,8.36,.433,.61,.479),pin(4.357,9.24,.577,.573,.495),
 pin(4.24,10.024,.671,.544,.429),pin(4.181,10.69,.731,.54,.415),
 pin(4.19,11.52,.802,.54,.39)])
U=np.linspace(0.,len(KNOTS)-1,1351)
TRACE=respline(KNOTS,U)
TRACE[:,2]-=np.interp(3.,U,TRACE[:,2])
Y=TRACE[:,1]
T=distances(TRACE[:,:2])
T-=np.interp(0.,Y,T)
TANGENT=unit(np.gradient(TRACE[:,:2],axis=0))
def lerpy(y,a):
    return np.interp(y,Y,a)
def midline(y):return lerpy(y,TRACE[:,0])
def level(y):return lerpy(y,TRACE[:,2])
def radius(y):return lerpy(y,TRACE[:,3])
def grade_at(x,y):
    q=(x-midline(y))*.913
    rr=np.minimum(1.1,abs(q)/radius(y))
    f=sin(x*5.23+y*8.72)*.005+sin(x*13.2-y*5.3)*.004+sin(x*23.23+y*21.4+.7)*.0026
    log=level(y)-.083*rr*rr-.029*rr**8+f
    pads=.0046*cos(y*27.-x*3)+.006*sin(y*5.3+x*7)
    return mix(log,level(y)-.024*rr*rr+pads,smooth(6.16,7.6,y))
def island(x,y):
    a=abs(x-midline(y))*.91
    u=smooth(.38,.94,a)
    edge=smooth(.661,2.42,a)
    root=(x-4.44)**2*.033+(y-10.68)**2*.022
    return grade_at(x,y)+u*(.166+.097*sin(x*2.71+.68*y)*cos(y*3.17)+.073*sin(x*5.-y*2.45))-.22*edge-.82*smooth(.23,.88,root)-.66*smooth(.73,1.05,root)
def tracks():
    ox,oy,step=-3.,-4.4,.013
    nx,ny=929,1326
    xx,yy=np.meshgrid(ox+step*np.arange(nx),oy+step*np.arange(ny))
    heights=grade_at(xx,yy)
    width=TRACE[:,4]
    path=np.column_stack([T,TRACE[:,:4],TANGENT,width,width])
    with open('Content/Loom/Canopy.bin','wb') as stream:
        stream.write(struct.pack('<4sIII7f',b'BW01',len(T),nx,ny,ox,oy,step,-1.67,np.interp(10.51,Y,T),.0,np.interp(6.64,Y,T)))
        path.astype('<f4').tofile(stream)
        heights.astype('<f4').tofile(stream)
    print('Walkway',np.round(np.column_stack([T,TRACE])[::100],2),flush=True)
def circle(c,r,axis0=(1.,0.,0.),axis1=(0.,0.,1.),n=49):
    a=np.linspace(0,tau,n)
    return np.asarray(c)+r*(cos(a)[:,None]*np.array(axis0)+sin(a)[:,None]*np.array(axis1))
def stem_frame(n):
    a=unit(np.cross(np.array([0.,0.,1.]),n))
    if np.linalg.norm(a)<1.e-6:a=np.array([1.,0.,0.])
    return np.stack([a,np.cross(n,a),n],axis=1)
def haze(at,r,strength,kind=0,phase=0.):
    # Facing quads model the continuous lens halo. The source, diffuser and cord are meshes.
    p=np.array([[-1.,-1.],[1.,-1.],[1.,1.],[-1.,1.]])
    v=np.zeros((4,18),dtype='f4')
    v[:,:3]=np.array(at)+v3(p[:,0],0.,p[:,1])*r
    v[:,4]=-1.
    v[:,6:8]=p
    v[:,8]=kind
    v[:,9]=r
    v[:,10:13]=at
    v[:,13]=strength
    v[:,14]=phase
    v[:,17]=1.
    s.emit(v,np.array([[0,1,2],[2,3,0]],dtype='i'),layer=3)
def bellseam(at,rot,r,quality):
    """A smaller crocheted lining catches light below each felt petal."""
    phase=.16*sin(at[0]*3.+at[1])
    def pattern(u,t,lining=False,extra=0.):
        leaf=.5-.5*cos(u*6.)
        scallop=leaf**.67
        ribs=(.013*cos(30*u+phase)+.026*cos(6*u))*sin(t*pi)
        if lining:
            radius=.21+.39*(1.-(1.-t)**3)+.248*t**5+extra
            z=.924-1.178*t+(.181-.252*scallop)*t**4
        else:
            radius=.176+.533*(1.-(1.-t)**2.26)+.285*t**5+.077*leaf*t+extra
            z=1.248-1.266*t+(.127-.178*scallop)*t**5
        rr=radius+ribs+.061*cos(6.*u+.096)*t**.784
        z+=.027*sin(3.*u+phase)*t**2
        q=v3(rr*cos(u),rr*sin(u),z)
        return at+r*q@rot.T
    a=np.linspace(0.,tau,91)[None,:]
    t=np.linspace(1.,0.,23)[:,None]
    fabric=pattern(a,t)
    stripe=.65+.31*cos(6.*a+.47)+.07*cos(24.*a+phase)
    base=grade('a95822','ffe298',.057+.71*t+.117*stripe)
    s.grid(fabric,base,BELL,.121,nap=nap(11931*quality,.031,.00158,.293,5))
    # A doubled hem gives the lamps the thickness of a pleated shade.
    ribbon=np.linspace(0.,tau,139)
    cord(pattern(ribbon,1.),.058*r,'fff3c5',BELL,.068,turn=r*.519,sides=5,cap=False)
    under=pattern(a+.101,t,True)
    s.grid(under,grade('b3662b','ffcb69',.35+.567*t),BELL,.106)
    tube(under[0],.038*r,'ffe7a7',BELL,.065,sides=6,cap=False)
    # Chain stitches along the lower edge and a raised rib over each dart.
    for j in range(6):
        u=j*tau/6.
        w=np.linspace(0.,.999,22)
        tube(pattern(u+.017*sin(pi*w),w,extra=.011),r*(.058-.031*w),'ffdd94',BELL,.061,sides=6)
        if quality>.86:
            for m in range(5):
                l=np.linspace(0.,1.,13)
                a=u+tau/30.*(m+l)
                knots=pattern(a,.966-.072*sin(l*pi),extra=.014)
                tube(knots,.017*r,'ffe5bb',BELL,.053,sides=5)
    # The thicker end of the shade sits on a short cable.
    tube(pattern(ribbon,.034,extra=.016),r*.065,'9b6039',BARK,.082,sides=5,cap=False)

def lantern(at,r,quality=1.,power=1.,tilt=0):
    # A ring of six scalloped flower sepals knitted together over a wool glow.
    v=int(20+30*quality);n=int(9+10*quality)
    at=np.array(at)
    rot=rotate(.08*sin(5*at[1]),tilt,.218)
    if quality>.68:
        # Keep the forest and its light positions independent of local embroidery.
        state=random.getstate()
        bellseam(at,rot,r,quality)
        random.setstate(state)
        # Reserve the fifteen pattern draws of the six original ribs and cord.
        for _ in range(15):rand()
    else:
        a=np.linspace(0,tau,v+1)[None,:]
        t=np.linspace(1.,0.,n)[:,None]
        petal=.5+.5*cos(a*6.)
        factor=.161+.62*(1.-(1.-t)**3)+.21*t**5+.116*petal*t
        p=v3(factor*cos(a),factor*sin(a),1.244-1.31*t+t**5*(.231-.368*petal)+.057*sin(a*3.)*t*t)
        p=p@rot.T*r+at
        s.grid(p,grade('c07029','ffe49e',t+.038*petal),BELL,.132,nap=nap(11200*quality,.031,.00157,.301,5))
        cord(p[0],.054*r,'ffe5a5',BELL,.086,turn=r*.742,sides=4,cap=False) if quality>.68 else tube(p[0],.052*r,'ffedb2',BELL,.114,sides=5,cap=False)
        for angle in np.arange(6)*tau/6:
            if quality>.53:
                t=np.linspace(0,1,15)
                a=angle+t*.008
                f=.19+.62*(1.-(1.-t)**3)+.21*t**5+.116*t
                stripe=v3(f*cos(a),f*sin(a),1.244-1.31*t-.056*t**5+.057*sin(a*3.)*t*t)
                tube(at+stripe@rot.T*r,r*.045,'ffd892',BELL,.08,sides=4)
    bulb=at+np.array([0.,0.,-.045*r])
    puff(bulb,(.519*r,.513*r,.608*r),'ffd976',BULB,.144,steps=int(12+11*quality),bump=.037*r,nap=nap(430*quality,.024,.0018))
    filament(bulb,5.23*r*r*power,2.4*r**.46)
    haze(bulb,r*5.77,.254+quality*.329,0,.258)
    puff(at+np.array([0.,0.,1.26*r]),(.24*r,.24*r,.21*r),'8f5f36',BARK,.16,steps=11)
def pathlamp(anchor,at,r,quality=1.,power=1.):
    a=np.array(anchor);b=np.asarray(at)+[0,0,1.21*r]
    t=np.linspace(0.,1.,17)
    c=mix(a,b,.921);c[2]=max(b[2]+r*.69,a[2]+.008)
    p= (1.-t[:,None])**2*a+2*(t-t*t)[:,None]*c+t[:,None]**2*b
    tube(p,r*(.292-.184*t),'6a422b',BARK,.177,sides=8,bump=r*.012,nap=nap(480*quality,.025))
    lantern(at,r,quality,power,tilt=rnd(-.12,.12))
