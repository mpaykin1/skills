"""Pressed air inlets formed within the door and quarter-panel skins."""
from mesh import clamp,lerp,mat,smooth,remap,pi,sin,cos

# Length, drop into the body, opening width, return to wheel arch.
# The RX-7 breathes through the back of its front wheelhouse. On the
# mid-engine NSX and rear brake ducts of the Supra the mouth faces forward.
profiles={
    'fd':(-.775,-1,.411,.070,.039,.069),
    'nsx':(.764,1,1.517,.118,.051,.122),
    'supra':(.766,1,.282,.111,.057,.117),
}
liner=mat('191a1b',.706,.145)
grate=mat('3b3839',.48,.516)
void=mat('09090c',.872,.078)

class AirDuct:
    def __init__(self,name):
        self.name=name
        self.throat,self.direction,self.length,self.depth,self.wall,self.across=profiles[name]
        self.nsx=name=='nsx'
        self.fd=name=='fd'
        self.supra=name=='supra'

    def offset(self,p):
        return self.direction*(p-self.throat)

    def cuts(self):
        sections=[-self.length*i/28 for i in range(29)]
        sections.extend(-i*.005 for i in range(18))
        sections.extend(self.wall*i/9 for i in range(10))
        sections.extend(lerp(self.wall,self.across,i/10) for i in range(1,11))
        return [self.throat+self.direction*d for d in sections]

    def curve(self,p,shoulder):
        d=self.offset(p)
        t=clamp(1+d/self.length)
        mouth=smooth(remap(d,.047,-.008))
        if self.nsx:
            top=.532+.075*t*t
            bottom=.308+.014*t*t
            weight=(.107*smooth(t)+.903*t**4.85)
            # The rear edge leans in towards the strut tower.
            top-=.04*(1-mouth)
            bottom+=.013*(1-mouth)
        elif self.fd:
            top=.344+.175*smooth(remap(t,.331,.974))
            bottom=.294+.021*(1-t)
            weight=.974*t**2.67
        else:
            top=.298+.199*sin(1.467*t)
            bottom=.25+.009*t
            weight=smooth(remap(t,.024,.943))*.749+.251*t
        hi=min(shoulder-.028,top)
        lo=min(hi-.054,bottom)
        bridge=smooth(remap(d,-.006,self.wall))
        radius=smooth(remap(d,self.wall-.013,self.wall+.008))*smooth(remap(d,self.across,self.wall+.004))
        amount=self.depth*weight*(1-bridge)
        return lo,hi,amount,radius

    def section(self,p,bottom,shoulder):
        # Neighboring sections share all edge loops. Fade to an even grid as
        # the panel approaches the wheel arch, where an aperture won't fit.
        d=self.offset(p)
        lo,hi,amount,radius=self.curve(p,shoulder)
        weight=smooth(remap(d,-self.length-.446,-.96*self.length))*smooth(remap(d,self.across+.022,self.wall+.01))*smooth(remap(lo-bottom,.013,.058))
        width=hi-lo
        fillet=min(.013,width*.116)
        # Keep the upper hoops parallel to the belt, even where the inlet
        # runs out. A moving pole in this area distorts the sky reflection.
        fall=min(.102,(shoulder-hi)*.74,(shoulder-bottom)*.66)
        split=shoulder-fall
        lip=[(lerp(shoulder,split,i/5),0) for i in range(6)]
        lip.extend((lerp(split,hi+.006,u/10),0) for u in range(1,10))
        lip.extend([(hi+.006,-.016),(hi,-.03),(hi-fillet*.572,.015),
             (hi-fillet*1.51,.376),(hi-fillet*2.37,.85),(hi-fillet*2.95,.985)])
        lip.extend((lerp(hi-fillet*2.95,lo+fillet*2.95,t),1.) for t in (.22,.526,.823))
        lip.extend([(lo+fillet*2.95,.976),(lo+fillet*2.31,.834),
                    (lo+fillet*1.57,.316),(lo+fillet*.73,.016),
                    (lo,-.062),(lo-.007,-.014),(lerp(lo,bottom,.29),0),
                    (lerp(lo,bottom,.762),0),(bottom,0)])
        for i,(h,blend) in enumerate(lip):
            y=h if i<=5 else lerp(lerp(split,bottom,(i-5)/(len(lip)-6)),h,weight)
            x=-amount*blend+radius*.013*max(0,blend)
            if self.nsx:
                # A long, narrow crease runs out across the door pressing.
                x-=.014*max(-.114,blend)*smooth(remap(d,-1.539,-.963))*smooth(remap(d,-.117,-.633))
            yield remap(y,shoulder,bottom),y,x*weight

    def finish(self,p,j,paint):
        d=self.offset(p)/self.wall
        if .029<d<.878 and 18<=j<26:
            return void if .09<d<.695 and 19<=j<25 else liner
        return paint

    def fins(self,o,sign,top,skin):
        # The fins sit within the throat, following the cross section as it
        # leans inwards. A round-over on each leading edge catches the sun.
        count=6 if self.nsx else 4
        for i in range(count):
            h=(i+.5)/count
            def point(u,v,lift):
                p=self.throat+self.direction*self.wall*u
                lo,hi,_,_=self.curve(p,top(p))
                y=lerp(lo+.032,hi-.036,h)+v
                return sign*(skin(p,y)+lift),y,p
            rows=[]
            for j in range(11):
                u=lerp(.089,.764,j/10)
                rows.append([point(u,v,x) for v,x in ((-.0023,.001),(-.0016,.004),(.0016,.004),(.0023,.001))])
            o.patch(rows,grate,(sign,0,0))
        for i in range(4):
            t=(i+.783)/5
            p=self.throat+self.direction*t*self.wall
            lo,hi,_,_=self.curve(p,top(p))
            ys=[lerp(lo+.035,hi-.035,j/7) for j in range(8)]
            o.pipe([(sign*(skin(p,y)+.0018),y,p) for y in ys],.00174,liner,4)
