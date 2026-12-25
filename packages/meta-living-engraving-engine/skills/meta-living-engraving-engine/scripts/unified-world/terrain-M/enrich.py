import json,math,random,numpy as np,gzip
from pathlib import Path
def surface(q,x,y):
 g=q['grid'];n=g['N'];nx=g['NX']*n;ny=g['NY']*n;gx=max(0,min(nx-1e-6,(x-g['X0'])*n/g['SX']));gy=max(0,min(ny-1e-6,(y-g['Y0'])*n/g['SY']));i,j=int(gx),int(gy);u,v=gx-i,gy-j;H=q['height_samples'];a=H[j*(nx+1)+i];b=H[j*(nx+1)+i+1];c=H[(j+1)*(nx+1)+i+1];d=H[(j+1)*(nx+1)+i];return a*(1-u)+b*(u-v)+c*v if v<=u else a*(1-v)+c*u+d*(v-u)
def roadx(y):return .45*math.sin(y*.13)+5.4*math.exp(-((y-24)/9)**2)-5.8*math.exp(-((y-44)/8)**2)+9.7*math.exp(-((y-66)/10)**2)
def enrich(q):
 r=random.Random(q['seed']+775);box=lambda x,y:min(math.hypot(max(lo[0]-x,x-hi[0],0),max(lo[1]-y,y-hi[1],0)) for _,lo,hi in q['boxes'])
 def safe(x,y,rad):return abs(x-roadx(y))>2.15+rad and box(x,y)>rad+.37 and all(math.hypot(x-a,y-b)>c+rad*.4 for a,b,c in q['anchors'])
 for s in q['rocks']:s['p'][2]=surface(q,*s['p'][:2])+s['scale'][2]*.25
 for j in range(42):
  y=r.uniform(-10,26);x=roadx(y)+r.choice([-1,1])*r.uniform(3.4,6.2);a=r.uniform(.52,1.05);b=a*r.uniform(.8,1.15);c=a*r.uniform(.38,.62)
  if safe(x,y,max(a,b)*1.35):q['rocks'].append({'shape':r.randrange(10),'p':[x,y,surface(q,x,y)+c*.22],'scale':[a,b,c],'angle':r.random()*math.tau})
 for s in q['litter']:s['p'][2]=surface(q,*s['p'][:2])+.018
 roots=[]
 for j in range(130):
  y=r.uniform(-11,35);x=roadx(y)+r.choice([-1,1])*r.uniform(2.65,5.8);ang=r.uniform(0,math.tau);length=r.uniform(.6,2.2);radius=r.uniform(.08,.23);p=[]
  for i in range(8):
   t=i/7;xx=x+length*t*math.cos(ang)+.16*math.sin(t*5);yy=y+length*t*math.sin(ang)+.13*math.sin(t*7+j)
   if not safe(xx,yy,radius):break
   p.append([xx,yy,surface(q,xx,yy)+radius*(.25+.28*math.sin(math.pi*t)),radius*(1-.78*t)])
  if len(p)==8:roots.append(p)
 q['roots']=roots;q['stats'].update(rocks=len(q['rocks']),ground_ridges=len(roots),root_nodes=sum(map(len,roots)))
 return q
if __name__=='__main__':
 for f in Path('.').glob('seed-*/terrain-config.json'):
  q=enrich(json.load(open(f)));f.write_text(json.dumps(q,separators=(',',':')));print(f,q['stats'])
