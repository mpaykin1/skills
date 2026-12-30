"""Stamped trim, drawn as stroke centre lines in a ten-unit cap height."""
from mathutils import Vector
from mesh import mat

# The open paths get end caps. The first and last section are joined on
# closed paths, leaving the metal and the counter in one continuous ring.
letters={
  'A':[[(0,0),(4,10),(6,10),(10,0)],[(2,4),(8,4)]],
  'B':[[(0,0),(0,10),(8,10),(10,9),(10,6),(8,5),(0,5)],[(8,5),(10,4),(10,1),(8,0),(0,0)]],
  'C':[[(10,7),(10,8),(8,10),(2,10),(0,8),(0,2),(2,0),(8,0),(10,2),(10,3)]],
  'D':[[(0,0),(0,10),(7,10),(10,8),(10,2),(7,0),(0,0)]],
  'E':[[(10,10),(0,10),(0,0),(10,0)],[(0,5),(8,5)]],
  'F':[[(0,0),(0,10),(10,10)],[(0,5),(8,5)]],
  'G':[[(10,7),(10,8),(8,10),(2,10),(0,8),(0,2),(2,0),(10,0),(10,5),(5,5)]],
  'H':[[(0,10),(0,0)],[(10,10),(10,0)],[(0,5),(10,5)]],
  'I':[[(5,0),(5,10)]],
  'K':[[(0,10),(0,0)],[(1,4),(10,10)],[(4,6),(10,0)]],
  'L':[[(0,10),(0,0),(10,0)]],
  'M':[[(0,0),(0,10),(1,10),(5,3),(9,10),(10,10),(10,0)]],
  'N':[[(0,0),(0,10),(1,10),(9,0),(10,0),(10,10)]],
  'O':[[(2,0),(8,0),(10,2),(10,8),(8,10),(2,10),(0,8),(0,2),(2,0)]],
  'P':[[(0,0),(0,10),(8,10),(10,9),(10,6),(8,5),(0,5)]],
  'R':[[(0,0),(0,10),(8,10),(10,9),(10,6),(8,5),(0,5)],[(5,5),(10,0)]],
  'S':[[(10,8),(9,10),(2,10),(0,9),(0,6),(2,5),(8,5),(10,4),(10,1),(8,0),(1,0),(0,2)]],
  'T':[[(0,10),(10,10)],[(5,10),(5,0)]],
  'U':[[(0,10),(0,2),(2,0),(8,0),(10,2),(10,10)]],
  'V':[[(0,10),(4,0),(6,0),(10,10)]],
  'W':[[(0,10),(1,0),(2,0),(5,7),(8,0),(9,0),(10,10)]],
  'X':[[(0,10),(10,0)],[(0,0),(10,10)]],
  'Y':[[(0,10),(5,5),(10,10)],[(5,5),(5,0)]],
  'Z':[[(0,10),(10,10),(0,0),(10,0)]],
  '7':[[(0,10),(10,10),(4,0)]],
  '-':[[(1,5),(9,5)]],
  ' ':[]
}

epoxy=mat('101014',.458,.14)
silver=mat('d7d4c9',.222,.683,123)
gunmetal=mat('343438',.315,.424,123)
lip=mat('dcdad3',.151,.894,123)
inlay=mat('d51018',.22,.29,123)
black=mat('161718',.33,.327)

def stamp(o,text,x,y,z,width,height,finish=silver,slant=0,weight=.211,spacing=.398,side=1,rim=None):
    advances=[.283 if k=='I' else .45 if k==' ' else .728 if k=='-' else 1 for k in text]
    step=width/(sum(advances)+spacing*(len(text)-1)+weight)
    cursor=-width*.5+weight*step*.5
    radius=min(step,height)*weight*.5
    face=rim or (gunmetal if finish in (gunmetal,black) else lip)
    for character,advance in zip(text,advances):
        for track in letters[character]:
            loop=track[-1]==track[0]
            points=[Vector((x+side*(cursor+step*(advance*.1*u+slant*(v*.1-.5))),y+height*(v*.1-.5))) for u,v in track]
            rows=[]
            for i,p in enumerate(points):
                start=i==0
                end=i==len(track)-1
                if start and not loop:
                    v1=v2=(points[i+1]-p).normalized()
                elif end and not loop:
                    v1=v2=(p-points[i-1]).normalized()
                else:
                    v1=(p-points[-2 if start else i-1]).normalized()
                    v2=(points[1 if end else i+1]-p).normalized()
                tangent=(v1+v2).normalized()
                scale=radius/max(.63,tangent.dot(v1))
                normal=Vector((-tangent.y,tangent.x))*scale
                rows.append([(*pnt,z+side*dz) for q,dz in [(-1.311,-.0031),(-1.108,.0001),
                    (-.71,.0011),(.71,.0011),(1.108,.0001),(1.311,-.0031)] for pnt in [p+q*normal]])
            o.patch(rows,lambda i,j:(epoxy,face,finish,face,epoxy)[j],(0,0,side),False)
            if not loop:
                o.panel(rows[0],epoxy)
                o.panel(rows[-1],epoxy)
        cursor+=step*(advance+spacing)

def applique(o,tile,x,y,z,w,h,side):
    # All dimensions below are the actual size of the stamp, in metres.
    if tile==12:
        stamp(o,'GT',x-.002,y+.014,z,.062,.019,silver,.0,.218,.316)
        stamp(o,'R',x+.003,y-.016,z+.0003,.041,.03,inlay,.141,.289,.318,rim=lip)
        return True
    if tile==8:
        stamp(o,'APEX',x-.045,y,z,.12,.021,black,.076,.231,.374)
        stamp(o,'TWIN CAM',x+.068,y-.002,z,.093,.013,gunmetal,.07,.167,.431)
        return True
    if tile==13:
        stamp(o,'EVOLUTION',x-.021,y,z,.176,.016,gunmetal,.161,.21,.383)
        stamp(o,'IV',x+.094,y,z,.037,.02,inlay,.172,.209,.185)
        return True
    shape={
      9:('TRUENO',.025,black,.022,.236,.388),
      10:('RX-7',.032,silver,.228,.253,.377),
      14:('SILVIA',.016,gunmetal,.23,.25,.255),
      15:('ACURA',.021,silver,0,.231,.636),
      16:('SUPRA',.026,silver,.262,.197,.316),
      227:('TOYOTA',.017,silver,0,.243,.546),
      228:('NISSAN',.024,silver,0,.233,.354),
      229:('MITSUBISHI',.019,black,0,.212,.382),
      230:('LANCER',.021,black,.0,.206,.615),
      231:('SILVIA',.022,silver,.0,.226,.774),
      232:('NSX',.021,silver,.21,.173,.386),
      233:('TRUENO',.021,silver,.0,.23,.455),
    }.get(tile)
    if shape is None:return False
    text,height,finish,slant,weight,space=shape
    stamp(o,text,x,y,z,w*.94,height,finish,slant,weight,space,side)
    return True
