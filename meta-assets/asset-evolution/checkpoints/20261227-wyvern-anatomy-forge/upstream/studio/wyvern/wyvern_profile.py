import math,random
from mathutils import Vector
from form import trunk,core,spine_weights,horn,scute,PLATE,RIDGE,CHITIN,SAND
PROFILES={'reference':(0.,0.,0.,0.),'ironback':(.10,.07,-.06,.12),'needlewing':(-.065,-.06,.10,-.065),
          'crownback':(.18,-.10,-.16,.15),'reedclaw':(-.12,.19,.17,-.12)}
TOPOLOGIES={'crownback':(4,'crown'),'reedclaw':(2,'blade')}
def append_crest(drake, mode, seed):
    rng=random.Random(seed)
    if mode=='crown':
        # Paired osteoderm crowns, rooted into the back; leave limb attachment zones clear.
        for j,y0 in enumerate((7.2,6.2,5.1,4.1,-1.8,-2.9,-4.1,-5.3,-6.5,-7.7,-8.9)):
            for sign in (-1,1):
                y=y0+rng.uniform(-.09,.09); a=sign*(.46+rng.uniform(-.04,.04)); p=trunk(y,a)
                normal=Vector((math.sin(a),0,math.cos(a))); w=core(y)[1]; h=(.43+.54*w)*rng.uniform(.90,1.10)
                axis=Vector((sign*.50,-.44,.86)); b=spine_weights(y)
                scute(drake.scales,p-normal*.025,Vector((0,-.62*h,.06)),normal,.25*h,b,PLATE,tall=.45)
                horn(drake,[p-normal*.09*h,p+axis*.37*h,p+axis*.83*h+Vector((0,-.22*h,.15*h)),p+axis*1.35*h+Vector((0,-.46*h,.14*h))],[.28*h,.24*h,.12*h,.006],b,tip=RIDGE,root=CHITIN,steps=15,sides=13)
    elif mode=='blade':
        for j,y0 in enumerate((6.7,5.65,4.55,-2.2,-4.1,-6.0,-7.9,-9.8,-11.7,-13.2)):
            y=y0+rng.uniform(-.1,.1); p=trunk(y,0); h=(.38+core(y)[1]*.49)*rng.uniform(.9,1.1); b=spine_weights(y)
            # swept blade, dense fluted keratin surface, not a flat decal
            horn(drake,[p-Vector((0,0,.12*h)),p+Vector((.02,-.14,.58))*h,p+Vector((-.04,-.65,1.03))*h,p+Vector((.05,-1.31,1.28))*h],[.25*h,.21*h,.11*h,.005],b,ratio=.48,tip=SAND,root=CHITIN,steps=17,sides=13)

def smooth(a,b,v):
    u=max(0.,min(1.,(v-a)/(b-a)));return u*u*(3-2*u)
def transform(point,p):
    x,y,z=point;armor,tail,span,neck=p
    # local torso thickening, taper into neck and tail; limb attachment motion continuous
    torso=math.exp(-((y/4.0)**2))*math.exp(-((x/3.2)**2))
    wing=smooth(2.0,15.,abs(x))
    return Vector((x*(1+armor*torso+span*wing),y+tail*min(y+3,0)+neck*max(y-3,0),z*(1+armor*torso)))
