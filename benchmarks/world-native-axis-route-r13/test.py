from axis_feedback import key_for
import math,json
n=0
for yaw in [0,math.pi/2,math.pi,-math.pi/2,2*math.pi,-2*math.pi]:
 for x,z in [(0,1),(0,-1),(1,0),(-1,0)]:
  for d in [-.1,0,.1]:
   y=yaw+d;k=key_for(y,x,z);q={'w':(math.sin(y),math.cos(y)),'s':(-math.sin(y),-math.cos(y)),'d':(math.cos(y),-math.sin(y)),'a':(-math.cos(y),math.sin(y))}[k]
   assert q[0]*x+q[1]*z>.99;n+=1
for q in [(math.pi/4,0,1),(0,1,1),(float('nan'),1,0),(0,0,0)]:
 try:key_for(*q)
 except ValueError:continue
 raise AssertionError('unexpected acceptance')
print(json.dumps({'axisInputCases':n,'rejects':4}))
