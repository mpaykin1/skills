import random,json
from component_plan import plan
r=random.Random(722);n=0
for k in range(512):
 labels=[r.randrange(1,25) for _ in range(r.randrange(50,500))]
 cases=list(set(labels));r.shuffle(cases);cases=cases[:len(cases)//2]
 contact={i:dict(architecture=r.randrange(0,2),plants=0,moving=r.randrange(0,2))for i in cases}
 p=plan(labels,cases,contact)
 removed={i for a,z in p['runs']for i in range(a,a+z)}
 exact={i for i,x in enumerate(labels)if x in cases and not any(contact[x].values())}
 assert removed==exact and p['removed']==len(exact);n+=len(labels)
bad=[([1],[1],{}),([1],[2],{2:{}}),([1],[1,1],{1:{}}),([1],[1],{1:{'architecture':0,'plants':0,'moving':-1}}),([True],[True],{}),([1],[1],{1:{'architecture':False,'plants':0,'moving':0}})]
for a,b,c in bad:
 try:plan(a,b,c)
 except ValueError:continue
 raise AssertionError('malformed accepted')
print(json.dumps({'fixtures':512,'labels':n,'rejects':len(bad)}))
