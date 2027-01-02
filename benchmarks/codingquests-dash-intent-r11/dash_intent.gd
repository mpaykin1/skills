# Original bounded fixed-tick dash adapter; source inspiration CodingQuests MIT.
# Host owns collision movement, external impulses and damage dispatch.
extends RefCounted
const MAX_TICK = 1000000000
var s = {"tick":-1,"ready":0,"left":0,"epoch":0,"dx":1.0,"dy":0.0,"down":false}
var pending = null
func snapshot() -> Dictionary:
 return s.duplicate(true)
func finite(v,lo,hi) -> bool:
 return (typeof(v)==TYPE_INT or typeof(v)==TYPE_FLOAT) and is_finite(float(v)) and v>=lo and v<=hi
func integer(v,lo,hi) -> bool:
 return finite(v,lo,hi) and floorf(float(v))==float(v)
func unit(x:float,y:float) -> Array:
 var d=sqrt(x*x+y*y)
 return [x/d,y/d] if d>0 else [0.0,0.0]
func begin(e):
 if pending != null or typeof(e)!=TYPE_DICTIONARY:
  return null
 for k in ["tick","mx","my","ax","ay","down","allow","override"]:
  if not e.has(k):return null
 if not integer(e.tick,0,MAX_TICK-36) or int(e.tick)!=s.tick+1 or not finite(e.mx,-1,1) or not finite(e.my,-1,1) or not finite(e.ax,-10000,10000) or not finite(e.ay,-10000,10000) or typeof(e.down)!=TYPE_BOOL or typeof(e.allow)!=TYPE_BOOL or typeof(e.override)!=TYPE_BOOL:
  return null
 var q=s.duplicate(true)
 q.tick=int(e.tick)
 var rising:bool=e.down and not q.down
 q.down=e.down
 var started=false
 var reason="walk"
 if e.override or not e.allow:
  if q.left>0:reason="override" if e.override else "disabled"
  q.left=0
 if not e.override and e.allow and q.left==0 and rising and q.tick>=q.ready:
  var x=float(e.mx)
  var y=float(e.my)
  if sqrt(x*x+y*y)<=0.1:
   x=float(e.ax)
   y=float(e.ay)
   if sqrt(x*x+y*y)<=0.01:
    x=1.0
    y=0.0
  var d=unit(x,y)
  q.dx=d[0]
  q.dy=d[1]
  q.left=9
  q.ready=q.tick+36
  q.epoch+=1
  started=true
 var dash:bool=not e.override and q.left>0
 var vx=0.0
 var vy=0.0
 if dash:
  vx=q.dx*520.0
  vy=q.dy*520.0
  reason="dash"
 elif not e.override:
  var x=float(e.mx)
  var y=float(e.my)
  if sqrt(x*x+y*y)>1:
   var d=unit(x,y)
   x=d[0]
   y=d[1]
  vx=x*180.0
  vy=y*180.0
 elif reason=="walk":
  reason="override"
 var intent={"tick":q.tick,"epoch":q.epoch,"ownsVelocity":not e.override,"vx":vx,"vy":vy,"dash":dash,"started":started,"reason":reason}
 pending={"s":q,"intent":intent}
 return intent.duplicate(true)
func commit(tick,blocked):
 if pending==null or not integer(tick,0,MAX_TICK) or int(tick)!=pending.s.tick or typeof(blocked)!=TYPE_BOOL:
  return null
 var q=pending.s
 var intent=pending.intent.duplicate(true)
 var protected_tick=false
 var reason=intent.reason
 if intent.dash:
  if blocked:
   q.left=0
   reason="wall"
  else:
   protected_tick=true
   q.left-=1
   if q.left==0:reason="expired"
 s=q
 pending=null
 intent["reason"]=reason
 intent["protectedTick"]=protected_tick
 intent["activeNext"]=q.left>0
 intent["remaining"]=q.left
 intent["cooldownTicks"]=maxi(0,q.ready-q.tick)
 return intent
func abort(tick) -> bool:
 if pending==null or not integer(tick,0,MAX_TICK) or int(tick)!=pending.s.tick:return false
 pending=null
 return true
