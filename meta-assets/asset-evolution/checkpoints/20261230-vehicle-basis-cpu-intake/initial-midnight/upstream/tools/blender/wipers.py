"""Twin-link wiper blades with fitted paths over each double-curved windshield."""
from mesh import Model,Vector,mat,unit,sin,cos,clamp,to_blender,from_blender
import struct

steel=mat('626669',.408,.709,107)
black=mat('1e2025',.426,.317,107)
rubber=mat('111016',.849,.016,107)
spring=mat('292c31',.279,.521,107)
poses=17

def blades(spec,crown,cowl,top):
    # Build the blade, support bows, trunnions and motor link in the
    # windscreen's surface coordinates. Bend onto the glass for every pose.
    o=Model()
    length=Vector(crown(top,0))-Vector(crown(cowl,0))
    span=length.length
    width=abs(crown(cowl,1)[0])
    hand=1 if spec['seat']['x']>0 else -1
    pivots=[]
    for j in range(2):
        driver=j==0
        arm=min(width*(.478 if driver else .393),span*.467)
        half=arm*(.717 if driver else .824)
        start=len(o.v)
        delta=.064 if driver else .047
        # Tapered housing and a folded spring arm.
        o.rod((0,.006,0),(0,.028,0),.017,black,12,.012)
        o.rod((0,.028,0),(0,.031,0),.007,steel,6)
        def channel(coords,w,h,m):
            o.patch([[(x,y+dy*h,z+dz*w) for dy,dz in [(-1,-1),(1,-1),(1,1),(-1,1)]] for x,y,z in coords],m,wrap=True)
        channel([(0,.019,0),(.041,.024,0),(.092,.024,.008)],.012,.007,black)
        channel([(.081,.022,.005),(.147,.032,.027),(arm*.81,.036,delta*.88),
                 (arm-.019,.037,delta),(arm+.004,.034,delta)],.006,.0037,spring)
        o.rod((arm-.038,.031,delta-.011),(arm+.031,.032,delta-.006),.0043,steel,8)
        blade=[(arm+half*(i/16-1),.0041,delta-.038*(i/16-1)) for i in range(33)]
        channel(blade,.0028,.0036,rubber)
        channel([(x,.011,z) for x,y,z in blade],.0057,.0038,black)
        def mount(t,y):return arm+half*t,y,delta-.038*t
        for t in (-.51,.51):
            channel([mount(t-.379,.014),mount(t-.18,.023),mount(t+.19,.022),mount(t+.376,.014)],.005,.0021,black)
        channel([mount(-.515,.022),mount(-.261,.027),mount(0,.032),mount(.26,.027),mount(.515,.022)],.0048,.0027,black)
        for t in [-.834,-.49,0,.49,.834]:
            x,y,z=mount(t,.021 if abs(t)<.6 else .014)
            o.rod((x,y,z-.007),(x,y,z+.007),.0036,steel,6)
        pivots.append((start,len(o.v),width*(.59 if driver else -.089),.045 if driver else .024,1.699 if driver else 1.769))
    def at(x,d):
        t=cowl+(top-cowl)*clamp(d/span)
        w=abs(crown(t,1)[0])
        return Vector(crown(t,x/w))
    def compute(f):
        points=[]
        for start,end,pivot,offset,throw in pivots:
            a=.056+throw*f
            for along,h,across in o.v[start:end]:
                x=hand*(pivot-along*cos(a)+across*sin(a))
                d=offset+along*sin(a)+across*cos(a)
                t=at(x,d)
                ds=at(x,d+.002)-at(x,d-.002)
                dx=at(x+.002,d)-t
                outward=unit(ds.cross(dx))
                if outward.y<0:outward=-outward
                points.append(tuple(t+outward*(h+.00019)))
        return points
    o.sweep=[compute(k/(poses-1)) for k in range(poses)]
    o.window=(hand*width,span)
    o.v=o.sweep[0]
    for i,face in enumerate(o.f):o.uv[i]=[(j*poses,poses) for j in face]
    return o

def keys(obj,model):
    # Store editable absolute blend shapes. The browser reads the same samples
    # quantized to signed 16-bit coordinates and interpolates them on the GPU.
    def normal(v):
        x,y,z=from_blender(v.normal)
        d=max(1.e-6,abs(x)+abs(y)+abs(z))
        x/=d;y/=d
        if z<0:x,y=(1.-abs(y))*(-1 if x<0 else 1),(1.-abs(x))*(-1 if y<0 else 1)
        return round(127*x),round(127*y)
    # Every sample carries a two-byte octahedral normal, so highlights on
    # the arms move with the steel instead of staying at the park angle.
    normals=[]
    mesh=obj.data
    for frame in model.sweep:
        mesh.vertices.foreach_set('co',[d for point in frame for d in to_blender(point)])
        mesh.update()
        normals.append([normal(v) for v in mesh.vertices])
    mesh.vertices.foreach_set('co',[d for point in model.sweep[0] for d in to_blender(point)])
    mesh.update()
    for i,frame in enumerate(model.sweep):
        key=obj.shape_key_add(name='Park' if not i else 'Sweep %02d'%i,from_mix=False)
        for j,point in enumerate(frame):key.data[j].co=to_blender(point)
    obj.data.shape_keys.use_relative=False
    payload=bytearray(struct.pack('<2f',*model.window))
    for j,points in enumerate(zip(*model.sweep)):
        for i,p in enumerate(points):
            payload.extend(struct.pack('<hhhbb',*(round(d*8192) for d in p),*normals[i][j]))
    return payload
